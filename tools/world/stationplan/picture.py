"""Check pictures of a traced station: the plan drawn back over the map, and a top view over the streets."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
COL = [(200, 30, 60), (20, 110, 200), (20, 140, 60), (170, 80, 190), (220, 120, 0), (0, 140, 150), (120, 90, 30), (90, 90, 220), (150, 150, 0)]
def font(n):
    for f in ("/usr/share/fonts/truetype/nanum/NanumGothic.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default(n)


def image(name):
    """The map picture, looked for in the folders of KTA_MAPS (colon separated). The pictures are never committed."""
    for d in os.environ.get("KTA_MAPS", "data-src/station-maps").split(":"):
        if os.path.exists(os.path.join(d, name)): return Image.open(os.path.join(d, name)).convert("RGB")
    sys.exit(f"map {name} not found: set KTA_MAPS")


def back(P, out, path, wide=2400):
    im = image(P.d["img"]); col = {f["id"]: COL[i % len(COL)] for i, f in enumerate(out["floors"])}
    def px(fid, w):
        f = P.fl[fid]; F = P.F[f["frame"]]; q = F.back(F.st(w)); return float(q[0]), float(q[1] + f.get("dv", 0))
    rings = [(f["id"], [px(f["id"], w) for w in r]) for f in out["floors"] for r in [f["outline"], *f["holes"]]]
    rooms = [(r["floor"], [px(r["floor"], w) for w in r["poly"]]) for r in out["rooms"]]
    allp = np.array([p for _, r in rings for p in r]); x0, y0 = allp.min(0) - 260; x1, y1 = allp.max(0) + 220
    x0, y0, x1, y1 = max(0, int(x0)), max(0, int(y0)), min(im.width, int(x1)), min(im.height, int(y1)); k = wide / (x1 - x0)
    im = im.crop((x0, y0, x1, y1)).resize((wide, round((y1 - y0) * k)), Image.LANCZOS); im = Image.blend(im, Image.new("RGB", im.size, "white"), .35)
    d = ImageDraw.Draw(im, "RGBA"); t = lambda p: ((p[0] - x0) * k, (p[1] - y0) * k)
    for fid, r in rings:
        q = [t(p) for p in r]; d.polygon(q, fill=(*col[fid], 26)); d.line(q + q[:1], fill=(*col[fid], 255), width=3); d.text((q[0][0] + 4, q[0][1] + 2), fid, fill=col[fid], font=font(20))
    for fid, r in rooms: q = [t(p) for p in r]; d.line(q + q[:1], fill=(60, 60, 60, 255), width=2)
    for s in out["stairs"]:
        a, b = t(px(s["from"], s["path"][0][:2])), t(px(s["to"], s["path"][-1][:2])); d.line([a, b], fill=(0, 0, 0, 255), width=5); d.ellipse([b[0] - 7, b[1] - 7, b[0] + 7, b[1] + 7], fill=(0, 0, 0))
    for g in out["gates"]: d.line([t(px(g["floor"], g["a"])), t(px(g["floor"], g["b"]))], fill=(230, 0, 180, 255), width=6)
    for l in out["lifts"]:
        for f in l["floors"]:
            if f != "street": q = t(px(f, l["at"])); d.rectangle([q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9], outline=(0, 0, 0), width=3)
    for e in out["exits"]: q = t(px(e["floor"], e["path"][0][:2])); d.ellipse([q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9], outline=(255, 0, 0), width=4); d.text((q[0] + 8, q[1] - 24), e["no"], fill=(255, 0, 0), font=font(24))
    im.save(path)


def top(P, out, path, osm=None, wide=2000):
    A = np.array([p for f in out["floors"] for p in f["outline"]] + [e["path"][-1][:2] for e in out["exits"]]); m = 25
    x0, z0 = A.min(0) - m; x1, z1 = A.max(0) + m; k = wide / (x1 - x0); im = Image.new("RGB", (wide, int((z1 - z0) * k)), (250, 250, 247)); d = ImageDraw.Draw(im, "RGBA")
    t = lambda p: ((p[0] - x0) * k, (p[1] - z0) * k)
    if osm:
        import xml.etree.ElementTree as ET
        LAT, LON = 37.5572933, 126.9254895; KX, KZ = 111320 * math.cos(math.radians(LAT)), 110574
        r = ET.parse(osm).getroot(); N = {n.get("id"): ((float(n.get("lon")) - LON) * KX, -(float(n.get("lat")) - LAT) * KZ) for n in r.findall("node")}
        W = [({q.get("k"): q.get("v") for q in w.findall("tag")}, [N[q.get("ref")] for q in w.findall("nd") if q.get("ref") in N]) for w in r.findall("way")]
        for g, p in W:
            if "highway" in g and len(p) > 1:
                w = {"primary": 24, "trunk": 28, "secondary": 18, "tertiary": 12}.get(g["highway"], 5 if g["highway"] not in ("footway", "steps", "path") else 2)
                d.line([t(q) for q in p], fill=(214, 220, 226, 255), width=max(2, int(w * k)))
        for g, p in W:
            if "building" in g and len(p) > 2: d.polygon([t(q) for q in p], outline=(170, 170, 170, 255), fill=(232, 230, 224, 120))
        for g, p in W:
            if g.get("railway") in ("subway", "rail") and len(p) > 1: d.line([t(q) for q in p], fill=(0, 0, 0, 110), width=2)
    order = sorted(range(len(out["floors"])), key=lambda i: out["floors"][i]["y"])
    for i in order:
        f = out["floors"][i]; c = COL[i % len(COL)]; q = [t(p) for p in f["outline"]]; d.polygon(q, fill=(*c, 46)); d.line(q + q[:1], fill=(*c, 255), width=3)
        for h in f["paid"]:
            if f["role"] != "platform": q2 = [t(p) for p in h]; d.line(q2 + q2[:1], fill=(230, 0, 180, 150), width=2)
        d.text((q[0][0] + 3, q[0][1] + 3), f["id"], fill=c, font=font(20))
    for r in out["rooms"]: d.polygon([t(p) for p in r["poly"]], fill=(110, 110, 110, 70), outline=(70, 70, 70, 255))
    def flight(s, c):
        p = [np.array(t(q[:2])) for q in s["path"]]; hw = s["w"] * k / 2
        for a, b in zip(p, p[1:]):
            v = b - a; L = np.hypot(*v)
            if L < 1: continue
            v /= L; n = np.array([-v[1], v[0]]) * hw; d.polygon([tuple(a + n), tuple(b + n), tuple(b - n), tuple(a - n)], fill=(*c, 90), outline=(*c, 255))
        d.ellipse([p[-1][0] - 5, p[-1][1] - 5, p[-1][0] + 5, p[-1][1] + 5], fill=c)
    for s in out["stairs"]: flight(s, (30, 30, 30))
    for e in out["exits"]: flight(e, (210, 0, 0)); q = t(e["path"][-1][:2]); d.text((q[0] + 8, q[1] - 14), e["no"], fill=(210, 0, 0), font=font(28))
    for g in out["gates"]: d.line([t(g["a"]), t(g["b"])], fill=(230, 0, 180, 255), width=7)
    for l in out["lifts"]: q = t(l["at"]); d.rectangle([q[0] - 1.1 * k, q[1] - 1.1 * k, q[0] + 1.1 * k, q[1] + 1.1 * k], outline=(180, 130, 0), width=4)
    for c in out["columns"]: q = t(c["at"]); h = c["size"] * k / 2; d.ellipse([q[0] - h, q[1] - h, q[0] + h, q[1] + h], fill=(90, 90, 90))
    for c in out.get("moving", []): d.line([t(c["a"]), t(c["b"])], fill=(0, 160, 0, 255), width=int(c["w"] * k))
    d.line([(30, im.height - 30), (30 + 50 * k, im.height - 30)], fill=(0, 0, 0), width=4); d.text((30, im.height - 60), "50 m", fill=(0, 0, 0), font=font(22)); im.save(path)
