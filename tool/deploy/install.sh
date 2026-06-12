#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

if [ "$(id -u)" != "0" ]; then
  echo "[ERROR] please run as root"
  exit 1
fi

echo "[INFO] base dir: $BASE_DIR"
echo "[INFO] compose file: $COMPOSE_FILE"

require_command docker
require_command unzip

if ! docker compose version >/dev/null 2>&1; then
  echo "[ERROR] Docker Compose V2 is required"
  exit 1
fi

ensure_base_dirs
check_compose_file

echo "[INFO] checking ports"
check_port "$POSTGRES_PORT"
check_port "$BACKEND_PORT"
check_port "$FRONTEND_PORT"

load_offline_images

if [ -f "$BASE_DIR/backend/packages/dist.zip" ]; then
  "$SCRIPT_DIR/deploy-backend.sh" "$BASE_DIR/backend/packages/dist.zip" --no-start
fi

if [ -f "$BASE_DIR/frontend/packages/dist.zip" ]; then
  "$SCRIPT_DIR/deploy-frontend.sh" "$BASE_DIR/frontend/packages/dist.zip" --no-start
fi

echo "[INFO] starting services"
compose up -d

"$SCRIPT_DIR/healthcheck.sh"

echo "[INFO] install completed"

