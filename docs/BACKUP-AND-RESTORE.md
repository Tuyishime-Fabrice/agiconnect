# Backup and restore

How AGI Connect meets NFR-05: daily encrypted backups, 30 days kept, point-in-time recovery for 7 days, at most 24 hours of data lost (RPO), service back within 8 hours (RTO), and a restore test every quarter. Backlog story HRD-S06.

## What is backed up

| Data | How | Kept |
|---|---|---|
| PostgreSQL database (all member, payment, event and audit data) | `scripts/backup/backup.sh` once a day: `pg_dump` custom format, encrypted with `age` | 30 days |
| Changes between daily backups | Point-in-time recovery from the hosting provider's managed PostgreSQL, or `pgBackRest` if we run PostgreSQL ourselves (D-31) | 7 days |
| Uploaded files in production (S3-compatible bucket) | Bucket versioning on, with a 30-day rule for old versions, plus replication to a second location if the provider offers it (D-31) | 30 days |
| Uploaded files in a single-server setup (`STORAGE_DRIVER=local`) | The same script, with `BACKUP_FILES_DIR` set | 30 days |
| `ENCRYPTION_KEY` and the backup private key | Not in any backup. Held outside the server by named people (D-30, D-31) | For as long as backups made with them exist |

Redis holds only queues and rate-limit counters. It is not backed up: after a loss, the worker re-creates its scheduled jobs on start.

## Keys

Backups are encrypted to an `age` **public** key, so the server that makes them cannot read them. The matching private key never goes on the server.

1. On a trusted computer, run `age-keygen -o agi-backup-key.txt`. It prints the public key (`age1...`).
2. Put the public key in `BACKUP_AGE_RECIPIENT` on the server.
3. Store `agi-backup-key.txt` in the same place as the `ENCRYPTION_KEY` copy (D-30), with two named holders, then delete it from the computer.

A restored database also needs the **same `ENCRYPTION_KEY`** (or the old one as `ENCRYPTION_KEY_PREVIOUS`), or staff will have to set up two-factor again (ADR 0009). Keep each `ENCRYPTION_KEY` for as long as any backup made while it was current is kept, so at least 30 days after rotating it.

## Daily schedule

Run once a day at a quiet hour, for example 02:15 Kigali time (00:15 UTC), from the server's scheduler (cron or a systemd timer):

```bash
15 0 * * * DATABASE_URL=... BACKUP_DIR=/var/backups/agi BACKUP_AGE_RECIPIENT=age1... /srv/agi/scripts/backup/backup.sh >> /var/log/agi-backup.log 2>&1
```

The script needs `age` and `pg_dump` of the **same major version as the server** (PostgreSQL 16 today); it refuses to run otherwise, because a dump from newer tools can fail to restore into the older server. Pin the client package (for example `postgresql-client-16`) so an upgrade does not change it, or run the script inside the `postgres:16` Docker image with `age` installed, as CI does. It stops with an error on any failure and leaves no half-written file behind. After each successful run it:

- writes `agi-db-<time>.dump.age` (and `agi-files-<time>.tar.gz.age` if `BACKUP_FILES_DIR` is set);
- writes a `.sha256` checksum file;
- deletes its own backups older than 30 days (`BACKUP_KEEP_DAYS`);
- writes the time to `last-success`.

**Copy off the server.** After each run, copy `BACKUP_DIR` to storage in another location (in Rwanda, see D-07 and D-31), for example with `rclone sync`. A backup that only exists on the server it protects is not a backup.

**Monitoring.** Alert the on-call contact if `last-success` is older than 26 hours, or if the off-site copy is older than 26 hours.

## Restore

Use this after data loss or a broken database (`INCIDENT-RUNBOOK.md`, Outage). Never restore over the live database: restore into a new one, check it, then switch.

1. Stop the API and worker, so nothing writes while you decide (`docker compose stop api worker`).
2. Choose the backup: the latest daily one, or a point-in-time restore from the provider if less data would be lost. Record the time of the data you are restoring to.
3. Create a new, empty database, for example `agi_restored`.
4. Get the private key from its holder onto the machine doing the restore, then run:
   ```bash
   scripts/backup/restore.sh /var/backups/agi/agi-db-<time>.dump.age postgresql://agi:...@host:5432/agi_restored ./agi-backup-key.txt
   ```
   It checks the checksum, refuses a database that already has tables, restores, and prints how many migrations are applied.
5. Point `DATABASE_URL` at the new database, run `pnpm db:migrate` (applies any migration newer than the backup; it never deletes data), and start the API and worker.
6. Check: sign in as staff, open a recent member, a recent payment and its receipt, and today's audit log.
7. Delete the private key from the machine. Keep the old database until the restore is confirmed, then remove it.
8. Write down what was lost (everything after the backup time) and tell members whose payments or registrations fall in that gap. Payments in the gap can be recovered from the provider with the reconciliation run.

## Quarterly restore drill

`scripts/backup/drill.sh` does a whole backup and restore and proves it worked. It backs up `DATABASE_URL`, restores it into a new scratch database on the same server, checks that every table has the same number of rows, prints the timings, and then drops only the scratch database. It uses a throwaway key unless `BACKUP_AGE_RECIPIENT` and `DRILL_AGE_IDENTITY` are given. Run it against staging with production-sized data, and every quarter also restore one real off-site backup with the real key by following the steps above.

CI runs the drill on every push against the test database, so a change that breaks backup or restore fails the build.

### Drill record

| Date | Where | Data | Result | Time | By |
|---|---|---|---|---|---|
| 2026-12-15 | Development (PostgreSQL 16) | Seeded demo data: 57 tables, 2,103 rows | All row counts identical; the restore refused a non-empty target, a damaged file and the wrong key | Under 1 second (RTO 8 hours) | Build session |
| Before go-live | Staging | Production-sized copy (synthetic, never real member data) | `[to do]` | `[to do]` | Technical lead |
