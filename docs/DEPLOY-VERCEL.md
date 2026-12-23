# Deploying the demo on Vercel

The Vercel deployment is a **public demo** (decided by the session user on 15 December 2026, A-16): mock payments, SMS and WhatsApp, demo data, and a banner on every page. It is not the real service. The real launch waits on the hosting decision (D-07, D-32).

## How it is set up

One Vercel project with two services, defined in `/vercel.json`:

| Service | Folder | Public path | Notes |
|---|---|---|---|
| `web` | `apps/web` (Next.js) | Everything not under `/api` | Server-side pages call the API through a binding in `API_INTERNAL_URL` |
| `api` | `apps/api` (NestJS) | `/api/...` | Routes start with `/api` (global prefix). On Vercel (`VERCEL` is set), a request that arrives without the prefix gets it back, so either way of passing the path works |

Vercel's NestJS builder copies the compiled `apps/api/dist` to the top of the function and runs `main.js` there, while pnpm keeps the API's packages in `apps/api/node_modules` inside the bundle. Node would not look there, so every request failed with `FUNCTION_INVOCATION_FAILED` (`Cannot find module 'reflect-metadata'`). `apps/api/src/main.ts` therefore adds that folder to Node's module path before it loads the rest of the API (`src/start.ts`). Keep `main.ts` free of other imports, and do not add a `server.ts` or `index.ts` next to it: Vercel would pick that file as the entry instead.

Both are served from one domain, so the session cookie stays first-party. The browser calls `/api/...`, which the top-level rewrite sends to `api`. Vercel injects the API's internal address into `API_INTERNAL_URL` on `web` at request time. Do not set it yourself. `apps/web/src/lib/server-api.ts` reads it on every call, because a binding is not there during the build.

## Demo mode

Vercel runs with `NODE_ENV=production`, so every production rail applies: a real `SESSION_SECRET`, a separate `ENCRYPTION_KEY`, `COOKIE_SECURE=true`, and developer tools off. `DEMO_MODE=true` adds one exception and two guarantees:

- The mock payment, SMS and WhatsApp providers are allowed (and required).
- The API refuses to start if any real provider is chosen or a real provider key (`FLUTTERWAVE_SECRET_KEY`, `PINDO_TOKEN`, `WHATSAPP_TOKEN`) is present, so the demo can never take money or send real messages.
- Every page shows: "Demo site with test data. Payments are simulated and no money is taken. Please do not enter real personal details."

The mock provider writes the outcome and time into the payment reference, so a payment completes even when the request lands on another instance. The member's payment page checks with the provider, so no worker or webhook timer is needed. The last digit of the phone number still picks the outcome (1 insufficient funds, 2 timeout, 3 wrong PIN, 4 duplicate, anything else succeeds).

## What the demo does without

| Part | In the demo |
|---|---|
| Worker | Not run. Emails are sent at once instead (see "Real emails" below); SMS and WhatsApp messages stay queued, unpaid payments are not expired, and reminders, the digest, reconciliation and retention do not run. To run them, start `node dist/worker.js` from the API image on any always-on host with the same `DATABASE_URL` and `DEMO_MODE` |
| Redis | Not needed. Rate limits are kept per instance, so they are looser |
| File storage | `STORAGE_LOCAL_DIR=/tmp/agi-files`: uploads work but disappear when an instance stops. Use `STORAGE_DRIVER=s3` for uploads that last |
| Sign-up emails | Not delivered while `EMAIL_TRANSPORT=log`, so new visitors cannot confirm their email. Set up real emails (below) so they can |

## Demo accounts are public

The demo accounts, their password and the staff two-factor secret are in this repository (`CLAUDE.md`), and the repository is public. Anyone can sign in to the demo as an administrator and change its data. That is acceptable for a demo of test data only. To limit it, change the `admin@demo.agi.example` and `editor@demo.agi.example` passwords after seeding, and re-seed a fresh database when the demo looks untidy.

## Steps

