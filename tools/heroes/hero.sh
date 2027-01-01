#!/bin/bash
# Pictures of hand-built buildings alone among grey neighbours, in under a minute (no browser, no graphics card).
#   tools/heroes/hero.sh <district | id,id…> <views.json> <out folder>
# views.json: [{ "n": name, "eye": [x,y,z], "to": [x,y,z], "fov": 50, "w": 960, "h": 720, "time": 21 }] in map metres,
# the ground at 0. MAP=<map.jsonl> (examples/mapdump) gives the neighbours. Q=high (ultra: only for the last look).
# At most SLOTS (3) of these run at once on this machine; the rest wait their turn.
set -e
# (machine code kept from another kind of processor ends in 'Illegal instruction')
export MESA_SHADER_CACHE_DIR=${MESA_SHADER_CACHE_DIR:-$HOME/.cache/mesa-$(grep -m1 '^flags' /proc/cpuinfo | cksum | cut -d' ' -f1)}; mkdir -p "$MESA_SHADER_CACHE_DIR"
here=$(cd "$(dirname "$0")" && pwd); repo=$(cd "$here/../.." && pwd); soft=$repo/tools/softgl
[ $# = 3 ] || { sed -n 2,7p "$0"; exit 1; }
who=$1; views=$(realpath "$2"); mkdir -p "$3"; out=$(realpath "$3")
[ -e "$soft/node_modules" ] || { [ -n "$SOFTNM" ] && ln -s "$SOFTNM" "$soft/node_modules" || (cd "$soft" && npm install --no-audit --no-fund >&2); }
export DISPLAY=${DISPLAY:-:99} PUB=$repo/web/public HTML=$repo/web/index.html SIZE=960x720
pgrep -f "^Xvfb $DISPLAY " >/dev/null || { nohup Xvfb "$DISPLAY" -screen 0 64x64x24 >/dev/null 2>&1 & sleep 1; }
dist=$(mktemp -d "${TMPDIR:-/tmp}/hero-XXXX"); trap 'rm -r "$dist"' EXIT
node "$soft/build.mjs" "$repo" "$here/heropage.entry.ts" "$dist"
if [ -d "$repo/web/src/render/heroes/districts/$who" ] || [ "$who" = hongdae ]; then pick="of=$who"; else pick="ids=$who"; fi
export DIST=$dist VIEWS=$views QS="quality=${Q:-high}&$pick&date=${DATE:-10-05}&time=${T:-13}"
lock=${LOCKS:-/tmp/kta-hero-locks}; mkdir -p "$lock"
for ((;;)); do
  for i in $(seq 1 "${SLOTS:-3}"); do exec 9>"$lock/$i"; flock -n 9 && break 2; done; sleep 1
done
timeout 240 node "$soft/page.mjs" "$out" '
  const fs = await import("node:fs"); console.log(JSON.stringify(w.T, null, 1)); const V = JSON.parse(fs.readFileSync(process.env.VIEWS));
  if (process.env.MAP) {
    const own = (await w.heroPts?.()) ?? [], c = V.map((v) => v.eye), L = [];
    const inside = (p, x, z) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
    for (const l of fs.readFileSync(process.env.MAP, "utf8").split("\n")) if (l.startsWith("{\"t\":\"b\"")) { const b = JSON.parse(l), q = b.p[0]; if (c.some((e) => Math.hypot(q[0] - e[0], q[1] - e[2]) < 220) && !own.some((o) => inside(b.p, o[0], o[1]))) L.push({ p: b.p, h: b.h }); }
    w.city(L); console.log("neighbours", L.length);
  }
  for (const v of V) { const r = await w.view(v); save(v.n, r.url); console.log(v.n, r.calls, "draws", r.ms, "ms"); }' 2>&1 | grep -v "facade\|KHR_par"
