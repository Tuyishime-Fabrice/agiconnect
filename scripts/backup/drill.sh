#!/usr/bin/env bash
# Restore drill (NFR-05, quarterly): back up DATABASE_URL, restore it into a new scratch database on the same
# server, check every table has the same number of rows, time it, then drop ONLY the scratch database.
# Uses a throwaway age key unless BACKUP_AGE_RECIPIENT and DRILL_AGE_IDENTITY are given.
# Run it against staging, or a quiet database: rows written during the drill show up as differences.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${DATABASE_URL:?DATABASE_URL is required}"

work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
if [[ -z "${BACKUP_AGE_RECIPIENT:-}" ]]; then
  age-keygen -o "$work/key.txt" 2>/dev/null
  export BACKUP_AGE_RECIPIENT="$(age-keygen -y "$work/key.txt")"
  identity="$work/key.txt"
else
  identity="${DRILL_AGE_IDENTITY:?DRILL_AGE_IDENTITY is required with BACKUP_AGE_RECIPIENT}"
fi

base="${DATABASE_URL%%\?*}"; server="${base%/*}"
scratch="agi_restore_drill_$(date -u +%Y%m%d%H%M%S)"
admin="$server/postgres"; target="$server/$scratch"

counts() { # exact row count per table, one "table count" line each
  psql "$1" -At -F' ' -c "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1" \
    | while read -r t; do echo "$t $(psql "$1" -Atc "select count(*) from \"$t\"")"; done
}

t0=$(date +%s)
BACKUP_DIR="$work/backups" "$here/backup.sh"
t1=$(date +%s)
psql "$admin" -qc "create database \"$scratch\""
trap 'psql "$admin" -qc "drop database if exists \"$scratch\"" || true; rm -rf "$work"' EXIT
"$here/restore.sh" "$(ls "$work"/backups/agi-db-*.dump.age)" "$target" "$identity"
t2=$(date +%s)

counts "$base" > "$work/before"; counts "$target" > "$work/after"
if ! diff -u "$work/before" "$work/after"; then echo "DRILL FAILED: row counts differ" >&2; exit 1; fi

echo "DRILL OK: $(wc -l < "$work/before") tables, $(awk '{s+=$2} END {print s}' "$work/before") rows identical."
echo "Backup $((t1 - t0))s, restore $((t2 - t1))s, total $((t2 - t0))s (RTO is 8 hours)."
