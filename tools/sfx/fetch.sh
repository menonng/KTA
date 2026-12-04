#!/usr/bin/env bash
# Download the Freesound HQ previews listed in ids.txt into <raw_dir>, keeping only sounds whose
# page states Creative Commons 0. Then: python3 tools/sfx/build.py <raw_dir> web/public/audio
set -euo pipefail
raw=${1:?raw dir}
mkdir -p "$raw"
here=$(dirname "$0")
while read -r id; do
  [ -z "$id" ] && continue
  [ -f "$raw/$id.mp3" ] && continue
  page=$(curl -s -m 20 -L "https://freesound.org/s/$id/")
  if ! grep -q 'creativecommons.org/publicdomain/zero' <<<"$page"; then
    echo "skip $id: not CC0" >&2
    continue
  fi
  mp3=$(grep -o 'https://cdn.freesound.org/previews/[^"]*-hq.mp3' <<<"$page" | head -1)
  curl -s -m 30 -o "$raw/$id.mp3" "$mp3"
  sleep 2 # be gentle with the site
done < "$here/ids.txt"
