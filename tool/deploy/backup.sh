#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

BACKUP_DIR="$BASE_DIR/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

check_compose_file
load_postgres_env
mkdir -p "$BACKUP_DIR"

echo "[INFO] backing up PostgreSQL"
docker exec devops-postgres pg_dump -U "${POSTGRES_USER:-devops}" "${POSTGRES_DB:-devops_studio}" \
  > "$BACKUP_DIR/db_$TIMESTAMP.sql"

echo "[INFO] backing up config and compose"
tar czf "$BACKUP_DIR/config_$TIMESTAMP.tar.gz" -C "$BASE_DIR" config compose

echo "[INFO] backup completed: $BACKUP_DIR"
