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

read -r -p "Demo email [demo@collabcad.local]: " DEMO_EMAIL
DEMO_EMAIL="${DEMO_EMAIL:-demo@collabcad.local}"
read -r -s -p "Choose a demo password (at least 12 characters): " DEMO_PASSWORD
echo

if [[ ${#DEMO_PASSWORD} -lt 12 ]]; then
  echo "Password is too short."
  exit 1
fi

DEMO_SHARE_TOKEN="$(openssl rand -base64 36 | tr -d '=+/\n' | cut -c1-48)"

output="$(docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec -T \
  -e DEMO_PASSWORD="$DEMO_PASSWORD" \
  backend \
  python -m app.scripts.seed_demo \
  --email "$DEMO_EMAIL" \
  --share-token "$DEMO_SHARE_TOKEN" \
  --reset)"

printf '%s\n' "$output"
printf 'Live share URL: https://%s/shared/%s\n' "$DOMAIN" "$DEMO_SHARE_TOKEN"
