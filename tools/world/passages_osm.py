"""Ways that pass under buildings, and private ways (parking aisles, driveways) that the register's
footprints stand on, for `kta-datatool --patch-passages`.

  python3 -I tools/world/passages_osm.py <raw_dir> data-src/gis/seoul_buildings.tsv data-src/osm/seoul_passages.json [--fetch]

--fetch downloads two Overpass answers into <raw_dir> (keep it outside the repository): the ways
OSM tags as covered or as building passages, and all residential and service ways. The output
keeps only what the tool needs: (c) OpenStreetMap contributors, ODbL.
"""
import json
import math
import os
import subprocess
import sys

LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574.0
BOX = (LAT0 - 9000 / KZ, LON0 - 5000 / KX, LAT0 + 12000 / KZ, LON0 + 9000 / KX)
API = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
KIND = {"primary": 1, "trunk": 1, "secondary": 2, "tertiary": 3, "residential": 4, "unclassified": 4, "living_street": 4, "service": 5}


def fetch(raw):
    bb = "[out:json][timeout:170][bbox:%.5f,%.5f,%.5f,%.5f];" % BOX
    foot = '[highway!~"footway|path|steps|cycleway|corridor|elevator"]'
    asks = {
        "covered.json": f'{bb}(way[highway][tunnel]{foot};way[highway][covered]{foot};);out tags geom;',
        "ways.json": f'{bb}way[highway~"^(service|residential|unclassified|living_street)$"];out tags geom;',
    }
    for name, q in asks.items():
        out = os.path.join(raw, name)
        subprocess.run(["curl", "-fsS", "--max-time", "200", "-A", "station-reference-fetch/1.0", "-o", out, "--data-urlencode", "data=" + q, API], check=True)


def ways(path):
    for e in json.load(open(path))["elements"]:
        if e.get("type") == "way" and "highway" in e.get("tags", {}) and "geometry" in e:
            yield e["id"], e["tags"], [(g["lat"], g["lon"]) for g in e["geometry"]]


def xz(p):
    return (p[1] - LON0) * KX, -(p[0] - LAT0) * KZ


def inside(p, poly):
    hit = False
    for (ax, az), (bx, bz) in zip(poly, poly[1:] + poly[:1]):
        if (az > p[1]) != (bz > p[1]) and p[0] < (bx - ax) * (p[1] - az) / (bz - az) + ax:
            hit = not hit
    return hit


def main():
    raw, tsv, out = sys.argv[1:4]
    if "--fetch" in sys.argv:
        fetch(raw)
    # Tagged as passing under a building. A plain `tunnel=yes` counts only when nothing puts it
    # below the ground; the tool then keeps those that do run into a footprint.
    tagged = []
    covered = list(ways(os.path.join(raw, "covered.json")))
    # (the other carriageway of a street tagged as covered on one side only)
    names = [(t["name"], xz(p[len(p) // 2])) for _, t, p in covered if "name" in t and t.get("covered") == "yes"]
    building = lambda t: t.get("tunnel") in ("building_passage", "covered") or t.get("covered") in ("yes", "arcade")
    twins = lambda t, near: t.get("tunnel") == "yes" and any(n == t.get("name") and min(math.dist(c, q) for q in near) < 30 for n, c in names)
    # (and a side street that comes out onto one of those under the building: at street level too)
    under = {q for _, t, p in covered if t["highway"] in KIND and (building(t) or twins(t, [xz(q) for q in p])) for q in p}
    for i, t, p in covered:
        k = KIND.get(t["highway"], 0)
        passage = building(t)
        plain = t.get("tunnel") == "yes" and not t.get("layer", "0").startswith("-")
        private = t.get("service") in ("parking_aisle", "driveway")
        near = [xz(q) for q in p]
        twin = twins(t, near) or (t.get("tunnel") == "yes" and (p[0] in under or p[-1] in under))
        if not k or not (passage or plain or twin) or (private and t.get("layer", "0").startswith("-")):
            continue
        ow = t.get("oneway", "") in ("yes", "1", "true", "-1")
        if t.get("oneway") == "-1":
            p = p[::-1]
        tagged.append({"id": i, "k": k, "ow": ow, "name": t.get("name", ""), "p": [[round(c, 7) for c in q] for q in p]})
    # Private ways with a footprint on them.
    C = 50.0
    grid = {}
    for line in open(tsv):
        f = line.rstrip("\n").split("\t")
        if line.startswith("#") or len(f) < 4:
            continue
        poly = [xz(tuple(map(float, q.split(",")))) for q in f[3].split(";") if "," in q]
        xs, zs = [q[0] for q in poly], [q[1] for q in poly]
        for cx in range(int(min(xs) // C), int(max(xs) // C) + 1):
            for cz in range(int(min(zs) // C), int(max(zs) // C) + 1):
                grid.setdefault((cx, cz), []).append(poly)
    private = []
    for i, t, p in ways(os.path.join(raw, "ways.json")):
        if t.get("service") not in ("parking_aisle", "driveway"):
            continue
        q = [xz(c) for c in p]
        hit = False
        for a, b in zip(q, q[1:]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1])))
            for s in range(n + 1):
                m = (a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n)
                hit = hit or any(inside(m, poly) for poly in grid.get((int(m[0] // C), int(m[1] // C)), []))
        if hit:
            private.append({"id": i, "p": [[round(c, 7) for c in q] for q in p]})
    with open(out, "w") as f:
        row = lambda e: json.dumps(e, ensure_ascii=False, separators=(",", ":"))
        f.write('{"attribution":"(c) OpenStreetMap contributors, ODbL","tagged":[\n' + ",\n".join(map(row, tagged)))
        f.write('\n],"private":[\n' + ",\n".join(map(row, private)) + "\n]}\n")
    print(f"{len(tagged)} tagged ways, {len(private)} private ways on footprints")


main()
