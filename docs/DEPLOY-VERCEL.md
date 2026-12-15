# Deploying on Vercel

AGI Connect deploys to Vercel as **one project with two services**, set in `/vercel.json`:

| Service | Folder | Public path | Notes |
|---|---|---|---|
| `web` | `apps/web` (Next.js) | Everything not under `/api` | Calls the API from the server through a binding (`API_INTERNAL_URL`) |
| `api` | `apps/api` (NestJS) | `/api/...` | Routes already start with `/api` (global prefix), so the full path must reach it unchanged |

Both are served from one domain, so the session cookie stays first-party, exactly as with docker compose.

The browser calls `/api/...` on the same domain, which the top-level rewrite sends to `api`. Server-side pages in `web` call the API through the binding: Vercel injects the API's internal address into `API_INTERNAL_URL` at request time. Do not set `API_INTERNAL_URL` yourself on Vercel. `apps/web/src/lib/server-api.ts` reads it on every call, because a binding is not there during the build.

## What Vercel does not run

| Part | What to do |
|---|---|
| **Worker** (`apps/api/src/worker.ts`) | It runs all the time: it sends every queued email, SMS and WhatsApp message every 10 seconds, expires unpaid payments every minute, and runs reminders, the weekly digest, payment reconciliation and retention. Vercel does not run it. Without it, sign-up emails are never sent. Run it on a small always-on host (the API Docker image with `node dist/worker.js`) pointing at the same database and Redis (D-32) |
| **PostgreSQL 16** | A managed database; set `DATABASE_URL` on the `api` service |
| **Redis 7** | A managed Redis; set `REDIS_URL` (rate limits and job scheduling) |
| **Uploaded files** | Function disks do not keep files: set `STORAGE_DRIVER=s3` and the `S3_*` variables |

## Production safety rails apply

Vercel runs with `NODE_ENV=production`, and the API refuses to start in production with the mock payment provider, a development `SESSION_SECRET`, a missing `ENCRYPTION_KEY`, `COOKIE_SECURE` off or developer tools on. These rails stay: a Vercel deployment is a production deployment and needs real provider keys. Never load demo data into it (`SEED_DEMO` stays off).

## Data in Rwanda

Vercel's servers are outside Rwanda. Member data and sign-in details pass through them. Settle the hosting decision (D-07, D-32) with NCSA before any real member data is used.

## Environment variables (on the `api` service)

`DATABASE_URL`, `REDIS_URL`, `APP_URL` and `API_PUBLIC_URL` (both the public domain, for example `https://connect.agi.example`), `SESSION_SECRET`, `ENCRYPTION_KEY`, `COOKIE_SECURE=true`, `PAYMENT_PROVIDER` and its keys, `EMAIL_TRANSPORT=smtp` and `SMTP_URL`, `STORAGE_DRIVER=s3` and the `S3_*` values. The full list is in `.env.example`. On the `web` service: `CSP_EXTRA_SOURCES` (the file storage host) and `AUTH_PROVIDERS` if social sign-in is set up.

## Steps

1. In Vercel, import `Tuyishime-Fabrice/agiconnect` and leave the Root Directory at the repository root, so Vercel reads `/vercel.json`.
2. Set the environment variables above.
3. Run the database migrations once from a trusted machine: `DATABASE_URL=... pnpm db:migrate`, then `pnpm db:seed` for reference data only.
4. Deploy, then start the worker on its own host.
5. Check: `/` and `/login` open, `/api/health` answers, a sign-up email arrives, and the response headers include the Content-Security-Policy and `Strict-Transport-Security`.

## Not yet checked on Vercel

This configuration was written without access to Vercel's documentation or a Vercel account, so `vercel dev` has not been run. Check these on the first preview deployment:

- the `api` service receives the full path (`/api/health`, not `/health`);
- the NestJS preset uses `src/main.ts`, which calls `app.listen(PORT)`;
- each service's `installCommand` and `buildCommand` run from the service folder, as the `cd ../..` assumes;
- request body limits for uploads.
