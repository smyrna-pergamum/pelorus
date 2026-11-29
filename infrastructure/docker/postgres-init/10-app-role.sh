#!/bin/sh
# Runs once when the PostgreSQL volume is initialised. Creates the restricted
# runtime role used by the API (no superuser, no BYPASSRLS). Table grants are
# applied by migration 20261129000003_roles.sql.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_password="$PELORUS_APP_DB_PASSWORD" <<'SQL'
CREATE ROLE pelorus_app LOGIN PASSWORD :'app_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS NOINHERIT;
SQL
