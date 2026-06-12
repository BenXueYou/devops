#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

SERVICE="${1:-}"
VERSION="${2:-}"

if [ -z "$SERVICE" ]; then
  echo "Usage: $0 backend|frontend [version]"
  exit 1
fi

if [ "$SERVICE" != "backend" ] && [ "$SERVICE" != "frontend" ]; then
  echo "[ERROR] rollback only supports backend or frontend"
  exit 1
fi

DIR="$BASE_DIR/$SERVICE"
RELEASES="$DIR/releases"
CURRENT="$DIR/current"

if [ ! -d "$RELEASES" ]; then
  echo "[ERROR] releases dir not found: $RELEASES"
  exit 1
fi

if [ -z "$VERSION" ]; then
  mapfile -t VERSIONS < <(find "$RELEASES" -maxdepth 1 -mindepth 1 -type d -printf "%f\n" | sort)
  COUNT="${#VERSIONS[@]}"
  if [ "$COUNT" -lt 2 ]; then
    echo "[ERROR] no previous release to rollback"
    exit 1
  fi
  VERSION="${VERSIONS[$COUNT-2]}"
fi

TARGET="$RELEASES/$VERSION"
if [ ! -d "$TARGET" ]; then
  echo "[ERROR] release not found: $TARGET"
  exit 1
fi

rm -rf "$CURRENT"
ln -s "$TARGET" "$CURRENT"

if [ "$SERVICE" = "backend" ]; then
  compose up -d --force-recreate backend
else
  compose restart frontend
fi

echo "[INFO] rollback completed: $SERVICE -> $VERSION"

