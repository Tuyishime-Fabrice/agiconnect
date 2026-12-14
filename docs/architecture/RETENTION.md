# Data retention

SRS 10.2 sets how long each kind of data is kept. The daily `retention` job (`apps/api/src/modules/privacy/privacy.module.ts`, run by the worker at 03:00 Kigali time) applies the rules below. Periods that are settings can be changed by a super admin at `/admin/settings`.

| Data | Rule in the code | Matches SRS 10.2? |
|---|---|---|
| Account after a deletion request | Personal data removed (the account is anonymised) after a grace period of 30 days (`privacy.deletionGraceDays`). Payment and receipt records are kept, linked to the anonymised account, for tax law. | Yes |
| Verification documents | File deleted 90 days after the decision | Yes (was 30 days in an earlier build; aligned in this sprint) |
| Sessions | Deleted 30 days after they expire or are revoked | Yes |
| One-time tokens (email links) | Deleted 7 days after they expire | Yes |
| Phone codes | Deleted 1 day after they expire | Yes |
| Message bodies (email, SMS, WhatsApp) | Body cleared after 180 days; the delivery record stays | Yes |
| Analytics events | Deleted after 2 years | Yes |
| Audit log | Deleted after 730 days (`audit.retentionDays`) | Yes |
| Data subject requests | Answer due in 30 days (`privacy.dsrDueDays`) | Yes |
| Event attendance | Kept. The SRS asks for aggregation after 5 years. | **Not yet implemented.** Not needed until 2031; recorded in DECISIONS-OPEN. |
| Payment and receipt records | Kept for the period tax law requires `[FOUNDER TO CONFIRM]` | Waiting on the accountant |

Backups follow the same rules with a delay: a deleted record disappears from backups when the backup that holds it expires (backup retention `[FOUNDER TO CONFIRM]`, see ADR 0003).
