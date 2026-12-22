# Launch plan: from demo to the real service

Written 22 December 2026. This plan turns the public demo at https://www.growthinsightafrica.com into the real AGI Connect service. It puts the existing `GO-LIVE-CHECKLIST.md` in order and says who does each step. Nothing here is decided until the founder ratifies it; decision numbers point to `DECISIONS-OPEN.md`.

## Update, 22 December 2026: launched on Vercel

The session user chose to launch now on Vercel and Neon rather than wait for Rwandan hosting: demo mode off, demo data removed, the free plan only (A-27) and no email confirmation (A-26) until those services are connected. NCSA authorisation for data outside Rwanda is still to be obtained (A-28). The steps are in `DEPLOY-VERCEL.md` (Going live). The rest of this plan still applies, in particular Step 1 and real payments, email, storage and the worker.

## Where we were (before the launch)

| Part | State |
|---|---|
| Website, member area, admin | Built and live on the new domain |
| Backend (API) | Built and live at `/api` on the same domain (`apps/api`, 234 endpoints) |
| Database | Neon Postgres, connected through Vercel, holding **demo data only** |
| Payments, SMS, WhatsApp | Mock providers. Code exists for Flutterwave, Pindo and the WhatsApp Cloud API, but none has been tried with real keys |
| Email | Not sent (`EMAIL_TRANSPORT=log`), so new members cannot confirm their address |
| File uploads | Temporary (`/tmp` on Vercel): photos and notes disappear |
| Background worker | Not running: no reminders, no digest, unpaid payments never expire, retention does not run |
| Demo accounts | Public. Anyone can sign in as an administrator. Acceptable for a demo, never for the real service |

The API already protects the real launch: in production without `DEMO_MODE` it refuses to start with the mock payment provider, a development session secret, a missing encryption key, insecure cookies or developer tools.

## The one decision that shapes everything: where it runs

Law 058/2021 on personal data requires member data to stay in Rwanda unless NCSA authorises otherwise (D-07, D-32). Vercel and Neon run outside Rwanda.

| | Option A: Rwandan hosting (recommended) | Option B: stay on Vercel |
|---|---|---|
| What runs where | One server (or two) with a Rwandan provider running the existing Docker images: web, API, worker, PostgreSQL, Redis, plus object storage and off-site backups | Vercel for web and API, Neon for the database, plus a separate always-on host for the worker and a storage service for uploads |
| Legal | No cross-border transfer to authorise | Needs NCSA authorisation before any real member data goes in |
| Work for us | A production `docker-compose`, TLS, backups and monitoring on that host | Wiring an external worker, Redis and storage into the Vercel setup |
| Cost | Server, database, storage and backup prices `[FOUNDER TO CONFIRM]` (`architecture/COST-SHEET.md`) | Vercel and Neon paid plans plus a worker host `[FOUNDER TO CONFIRM]` |

Recommendation: Option A. Ask at least two Rwandan providers for written quotes now. The demo can stay on Vercel the whole time.

## Steps in order

### Step 1. Founder decisions and paperwork (start now: these take longest)

| What | Decision | Why it blocks launch |
|---|---|---|
| Company registration of African Growth Insight Ltd. | D-19 | Payment, WhatsApp and NCSA all need a registered company |
| Hosting choice and quotes | D-07, D-32 | Everything technical waits on it |
| NCSA data controller registration and a named Data Protection Officer | D-20 | Launch gate under Law 058/2021 |
| Payment aggregator, from written quotes (Flutterwave, IremboPay, one local aggregator) | D-06 | KYC takes time. Only a Flutterwave adapter exists today; any other needs building once its documentation and sandbox keys arrive |
| Prices for Member and Professional | D-03 | The live prices are placeholders |
| VAT and EBM position, in writing from the accountant | D-08 | Receipts must be correct from the first payment |
| SMS sender ID through a licensed aggregator (Pindo or other) for MTN and Airtel | Go-live checklist | Sign-in codes and urgent notices |
| WhatsApp Business account verified and templates approved by Meta, or WhatsApp left out at launch | D-09 | Optional for launch |
| Counsel review of the privacy notice and terms (drafts at `/legal/privacy` and `/legal/terms`) | D-27 | Must be published before launch |
| Who keeps the copy of `ENCRYPTION_KEY` and the backup key | D-30, D-31 | Without them a lost server means lost two-factor and lost backups |

