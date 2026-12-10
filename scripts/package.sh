#!/usr/bin/env bash
# Builds dist/Knowhow-AdShield-Chrome-vX.Y.Z.zip from the extension/ folder.
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(python3 -c "import json;print(json.load(open('extension/manifest.json'))['version'])")
OUT="dist/Knowhow-AdShield-Chrome-v${V}.zip"
mkdir -p dist
rm -f "$OUT"
(cd extension && zip -qr "../$OUT" . -x '*.DS_Store')
echo "Built $OUT"
