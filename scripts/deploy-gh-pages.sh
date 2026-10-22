#!/usr/bin/env bash
# Builds the site and publishes dist/ into one sub-directory of the gh-pages branch as a new commit.
# Only PAGES_DIR is replaced; everything else on gh-pages is left untouched.
set -euo pipefail
REMOTE="${GH_PAGES_REMOTE:-github}"
PAGES_DIR="${PAGES_DIR:-canvas}"
case "$PAGES_DIR" in ""|"."|"/"|*..*) echo "Refusing unsafe PAGES_DIR='$PAGES_DIR'"; exit 1 ;; esac
URL="$(git remote get-url "$REMOTE")"
npm run build

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
if git ls-remote --exit-code --heads "$URL" gh-pages >/dev/null 2>&1; then
  git clone -q --depth 1 --branch gh-pages "$URL" "$TMP"
else
  git init -q -b gh-pages "$TMP"
  git -C "$TMP" remote add origin "$URL"
fi

touch "$TMP/.nojekyll"
rm -rf "${TMP:?}/$PAGES_DIR"
mkdir -p "$TMP/$PAGES_DIR"
cp -r dist/. "$TMP/$PAGES_DIR/"
git -C "$TMP" add -A
if git -C "$TMP" diff --cached --quiet; then
  echo "gh-pages:/$PAGES_DIR already up to date."
  exit 0
fi
git -C "$TMP" commit -q -m "Deploy $PAGES_DIR from $(git rev-parse --short HEAD)"
git -C "$TMP" push -q origin gh-pages
echo "Published to gh-pages:/$PAGES_DIR on remote '$REMOTE'."
