# AGI Connect: guide for agents and developers

AGI Connect is the digital platform of AGI Community (African Growth Insight Ltd., Kigali): a public website, a member portal and an administrator dashboard. Founder and product owner: Thacien HARAGIRIMANA.

## Current status

- Phases 1 to 8 have been worked through in one session. Gates 1 to 3 were **waived by the session user, not approved by the founder** (see `docs/GATES.md`). Open decisions were given provisional defaults in `docs/DECISIONS-OPEN.md`, and the founder must ratify them.
- The MVP code is built: API, worker, web app (public site, member app, admin), tests, Docker images and CI.
- Not done yet: deployment, real payment, SMS and WhatsApp providers (mocks only), usability testing with real people, penetration test, UAT. See `docs/GO-LIVE-CHECKLIST.md` and `docs/SPRINT-SUMMARY.md`.

## Where things are

| Path | Contents |
|---|---|
| `apps/api` | NestJS API (`src/main.ts`) and background worker (`src/worker.ts`); Prisma schema and migrations in `prisma/`; seed in `src/seed/`; API tests in `test/` |
| `apps/web` | Next.js app: public site, member app (`/home`, `/me`), admin (`/admin`). Strings in `src/i18n/en/`; design tokens in `src/design/tokens.json` |
| `packages/shared` | Types, Zod schemas and business rules shared by API and web (`@agi/shared`) |
| `packages/e2e` | Playwright journeys J1 to J10 at 360 px (`@agi/e2e`) |
| `infra/docker` | API and web Dockerfiles; `docker-compose.yml` at the root runs the whole stack |
| `scripts` | Dash check, bundle budget check, backup, restore and restore drill (`scripts/backup/`) |
| `docs/` | Scope (`MVP-SCOPE.md`, `BACKLOG.md`, `ESTIMATE.md`, `CHANGELOG-SCOPE.md`), decisions (`DECISIONS-OPEN.md`, `GATES.md`), `architecture/` (ADRs, ERD, OpenAPI, threat model, environments, retention, costs), `ux/`, `design/`, `INCIDENT-RUNBOOK.md`, `BACKUP-AND-RESTORE.md`, `DEPLOY-VERCEL.md`, `GO-LIVE-CHECKLIST.md`, `SPRINT-SUMMARY.md` |
| `docs/reference/` | Source documents: SRS v2.0, research report, build prompt, logo (verbatim, do not edit) |
| `tools/` | Backlog renderer (`tools/backlog/`), ERD generator (`tools/erd.py`) |

## Commands

Requirements: Node 22, pnpm 10, PostgreSQL 16, Redis 7 (or Docker).

```bash
pnpm install
cp .env.example apps/api/.env          # then edit; never commit .env
pnpm --filter @agi/shared build
pnpm --filter @agi/api build           # runs prisma generate
pnpm db:migrate                        # prisma migrate deploy (non-destructive)
SEED_DEMO=true pnpm db:seed            # reference data, plus demo accounts with SEED_DEMO=true; never demo data in production
```

Run (the API does not load `.env` itself, so export it first):

```bash
cd apps/api && set -a && . ./.env && set +a && node dist/main.js     # API on :4000
cd apps/api && set -a && . ./.env && set +a && node dist/worker.js   # worker
API_INTERNAL_URL=http://localhost:4000 pnpm --filter @agi/web dev    # web on :3000
```

Or the whole stack with mock providers: `docker compose up --build` (web on :3000).

Checks (run before every commit):

```bash
node scripts/check-dashes.mjs          # no em or en dashes
pnpm typecheck
pnpm --filter @agi/shared test
pnpm --filter @agi/api test            # needs TEST_DATABASE_URL (a separate database)
pnpm --filter @agi/web build && node scripts/check-bundle.mjs   # run the bundle check from apps/web
pnpm e2e                               # Playwright; needs the API (ENABLE_DEV_TOOLS=true, seeded) and web running
```

Generated files (do not edit by hand):

```bash
python3 tools/backlog/render.py docs   # docs/BACKLOG.md and docs/ESTIMATE.md
python3 tools/erd.py                   # docs/architecture/ERD.md
pnpm --filter @agi/api openapi         # docs/architecture/openapi.json (after a build)
```

After setting or rotating `ENCRYPTION_KEY` (ADR 0009, steps in `docs/INCIDENT-RUNBOOK.md`):

```bash
pnpm --filter @agi/api secrets:reencrypt   # moves stored secrets to the current key; safe to repeat
```

Backups (NFR-05, steps and key handling in `docs/BACKUP-AND-RESTORE.md`):

```bash
scripts/backup/backup.sh               # needs DATABASE_URL, BACKUP_DIR, BACKUP_AGE_RECIPIENT; age, and pg_dump of the server's major version
scripts/backup/drill.sh                # backup, restore into a scratch database, compare row counts, drop the scratch database
```

Demo sign-ins after seeding (development only): `admin@demo.agi.example`, `editor@demo.agi.example`, `student@demo.agi.example`, `pro@demo.agi.example`, password `demo-password-2026`. Staff two-factor secret `JBSWY3DPEHPK3PXP`. Mock payments: the last digit of the phone number picks the outcome (1 insufficient funds, 2 timeout, 3 wrong PIN, 4 duplicate, anything else succeeds). Messages land in `/api/dev/outbox`.

A public demo (Vercel) runs with `DEMO_MODE=true`: mock providers only, a banner on every page, steps in `docs/DEPLOY-VERCEL.md`.

Database resets (`pnpm --filter @agi/api db:reset`) delete all data: ask before running one.

## Rules that apply to all work

1. The SRS v2.0 is the requirements baseline. The build prompt decides MVP sequencing. SRS quality, security, privacy and performance standards are never weakened silently.
2. Every requirement moved, merged, split or dropped goes into `docs/CHANGELOG-SCOPE.md` with the SRS ID, change, reason and release.
3. Do not invent facts. Unknown prices, fees, legal deadlines, partner names and member numbers are written as `[FOUNDER TO CONFIRM]` and added to `docs/DECISIONS-OPEN.md`.
4. Mobile first, low data, Android first: design and test at 360 px on throttled 3G or 4G. First-load JavaScript stays under 170 KB gzip per route (checked in CI).
5. Writing style: plain, warm, professional English. **No em dashes or en dashes anywhere** (documents, interface copy, code comments, commit messages). Use commas, colons, parentheses or full stops. Files in `docs/reference/` are verbatim sources and are exempt.
6. All interface strings live in locale files (`apps/web/src/i18n/en/`; API messages in `apps/api/src/i18n`). English at launch; French and Kinyarwanda in R2.
7. Never commit secrets. Use the mock payment provider until sandbox keys are supplied. Never call production payment, SMS or WhatsApp endpoints from development. Never use real member data outside production.
8. When something is ambiguous, record the question in `docs/DECISIONS-OPEN.md`, choose the safer reading and mention it in the sprint summary.
9. Staff actions that change member data or money are audited and, where they affect a member, need a reason.