1. Create the database: in the Vercel project, open **Storage** (or the Marketplace), create a **Neon** Postgres database and connect it to the project for Production and Preview. Neon adds the connection variables itself (`DATABASE_URL`, `DATABASE_URL_UNPOOLED` and others). The API also finds the address under other names, such as `POSTGRES_PRISMA_URL` or a name with a custom prefix, when `DATABASE_URL` is missing.
2. Nothing to run by hand: with `DEMO_MODE=true`, the API's build ends with `vercel:prepare` (`apps/api/src/tools/vercel-prepare.ts`). It applies the migrations over the direct (unpooled) address and loads the reference and demo data with the deployment's own `ENCRYPTION_KEY`, on every deploy. Both steps only add what is missing. If either fails, the build stops and its log says why. Without `DEMO_MODE`, or with `VERCEL_SKIP_DB_PREPARE=true`, it leaves the database alone, and a real database is prepared by hand:
   ```bash
   pnpm install && pnpm --filter @agi/shared build && pnpm --filter @agi/api build
   cd apps/api && DATABASE_URL=<direct url> npx prisma migrate deploy
   ```
3. In Vercel, import `Tuyishime-Fabrice/agiconnect` and leave the Root Directory at the repository root, so Vercel reads `/vercel.json`. Node.js 22.
4. Environment variables (Project Settings):

   | Name | Value |
   |---|---|
   | `DEMO_MODE` | `true` (read by both services: the API rules and the banner) |
   | `DATABASE_URL` | Added by Neon when it is connected (step 1); set it yourself only for another provider, with the pooled address |
   | `SESSION_SECRET` | `openssl rand -hex 32` |
   | `ENCRYPTION_KEY` | `openssl rand -base64 32` (a different value) |
   | `COOKIE_SECURE` | `true` |
   | `APP_URL`, `API_PUBLIC_URL` | The deployment's address, for example `https://agiconnect.vercel.app` |
   | `PAYMENT_PROVIDER`, `SMS_PROVIDER`, `WHATSAPP_PROVIDER` | `mock` |
   | `EMAIL_TRANSPORT` | `log` |
   | `STORAGE_LOCAL_DIR` | `/tmp/agi-files` |

   Vercel accepts a whole block of `NAME=value` lines pasted into the first Key box. Tick Production and Preview.

   Leave `ENABLE_DEV_TOOLS`, `REDIS_URL`, `API_INTERNAL_URL` and every real provider key unset.
5. Deploy. Check that the banner shows, `/api/health` answers, and `pro@demo.agi.example` can sign in. Then buy a membership with a phone number ending in 0: the payment page should turn to paid within a few seconds.

Staff sign-in needs the two-factor secret that was encrypted when the database was seeded. If you seed with one `ENCRYPTION_KEY` and deploy with another, staff two-factor fails: seed with the same `ENCRYPTION_KEY` you set on Vercel.

## Going live: from the demo to the real service

Decided by the session user on 22 December 2026 (A-26 to A-28): the site at `https://www.growthinsightafrica.com` leaves demo mode and serves real members from Vercel and Neon, with the free plan only until a payment provider is connected, and no email confirmation until an email service is connected. The NCSA authorisation for data outside Rwanda (D-07, D-32) is still to be obtained.

In Vercel, Project Settings, Environment Variables (Production and Preview):

| Name | Change |
|---|---|
| `DEMO_MODE` | Delete it (or set `false`). The banner goes, and the next build removes the demo data |
| `PAYMENT_PROVIDER` | `none`. Paid plans and paid tickets show "open soon"; nobody can pay or be told they paid. Free sign-up, staff grants and waiver codes still work |
| `SEED_SUPER_ADMIN_EMAIL` | The email addresses of the people who run the site, separated by commas. Each person signs up on the site first; the next deploy gives their account the Super Administrator role |
| `APP_URL`, `API_PUBLIC_URL` | `https://www.growthinsightafrica.com` |
| `SMS_PROVIDER`, `WHATSAPP_PROVIDER`, `EMAIL_TRANSPORT` | Leave as they are (`mock`, `mock`, `log`): nothing is sent until real providers are set up |

