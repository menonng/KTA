#!/bin/bash
# The checks before a deployment, side by side (about a minute once the examples are built):
#   tools/heroes/check.sh <work folder>
# types and the production build, no lane or station exit blocked by what stands outside the map's outlines,
# every building goes together and keeps to its triangles. Then the bundle for pictures: <work folder>/dist
set -e
repo=$(cd "$(dirname "$0")/../.." && pwd); cd "$repo"; mkdir -p "$1"; W=$(realpath "$1"); T=${CARGO_TARGET_DIR:-$repo/target}; L=web/public/data/tiles
# (a builder that imports a places.ts does not load in the game's worker, though it does in hero.sh: a whole district is gone)
bad=$(grep -rlE "^import \{.*from '(\./|\.\./)+places'" web/src/render/heroes --include=*.ts | grep -v '/places.ts$\|heroes/index.ts$' || true); [ -z "$bad" ] || { echo "builders must not import places.ts:"; echo "$bad"; exit 1; }
cargo build --release -q -p kta-core --example lanecheck --example exitwalk
set +e
(cd web && npx tsc --noEmit > "$W/tsc.txt" 2>&1; echo "types $?"; timeout 500 npm run build > "$W/build.txt" 2>&1; echo "production build $?") &
(node tools/softgl/build.mjs . tools/heroes/outside.entry.ts "$W/ob" > /dev/null 2>&1 && node "$W/ob/page.mjs" > "$W/obs.txt"
 PARKOBS=$W/obs.txt timeout 280 "$T/release/examples/lanecheck" $L seoul > "$W/lane.txt" 2>&1
 PARKOBS=$W/obs.txt timeout 280 "$T/release/examples/exitwalk" $L seoul > "$W/exit.txt" 2>&1
 echo "lanes against tools/heroes/lanecheck.base.txt (only 'park obstacles' may differ):"; diff tools/heroes/lanecheck.base.txt "$W/lane.txt"; tail -1 "$W/exit.txt") &
(node tools/softgl/build.mjs . tools/heroes/count.entry.ts "$W/ct" > /dev/null 2>&1 && node "$W/ct/page.mjs" > "$W/count.txt" 2>&1; tail -1 "$W/count.txt") &
wait; tools/softgl/run.sh build "$W/dist" > "$W/bundle.txt" 2>&1; echo "picture bundle $?"
