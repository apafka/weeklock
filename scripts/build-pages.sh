#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

STASH=""
cleanup() {
  if [ -n "$STASH" ] && [ -d "$STASH/api" ] && [ ! -d app/api ]; then
    mv "$STASH/api" app/api
  fi
  if [ -n "$STASH" ] && [ -d "$STASH" ]; then
    rmdir "$STASH" 2>/dev/null || true
  fi
}
trap cleanup EXIT

if [ -d app/api ]; then
  STASH="$(mktemp -d)"
  mv app/api "$STASH/api"
fi

export GITHUB_PAGES=true
npx next build
