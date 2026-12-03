#!/usr/bin/env bash
# Source models for build_vehicles.mjs: the Sketchfab uploads listed in vehicles.json,
# mirrored as GLB in the Objaverse dataset (allenai/objaverse on Hugging Face).
# All are CC BY 4.0 (credits: web/public/licenses/vehicles-CREDITS.txt).
# Usage: ./fetch_vehicles.sh <work dir>
#   node build_vehicles.mjs <work dir>/glb ../../../web/public/models/vehicles.glb
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
W=${1:-work}
mkdir -p "$W/glb"
HF=https://huggingface.co/datasets/allenai/objaverse/resolve/main
[ -f "$W/object-paths.json.gz" ] || curl -sfL -o "$W/object-paths.json.gz" "$HF/object-paths.json.gz"
for uid in $(node -e "for (const s of Object.values(require('$here/vehicles.json').sources)) console.log(s.uid)"); do
  out="$W/glb/$uid.glb"
  [ -s "$out" ] && continue
  path=$(zcat "$W/object-paths.json.gz" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s)['$uid']))")
  curl -sfL -o "$out" "$HF/$path"
  echo "$uid $(stat -c %s "$out") bytes"
done