Keep `SESSION_SECRET`, `ENCRYPTION_KEY`, `COOKIE_SECURE` and the database variables exactly as they are: a new `ENCRYPTION_KEY` would break stored secrets.

Then redeploy. Without `DEMO_MODE`, the API's build step (`src/tools/vercel-prepare.ts`):

1. Checks the settings with the production rules and stops the deploy, keeping the current site live, if the API would refuse them (for example `PAYMENT_PROVIDER` still `mock`). The build log names the setting.
2. Applies the migrations (additive only), loads missing reference data and gives the Super Administrator role to the `SEED_SUPER_ADMIN_EMAIL` accounts that exist.
3. Removes the demo data (`src/tools/remove-demo.ts`): the demo accounts, demo content (slugs starting with `demo-`, the demo organisation and institution domain), and every payment made through the mock provider with its receipts and the memberships it started. Real accounts stay; a real member who "bought" a plan on the demo goes back to the free plan. The audit log records what was removed. Safe on every deploy.

After the deploy:

- Each Super Administrator signs in, opens Me, Settings, Security, and sets up two-factor authentication. The admin area opens only after that.
- In admin: fill in the Team names (now `[FOUNDER TO CONFIRM]`), check the FAQ (the "How do I pay?" answer describes mobile money), publish the pilot course when ready, and add real opportunities and events.
- Email confirmation is off (Settings, `auth.requireEmailConfirmation`, Super Administrator only). Turn it on once real emails are set up (below).
- Uploads (photos, notes) are still kept on the function's temporary disk and can disappear: set `STORAGE_DRIVER=s3` with an S3 compatible store before members rely on them.
- Before NCSA authorisation, keep the privacy notice's "Cross-border transfers" section honest (admin, Pages).

## AGI Learn on its own subdomain

AGI Learn (A-29) is served by the same `web` service. With `LEARN_URL` set, requests to that host show the AGI Learn pages at its root, and the main site sends `/learn` and the old `/courses` addresses there. Without `LEARN_URL`, AGI Learn is at `/learn` on the main site. The `/api` rewrite works on every host, so the API needs nothing new beyond the shared cookie.

Not done yet: this is LMS work on the branch `claude/agi-learn`, which has not been deployed. When it is merged:

1. In Vercel, project Settings, Domains: add `learn.growthinsightafrica.com`. Vercel shows the DNS record to create (normally a `CNAME` for `learn` to `cname.vercel-dns.com`); add it where the domain's DNS is managed and wait until Vercel marks it valid.
2. Environment variables (Production): set `LEARN_URL=https://learn.growthinsightafrica.com` and `COOKIE_DOMAIN=.growthinsightafrica.com`. Both services read the shared list, so one entry each is enough.
3. Redeploy. The build applies the AGI Learn migration (modules, lesson progress, instructors), and every existing lesson goes into a module called "Lessons" with its progress kept.
4. Check: sign in on `www`, open `https://learn.growthinsightafrica.com/my`, and you should stay signed in. Members who were signed in before the change sign in once more, because the old cookie belonged to `www` only.

Assignment files (A-33) go from the learner's phone straight to storage, because Vercel limits a request body to 4.5 MB and assignment files can be 20 MB. Before assignments are used on the live site:

1. Set `STORAGE_DRIVER=s3` and the `S3_` variables in `.env.example` for an S3 compatible bucket (for example Cloudflare R2 or AWS S3). Keep the bucket private.
2. In the bucket's CORS settings, allow `PUT` from `https://www.growthinsightafrica.com` and `https://learn.growthinsightafrica.com`, with the `Content-Type` header.
3. Set `CSP_EXTRA_SOURCES` to the bucket's upload origin (for example `https://<account>.r2.cloudflarestorage.com`), so the browser may send files there.

Without these, quiz lessons work but file uploads fail; written answers and links still work.

