#!/bin/bash
# Pictures of the game without a browser or a graphics card (README.md).
#   run.sh build <outdir> [entry.ts]          bundle web/src/main.ts (or another page) for Node
#   run.sh scenes <dist> <outdir> [names,]    the fixed views of tools/baseline/scenes.json
#   run.sh cards <dist> [hours]               sun against shade on grey cards (built from tools/checks/lightcards.entry.ts)
#   run.sh act <dist> <scene.mjs> <outdir>    act a scene (act.mjs), pictures as it goes
#   run.sh ev <dist> "<js with K = __kta>"    boot and print
# env: Q quality (high) · SIZE 960x540 · P map corners at once (1) · SCENES another views file · EXTRA more of the query
set -e
# (machine code kept from another kind of processor ends in 'Illegal instruction')
export MESA_SHADER_CACHE_DIR=${MESA_SHADER_CACHE_DIR:-$HOME/.cache/mesa-$(grep -m1 '^flags' /proc/cpuinfo | cksum | cut -d' ' -f1)}; mkdir -p "$MESA_SHADER_CACHE_DIR"
here=$(cd "$(dirname "$0")" && pwd); repo=$(cd "$here/../.." && pwd)
[ -d "$here/node_modules" ] || (cd "$here" && npm install --no-audit --no-fund >&2)
export DISPLAY=${DISPLAY:-:99} PUB=$repo/web/public HTML=$repo/web/index.html SIZE=${SIZE:-960x540} N=${N:-2}
abs() { case $1 in /*) echo "$1";; *) echo "$PWD/$1";; esac; }
# (by the process: a dead one leaves its socket behind)
xup() { pgrep -f "^Xvfb $DISPLAY " >/dev/null || { nohup Xvfb "$DISPLAY" -screen 0 64x64x24 >/dev/null 2>&1 & sleep 1; }; }
query() { echo "tiles=1&tc=$1&fresh&nosave&quality=${Q:-high}&time=13&date=11-05&weather=clear&nowarm$EXTRA"; }
case $1 in
  build) node "$here/build.mjs" "$repo" "${3:-$repo/web/src/main.ts}" "$2" ;;
  cards) xup; DIST=$(abs "$2") QS="quality=${Q:-high}$EXTRA" node "$here/cards.mjs" "${3:-13,17.2}" ;;
  ev) xup; DIST=$(abs "$2") QS=$(query "${TC:-0,0}") node "$here/ev.mjs" "$3" ;;
  act) xup; DIST=$(abs "$2") QS=$(query "${TC:-0,0}") node "$here/act.mjs" "$(abs "$3")" "$(abs "$4")" ;;
  scenes)
    xup; export DIST=$(abs "$2") here; out=$(abs "$3"); mkdir -p "$out"
    python3 -I - "${SCENES:-$repo/tools/baseline/scenes.json}" "$out" "$4" > "$out/groups.txt" <<'P'
import json, sys
views, out, names = sys.argv[1:4]
g = {}
for v in json.load(open(views))['views']:
    if not names or v['name'] in names.split(','):
        g.setdefault(v['tc'], []).append(v)
for k, v in g.items():
    json.dump(v, open(f'{out}/views_{k}.json', 'w'))
    print(k)
P
    export -f query; export Q EXTRA out
    xargs -a "$out/groups.txt" -P "${P:-1}" -I{} bash -c 'QS=$(query "{}") node "$here/game.mjs" "$out/views_{}.json" "$out" > "$out/log_{}.txt" 2>&1 || true'
    grep -h " ms draws\|EXC\|stuck" "$out"/log_*.txt | cut -c1-200 ;;
  *) sed -n 2,9p "$0" ;;
esac
