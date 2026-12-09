"""The Han river's outline inside the map, for the 3D world and the maps.

Writes web/public/data/seoul.river.json (derived from OpenStreetMap, ODbL 1.0; the client shows
the OSM credit):

  water    [[x, z], ...] the river's surface as one ring, clipped to the map's box (so its ends
           are straight cuts along the box, not banks)
  islands  [[[x, z], ...], ...] islands and islets standing in it (밤섬, 선유도, 노들섬, ...)
  box      [x0, z0, x1, z1] the box it was clipped to

Coordinates are the world's metres (x east, z south, origin 홍대입구역), rounded to 0.5 m and
thinned to 3 m.

Input (not committed): the river's multipolygon relation with its ways and nodes, OSM XML from
  https://api.openstreetmap.org/api/0.6/relation/152336/full

Usage: python3 -I tools/world/river.py <full.osm> <out.json> <x0> <z0> <x1> <z1>
"""
import json
import math
import sys
import xml.etree.ElementTree as ET

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def clip(ring, box):
    """Sutherland-Hodgman against the box's four sides."""
    x0, z0, x1, z1 = box
    for axis, lim, keep_less in ((0, x0, False), (0, x1, True), (1, z0, False), (1, z1, True)):
        out = []
        inside = lambda p: p[axis] <= lim if keep_less else p[axis] >= lim
        for i, cur in enumerate(ring):
            prev = ring[i - 1]
            if inside(cur) != inside(prev):
                t = (lim - prev[axis]) / (cur[axis] - prev[axis])
                out.append((prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t))
            if inside(cur):
                out.append(cur)
        ring = out
        if not ring:
            break
    return ring


def thin(ring, step):
    out = [ring[0]]
    for p in ring[1:]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= step:
            out.append(p)
    return out


def area(r):
    return 0.5 * sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))


def main():
    src, dst = sys.argv[1], sys.argv[2]
    box = [float(v) for v in sys.argv[3:7]]
    root = ET.parse(src).getroot()
    node = {n.get('id'): ((float(n.get('lon')) - ORIGIN[1]) * KX, -(float(n.get('lat')) - ORIGIN[0]) * KZ) for n in root.iter('node')}
    way = {w.get('id'): [x.get('ref') for x in w.findall('nd')] for w in root.iter('way')}
    rel = next(r for r in root.iter('relation') if any(t.get('k') == 'natural' and t.get('v') == 'water' for t in r.findall('tag')) or r.get('id') == '152336')
    outer = [way[m.get('ref')] for m in rel.findall('member') if m.get('role') == 'outer' and m.get('ref') in way]
    inner = [way[m.get('ref')] for m in rel.findall('member') if m.get('role') == 'inner' and m.get('ref') in way]

    def rings(parts):
        """Join ways end to end into closed rings."""
        parts = [list(p) for p in parts]
        done = []
        while parts:
            cur = parts.pop(0)
            while cur[0] != cur[-1]:
                for i, p in enumerate(parts):
                    if p[0] == cur[-1]:
                        cur += parts.pop(i)[1:]
                        break
                    if p[-1] == cur[-1]:
                        cur += parts.pop(i)[::-1][1:]
                        break
                else:
                    break
            if cur[0] == cur[-1] and len(cur) > 3:
                done.append([node[i] for i in cur[:-1]])
        return done

    out_rings = rings(outer)
    assert out_rings, 'no closed outer ring'
    water = max((clip(r, box) for r in out_rings), key=lambda r: abs(area(r)) if r else 0)
    isl = []
    for r in rings(inner):
        c = clip(r, box)
        if len(c) >= 3 and abs(area(c)) > 200:
            isl.append(thin(c, 3.0))
    water = thin(water, 3.0)
    rnd = lambda r: [[round(x * 2) / 2, round(z * 2) / 2] for x, z in r]
    doc = {
        '_doc': 'The Han river inside the map (tools/world/river.py). Derived from OpenStreetMap relation 152336, (c) OpenStreetMap contributors, ODbL 1.0.',
        'box': box,
        'water': rnd(water),
        'islands': [rnd(r) for r in isl],
    }
    json.dump(doc, open(dst, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('water', len(water), 'points, area %.2f km2' % (abs(area(water)) / 1e6), '; islands', [(len(r), round(abs(area(r)))) for r in isl])


main()
