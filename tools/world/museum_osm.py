"""The national museum by 이촌 station for web/src/render/museum.ts: web/public/data/<region>.museum.json.
usage: python3 -I tools/world/museum_osm.py <map.osm> <web/public/data/seoul.museum.json>
<map.osm>: an extract of the OpenStreetMap API (/api/0.6/map?bbox=126.9777,37.5215,126.9836,37.5263; raw, never committed).

Only what OSM maps is written, in map metres (x east, z south): the building parts, the square, the pond with its
island, walls, flights, paths, single trees. Heights that OSM has not (levels of the court and the terrace, the
steps' rise) are museum.ts's own estimates from photographs. (c) OpenStreetMap contributors, ODbL 1.0."""
import json, math, sys
import xml.etree.ElementTree as ET

PARTS = {'1591100442': 'west', '1591100444': 'low', '1591100443': 'over', '1591100441': 'east', '1591100440': 'back'}
AREAS = {'1591327876': 'square', '382079364': 'island', '1591327878': 'lawn', '382079395': 'cafe'}
root = ET.parse(sys.argv[1]).getroot()
c = math.cos(math.radians(37.5572933))
at = {n.get('id'): [round((float(n.get('lon')) - 126.9254895) * 111320 * c, 2), round(-(float(n.get('lat')) - 37.5572933) * 110574, 2)] for n in root.iter('node')}
tags = lambda e: {t.get('k'): t.get('v') for t in e.iter('tag')}
ways = {w.get('id'): (tags(w), [at[n.get('ref')] for n in w.iter('nd') if n.get('ref') in at]) for w in root.iter('way')}
out = {'v': 1, '_doc': 'The national museum by 이촌 station (tools/world/museum_osm.py, render/museum.ts). Derived from OpenStreetMap, (c) OpenStreetMap contributors, ODbL 1.0.'}
ring = lambda p: p[:-1] if p[0] == p[-1] else p
for ids in (PARTS, AREAS):
    for i, k in ids.items():
        out[k] = ring(ways[i][1])
for r in root.iter('relation'):
    if r.get('id') == '5685380':  # the pond: its outer shore
        segs = [ways[m.get('ref')][1] for m in r.iter('member') if m.get('role') == 'outer' and m.get('ref') in ways]
        line = list(segs.pop(0))
        while segs:
            k = next(i for i, s in enumerate(segs) if s[0] == line[-1] or s[-1] == line[-1])
            s = segs.pop(k)
            line += (s if s[0] == line[-1] else s[::-1])[1:]
        out['pond'] = ring(line)
        inner = [ways[m.get('ref')][1] for m in r.iter('member') if m.get('role') == 'inner' and m.get('ref') in ways]
        if inner:
            out['island'] = ring(inner[0])
BOX = (4600, 3560, 5060, 3900)
near = lambda p: any(BOX[0] < x < BOX[2] and BOX[1] < z < BOX[3] for x, z in p)
out['paths'] = [p for t, p in ways.values() if t.get('highway') in ('footway', 'path') and near(p) and not t.get('tunnel') and t.get('incline') is None and t.get('level') is None]
out['trees'] = [at[n.get('id')] + [1 if 'needle' in tags(n).get('leaf_type', '') else 0] for n in root.iter('node') if tags(n).get('natural') == 'tree' and near([at[n.get('id')]])]
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items() if isinstance(v, list)})
