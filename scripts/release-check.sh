#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

python -m compileall -q backend/app
(
  cd backend
  pytest
)

(
  cd frontend
  npm install
  npm run test:run
  npm run build
)

if command -v docker >/dev/null 2>&1; then
  if [[ ! -f .env.production ]]; then
    cp .env.production.example .env.production.release-check
    ENV_FILE=.env.production.release-check
    trap 'rm -f .env.production.release-check' EXIT
  else
    ENV_FILE=.env.production
  fi
  docker compose --env-file "$ENV_FILE" -f docker-compose.prod.yml config >/dev/null
fi

echo "Local release checks passed."
