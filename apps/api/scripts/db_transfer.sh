#!/usr/bin/env bash
# Moves the whole database from one PostgreSQL container to another through a
# gzipped dump.
#
#   scripts/db_transfer.sh export <container> <database> <file.sql.gz>
#   scripts/db_transfer.sh import <container> <database> <file.sql.gz>
#
# DB_USER is the PostgreSQL role inside the container (default: postgres).
#
# Export only reads. Import needs an existing, empty database: it refuses one
# that has tables, and runs in one transaction, so a failure leaves it empty.
# Import before the API boots on that database for the first time.
#
# Left out of the dump, because they belong to one environment:
#   - authula.jwks: its private keys are encrypted with that API's APP_SECRET.
#     The API makes new ones when it boots.
#   - sessions, refresh tokens and verifications: everybody signs in again.
#   - postgres_fdw: only import_legacy.sql uses it.
#
# The dump holds personal data and password hashes. Delete it after the import.
set -euo pipefail

usage() {
  echo "usage: $0 export|import <container> <database> <file.sql.gz>" >&2
  exit 1
}

[ $# -eq 4 ] || usage
action=$1 container=$2 database=$3 file=$4
user=${DB_USER:-postgres}

export_db() {
  if [ -e "$file" ]; then
    echo "$file already exists" >&2
    exit 1
  fi
  umask 077
  # The final name appears only once the dump is complete.
  docker exec "$container" pg_dump -U "$user" -d "$database" \
    --no-owner --no-privileges \
    --exclude-extension=postgres_fdw \
    --exclude-table-data=authula.jwks \
    --exclude-table-data=authula.sessions \
    --exclude-table-data=authula.refresh_tokens \
    --exclude-table-data=authula.verifications |
    gzip >"$file.partial"
  mv "$file.partial" "$file"
  echo "exported $database to $file ($(du -h "$file" | cut -f1))"
}

import_db() {
  gunzip -t "$file"

  local tables
  tables=$(docker exec "$container" psql -U "$user" -d "$database" -XAtc \
    "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')")
  if [ "$tables" != 0 ]; then
    echo "$database already has $tables tables; import into an empty database" >&2
    exit 1
  fi

  gunzip -c "$file" |
    docker exec -i "$container" psql -U "$user" -d "$database" -Xq -v ON_ERROR_STOP=1 --single-transaction >/dev/null
  docker exec "$container" psql -U "$user" -d "$database" -Xq -c ANALYZE -c \
    "SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM webinars) AS webinars, (SELECT count(*) FROM transactions) AS transactions"
}

case $action in
export) export_db ;;
import) import_db ;;
*) usage ;;
esac
