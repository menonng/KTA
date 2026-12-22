# Fetch 2048-wide equirect thumbnails for chosen sequence indices and build 4-direction previews
import json, subprocess, sys, math, os
import numpy as np
from PIL import Image, ImageDraw
# see q.py
AUTH = ["-H", "Authorization: OAuth " + os.environ["MAPILLARY_TOKEN"]] if os.environ.get("MAPILLARY_TOKEN") else []
def crop(im, yaw, pitch=0, fov=80, w=640, h=480):
    W, H = im.size; arr = np.asarray(im)
    f = (w / 2) / math.tan(math.radians(fov / 2))
    x, y = np.meshgrid(np.arange(w) - w / 2 + 0.5, np.arange(h) - h / 2 + 0.5)
    z = np.full_like(x, f, dtype=float)
    p = math.radians(pitch)
    y2 = y * math.cos(p) - z * math.sin(p); z2 = y * math.sin(p) + z * math.cos(p)
    lon = np.arctan2(x, z2) + math.radians(yaw); lat = np.arctan2(y2, np.hypot(x, z2))
    u = ((lon / (2 * math.pi) + 0.5) % 1) * W; v = (lat / math.pi + 0.5) * H
    # bilinear sampling
    u0 = np.floor(u).astype(int); v0 = np.floor(v).astype(int); du = (u - u0)[..., None]; dv = (v - v0)[..., None]
    g = lambda vv, uu: arr[np.clip(vv, 0, H - 1), uu % W].astype(float)
    o = (g(v0, u0) * (1 - du) + g(v0, u0 + 1) * du) * (1 - dv) + (g(v0 + 1, u0) * (1 - du) + g(v0 + 1, u0 + 1) * du) * dv
    return Image.fromarray(o.astype(np.uint8))
if __name__ == "__main__":
    meta, seq, outdir, prevdir = sys.argv[1:5]
    idx = [int(v) for v in sys.argv[5].split(",")]
    a = [i for i in json.load(open(meta)) if i["sequence"] == seq]
    a.sort(key=lambda i: i["captured_at"])
    for k in idx:
        i = a[k]
        fn = os.path.join(outdir, "eq_%s.jpg" % i["id"])
        if not os.path.exists(fn):
            r = subprocess.run(["curl", "-s", "-A", "station-reference-fetch/1.0", *AUTH,
                                "https://graph.mapillary.com/%s?fields=thumb_2048_url" % i["id"]], capture_output=True, text=True).stdout
            subprocess.run(["curl", "-s", "-A", "station-reference-fetch/1.0", "-o", fn, json.loads(r)["thumb_2048_url"]])
        im = Image.open(fn).convert("RGB")
        M = Image.new("RGB", (4 * 320, 240))
        for j, yaw in enumerate([0, 90, 180, 270]):
            c = crop(im, yaw, 5).resize((320, 240))
            d = ImageDraw.Draw(c); d.rectangle((0, 0, 150, 14), fill=(0, 0, 0)); d.text((3, 2), "#%d yaw%d" % (k, yaw), fill=(255, 255, 255))
            M.paste(c, (j * 320, 0))
        M.save(os.path.join(prevdir, "p_%02d.jpg" % k), quality=85)
        print(k, i["id"], im.size)
