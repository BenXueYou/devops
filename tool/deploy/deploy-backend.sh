#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

ZIP_PATH="${1:-$BASE_DIR/backend/packages/dist.zip}"
NO_START="${2:-}"

if [ ! -f "$ZIP_PATH" ]; then
  echo "[ERROR] backend package not found: $ZIP_PATH"
  exit 1
fi

require_command unzip
ensure_base_dirs
check_compose_file

BACKEND_DIR="$BASE_DIR/backend"
RELEASES_DIR="$BACKEND_DIR/releases"
PACKAGES_DIR="$BACKEND_DIR/packages"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
RELEASE_DIR="$RELEASES_DIR/$TIMESTAMP"

echo "[INFO] deploying backend package: $ZIP_PATH"
mkdir -p "$RELEASE_DIR" "$PACKAGES_DIR"
cp "$ZIP_PATH" "$PACKAGES_DIR/"
unzip -q "$ZIP_PATH" -d "$RELEASE_DIR"

if [ ! -f "$RELEASE_DIR/package.json" ]; then
  if [ -f "$PACKAGES_DIR/package.json" ]; then
    cp "$PACKAGES_DIR/package.json" "$RELEASE_DIR/package.json"
  elif [ -f "$BASE_DIR/../backend/package.json" ]; then
    cp "$BASE_DIR/../backend/package.json" "$RELEASE_DIR/package.json"
  else
    echo "[ERROR] backend package.json not found"
    echo "[HINT] put package.json into $PACKAGES_DIR or include it in the backend package"
    exit 1
  fi
fi

if [ ! -f "$RELEASE_DIR/package-lock.json" ]; then
  if [ -f "$PACKAGES_DIR/package-lock.json" ]; then
    cp "$PACKAGES_DIR/package-lock.json" "$RELEASE_DIR/package-lock.json"
  elif [ -f "$BASE_DIR/../backend/package-lock.json" ]; then
    cp "$BASE_DIR/../backend/package-lock.json" "$RELEASE_DIR/package-lock.json"
  else
    echo "[ERROR] backend package-lock.json not found"
    echo "[HINT] put package-lock.json into $PACKAGES_DIR or include it in the backend package"
    exit 1
  fi
fi

if [ ! -f "$RELEASE_DIR/dist/main.js" ]; then
  echo "[ERROR] backend dist/main.js not found after unzip"
  exit 1
fi

rm -rf "$BACKEND_DIR/current"
ln -s "$RELEASE_DIR" "$BACKEND_DIR/current"

if [ "$NO_START" = "--no-start" ]; then
  echo "[INFO] backend release prepared: $RELEASE_DIR"
  exit 0
fi

echo "[INFO] recreating backend container"
compose up -d --force-recreate backend

echo "[INFO] backend deployed: $RELEASE_DIR"

