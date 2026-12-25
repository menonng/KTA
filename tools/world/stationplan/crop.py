"""A piece of a map, enlarged, with a pixel grid: crop.py <img> <x0> <y0> <x1> <y1> <out.png> [grid=50] [width=1800]
The numbers on the grid are pixels of the whole picture. Run with python -I."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
f, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
g = int(sys.argv[7]) if len(sys.argv) > 7 else 50
W = int(sys.argv[8]) if len(sys.argv) > 8 else 1800
if not os.path.exists(f): f = next(p for d in os.environ.get("KTA_MAPS", "").split(":") if os.path.exists(p := os.path.join(d, f if "." in f else f + ".jpg")))
im = Image.open(f).convert("RGB").crop((x0, y0, x1, y1)); s = W / (x1 - x0)
im = im.resize((W, round((y1 - y0) * s)), Image.LANCZOS); d = ImageDraw.Draw(im, "RGBA")
ft = ImageFont.load_default(15)
for x in range(-(-x0 // g) * g, x1, g):
    p = (x - x0) * s; d.line([(p, 0), (p, im.height)], fill=(220, 0, 120, 110 if x % (g * 2) == 0 else 55))
    if x % (g * 2) == 0: d.text((p + 2, 1), str(x), fill=(200, 0, 0, 255), font=ft)
for y in range(-(-y0 // g) * g, y1, g):
    p = (y - y0) * s; d.line([(0, p), (im.width, p)], fill=(0, 60, 220, 110 if y % (g * 2) == 0 else 55))
    if y % (g * 2) == 0: d.text((1, p + 1), str(y), fill=(0, 0, 200, 255), font=ft)
im.save(out)
