#!/bin/bash
# Copy the public files of the site into a web root.
#   deploy/publish.sh /path/to/webroot
# Runs the checks first and refuses to publish if they fail.
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${1:?usage: deploy/publish.sh /path/to/webroot}"
[ -d "$DEST" ] || { echo "no such directory: $DEST" >&2; exit 1; }
node tools/check.mjs --quick > /dev/null || { echo "checks failed: not publishing" >&2; exit 1; }
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
cp -r index.html robots.txt assets js lexicon content "$STAGE"/
# swap in place, keeping the web root directory itself
find "$DEST" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
cp -r "$STAGE"/. "$DEST"/
chmod -R a+rX "$DEST"
echo "published to $DEST"
