"""Download the displacement (height) maps of the CC0 materials in textures.json from Poly Haven
and pack each array's layers into one grayscale strip for the surface relief (web/src/render/relief.ts).

Usage: python3 -I fetch_heights.py <download_dir> <out_dir>
  <download_dir>: an empty folder for the downloaded PNGs (kept out of the repository)
  <out_dir>: writes walls_h.png and ground_h.png (512 px per layer, layers stacked downwards)

Each map is resized to 512 px (the normal maps' size, so the two line up), high-passed (a 20 px
blur mostly taken off) and stretched so that
its 1st..99th percentile spans 0..1 (white = the face, black = the deepest joint); the shader
gives each material its depth in metres. Materials whose relief is not drawn get a flat layer.
"""
import json, os, subprocess, sys
from io import BytesIO

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
UA = "station-reference-fetch/1.0"
SIZE = 512
# layers drawn with parallax (render/relief.ts, world.ts): the rest stay flat
RELIEF = {
    "red_brick_03", "brick_wall_10", "rectangular_facade_tiles", "granite_tile_03",
    "exterior_wall_cladding", "brick_pavement_02", "interlocking_concrete_pavers", "concrete_pavers_03",
}


def get(url):
    return subprocess.run(["curl", "-sSfL", "-A", UA, url], check=True, capture_output=True).stdout


def height(tid, dl):
    path = os.path.join(dl, f"{tid}_disp.png")
    if not os.path.exists(path):
        files = json.loads(get(f"https://api.polyhaven.com/files/{tid}"))
        src = files["Displacement"]["1k"]["png"]["url"]
        open(path, "wb").write(get(src))
        print("got", tid, src, flush=True)
    im = Image.open(path)
    a = np.asarray(im, dtype=np.float64)
    if a.ndim == 3:
        a = a[..., 0]
    im = Image.fromarray(a.astype(np.float32), mode="F").resize((SIZE, SIZE), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float64)
    # Keep the joints, drop the broad swells: some maps (red_brick_03) carry a bulge across a
    # whole panel, which would read as the wall sinking by patches.
    a = a - 0.85 * gaussian_filter(a, 20, mode="wrap")
    lo, hi = np.percentile(a, 1), np.percentile(a, 99)
    a = np.clip((a - lo) / max(hi - lo, 1e-9), 0, 1)
    return (a * 255 + 0.5).astype(np.uint8)


def main():
    dl, out = sys.argv[1], sys.argv[2]
    os.makedirs(dl, exist_ok=True)
    os.makedirs(out, exist_ok=True)
    spec = json.load(open(os.path.join(HERE, "textures.json")))
    for name, a in spec["arrays"].items():
        layers = []
        for layer in a["layers"]:
            tid = layer["id"]
            layers.append(height(tid, dl) if tid in RELIEF else np.full((SIZE, SIZE), 255, np.uint8))
        strip = np.concatenate(layers, axis=0)
        dst = os.path.join(out, f"{name}_h.png")
        Image.fromarray(strip, mode="L").save(dst, optimize=True)
        print(dst, os.path.getsize(dst) // 1024, "KB", len(layers), "layers", flush=True)


if __name__ == "__main__":
    main()
