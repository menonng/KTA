"""Street photographs to look at (Mapillary's official API; never committed, never used as pictures).
  python3 -I mapillary.py list <x> <z> <r> <out.json>          newest first: id, date, heading, 360?, x, z
  python3 -I mapillary.py see <list.json> <x> <z> [n]           those that look towards (x, z), the best n
  python3 -I mapillary.py get <list.json> <folder> <id> …       1024 px pictures
In map metres. In this cloud session the proxy signs the requests; elsewhere set MAPILLARY_TOKEN.
"""
import datetime, json, math, os, sys, urllib.parse, urllib.request
LA, LO = 37.5572933, 126.9254895
K = 111320 * math.cos(math.radians(LA))
def ask(u):
    h = {"User-Agent": "station-reference-fetch/1.0"}
    if os.environ.get("MAPILLARY_TOKEN"): h["Authorization"] = "OAuth " + os.environ["MAPILLARY_TOKEN"]
    return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=60).read()
c, a = sys.argv[1], sys.argv[2:]
day = lambda t: datetime.date.fromtimestamp(t).isoformat()
if c == "list":
    x, z, r = map(float, a[:3]); L = {}; s = 80
    n = max(1, math.ceil(2 * r / s))
    for i in range(n):
        for j in range(n):
            x0, z0 = x - r + i * s, z - r + j * s
            q = urllib.parse.urlencode({"bbox": f"{LO + x0 / K},{LA - (z0 + s) / 111320},{LO + (x0 + s) / K},{LA - z0 / 111320}", "limit": 400,
                "fields": "id,captured_at,compass_angle,computed_compass_angle,computed_geometry,geometry,is_pano,thumb_1024_url"})
            for t in range(3):
                try: D = json.loads(ask("https://graph.mapillary.com/images?" + q)).get("data", []); break
                except Exception as e: D = []; err = e
            else: print("failed", round(x0), round(z0), err, file=sys.stderr)
            for p in D:
                g = (p.get("computed_geometry") or p["geometry"])["coordinates"]
                L[p["id"]] = dict(id=p["id"], t=p["captured_at"] // 1000, yaw=p.get("computed_compass_angle", p.get("compass_angle")) or 0, pano=bool(p.get("is_pano")), x=round((g[0] - LO) * K, 1), z=round(-(g[1] - LA) * 111320, 1), url=p.get("thumb_1024_url"))
    json.dump(list(L.values()), open(a[3], "w")); years = {}
    for p in L.values(): years[day(p["t"])[:4]] = years.get(day(p["t"])[:4], 0) + 1
    print(len(L), years)
elif c == "see":
    x, z = float(a[1]), float(a[2]); out = []
    for p in json.load(open(a[0])):
        dx, dz = x - p["x"], z - p["z"]; d = math.hypot(dx, dz)
        off = 0 if p["pano"] else abs((math.degrees(math.atan2(dx, -dz)) - p["yaw"] + 180) % 360 - 180)
        if 8 < d < 160 and off < 35: out.append((off / 20 + abs(d - 35) / 30 - (p["t"] - 1.4e9) / 1e8, p, d, off))
    for _, p, d, off in sorted(out, key=lambda q: q[0])[: int(a[3]) if len(a) > 3 else 12]: print(p["id"], day(p["t"]), "360" if p["pano"] else "   ", f"{d:.0f} m, {off:.0f} deg off, at {p['x']},{p['z']}")
else:
    os.makedirs(a[1], exist_ok=True); D = {p["id"]: p for p in json.load(open(a[0]))}
    for i in a[2:]:
        f = os.path.join(a[1], i + ".jpg")
        try: open(f, "wb").write(ask(D[i]["url"])); print(f)
        except Exception as e: print(i, e)
