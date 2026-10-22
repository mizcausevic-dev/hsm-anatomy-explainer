#!/usr/bin/env bash
# Builds the site and publishes dist/ as a new commit on the gh-pages branch of the GitHub remote.
set -euo pipefail
REMOTE="${GH_PAGES_REMOTE:-github}"
URL="$(git remote get-url "$REMOTE")"
npm run build
touch dist/.nojekyll

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
if git ls-remote --exit-code --heads "$URL" gh-pages >/dev/null 2>&1; then
  git clone -q --depth 1 --branch gh-pages "$URL" "$TMP"
else
  git init -q -b gh-pages "$TMP"
  git -C "$TMP" remote add origin "$URL"
fi

find "$TMP" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r dist/. "$TMP/"
git -C "$TMP" add -A
if git -C "$TMP" diff --cached --quiet; then
  echo "gh-pages already up to date."
  exit 0
fi
git -C "$TMP" commit -q -m "Deploy $(git rev-parse --short HEAD) $(date -u +%Y-%m-%dT%H:%M:%SZ)"
git -C "$TMP" push -q origin gh-pages
echo "Published to gh-pages on remote '$REMOTE'."
