"""Flat views cut from a 360° street photograph, with the map's walls drawn over them, to measure by.
  python -I pano.py get  <list.json> <folder> <id> …                        full-size pictures (Mapillary; look only)
  python -I pano.py view <list.json> <folder> <id> <map.jsonl> <out.jpg> <x> <z> [fov 80] [pitch 15] [--plain]
      looks from the picture's place towards (x, z). The lines are the walls the map has within 45 m: orange at the
      ground and at the map's height, a tick every 5 m along (from the first corner) and every 3 m up; c marks corners.
      Printed: the camera for hero.sh, to take the same view of the model.
  python -I pano.py fit  <the same arguments> -- <tile#index> <corner> <px> <py> [g] …     (--clear: forget the earlier ones)
      The place is off by metres and the picture turned and tilted. Say which pixel lies on the upright edge at a map
      corner (any height; g: at its foot on the ground). Five or more, spread round the picture and over several views
      (each call adds to the last), give place, heading, tilt and height, kept in <folder>/poses.json and used from then
      on. The residuals are in degrees: under 0.7 is good. The photographer stands where they stood: a move over 6 m is wrong.
  python -I pano.py read <the same arguments> -- <tile#index> <wall> <px> <py> …     pixels -> metres along, up on that wall
Wall k runs from corner k to k + 1 (near.py's order, "tile#index" as it prints).
"""
import json, math, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
W, H = 1200, 900
def ask(u):
    h = {"User-Agent": "station-reference-fetch/1.0"}
    if os.environ.get("MAPILLARY_TOKEN") and "graph." in u: h["Authorization"] = "OAuth " + os.environ["MAPILLARY_TOKEN"]
    return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=90).read()
c, a = sys.argv[1], sys.argv[2:]
plain = "--plain" in a; a = [q for q in a if q != "--plain"]
if c == "get":
    os.makedirs(a[1], exist_ok=True)
    for i in a[2:]:
        f = os.path.join(a[1], i + ".jpg")
        if os.path.exists(f): continue
        try: open(f, "wb").write(ask(json.loads(ask(f"https://graph.mapillary.com/{i}?fields=thumb_original_url"))["thumb_original_url"])); print(f, Image.open(f).size)
        except Exception as e: print(i, e)
    sys.exit()
