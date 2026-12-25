#!/usr/bin/env python3
"""The grounds of the National Assembly: web/public/data/<region>.assembly.json (render/assembly.ts).

    python3 -I tools/world/assembly_geo.py <ways.txt> <site_dump.json> web/public/data/seoul.assembly.json

ways.txt: one OSM object a line, `id {tags} [bounds] n [(x, z), ...]`, in the game's metres;
site_dump.json: the game's roads there. Neither is committed. Needs shapely.

The wall stands on the outline of the grounds in the open map (ODbL), drawn in where the game's own
street or riverside path is wider than the real one, and open where a road or a walk goes through."""
import json, re, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

GROUNDS, FOUNTAIN = 682333229, 875688435
LAWNS = [387213777, 387213778, 387213779, 387213780, 387213781, 387213782, 387213783]
GATES = [(-989.6, 2646.6), (-664.4, 2700.3), (-637.4, 3006.7), (-1204.4, 2813.3), (-753.4, 3072.0), (-812.0, 3119.0)]  # barrier=gate / entrance nodes


def main(ways, site, out):
    P = {}
    for l in open(ways, encoding='utf8'):
        m = re.match(r'(\d+) \{', l)
        if m and int(m[1]) in (GROUNDS, FOUNTAIN, *LAWNS):
            P[int(m[1])] = [tuple(map(float, q)) for q in re.findall(r'\((-?[\d.]+), (-?[\d.]+)\)', l)]
    grounds = Polygon(P[GROUNDS]).buffer(0)
    roads = [(r['k'] & 127, r['w'], LineString([p[:2] for p in r['pts']])) for r in json.load(open(site))['roads'] if len(r['pts']) > 1]
    # (streets and paths that only run along it push the wall in; what goes in through it gets a gate)
    along = lambda k, w, l: k in (2, 7) or l.intersection(grounds).length < 0.4 * l.length and l.intersection(grounds.exterior.buffer(3)).length > 25
    clear = unary_union([l.buffer(w / 2 + (3.6 if k == 2 else 0.9)) for k, w, l in roads if along(k, w, l)])
    body = grounds.difference(clear)
    body = max(getattr(body, 'geoms', [body]), key=lambda g: g.area).buffer(-2, join_style=2).buffer(2, join_style=2).simplify(0.35)
    ring = LineString(body.exterior.coords)
    gates = []
    for k, w, l in roads:
        if along(k, w, l):
            continue
        x = l.intersection(ring)
        for q in getattr(x, 'geoms', [x]):
            if q.is_empty or q.geom_type != 'Point' or any(Point(g[0], g[1]).distance(q) < 6 for g in gates):
                continue
            s = ring.project(q)
            a, b = ring.interpolate(s - 1), ring.interpolate(s + 1)
            d = a.distance(b) or 1
            gates.append([q.x, q.y, (b.x - a.x) / d, (b.y - a.y) / d, w / 2 + 1.9])
    holes = unary_union([Point(g[0], g[1]).buffer(g[4]) for g in gates])
    left = ring.difference(holes)
    r1 = lambda c: [[round(x, 2), round(z, 2)] for x, z in c]
    fence = [r1(g.coords) for g in getattr(left, 'geoms', [left]) if g.length > 1]
    f = Polygon(P[FOUNTAIN])
    doc = {
        '_source': '(c) OpenStreetMap contributors, ODbL 1.0 (tools/world/assembly_geo.py)',
        'hall': [-1000.1, 2808.4, 0.6651],
        'ring': r1(ring.coords),
        'fence': fence,
        'gates': [[round(v, 3) for v in g] for g in gates],
        'fountain': [round(f.centroid.x, 1), round(f.centroid.y, 1), round((f.area / 3.1416) ** 0.5, 1)],
        'lawns': [r1(Polygon(P[i]).simplify(0.1).exterior.coords)[:-1] for i in LAWNS],
        'lions': [[-828.2, 3055.3], [-800.5, 3035.3]],
        'flags': [[-928.6, 2929.7], [-897.8, 2906.1]],
    }
    json.dump(doc, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('wall', round(sum(LineString(q).length for q in fence)), 'm in', len(fence), 'pieces, gates', [[round(v, 1) for v in g] for g in gates])
    for g in GATES:
        print('  gate node', g, 'nearest opening', round(min(Point(g).distance(Point(q[0], q[1])) for q in gates), 1))
    print('  wall on a carriageway:', round(sum(left.intersection(l.buffer(w / 2)).length for k, w, l in roads), 1), 'm')


main(*sys.argv[1:4])
