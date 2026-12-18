"""High-resolution set of the CC0 wall and ground textures (Poly Haven) for the 높음·최상 tiers.

The low tiers keep textures/{walls,ground}_{albedo,normal}.ktx2 from fetch_textures.py (1K albedo,
512 px normals). This script makes the sources of the per-layer HD files that the game swaps in
after the first frames (web/src/render/textures.ts `upgradeTextures`):

  albedo: 2048 px from the 2k diffuse, with the material's ambient occlusion map multiplied in
          (AO_MIX of it: mortar joints and tile gaps darken, which the flat diffuse lacks);
  normal: 1024 px from the 2k OpenGL normal map.

Usage: python3 -I fetch_textures_hd.py <download_dir> <work_dir>
  <download_dir>: a new empty folder for the downloaded JPGs (kept out of the repository)
  <work_dir>:     writes <id>_{diff,nor}.rgba and manifest.json for encode_textures_hd.mjs
"""
import json, os, subprocess, sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
UA = "station-reference-fetch/1.0"
SIZES = {"diff": 2048, "nor": 1024}
AO_MIX = 0.6


def get(url):
    return subprocess.run(["curl", "-sSfL", "-A", UA, url], check=True, capture_output=True).stdout


def fetch(tid, key, dl, files):
    path = os.path.join(dl, f"{tid}_{key}_2k.jpg")
    if not os.path.exists(path):
        src = files[key]["2k"]["jpg"]["url"]
        open(path, "wb").write(get(src))
        print("got", src, flush=True)
    return path


def main():
    dl, work = sys.argv[1], sys.argv[2]
    os.makedirs(dl, exist_ok=True)
    os.makedirs(work, exist_ok=True)
    spec = json.load(open(os.path.join(HERE, "textures.json")))
    manifest = {}
    for a in spec["arrays"].values():
        for layer in a["layers"]:
            tid = layer["id"]
            meta = os.path.join(dl, f"{tid}.json")
            if not os.path.exists(meta):
                open(meta, "wb").write(get(f"https://api.polyhaven.com/files/{tid}"))
            files = json.load(open(meta))
            s = SIZES["diff"]
            diff = Image.open(fetch(tid, "Diffuse", dl, files)).convert("RGB")
            if diff.size != (s, s):
                diff = diff.resize((s, s), Image.LANCZOS)
            rgb = np.asarray(diff, dtype=np.float64) / 255.0
            if "AO" in files:
                ao = Image.open(fetch(tid, "AO", dl, files)).convert("L")
                if ao.size != (s, s):
                    ao = ao.resize((s, s), Image.LANCZOS)
                ao = np.asarray(ao, dtype=np.float64) / 255.0
                # AO is linear: multiply in linear light, then back to sRGB-ish gamma 2.2.
                lin = rgb ** 2.2 * (1.0 - AO_MIX + AO_MIX * ao)[..., None]
                rgb = lin ** (1 / 2.2)
            out = np.empty((s, s, 4), dtype=np.uint8)
            out[..., :3] = np.clip(rgb * 255 + 0.5, 0, 255).astype(np.uint8)
            out[..., 3] = 255
            open(os.path.join(work, f"{tid}_diff.rgba"), "wb").write(out.tobytes())
            manifest[f"{tid}_diff"] = {"w": s, "h": s, "src": files["Diffuse"]["2k"]["jpg"]["url"], "ao": "AO" in files}
            s = SIZES["nor"]
            nor = Image.open(fetch(tid, "nor_gl", dl, files)).convert("RGBA")
            if nor.size != (s, s):
                nor = nor.resize((s, s), Image.LANCZOS)
            open(os.path.join(work, f"{tid}_nor.rgba"), "wb").write(nor.tobytes())
            manifest[f"{tid}_nor"] = {"w": s, "h": s, "src": files["nor_gl"]["2k"]["jpg"]["url"]}
            print("ok", tid, flush=True)
    json.dump(manifest, open(os.path.join(work, "manifest.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
