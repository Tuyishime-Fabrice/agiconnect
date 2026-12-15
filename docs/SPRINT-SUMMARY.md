# Build summary (Phases 4 to 8)

Date: 14 December 2026. This summarises the whole build session: what exists, how it was checked, what was decided on the founder's behalf, and what is left before launch.

## Read this first

The session user asked for every phase to be completed without stopping at the approval gates. Gates 1 to 3 were therefore **waived, not approved** (see `GATES.md`), and the open decisions were given provisional defaults (`DECISIONS-OPEN.md`, "Decided"). The founder should review the scope and those defaults. Most are configuration, so changing them is cheap.

## What was built

| Area | What exists |
|---|---|
| Repository | pnpm monorepo: `apps/api`, `apps/web`, `packages/shared`, `packages/e2e`; Docker images; `docker-compose.yml`; CI on GitHub Actions |
| Data | PostgreSQL schema with 56 models in one initial migration; seed with reference data and demo accounts (development only) |
| API | NestJS modules for sign-in and sessions, profiles, payments, events, recognition, opportunities, directory and introductions, Circles, library, organisations, content, notifications, reports, privacy and admin; about 186 documented paths (`architecture/openapi.json`) |
| Worker | Messages, renewal reminders, opportunity reminders and outcome prompts, weekly digest, payment reconciliation, retention |
| Web | Public site, member app and an administrator dashboard: 80 pages in total, English strings in locale files, low-data mode, offline page, largest first-load JavaScript 151 KB gzip (budget 170 KB) |
| Providers | Mock payment, email, SMS and WhatsApp adapters. A Flutterwave adapter is written but untested against a sandbox |

## How it was checked

| Check | Result |
|---|---|
| Shared rules unit tests | 7 pass |
| API integration tests against a real PostgreSQL | 51 pass, including payment success, duplicate webhook, timeout, forged signature, idempotency, receipt numbering under concurrency, refund limits, two-factor and its replay protection, privacy and retention |
| End-to-end journeys J1 to J10 at 360 px (Playwright) | 17 tests pass locally (the journeys, staff payment check, security headers and the accessibility scan) against the built API, worker and web app, covering every MVP journey (J4 is deferred to R2 and J6 is replaced by J10, see CHANGELOG-SCOPE); the same suite now runs in CI |
| Type checks and production builds (API and web) | Pass |
| Bundle budget | Pass (151 KB largest route) |
| Docker images | Both build in CI; the API image migrated and served health checks; the web image served pages and proxied `/api` |
| Accessibility (automated) | axe-core scan for WCAG 2.1 A and AA of every screen (75 pages, as a visitor, a member and an administrator) at 360 px: no violations; runs in CI |
| Backup and restore | Encrypted backup restored into a new database with every row count identical; restore refuses a non-empty target, a damaged file and the wrong key; the drill runs in CI |
| Dash check | Pass |
| Manual look | Every admin page screenshotted at 360 px with no console errors; detail pages checked at 1280 px |

## Fixes made while documenting and testing (this sprint)

- **Security**: staff authenticator codes now work only once (replay protection), with a test.
- **Security**: the website sends a nonce-based Content-Security-Policy on every page and `Strict-Transport-Security`; three browser tests guard them. The offline page now also works without a connection (the service worker caches its scripts).
- **Security**: secrets stored in the database (staff authenticator seeds) are encrypted with their own `ENCRYPTION_KEY`, no longer derived from the session secret. Keys can be rotated; secrets from earlier builds still open and are moved to the new key at sign-in or with `secrets:reencrypt` (ADR 0009).
- **Security**: SVG logos are refused and every served upload carries a sandboxing Content-Security-Policy, because uploads are served from the app's own origin.
- **Payments**: staff can press **Check with provider** on a payment to fetch its real status (lost webhooks, "I paid but nothing happened"). Pending payments are settled to match; closed ones are only flagged for reconciliation. Audited, with three tests.
- **Deployment**: a public demo can run on Vercel as two services (`vercel.json`, `DEPLOY-VERCEL.md`). `DEMO_MODE` allows the mock providers in production only with no real provider keys, and shows a demo banner on every page. The mock payment provider now works across serverless instances, and the API accepts paths with or without its `/api` prefix on Vercel.
- **Reliability**: encrypted daily backup, restore and a restore drill (`scripts/backup/`, `BACKUP-AND-RESTORE.md`, NFR-05). Backups are encrypted to a public key, so the server cannot read its own backups. Off-site storage, key holders and point-in-time recovery wait on hosting (D-31).
- **Accessibility**: the first full automated scan found 5 kinds of WCAG AA failure on 9 pages, all fixed: links in running text relied on colour alone, wide admin tables could not be scrolled with the keyboard, the event, Circle and library detail lists were not valid description lists, and the profile progress bar had no name.
- **Accessibility**: admin forms that share a page no longer reuse the same field ids, which had left some inputs without a working label.
- **Reliability**: the opportunity checklist uses functional state updates, so quick successive ticks are never lost.
- **Privacy**: verification documents are deleted 90 days after the decision, as SRS 10.2 states (an earlier build used 30).
- **Testing**: a development-only endpoint resets rate-limit counters so the end-to-end suite can run repeatedly; the message outbox now reads the message log, because the worker sends messages.

## Safer readings chosen (recorded in DECISIONS-OPEN, assumptions A-09 to A-15)

Email confirmed before signed-in features; second reviewer for trust level 3 opportunities; red flags block publishing; Organisation tier invoiced only; OAuth per deployment with verified emails only; no virus scanning in the MVP (founder to decide); unknown prices and contacts marked `[FOUNDER TO CONFIRM]`.

## Known gaps (not hidden, all tracked)

1. Real payment, SMS and WhatsApp providers: waiting on the founder's choice and sandbox keys (D-06).
2. Hosting in Rwanda and NCSA registration: open (D-07, ADR 0003).
3. Attendance aggregation after 5 years (not needed until 2031) and moving certificate rendering to the worker for large events (CHANGELOG-SCOPE).
4. Usability testing with 8 people, a manual accessibility audit (keyboard and screen reader; the automated scan passes), a penetration test, a load test and UAT.

## Next steps for the founder

1. Read `GATE-1-SUMMARY.md` and the "Decided" table in `DECISIONS-OPEN.md`; confirm or change each default.
2. Choose the payment aggregator and hosting provider; send sandbox keys.
3. Fill in the `[FOUNDER TO CONFIRM]` items in `architecture/COST-SHEET.md`, `INCIDENT-RUNBOOK.md` and `design/DESIGN-SYSTEM.md`.
4. Recruit 8 people for the usability test (`ux/USABILITY-TEST-PLAN.md`).
