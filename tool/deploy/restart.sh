#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

SERVICE="${1:-}"

if [ -z "$SERVICE" ]; then
  echo "Usage: $0 backend|frontend|postgres|all"
  exit 1
fi

check_compose_file

case "$SERVICE" in
  backend)
    echo "[INFO] recreating backend container to reload backend.env"
    compose up -d --force-recreate backend
    ;;
  frontend|postgres)
    compose restart "$SERVICE"
    ;;
  all)
    compose up -d --force-recreate
    ;;
  *)
    echo "[ERROR] unknown service: $SERVICE"
    exit 1
    ;;
esac

echo "[INFO] restart completed: $SERVICE"

