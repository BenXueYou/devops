#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

check_compose_file

echo "[INFO] recreating backend container to reload backend.env"
compose up -d --force-recreate backend

echo "[INFO] current GitLab OAuth related environment"
docker exec devops-backend sh -c 'env | grep -E "^(GITLAB_BASE_URL|GITLAB_OAUTH_CLIENT_ID|GITLAB_CALLBACK_URL|FRONTEND_GITLAB_CALLBACK_URL)=" || true'

echo "[INFO] backend env reload completed"