rest = a[a.index("--") + 1:] if "--" in a else []; a = a[: a.index("--")] if "--" in a else a
P = next(p for p in json.load(open(a[0])) if p["id"].endswith(a[2]))
im = Image.open(os.path.join(a[1], P["id"] + ".jpg")).convert("RGB")
tx, tz = float(a[5]), float(a[6]); q = [float(v) for v in a[7:]]; q += [80, 15][len(q):]; fov, pit = q[:2]
pf = os.path.join(a[1], "poses.json"); poses = json.load(open(pf)) if os.path.exists(pf) else {}
me = poses.get(P["id"], {"pose": [P["x"], P["z"], 1.8, P["yaw"], 0, 0], "obs": []})
def setpose(v):
    global x0, z0, eye, head, tilt
    x0, z0, eye = v[:3]; head, p, r = (math.radians(w) for w in v[3:6])
    cp, sp, cr, sr = math.cos(p), math.sin(p), math.cos(r), math.sin(r)
    tilt = np.array([[cr, sr, 0], [-sr, cr, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])   # level (right, up, ahead) -> picture
setpose(me["pose"])
yaw = math.atan2(tx - x0, -(tz - z0)); f = W / 2 / math.tan(math.radians(fov) / 2); pt = math.radians(pit)
def rays(px, py):
    X = (np.asarray(px, float) - W / 2) / f; Y = -(np.asarray(py, float) - H / 2) / f
    fw = math.cos(pt) - Y * math.sin(pt); up = math.sin(pt) + Y * math.cos(pt)
    return X * math.cos(yaw) + fw * math.sin(yaw), up, X * math.sin(yaw) - fw * math.cos(yaw)   # east, up, south
def inpic(e, u, s):   # world direction -> (right, up, ahead) of the picture's own middle
    r = e * math.cos(head) + s * math.sin(head); g = e * math.sin(head) - s * math.cos(head)
    return [tilt[i][0] * r + tilt[i][1] * u + tilt[i][2] * g for i in range(3)]
def put(x, y, z):
    e, u, s = x - x0, y - eye, z - z0
    r = e * math.cos(yaw) + s * math.sin(yaw); g = e * math.sin(yaw) - s * math.cos(yaw)
    fw = g * math.cos(pt) + u * math.sin(pt); up = -g * math.sin(pt) + u * math.cos(pt)
    return (W / 2 + f * r / fw, H / 2 - f * up / fw) if fw > 0.3 else None
B = {}
for l in open(a[3]):
    if l.startswith('{"t":"b"'):
        b = json.loads(l)
        if min(math.hypot(p[0] - x0, p[1] - z0) for p in b["p"]) < 45: B[f'{b["f"]}#{b["i"]}'] = b
if c == "fit":
    from scipy.optimize import least_squares
    if "--clear" in rest: rest.remove("--clear"); me["obs"] = []
    i = 0
    while i < len(rest):
        b = B[next(k for k in B if k.endswith(rest[i]))]; g = i + 4 < len(rest) and rest[i + 4] == "g"
        d = inpic(*(float(w) for w in rays(float(rest[i + 2]), float(rest[i + 3])))); m = math.sqrt(sum(w * w for w in d))
        me["obs"].append([*b["p"][int(rest[i + 1]) % len(b["p"])], g, *(w / m for w in d), rest[i] + " c" + rest[i + 1]]); i += 5 if g else 4
    def res(v):
        setpose(v); R = []
        for X, Z, g, *d in me["obs"]:
            d = np.array(d[:3], float); lo = np.array(inpic(X - x0, -eye, Z - z0)); hi = np.array(inpic(X - x0, 60 - eye, Z - z0)); n = np.cross(lo, hi); n /= np.linalg.norm(n)
            R.append(math.degrees(math.asin(np.clip(d @ n, -1, 1))) if d @ (lo + hi) > 0 else 40)
            if g: lo /= np.linalg.norm(lo); R.append(math.degrees(math.acos(np.clip(d @ lo, -1, 1))) * (1 if d[1] > lo[1] else -1))
        return np.array(R + [(v[0] - P["x"]) / 4, (v[1] - P["z"]) / 4, (v[2] - 1.8) / 0.25, v[4] / 8, v[5] / 8])
    best = min((least_squares(res, [P["x"], P["z"], 1.8, P["yaw"] + w, 0, 0], loss="soft_l1") for w in (-12, 0, 12)), key=lambda r: r.cost)
    v = [round(float(w), 3) for w in best.x]; me["pose"] = v; poses[P["id"]] = me; json.dump(poses, open(pf, "w")); r = res(best.x)
    print("moved %.1f m, turned %.1f, eye %.2f, tilt %.1f %.1f" % (math.hypot(v[0] - P["x"], v[1] - P["z"]), v[3] - P["yaw"], v[2], v[4], v[5]), "| residuals (deg)", " ".join("%.1f" % w for w in r[:-5]))
    setpose(v); yaw = math.atan2(tx - x0, -(tz - z0))
if c == "read":
    b = B[next(k for k in B if k.endswith(rest[0]))]; k = int(rest[1]); A, C = b["p"][k], b["p"][(k + 1) % len(b["p"])]; L = math.dist(A, C)
    t = ((C[0] - A[0]) / L, (C[1] - A[1]) / L); n = (-t[1], t[0]); v = list(map(float, rest[2:]))
    for i in range(0, len(v), 2):
        e, u, s = (float(w) for w in rays(v[i], v[i + 1])); m = ((A[0] - x0) * n[0] + (A[1] - z0) * n[1]) / (e * n[0] + s * n[1])
        print(f"{v[i]:.0f},{v[i + 1]:.0f}: along {(x0 + e * m - A[0]) * t[0] + (z0 + s * m - A[1]) * t[1]:.2f} of {L:.2f}, up {eye + u * m:.2f}" if m > 0 else "behind")
    sys.exit()
gx, gy = np.meshgrid(np.arange(W), np.arange(H)); e, u, s = rays(gx, gy)
r, v, g = inpic(e, u, s)
lon = (np.arctan2(r, g) + math.pi) % (2 * math.pi); lat = np.arctan2(v, np.hypot(r, g)); I = np.asarray(im)
o = Image.fromarray(I[np.clip(((0.5 - lat / math.pi) * im.height).astype(int), 0, im.height - 1), np.clip((lon / 2 / math.pi * im.width).astype(int), 0, im.width - 1)])
if not plain:
    D = ImageDraw.Draw(o)
    def line(p, q, col, w=1):
        N = 12; r = [put(*(p[j] + (q[j] - p[j]) * i / N for j in range(3))) for i in range(N + 1)]
        for m, n in zip(r, r[1:]):
            if m and n: D.line([m, n], fill=col, width=w)
    for name, b in B.items():
        p = b["p"]; h = b["h"]; area = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))
        for k in range(len(p)):
            A, C = p[k], p[(k + 1) % len(p)]; L = math.dist(A, C)
            out = ((C[1] - A[1]) * (x0 - A[0]) - (C[0] - A[0]) * (z0 - A[1])) * (1 if area > 0 else -1)
            if out <= 0 or L < 0.3: continue   # (faces away)
            line((A[0], 0, A[1]), (C[0], 0, C[1]), (255, 150, 60), 2); line((A[0], h, A[1]), (C[0], h, C[1]), (255, 150, 60), 2); line((A[0], 0, A[1]), (A[0], h, A[1]), (255, 220, 120)); line((C[0], 0, C[1]), (C[0], h, C[1]), (255, 220, 120))
            for s5 in range(5, int(L), 5):
                X, Z = A[0] + (C[0] - A[0]) * s5 / L, A[1] + (C[1] - A[1]) * s5 / L; line((X, 0, Z), (X, 0.7, Z), (120, 230, 200), 2)
            for y in range(3, int(h), 3):
                m = put(A[0], y, A[1])
                if m: D.line([(m[0] - 5, m[1]), (m[0] + 5, m[1])], fill=(120, 230, 200), width=2)
            m = put(A[0], 0.3, A[1])
            if m and L > 1.5 and math.hypot(A[0] - x0, A[1] - z0) < 30: D.text((m[0] + 3, m[1]), f"c{k}", fill=(255, 190, 120))
            m = put((A[0] + C[0]) / 2, 1.2, (A[1] + C[1]) / 2)
            if m and L > 3 and math.hypot(A[0] - x0, A[1] - z0) < 60: D.text(m, f"{b['f'][6:-4]}#{b['i']} w{k}", fill=(255, 240, 90))
o.save(a[4], quality=90)
vf = 2 * math.degrees(math.atan(H / 2 / f))
print(json.dumps({"n": a[2][-6:], "eye": [round(x0, 2), eye, round(z0, 2)], "to": [round(x0 + 20 * math.sin(yaw) * math.cos(pt), 2), round(eye + 20 * math.sin(pt), 2), round(z0 - 20 * math.cos(yaw) * math.cos(pt), 2)], "fov": round(vf, 2), "w": 1200, "h": 900}))
