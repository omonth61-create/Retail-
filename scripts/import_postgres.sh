#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="docker-compose.postgres.yml"
echo "Starting Postgres container and importing SQL files (from open-retail-master/database)..."
docker compose -f "$COMPOSE_FILE" up -d

echo "Waiting for Postgres to be ready..."
until docker exec openretail-db pg_isready -U openretail >/dev/null 2>&1; do
  sleep 1
done

echo "Postgres is ready. Imported SQL (if any) into database 'openretaildb' with user 'openretail'."
echo "Connect with: psql -h localhost -p 5432 -U openretail -d openretaildb"
