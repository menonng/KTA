#!/usr/bin/env python3
"""The plain buildings of an OpenStreetMap extract (ODbL) as lines for crates/kta-core/examples/mapadd.rs:
height levels kind x z x z ...  Left out: what stands on a hand-built one (its walls: an `outlines.ts` WALLS list),
parts, roofs, what is under ground or smaller than 20 m2. Height: OSM's, else 3.3 m a storey, else 2 storeys.
Usage: python3 -I tools/world/mapadd.py <a.osm> <outlines.ts> [x,z ...] > <buildings.txt>
(x,z: points in outlines to leave out besides, what was built by hand over them has no wall in the list)"""
import re, sys, math, xml.etree.ElementTree as ET
LA, LO = 37.5572933, 126.9254895
KX, KZ = 88250.0, 110574.0  # (the heroes' frame; the same within centimetres of the datatool's here)
root = ET.parse(sys.argv[1]).getroot()
N = {n.get('id'): ((float(n.get('lon')) - LO) * KX, (LA - float(n.get('lat'))) * KZ) for n in root.iter('node')}
W = {w.get('id'): w for w in root.iter('way')}
tags = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
ring = lambda w: [N[d.get('ref')] for d in w.findall('nd') if d.get('ref') in N]
src = re.sub(r'//.*', '', open(sys.argv[2], encoding='utf-8').read().split('WALLS', 1)[1])
walls = [[(float(a), float(b)) for a, b in re.findall(r'\[(-?[\d.]+), (-?[\d.]+)\]', l)] for l in src.splitlines() if l.strip().startswith('[')]

skip = [tuple(map(float, a.split(','))) for a in sys.argv[3:]]


def inside(p, q):
    c = False
    for i in range(len(p)):
        (ax, az), (bx, bz) = p[i], p[i - 1]
        if (az > q[1]) != (bz > q[1]) and q[0] < (bx - ax) * (q[1] - az) / (bz - az) + ax:
            c = not c
    return c


def area(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def share(p):
    """How much of p lies on hand-built ones (a 3 m grid)."""
    x0, x1, z0, z1 = min(a for a, _ in p), max(a for a, _ in p), min(b for _, b in p), max(b for _, b in p)
    n = k = 0
    for i in range(int((x1 - x0) / 3) + 1):
        for j in range(int((z1 - z0) / 3) + 1):
            q = (x0 + 1.5 + i * 3, z0 + 1.5 + j * 3)
            if inside(p, q):
                n += 1
                k += any(inside(w, q) for w in walls)
    return k / n if n else 0


out = []
for w in W.values():
    t = tags(w)
    if 'building' in t:
        out.append((t, ring(w)))
for r in root.iter('relation'):
    t = tags(r)
    if 'building' in t:
        parts = [ring(W[m.get('ref')]) for m in r.findall('member') if m.get('role') == 'outer' and m.get('ref') in W]
        for p in parts:
            if len(p) > 3 and p[0] == p[-1]:
                out.append((t, p))
KIND = dict(apartments=5, residential=5, office=6, commercial=6, industrial=7, warehouse=7, house=1, retail=2, hotel=2, school=3, university=3, church=3, public=3, civic=3, hospital=3, government=3, library=3, museum=3, train_station=4, transportation=4)
num = lambda s: float(re.match(r'[\d.]+', s).group()) if s and re.match(r'[\d.]+', s) else 0
kept = 0
for t, p in out:
    if len(p) < 4 or p[0] != p[-1] or t.get('building') in ('roof', 'no', 'construction') or t.get('location') == 'underground' or num(t.get('min_height')) > 3:
        continue
    p = p[:-1]
    a = area(p)
    if abs(a) < 20 or share(p) > 0.25 or any(inside(p, q) for q in skip):
        continue
    lv = num(t.get('building:levels')); h = num(t.get('height')) or (lv * 3.9 if lv > 8 and t['building'] in ('office', 'commercial', 'yes') else lv * 3.3) + 0.6 if lv or t.get('height') else 7.2
    lv = int(lv or max(1, round(h / 3.6)))
    k = KIND.get(t['building'], 6 if h > 25 else 2)
    print(round(h, 1), lv, k, *(f'{x:.2f} {z:.2f}' for x, z in p))
    kept += 1
print(len(out), 'buildings in the extract,', kept, 'kept', file=sys.stderr)
