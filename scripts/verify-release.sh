#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.production ]]; then
  echo "Missing .env.production"
  exit 1
fi

set -a
source .env.production
set +a

COMPOSE=(docker compose --env-file .env.production -f docker-compose.prod.yml)

"${COMPOSE[@]}" ps

"${COMPOSE[@]}" exec -T backend \
  python -c "import urllib.request; print(urllib.request.urlopen('http://localhost:8000/api/health', timeout=5).read().decode())"

migration="$(${COMPOSE[@]} exec -T backend alembic current)"
echo "$migration"
if [[ "$migration" != *"20260806_0005 (head)"* ]]; then
  echo "Unexpected migration state."
  exit 1
fi

if command -v curl >/dev/null 2>&1; then
  curl --fail --silent --show-error --max-time 20 "https://${DOMAIN}/api/health"
  echo
fi

echo "Release verification passed."
