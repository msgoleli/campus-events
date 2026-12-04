#!/bin/sh
set -eu
psql --set=ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --set=campus_password="$CAMPUS_DB_PASSWORD" <<'SQL'
CREATE ROLE campus_events LOGIN PASSWORD :'campus_password';
GRANT ALL PRIVILEGES ON DATABASE campus_events TO campus_events;
SQL
