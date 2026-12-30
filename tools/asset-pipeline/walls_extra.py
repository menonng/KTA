"""The second set of wall photos: from the CC0 Poly Haven textures the repository already ships for
other uses (web/public/textures/bm, 512 px) to raw layers for encode_walls_extra.mjs.

Low, wide patches of light and dirt in a photo show as a pattern once it repeats over a whole wall,
so the brightness is evened out first (divided by its own wide blur) and the grain kept.
Usage: python3 -I walls_extra.py <repo> <work_dir>
"""
import json, os, sys
import numpy as np
from PIL import Image

# id, metres one repeat covers (WALLS2 in web/src/render/world.ts reads the same order), how much of the patchiness goes
LAYERS = [
    ("brick_wall_001", 1.15, 0.5),             # reclaimed brick (고벽돌)
    ("exterior_wall_cladding_02", 1.7, 0.6),   # mixed red brick slips (치장벽돌)
    ("long_white_tiles", 1.0, 0.9),            # long upright tile (세로 롱타일)
    ("granite_tile", 2.0, 0.9),                # split-face dark stone (청석, 현무암)
    ("granite_wall", 2.0, 0.7),                # rough stone courses (파벽석)
    ("stone_block_wall", 1.7, 0.8),            # dressed blocks
    ("corrugated_iron_02", 2.0, 0.9),          # ribbed steel sheet (골강판)
    ("concrete_wall_006", 2.6, 0.55),          # old board-marked concrete
]

def blur(a, s):
    f = np.fft.fft2(a)
    y = np.fft.fftfreq(a.shape[0])[:, None]; x = np.fft.fftfreq(a.shape[1])[None]
    return np.real(np.fft.ifft2(f * np.exp(-2 * (np.pi * s) ** 2 * (x * x + y * y))))

repo, work = sys.argv[1:3]
os.makedirs(work, exist_ok=True)
man = {"layers": [l[0] for l in LAYERS], "size": 512}
for name, _, k in LAYERS:
    d = os.path.join(repo, "web/public/textures/bm", name)
    a = (np.asarray(Image.open(d + "_d.webp").convert("RGB").resize((512, 512))) / 255.0) ** 2.2
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    wide = np.maximum(blur(lum, 70), 1e-3)
    a = np.clip(a * ((lum.mean() / wide) ** k)[..., None], 0, 1) ** (1 / 2.2)
    n = np.asarray(Image.open(d + "_n.webp").convert("RGB").resize((512, 512)))
    for kind, im in (("diff", (a * 255 + 0.5).astype(np.uint8)), ("nor", n)):
        rgba = np.dstack([im, np.full((512, 512), 255, np.uint8)])
        open(os.path.join(work, f"{name}_{kind}.rgba"), "wb").write(rgba.tobytes())
    print(name, "patchiness", round(float(wide.std() / wide.mean()), 3))
json.dump(man, open(os.path.join(work, "manifest.json"), "w"))
