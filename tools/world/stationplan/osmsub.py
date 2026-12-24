"""Station things of an OSM extract in the game's local metres: python3 -I osmsub.py <file.osm>"""
import sys, math, xml.etree.ElementTree as ET
LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
r = ET.parse(sys.argv[1]).getroot(); N = {}
def tg(e): return {t.get("k"): t.get("v") for t in e.findall("tag")}
for n in r.findall("node"):
    N[n.get("id")] = ((float(n.get("lon")) - LON0) * KX, -(float(n.get("lat")) - LAT0) * KZ)
    t = tg(n)
    if t.get("railway") in ("subway_entrance", "station", "stop") or t.get("highway") == "elevator" or t.get("public_transport") == "station" or "level" in t:
        x, z = N[n.get("id")]; print("n", n.get("id"), f"{x:.1f} {z:.1f}", {k: v for k, v in t.items() if ":" not in k})
for w in r.findall("way"):
    t = tg(w)
    if t.get("railway") in ("subway", "rail", "platform") or t.get("public_transport") == "platform" and "bus" not in t or "level" in t or "indoor" in t or t.get("tunnel") and t.get("highway") or t.get("highway") == "steps" or float(t.get("layer", "0").split(";")[0] or 0) < 0:
        print("w", w.get("id"), {k: v for k, v in t.items() if ":" not in k}, [tuple(round(c, 1) for c in N[q.get("ref")]) for q in w.findall("nd")])
for w in r.findall("relation"):
    t = tg(w)
    if "stop_area" in t.get("public_transport", "") or t.get("railway"): print("r", w.get("id"), t, [(m.get("type"), m.get("ref"), m.get("role")) for m in w.findall("member")])