The domain `growthinsightafrica.com` now looks chosen (part of D-02). The founder should confirm it, since email sending, certificates and the WhatsApp display name will use it.

### Step 2. Staging (we build this as soon as hosting is chosen)

A copy of production with synthetic data only (`architecture/ENVIRONMENTS.md`):

1. Server set up from `infra/docker`, a production `docker-compose` for that host, TLS, firewall.
2. PostgreSQL and Redis, the worker running, object storage (`STORAGE_DRIVER=s3`, `CSP_EXTRA_SOURCES` set to its host).
3. Fresh secrets: `SESSION_SECRET`, a separate `ENCRYPTION_KEY`, `COOKIE_SECURE=true`, no `DEMO_MODE`.
4. Sandbox keys for the chosen payment aggregator, SMS and WhatsApp; build any missing adapter.
5. Real email: a sending provider, `EMAIL_TRANSPORT=smtp`, and SPF, DKIM and DMARC records on `growthinsightafrica.com` so mail does not land in spam.
6. Daily encrypted backups and one restore drill (`scripts/backup/drill.sh`, `BACKUP-AND-RESTORE.md`).
7. Monitoring of `/api/health` and alerts to `ALERT_EMAILS`.

### Step 3. Tests on staging

- Founder acceptance of every MVP feature, in writing (UAT).
- A test payment for each method (MTN MoMo, Airtel Money, card), then refunded.
- Usability test with 8 people; manual accessibility check with TalkBack and 200% zoom.
- Load test (NFR-03).
- Independent penetration test; no critical or high findings left open (NFR-06).
- Incident runbook tabletop exercise.

### Step 4. Content and people

- At least 30 verified opportunities, 4 events, 2 Circles and 20 library items ready (D-23); the pilot course finished, with lesson 5 confirmed, and published.
- Two trained editors for opportunity verification (D-15).
- Staff accounts created with two-factor. The first super administrator comes from `SEED_SUPER_ADMIN_EMAIL`; demo accounts are **never** seeded in production (no `SEED_DEMO`).
- Data from earlier tools imported through `/admin/imports` and spot-checked (D-13).
- Admin guide and member help pages published; admins trained.

### Step 5. Launch day

1. Production database migrated (`prisma migrate deploy`) and seeded with reference data only.
2. Live payment, SMS and WhatsApp keys set on production only.
3. `APP_URL` and `API_PUBLIC_URL` set to `https://www.growthinsightafrica.com`.
4. DNS for `www.growthinsightafrica.com` moved to the production server.
5. The demo moved to its own address (for example `demo.growthinsightafrica.com`) or switched off, so its public admin accounts never sit on the real address.
6. One real sign-up, one real payment (refunded) and one email checked end to end.
7. On-call contact agreed for the first 30 days.

### Step 6. First 30 days

Watch failed jobs (`/admin/system`), failed messages (`/admin/messages`) and payment reconciliation daily; restore a backup once; decide HSTS for subdomains (D-29) once every AGI subdomain serves HTTPS.

## Who does what

| Founder | Technical team (we can do these in this repository) |
|---|---|
| Company registration, NCSA, DPO | Production and staging setup for the chosen host |
| Hosting, aggregator, SMS and WhatsApp contracts and KYC | Adapters for the chosen aggregator and SMS provider; checking the Flutterwave, Pindo and WhatsApp code against sandbox keys |
| Prices, VAT advice, legal texts | Email sending and DNS records, storage, worker, backups, monitoring |
| Launch content and editors | Admin guide and help pages, import templates |
| UAT sign-off, usability test participants | Load test, accessibility checks, fixes from the penetration test |

## What can start this week without waiting

- Founder: Step 1 requests (quotes, registration, aggregator KYC, sender ID), since approvals take the longest.
- Us: a production `docker-compose` and deployment guide for a single Rwandan server, the email setup, and an optional "payments not yet available" mode so that, if the founder wants, free membership could open before the aggregator is live (today production refuses to start without a real payment provider). This mode is a founder decision; see `DECISIONS-OPEN.md`.
