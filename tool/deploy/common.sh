#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_BASE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BASE_DIR="${DEVOPS_BASE_DIR:-$DEFAULT_BASE_DIR}"
COMPOSE_FILE="${DEVOPS_COMPOSE_FILE:-$BASE_DIR/compose/docker-compose.yml}"

BACKEND_PORT="${BACKEND_PORT:-3000}"
FRONTEND_PORT="${FRONTEND_PORT:-7777}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"

compose() {
  docker compose -f "$COMPOSE_FILE" "$@"
}

require_command() {
  local command_name="$1"
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "[ERROR] command not found: $command_name"
    exit 1
  fi
}

ensure_base_dirs() {
  mkdir -p \
    "$BASE_DIR/compose" \
    "$BASE_DIR/config" \
    "$BASE_DIR/backend/current" \
    "$BASE_DIR/backend/packages" \
    "$BASE_DIR/backend/releases" \
    "$BASE_DIR/frontend/current" \
    "$BASE_DIR/frontend/packages" \
    "$BASE_DIR/frontend/releases" \
    "$BASE_DIR/logs/backend" \
    "$BASE_DIR/logs/frontend" \
    "$BASE_DIR/logs/postgres" \
    "$BASE_DIR/workspace" \
    "$BASE_DIR/backups" \
    "$BASE_DIR/postgres" \
    "$BASE_DIR/images"
}

check_compose_file() {
  if [ ! -f "$COMPOSE_FILE" ]; then
    echo "[ERROR] compose file not found: $COMPOSE_FILE"
    exit 1
  fi
}

check_port() {
  local port="$1"
  if command -v ss >/dev/null 2>&1 && ss -lnt | grep -q ":${port} "; then
    echo "[WARN] port ${port} is already in use"
  else
    echo "[OK] port ${port} is available"
  fi
}

load_offline_images() {
  if [ -d "$BASE_DIR/images" ]; then
    find "$BASE_DIR/images" -maxdepth 1 -type f -name "*.tar" -print | while read -r image_tar; do
      echo "[INFO] loading offline image: $image_tar"
      docker load -i "$image_tar"
    done
  fi
}

load_postgres_env() {
  if [ -f "$BASE_DIR/config/postgres.env" ]; then
    set -a
    # shellcheck disable=SC1091
    source "$BASE_DIR/config/postgres.env"
    set +a
  fi
}
