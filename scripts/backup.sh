#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.production ]]; then
  echo "Missing .env.production"
  exit 1
fi

mkdir -p backups
timestamp="$(date -u +%Y-%m-%dT%H-%M-%SZ)"
output="backups/collabcad-${timestamp}.sql.gz"

docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec -T database \
  pg_dump -U collabcad collabcad | gzip > "$output"

find backups -type f -name "collabcad-*.sql.gz" -mtime +7 -delete
echo "Backup written to $output"
