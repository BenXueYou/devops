#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

ZIP_PATH="${1:-$BASE_DIR/frontend/packages/dist.zip}"
NO_START="${2:-}"

if [ ! -f "$ZIP_PATH" ]; then
  echo "[ERROR] frontend package not found: $ZIP_PATH"
  exit 1
fi

require_command unzip
ensure_base_dirs
check_compose_file

FRONTEND_DIR="$BASE_DIR/frontend"
RELEASES_DIR="$FRONTEND_DIR/releases"
PACKAGES_DIR="$FRONTEND_DIR/packages"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
RELEASE_DIR="$RELEASES_DIR/$TIMESTAMP"

echo "[INFO] deploying frontend package: $ZIP_PATH"
mkdir -p "$RELEASE_DIR" "$PACKAGES_DIR"
cp "$ZIP_PATH" "$PACKAGES_DIR/"
unzip -q "$ZIP_PATH" -d "$RELEASE_DIR"

if [ -d "$RELEASE_DIR/dist" ]; then
  RELEASE_DIR="$RELEASE_DIR/dist"
fi

if [ ! -f "$RELEASE_DIR/index.html" ]; then
  echo "[ERROR] frontend index.html not found after unzip"
  exit 1
fi

rm -rf "$FRONTEND_DIR/current"
ln -s "$RELEASE_DIR" "$FRONTEND_DIR/current"

if [ "$NO_START" = "--no-start" ]; then
  echo "[INFO] frontend release prepared: $RELEASE_DIR"
  exit 0
fi

echo "[INFO] restarting frontend container"
compose restart frontend

echo "[INFO] frontend deployed: $RELEASE_DIR"

