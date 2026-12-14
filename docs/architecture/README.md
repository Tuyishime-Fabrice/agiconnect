# AGI Connect architecture

This folder describes how AGI Connect is built and why. Start here, then read the ADRs.

| File | Contents |
|---|---|
| `README.md` | System context and containers (C4 levels 1 and 2), module map, request flow |
| `adr/` | Architecture decision records 0001 to 0009 |
| `ERD.md` | Entity relationship diagram, generated from the Prisma schema (`python3 tools/erd.py`) |
| `openapi.json` | OpenAPI 3.1 description of the API, generated (`pnpm --filter @agi/api openapi`) |
| `THREAT-MODEL.md` | Threats and controls for payments, sign-in and uploads |
| `ENVIRONMENTS.md` | Development, staging and production, and what each may touch |
| `RETENTION.md` | Data retention: SRS 10.2 against what the code does |
| `COST-SHEET.md` | Running costs, with unknown prices marked for the founder |

## System context (C4 level 1)

```mermaid
flowchart LR
  visitor([Visitor])
  member([Member])
  staff([AGI staff: admin, editor, verifier, finance])
  org([Partner organisation contact])
  agi[[AGI Connect]]
  momo[(MTN MoMo and Airtel Money aggregator)]
  card[(Card gateway)]
  email[(Email provider)]
  sms[(SMS provider)]
  wa[(WhatsApp Business API)]
  oidc[(Google and LinkedIn sign-in)]

  visitor -->|reads public site, verifies certificates| agi
  member -->|joins, pays, attends, learns, applies| agi
  staff -->|reviews, publishes, reconciles, reports| agi
  org -->|submits opportunities| agi
  agi -->|collect payment, query status| momo
  agi -->|hosted checkout| card
  momo -->|signed webhook| agi
  agi --> email
  agi --> sms
  agi --> wa
  agi -->|OpenID Connect| oidc
```

All external providers are reached through adapters. In development and staging every adapter is a mock (ADR 0004, ADR 0007), so no real payment, SMS or WhatsApp endpoint is ever called outside production.

## Containers (C4 level 2)

```mermaid
flowchart TB
  browser([Phone or laptop browser])
  subgraph host[Hosting in Rwanda, see ADR 0003]
    web[Web app<br/>Next.js 15, server rendered<br/>apps/web]
    api[API<br/>NestJS 11, REST, RFC 7807 errors<br/>apps/api main.js]
    worker[Worker<br/>BullMQ jobs: messages, reminders,<br/>reconciliation, retention<br/>apps/api worker.js]
    db[(PostgreSQL 16<br/>all records, full text search)]
    redis[(Redis 7<br/>queues, rate limits)]
    files[(File storage<br/>local disk or S3 compatible)]
  end
  providers[(Payment, email, SMS,<br/>WhatsApp providers)]

  browser -->|HTTPS| web
  web -->|/api/* rewrite, same origin| api
  api --> db
  api --> redis
  api --> files
  worker --> db
  worker --> redis
  worker --> files
  worker --> providers
  api --> providers
```

- The browser only ever talks to one origin. `/api/*` is rewritten by the web app to the API, so the session cookie is first party, `HttpOnly` and `SameSite=Lax`, and CSRF is checked with a double submit token (ADR 0002).
- The API and the worker are the same codebase and the same image, started with different entry points.
- Search uses PostgreSQL full text search (ADR 0005). There is no separate search server.
- PDFs (receipts, certificates, CPD statements) are rendered with headless Chromium (ADR 0006).

## Module map (API)

| Module | SRS areas | Notes |
|---|---|---|
| `auth` | IAM-01 to IAM-08, SEC-03 | Email and password, Google and LinkedIn, staff two-factor, sessions, phone OTP |
| `profiles` | MEM, ONB | Profile, onboarding, verification requests, directory settings |
| `payments` | PAY | One payment state machine, signed webhooks, receipts, refunds, reconciliation, waiver codes |
| `events` | EVT | Registration, waitlist, check-in, attendance, materials |
| `recognition` | REC | Certificates, CPD, public verification |
| `opportunities` | OPP | Submission, verification checklist, publishing, saves, outcomes, reports |
| `people` | NET | Directory and introductions |
| `circles` | CIR | Learning circles and sessions |
| `library` | LIB | Resources with tiered access |
| `organisations` | ORG | Organisation records and contacts |
| `content` | CMS | Pages, news, pillars and pathways, contact form |
| `notifications` | NOT | In-app notifications, preferences, announcements |
| `reports` | RPT | Metrics, finance, cohorts, exports |
| `privacy` | PRV, 10.2 | Data subject requests, deletion, daily retention job |
| `admin` | ADM | Members, settings, imports, audit log, job failures |
| `system` | | Health, signed file links, development tools (off in production) |

## A request, end to end

1. The phone loads a server rendered page from the web app. Pages ship little JavaScript (the CI budget is 170 KB gzip first load per route; see `scripts/check-bundle.mjs`).
2. A form posts to `/api/...` with the `x-csrf-token` header. The web app forwards it to the API.
3. The API guard loads the session, checks the role permission and, for staff, that two-factor was used.
4. The service validates input with Zod, writes to PostgreSQL, records an audit entry for staff actions and queues any messages.
5. The worker sends messages through the channel adapters and records each one in `outbound_message`.
