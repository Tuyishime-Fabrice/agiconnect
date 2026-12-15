#!/usr/bin/env bash
# Encrypted backup of the AGI Connect database (and local uploads, if any). NFR-05.
#
# Required:
#   DATABASE_URL          postgresql://user:password@host:5432/agi (no ?schema=... suffix)
#   BACKUP_DIR            where encrypted backups are written; copy it off the server (see docs/BACKUP-AND-RESTORE.md)
#   BACKUP_AGE_RECIPIENT  age public key (age1...). The matching private key is kept OFF the server.
# Optional:
#   BACKUP_KEEP_DAYS      default 30 (NFR-05 retention)
#   BACKUP_FILES_DIR      local uploads folder (STORAGE_DRIVER=local only); production uses S3 versioning instead
#
# Needs pg_dump at the server's major version or newer, and age. Exits non-zero on any failure.
set -euo pipefail
umask 077

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_DIR:?BACKUP_DIR is required}"
: "${BACKUP_AGE_RECIPIENT:?BACKUP_AGE_RECIPIENT (age public key) is required}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-30}"
command -v age >/dev/null || { echo "age is not installed" >&2; exit 1; }
# pg_dump and pg_restore must match the server's major version: a dump from newer tools can hold settings an
# older server rejects, so the backup would not restore. Put the matching tools first in PATH
# (for example /usr/lib/postgresql/16/bin).
same_major() { # $1 database URL, $2 tool name
  local server tool
  server=$(psql "$1" -Atc "select current_setting('server_version_num')::int / 10000")
  tool=$("$2" --version | grep -oE '[0-9]+' | head -1)
  [[ "$server" == "$tool" ]] || { echo "$2 is version $tool but the server is $server; use the version $server tools" >&2; exit 1; }
}
same_major "$DATABASE_URL" pg_dump

mkdir -p "$BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
db_out="$BACKUP_DIR/agi-db-$stamp.dump.age"
# A failed run leaves nothing behind that could be mistaken for a backup.
trap 'rm -f "$BACKUP_DIR"/agi-*-"$stamp".*.partial' EXIT
started=$(date +%s)

# Custom format: compressed, and pg_restore can restore it in parallel. Plain text never touches the disk.
pg_dump --dbname="$DATABASE_URL" --format=custom --no-owner --no-privileges \
  | age --encrypt --recipient "$BACKUP_AGE_RECIPIENT" --output "$db_out.partial"
mv "$db_out.partial" "$db_out"

if [[ -n "${BACKUP_FILES_DIR:-}" && -d "$BACKUP_FILES_DIR" ]]; then
  files_out="$BACKUP_DIR/agi-files-$stamp.tar.gz.age"
  tar -C "$BACKUP_FILES_DIR" -czf - . | age --encrypt --recipient "$BACKUP_AGE_RECIPIENT" --output "$files_out.partial"
  mv "$files_out.partial" "$files_out"
fi

( cd "$BACKUP_DIR" && sha256sum agi-*-"$stamp".* > "agi-$stamp.sha256" )

# Retention: delete backups older than KEEP_DAYS days (only files this script writes).
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'agi-db-*.dump.age' -o -name 'agi-files-*.tar.gz.age' -o -name 'agi-*.sha256' \) -mtime +"$KEEP_DAYS" -delete

# Monitoring reads this: alert if it is older than 26 hours (RPO 24 hours).
date -u +%Y-%m-%dT%H:%M:%SZ > "$BACKUP_DIR/last-success"
echo "backup ok: $db_out ($(du -h "$db_out" | cut -f1), $(( $(date +%s) - started ))s)"
