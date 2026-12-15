#!/usr/bin/env bash
# Restores an encrypted database backup into an EMPTY database. It never overwrites one that has tables.
#
# Usage: restore.sh <agi-db-....dump.age> <target database URL> <age identity file>
#   The target database must already exist and be empty (create a new one, restore, check, then switch over).
#   The identity file is the private key kept off the server. Delete any copy of it when you are done.
set -euo pipefail

backup="${1:?backup file}"; target="${2:?target database URL}"; identity="${3:?age identity file}"
[[ -f "$backup" && -f "$identity" ]] || { echo "backup or identity file not found" >&2; exit 1; }
# pg_dump and pg_restore must match the server's major version: a dump from newer tools can hold settings an
# older server rejects, so the backup would not restore. Put the matching tools first in PATH
# (for example /usr/lib/postgresql/16/bin).
same_major() { # $1 database URL, $2 tool name
  local server tool
  server=$(psql "$1" -Atc "select current_setting('server_version_num')::int / 10000")
  tool=$("$2" --version | grep -oE '[0-9]+' | head -1)
  [[ "$server" == "$tool" ]] || { echo "$2 is version $tool but the server is $server; use the version $server tools" >&2; exit 1; }
}
same_major "$target" pg_restore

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
