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
  up -d --build

docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  ps
