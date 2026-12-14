# Environments

| | Development | Staging | Production |
|---|---|---|---|
| Where | A laptop or a cloud sandbox, `docker compose up` | Same images as production, separate host and database | Hosting in Rwanda (ADR 0003, `[FOUNDER TO CONFIRM]`) |
| Data | Seed data only (`SEED_DEMO=true pnpm db:seed`) | Synthetic data only | Real member data |
| Payments | `PAYMENT_PROVIDER=mock` | Provider sandbox keys, when supplied | Live keys |
| Email, SMS, WhatsApp | Mock adapters (messages land in `outbound_message` and `/api/dev/outbox`) | Mock, or a sandbox that cannot reach real numbers | Live providers |
| `ENABLE_DEV_TOOLS` | `true` | `false` | `false` (the API refuses to start if it is `true`) |
| `NODE_ENV` | `development` | `production` | `production` |
| Secrets | `.env` from `.env.example`, never committed | Secret store on the host | Secret store on the host |
| `ENCRYPTION_KEY` | Empty (fixed development key) or your own | Its own key | Its own key, with a copy kept outside the server |
| Who has access | Developers | Developers and the founder | Named staff only, with two-factor |

## Rules

- Real member data never leaves production. Bug reports use synthetic examples.
- Production payment, SMS and WhatsApp endpoints are never called from development or staging.
- The API checks its own configuration at start in production: it refuses the mock payment provider, a development `SESSION_SECRET`, a missing or short `ENCRYPTION_KEY` (or one equal to the session secret), insecure cookies and development tools (`apps/api/src/config.ts`).
- Database changes go through Prisma migrations only (`prisma migrate deploy`). Nobody edits a production schema by hand.

## Configuration

Every variable is listed with a placeholder in `.env.example` and validated in `apps/api/src/config.ts`. The web app needs `API_INTERNAL_URL` at build time, because the `/api/*` rewrite is fixed when the app is built. `CSP_EXTRA_SOURCES` is read when the web server starts: in production set it to the object storage host, or uploaded images will not show.

## Security headers

The web app sends `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy` from `apps/web/next.config.mjs`, and a Content-Security-Policy with a fresh nonce on every page from `apps/web/src/middleware.ts`. In development the policy also allows `eval`, which React's development tools need; production never does. A reverse proxy in front of the app must pass these headers through and must not add a second, looser Content-Security-Policy.

## Development tools

When `ENABLE_DEV_TOOLS=true` and `NODE_ENV` is not `production`, the API exposes:

- `GET /api/dev/outbox?to=` to read messages the mock adapters would have sent.
- `POST /api/dev/rate-limits/reset` to clear rate-limit counters between automated test runs.
- Mock payment controls (the last digit of the phone number chooses the outcome: 1 insufficient funds, 2 timeout, 3 wrong PIN, 4 duplicate, anything else succeeds).

All of these return 404 in production.
