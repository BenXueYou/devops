#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_DIR="$(cd "$TOOL_DIR/.." && pwd)"

require_zip() {
  if ! command -v zip >/dev/null 2>&1; then
    echo "[ERROR] zip command is required"
    exit 1
  fi
}

require_zip

echo "[INFO] building backend"
cd "$PROJECT_DIR/backend"
npm install
npm run build

echo "[INFO] packing backend"
mkdir -p "$TOOL_DIR/backend/packages"
rm -f "$TOOL_DIR/backend/packages/dist.zip"
zip -qr "$TOOL_DIR/backend/packages/dist.zip" dist
cp package.json "$TOOL_DIR/backend/packages/package.json"
cp package-lock.json "$TOOL_DIR/backend/packages/package-lock.json"

echo "[INFO] building frontend"
cd "$PROJECT_DIR/frontend"
npm install
npm run build

echo "[INFO] packing frontend"
mkdir -p "$TOOL_DIR/frontend/packages"
rm -f "$TOOL_DIR/frontend/packages/dist.zip"
zip -qr "$TOOL_DIR/frontend/packages/dist.zip" dist

echo "[INFO] local packages refreshed under: $TOOL_DIR"

