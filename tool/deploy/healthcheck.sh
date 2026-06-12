#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

check_compose_file
load_postgres_env

echo "======================================"
echo " DevOps Studio Healthcheck"
echo "======================================"

echo "[INFO] compose services"
compose ps

echo "[INFO] backend health"
curl -fsS "http://127.0.0.1:${BACKEND_PORT}/api/health"
echo

echo "[INFO] frontend page"
curl -fsSI "http://127.0.0.1:${FRONTEND_PORT}/" | head -n 5

echo "[INFO] frontend api proxy"
curl -fsS "http://127.0.0.1:${FRONTEND_PORT}/api/health"
echo

echo "[INFO] database table count"
docker exec devops-postgres psql -U "${POSTGRES_USER:-devops}" -d "${POSTGRES_DB:-devops_studio}" -Atc \
  "select count(*) from information_schema.tables where table_schema='public';" || true

echo "[INFO] healthcheck completed"
