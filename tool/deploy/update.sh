#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

TARGET="${1:-all}"

check_compose_file
load_offline_images

case "$TARGET" in
  postgres)
    docker pull postgres:16-alpine || true
    compose up -d postgres
    ;;
  nginx|frontend)
    docker pull docker.1ms.run/nginx:stable || true
    compose up -d frontend
    ;;
  node|backend)
    docker pull node:22-alpine || true
    compose up -d --force-recreate backend
    ;;
  all)
    docker pull postgres:16-alpine || true
    docker pull docker.1ms.run/nginx:stable || true
    docker pull node:22-alpine || true
    compose up -d
    ;;
  *)
    echo "[ERROR] unknown update target: $TARGET"
    echo "Usage: $0 postgres|frontend|backend|all"
    exit 1
    ;;
esac

echo "[INFO] update completed: $TARGET"

