# Go-live checklist

SRS 12.2 plus the build prompt's additions (Part 7). Every line needs a name and a date before launch. Status today: **none of these are done**, because the platform has not been deployed and the founder decisions in `DECISIONS-OPEN.md` are still open.

## From SRS 12.2

- [ ] All MVP requirements accepted in writing by the founder.
- [ ] Penetration test findings fixed or formally accepted (no critical or high findings open, NFR-06).
- [ ] Production payment keys live; a test transaction for each method successful and refunded.
- [ ] Daily encrypted backups running and copied off the server, `last-success` monitored, and one real backup restored on staging and timed (`BACKUP-AND-RESTORE.md`, D-31).
- [ ] NCSA registration and hosting decision on file; privacy notice and terms published (drafts are at `/legal/privacy` and `/legal/terms` and need counsel review).
- [ ] Admin guide and member help pages published; admins trained.
- [ ] Data migrated from Phase A tools (`/admin/imports`) and spot-checked.
- [ ] Monitoring and alerting active; on-call contact agreed for the first 30 days.

## Build prompt additions

- [ ] NCSA registration (controller, and processor arrangements) on file, and hosting authorisation if any personal data leaves Rwanda.
- [ ] SMS sender ID approved for MTN and Airtel through a licensed aggregator.
- [ ] WhatsApp Business account verified, display name approved, all templates approved by Meta, opt-in records working.
- [ ] Payment aggregator KYC complete; live test payments by MTN MoMo, Airtel Money and card made and refunded.
- [ ] VAT and EBM position confirmed in writing by the accountant; receipts configured accordingly.
- [ ] Opportunity verification guide and checklist published; at least two trained editors.
- [ ] Incident runbook (`INCIDENT-RUNBOOK.md`) tested in a tabletop exercise.
- [ ] At least 30 verified opportunities, 4 scheduled events, 2 open Circles and 20 library items live on launch day.

## Technical checks (from this build)

- [ ] `NODE_ENV=production`, `COOKIE_SECURE=true`, a fresh `SESSION_SECRET`, a separate `ENCRYPTION_KEY`, `ENABLE_DEV_TOOLS=false` (the API refuses to start otherwise).
- [ ] A copy of `ENCRYPTION_KEY` kept outside the server, and the key rotation in `INCIDENT-RUNBOOK.md` rehearsed on staging.
- [ ] HTTPS on the production domain (the site already sends HSTS and a Content-Security-Policy); `CSP_EXTRA_SOURCES` set to the object storage host, and uploaded images checked on a phone.
- [ ] Decide D-29 (HSTS for subdomains and preload) once every AGI subdomain serves HTTPS.
- [ ] The seed's demo accounts are **not** loaded in production.
- [ ] Usability test with 8 people repeated on staging; onboarding and join pass NFR-10.
- [ ] Manual accessibility audit (keyboard only, TalkBack on Android, 200% zoom) on a sample of public, member and admin screens. The automated axe-core scan of every screen already runs in CI and must stay green.
- [ ] Load test (NFR-03).
- [ ] CI green on the release commit: unit and API tests, type checks, bundle budget, Docker images, end-to-end journeys.
