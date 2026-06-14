#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/deokjil-market}"
APP_PORT="${APP_PORT:-3000}"

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose is not available. Please install Docker Compose v2 and retry." >&2
  exit 1
fi

mkdir -p "$APP_DIR"
rsync -a --delete \
  --exclude ".git" \
  --exclude ".next" \
  --exclude "node_modules" \
  --exclude "dist" \
  ./ "$APP_DIR"/

cd "$APP_DIR"

if [ ! -f .env ]; then
  SECRET="$(openssl rand -base64 32)"
  cat > .env <<EOF
ADMIN_SESSION_SECRET="$SECRET"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="change-this-before-public-use"
EOF
  echo "Created .env. Edit $APP_DIR/.env and change ADMIN_PASSWORD before sharing the site."
fi

mkdir -p data
docker compose up -d --build

echo "Deokjil Market is running on port $APP_PORT."
echo "Open: http://YOUR_SERVER_IP:$APP_PORT"
