#!/usr/bin/env bash
# Renders the article hero and chapter stills with headless Chrome against a running dev server.
# Usage: npm run stills [-- http://127.0.0.1:47231]
set -euo pipefail
BASE="${1:-http://127.0.0.1:47231}"
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser)}"
OUT="article/images"
mkdir -p "$OUT" public

shot() {
  timeout 30 "$CHROME" --headless=new --no-sandbox --user-data-dir="$(mktemp -d)" --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1920,1080 --virtual-time-budget=2500 --screenshot="$2" "$BASE/$1" >/dev/null 2>&1 || true
  echo "wrote $2"
}

shot "?hero=1" "$OUT/hero-Cursor.png"
cp "$OUT/hero-Cursor.png" public/og-Cursor.png
for f in 120 240 460 620 1019; do
  shot "?clean=1&frame=$f" "$OUT/frame-$(printf '%04d' "$f")-Cursor.png"
done