`agiconnect.vercel.app` is a different domain, so it cannot share the sign-in with the subdomain: a visitor there who opens a course is sent to `learn.growthinsightafrica.com` and has to sign in on `www`. Point people at `www` once the subdomain is live.

## Real emails

With `EMAIL_TRANSPORT=log` the API only writes emails to its log, so sign-up confirmations, password resets and contact replies never arrive. To send them:

1. Create an account with an email sending service that offers SMTP (for example Resend or Brevo) and add the domain `growthinsightafrica.com` there.
2. Add the DNS records the service shows (SPF, DKIM, and a DMARC record such as `v=DMARC1; p=none`) wherever the domain's DNS is managed, and wait until the service says the domain is verified. Without them, mail lands in spam or is refused.
3. In Vercel, Project Settings, Environment Variables (Production and Preview), set:

   | Name | Value |
   |---|---|
   | `EMAIL_TRANSPORT` | `smtp` |
   | `SMTP_URL` | The service's SMTP address with its login and key, for example `smtps://resend:<API key>@smtp.resend.com:465` for Resend, or `smtp://<SMTP login>:<SMTP key>@smtp-relay.brevo.com:587` for Brevo. Check the exact host, port and login on the service's SMTP page. If the login or key contains `@`, `:` or `/`, write it URL-encoded |
   | `EMAIL_FROM` | `AGI Community <no-reply@growthinsightafrica.com>` (an address on the verified domain) |

   `SMTP_URL` is a secret: enter it in Vercel only, never in the repository or in a chat.
4. Redeploy, then sign up with an address you can read. Then turn on email confirmation in admin, Settings (`auth.requireEmailConfirmation` to `true`), and sign up again: the confirmation email should arrive within a minute.

No worker runs on Vercel, so the API sends each email as soon as it is queued, before the request ends (`SEND_EMAIL_NOW`, on by default where `VERCEL` is set). A failed send is kept in `/admin/messages` with its error, and the member can ask for the email again from the "Check your email" page. With `EMAIL_TRANSPORT=smtp` the API refuses to start without `SMTP_URL`. Real emails reach real inboxes, so the demo now asks visitors for a real email address even though its banner asks them not to enter real personal details: the founder should decide whether that wording changes.

## When pages show "Something went wrong"

That page means the website could not get data from the API. Open `https://<your deployment>/api/health`:

| You see | Meaning and fix |
|---|---|
| `FUNCTION_INVOCATION_FAILED` or a Vercel error page | The function crashed before it could answer. Check that the deployment includes the module path fix above, then look at the `api` function logs |
| `{"status":"ok", ...}` | The API is fine; look at the `web` function logs |
| `{"status":"unavailable","reason":"..."}` (503) | The API could not start, and the reason names the problem. For example `The mock payment provider cannot run in production` means `DEMO_MODE=true` is missing, and `Invalid configuration: DATABASE_URL: ...` means the database address is missing. The reason names settings, never their values |
| `The database could not be reached ...` | Wrong `DATABASE_URL`, the database is paused, or the migrations have not run (step 2) |
| No banner at the top of the site | `DEMO_MODE=true` is not set for this environment (Production and Preview are set separately in Vercel) |

After changing an environment variable, **redeploy**: Vercel applies variables at the next deployment only.

## Checked and not checked

- **Checked locally:**
  - The API in production mode with `DEMO_MODE=true` and `VERCEL=1`, with no worker and no Redis: it starts, refuses real keys and answers on stripped paths.
  - The banner: on every page, with no accessibility violations.
  - Payments: a member's mock payment completes.
  - API tests: they cover the demo rules and a payment completed by an instance with no memory of it.
- **Not checked (no Vercel account or docs access from the build session):**
  - `vercel dev`.
  - Whether the NestJS preset uses `src/main.ts`.
  - Whether `installCommand` and `buildCommand` run from each service folder, as the `cd ../..` assumes.
  - Request body limits for uploads.

  Check these on the first preview deployment.
