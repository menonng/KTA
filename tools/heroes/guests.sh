#!/bin/bash
# Bakes the people inside the hand-built buildings: web/src/render/heroes/guests.bin (guests.entry.ts). About a minute.
set -e
here=$(cd "$(dirname "$0")" && pwd); repo=$(cd "$here/../.." && pwd); soft=$repo/tools/softgl
export DISPLAY=${DISPLAY:-:99} PUB=$repo/web/public HTML=$repo/web/index.html SIZE=64x64 QS="quality=high"
pgrep -f "^Xvfb $DISPLAY " >/dev/null || { nohup Xvfb "$DISPLAY" -screen 0 64x64x24 >/dev/null 2>&1 & sleep 1; }
dist=$(mktemp -d "${TMPDIR:-/tmp}/guests-XXXX"); trap 'rm -r "$dist"' EXIT
node "$soft/build.mjs" "$repo" "$here/guests.entry.ts" "$dist"
OUTBIN=$repo/web/src/render/heroes/guests.bin DIST=$dist timeout 200 node "$soft/page.mjs" "$dist/o" '(await import("node:fs")).writeFileSync(process.env.OUTBIN, w.out); console.log("bytes", w.out.length);'
