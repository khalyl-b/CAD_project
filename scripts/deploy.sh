#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.production ]]; then
  echo "Missing .env.production"
  echo "Copy .env.production.example to .env.production and fill it in."
  exit 1
fi

docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  up -d --build --remove-orphans

for attempt in {1..30}; do
  if docker compose \
    --env-file .env.production \
    -f docker-compose.prod.yml \
    exec -T backend \
    python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health', timeout=3)" \
    >/dev/null 2>&1; then
    break
  fi

  if [[ "$attempt" -eq 30 ]]; then
    echo "Backend did not become healthy in time."
    docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail=150
    exit 1
  fi
  sleep 4
done

docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  ps

echo "Deployment completed."
