#!/usr/bin/env bash
# Restores an encrypted database backup into an EMPTY database. It never overwrites one that has tables.
#
# Usage: restore.sh <agi-db-....dump.age> <target database URL> <age identity file>
#   The target database must already exist and be empty (create a new one, restore, check, then switch over).
#   The identity file is the private key kept off the server. Delete any copy of it when you are done.
set -euo pipefail

backup="${1:?backup file}"; target="${2:?target database URL}"; identity="${3:?age identity file}"
[[ -f "$backup" && -f "$identity" ]] || { echo "backup or identity file not found" >&2; exit 1; }

sums="$(dirname "$backup")/agi-$(basename "$backup" | sed -E 's/^agi-db-([0-9TZ]+)\..*/\1/').sha256"
if [[ -f "$sums" ]]; then
  ( cd "$(dirname "$backup")" && grep " $(basename "$backup")\$" "$(basename "$sums")" | sha256sum --check --quiet ) \
    || { echo "checksum does not match: the backup is damaged" >&2; exit 1; }
fi

tables=$(psql "$target" -Atc "select count(*) from information_schema.tables where table_schema = 'public'")
if [[ "$tables" != "0" ]]; then
  echo "refusing: the target database already has $tables tables. Restore into a new, empty database." >&2
  exit 1
fi

started=$(date +%s)
age --decrypt --identity "$identity" "$backup" \
  | pg_restore --dbname="$target" --no-owner --no-privileges --exit-on-error
echo "restore ok in $(( $(date +%s) - started ))s"
psql "$target" -Atc "select 'migrations applied: ' || count(*) from _prisma_migrations where finished_at is not null"
