# Incident runbook

For outages, payment problems and personal data breaches. Keep a printed copy with the on-call contact list. Test it in a tabletop exercise before go-live.

## Who

| Role | Person | Contact |
|---|---|---|
| Incident lead (decides, communicates) | `[FOUNDER TO CONFIRM]` | `[FOUNDER TO CONFIRM]` |
| Technical lead (fixes) | `[FOUNDER TO CONFIRM]` | `[FOUNDER TO CONFIRM]` |
| Data protection contact (DPO duties) | `[FOUNDER TO CONFIRM]` | `[FOUNDER TO CONFIRM]` |
| Hosting provider support | `[FOUNDER TO CONFIRM]` | `[FOUNDER TO CONFIRM]` |
| Payment aggregator support | `[FOUNDER TO CONFIRM]` | `[FOUNDER TO CONFIRM]` |

## Severity

| Level | Examples | Response |
|---|---|---|
| 1 Critical | Personal data exposed; payments taken but not recorded; site down | Start now, any hour |
| 2 High | Payments failing for one network; emails not sending; admin locked out | Within 2 hours, working hours |
| 3 Normal | One page broken; a report wrong | Next working day |

## First 30 minutes (any incident)

1. Open an incident note (time, who noticed, what they saw). Write in it as you go.
2. Check `/api/health`, the server, the database and Redis. Check `/admin/system` for failed jobs and `/admin/messages` for failed messages.
3. Contain: if needed, put the site in maintenance at the reverse proxy, or turn off the affected feature in `/admin/settings`.
4. Tell the incident lead. Decide the severity.

## Personal data breach

Law N° 058/2021 (Article 43) requires AGI, as controller, to notify NCSA **within 48 hours of becoming aware** of a personal data breach, and the NCSA guidance asks for a full report within 72 hours (Article 44). Processors (for example the hosting provider) must tell AGI within 48 hours. The exact notification steps and form must be confirmed with counsel `[FOUNDER TO CONFIRM]`.

1. Note the time AGI became aware. The 48 hour clock starts then.
2. Contain: suspend affected accounts (suspending at `/admin/members/[id]` ends all of that person's sessions) and rotate any provider keys that may be exposed. Rotating `SESSION_SECRET` signs everyone out and invalidates file links; do it if the secret itself may have leaked. Before the first rotation, run `pnpm --filter @agi/api secrets:reencrypt` once, so no stored secret still depends on the session secret (secrets from the first build did).
   If `ENCRYPTION_KEY` may have leaked together with the database, the staff authenticator seeds must be treated as known: rotate the key (below) **and** ask every staff member to set up two-factor again.
3. Find out what data, how many people and since when. The audit log (`/admin/audit`) shows staff actions; server logs show requests.
4. Notify NCSA within 48 hours with what is known, then the full report.
5. Tell affected members in plain words when there is a high risk to them: what happened, what data, what AGI is doing and what they should do.
6. Record everything in the incident note and, afterwards, in a short review.

## Rotating the encryption key

`ENCRYPTION_KEY` encrypts secrets stored in the database (staff authenticator seeds). To change it:

1. Generate a new key: `openssl rand -base64 32`.
2. Set `ENCRYPTION_KEY_PREVIOUS` to the old key and `ENCRYPTION_KEY` to the new one, then restart the API and the worker.
3. Run `pnpm --filter @agi/api secrets:reencrypt` (in Docker: `node dist/tools/reencrypt-secrets.js`). It prints how many secrets it moved and never prints a secret. Run it again until it reports 0 re-encrypted and no failures.
4. Remove `ENCRYPTION_KEY_PREVIOUS` and restart. Keep the old key in the off-server store (D-30) for at least 30 days, until no backup made while it was current is left: a restore of such a backup needs it (`BACKUP-AND-RESTORE.md`).

Losing the key without a copy means every staff member must set up two-factor again, so keep a copy outside the server (`[FOUNDER TO CONFIRM]` where).

## Payments

- **Member says "I paid but nothing happened"**: ask the member to open the payment page again (`/pay/[id]`, linked from `/me/membership`). While a payment is pending, that page asks the provider for its status and completes the payment if the provider confirms it. If it is still pending, open it in `/admin/payments` and press **Check with provider** (needs `payments.read`, audited as `payment.provider_check`). A pending payment is completed, failed or expired to match the provider; a closed payment is never changed by the button, but a disagreement is flagged as a mismatch on the reconciliation page. If the provider reports a different amount, nothing is completed: settle it with the aggregator and the member by hand, using the provider's SMS reference.
- **Webhooks failing**: `/admin/payments/[id]` lists every callback with its signature result. The daily reconciliation (`/admin/payments/reconciliation`) catches anything missed.
- **Amount mismatch**: the payment is held, not completed. Check with the aggregator before any manual change. Every manual change needs a reason and is audited.

## Outage

1. Restart the containers (`docker compose restart api worker web` or the provider's equivalent).
2. If the database is the problem, restore from the latest backup to a new instance, then switch over (steps in `BACKUP-AND-RESTORE.md`). Record how much data was lost.
3. Post a short notice on AGI's social channels if the outage lasts more than 1 hour.

## After every severity 1 or 2 incident

Within 5 working days, write a short review: timeline, cause, what worked, what to change. No blame. Add fixes to the backlog.
