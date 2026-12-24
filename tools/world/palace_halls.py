"""The halls, corridors, courts and ponds of 경복궁 behind its outer wall: web/public/data/<region>.palace.json.

  halls   [cx, cz, ux, uz, a, b, kind, open, white] each: centre, unit vector of the long side, half
          length and half depth of the eaves (the outlines in OpenStreetMap follow the roofs);
          kind 0 corridor or wing (맞배), 1 hall (팔작), 2 gate one walks through, 3 경회루 (raised on
          stone posts), 4 향원정 (six-sided, two storeys), 5 the museum in the south-west; open: the long side that is an open
          colonnade (-1 left of u, 1 right, 0 none, the way the court lies); white: plastered ridges
  walls   the lower walls inside
  ground  [surface, ring]: 0 raked sand, 1 rough court stones (박석), 3 water
  names   [x, z, text] for the map

L- and U-shaped outlines are cut into rectangles along their own right angles, the largest first.
The lawns, woods and trees are the park layer's (<region>.parks.json, tools/world/park_osm.py). Named as
the third argument, that file loses the furniture its rules put in the palace (fences, a playground, exercise
machines, a pergola ..) and the trees that stand in a roof, court or pond: run this again after park_geo.
Left out: 근정전 and the gates (models, tools/asset-pipeline/blender/landmarks.py), the folk museum.

Input: OSM XML files (not committed). Derived from OpenStreetMap, ODbL 1.0.
Usage: python3 -I tools/world/palace_halls.py <folder of .osm files> web/public/data/seoul.palace.json web/public/data/seoul.parks.json
"""
import base64
import glob
import json
import math
import sys
import xml.etree.ElementTree as ET

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574
RELATION = '5501517'
MODELS = {'170199440', '170199428', '279958876', '1583598361', '170199438', '370282502', '279963624', '236942291'}
PALE = '170748507'  # 국립고궁박물관: pale stone walls under the same tiled roofs
MUSEUM = {'170199419', '370282499', '370282501', '370282506', '370282510', '370282511'}
# Corridors with one open side: way -> the middle of the court they stand round.
COURTS = {'279961010': (4538, -2217), '279961012': (4538, -2217), '279961015': (4541, -2322)}
SPECIAL = {'170199469': 3, '842192001': 4}
LAWNS = ('1215911455', '1215911456')


def inside(p, r):
    c = False
    for (ax, az), (bx, bz) in zip(r, r[1:] + r[:1]):
        if (az > p[1]) != (bz > p[1]) and p[0] < (bx - ax) * (p[1] - az) / (bz - az) + ax:
            c = not c
    return c


def area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


def rects(ring, holes=()):
    """Rectangles (cx, cz, ux, uz, half length, half depth) that make up a right-angled outline."""
    s = c = 0.0
    for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
        L, a = math.hypot(bx - ax, bz - az), math.atan2(bz - az, bx - ax)
        s += L * math.sin(4 * a)
        c += L * math.cos(4 * a)
    t = math.atan2(s, c) / 4
    ct, st = math.cos(t), math.sin(t)
    loc = lambda r: [(x * ct + z * st, -x * st + z * ct) for x, z in r]
    R, H = loc(ring), [loc(h) for h in holes]
    all_ = R + [q for h in H for q in h]

    def lines(v):
        out = []
        for q in sorted(v):
            if not out or q - out[-1][0] > 0.9:
                out.append([q, 1])
            else:
                out[-1] = [(out[-1][0] * out[-1][1] + q) / (out[-1][1] + 1), out[-1][1] + 1]
        return [q[0] for q in out]
    X, Z = lines([p[0] for p in all_]), lines([p[1] for p in all_])
    free = [[inside(((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2), R) and not any(inside(((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2), h) for h in H) for j in range(len(Z) - 1)] for i in range(len(X) - 1)]
    out = []
    while True:
        best = None
        for i0 in range(len(X) - 1):
            for j0 in range(len(Z) - 1):
                if not free[i0][j0]:
                    continue
                j1 = len(Z) - 1
                for i in range(i0, len(X) - 1):
                    j = j0
                    while j < j1 and free[i][j]:
                        j += 1
                    j1 = j
                    if j1 == j0:
                        break
                    w, d = X[i + 1] - X[i0], Z[j1] - Z[j0]
                    # (long wings first: a corner belongs to one of them)
                    score = max(w, d) ** 1.5 * min(w, d)
                    if min(w, d) > 1.6 and (best is None or score > best[0]):
                        best = (score, i0, i + 1, j0, j1)
        if not best:
            return out
        _, i0, i1, j0, j1 = best
        for i in range(i0, i1):
            for j in range(j0, j1):
                free[i][j] = False
        cx, cz, w, d = (X[i0] + X[i1]) / 2, (Z[j0] + Z[j1]) / 2, (X[i1] - X[i0]) / 2, (Z[j1] - Z[j0]) / 2
        u = (ct, st) if w >= d else (-st, ct)
        out.append((cx * ct - cz * st, cx * st + cz * ct, *u, max(w, d), min(w, d)))


def wings(e, d=6.5):
    """A block too deep for one roof: four wings, half depth d, round its middle (the museum; an estimate)."""
    cx, cz, ux, uz, a, b = e
    if b < 2 * d:
        return [e]
    at = lambda p, q: (cx + ux * p - uz * q, cz + uz * p + ux * q)
    return [(*at(0, s * (b - d)), ux, uz, a, d) for s in (-1, 1)] + [(*at(s * (a - d), 0), -uz, ux, b - 2 * d, d) for s in (-1, 1)]


def clear_park(path, park, halls, ground):
    """The park layer inside the palace: no furniture, no trees in a roof, court or pond."""
    d = json.load(open(path, encoding='utf-8'))
    roof = lambda p: any(abs((p[0] - h[0]) * h[2] + (p[1] - h[1]) * h[3]) < h[4] + 0.8 and abs((p[1] - h[1]) * h[2] - (p[0] - h[0]) * h[3]) < h[5] + 0.8 for h in halls)
    hard = [g for g in ground if g[0] in (1, 3)]
    items = trees = 0
    for b in d['blocks']:
        x0, z0 = b['b'][0] * d['block'], b['b'][1] * d['block']
        if not any(x0 - 300 < x < x0 + 550 and z0 - 300 < z < z0 + 550 for x, z in park):
            continue
        o, t = b['o'], base64.b64decode(b['t'])
        n = [o[k:k + 6] for k in range(0, len(o), 6) if not inside(o[k + 1:k + 3], park)]
        items += len(o) // 6 - len(n)
        b['o'] = [v for q in n for v in q]
        keep = b''
        for k in range(0, len(t), 5):
            p = x0 + (t[k] | t[k + 1] << 8) / 10, z0 + (t[k + 2] | t[k + 3] << 8) / 10
            if inside(p, park) and (roof(p) or any(inside(p, g[1]) and not any(inside(p, h) for h in g[2]) for g in hard)):
                trees += 1
            else:
                keep += t[k:k + 5]
        b['t'] = base64.b64encode(keep).decode()
    head = json.dumps({**d, 'blocks': []}, ensure_ascii=False, separators=(',', ':'))[:-2]
    with open(path, 'w', encoding='utf-8') as f:
        f.write(head + '\n' + ',\n'.join(json.dumps(b, ensure_ascii=False, separators=(',', ':')) for b in d['blocks']) + '\n]}\n')
    print('park layer:', items, 'items and', trees, 'trees out')


def main():
    folder, path = sys.argv[1:3]
    node, way, rel = {}, {}, {}
    for f in sorted(glob.glob(folder + '/*.osm')):
        text = open(f, encoding='utf-8').read()
        if RELATION not in text:
            continue
        for e in ET.fromstring(text):
            t = {k.get('k'): k.get('v') for k in e.findall('tag')}
            if e.tag == 'node':
                node[e.get('id')] = ((float(e.get('lon')) - ORIGIN[1]) * KX, -(float(e.get('lat')) - ORIGIN[0]) * KZ, t)
            elif e.tag == 'way':
                way[e.get('id')] = ([n.get('ref') for n in e.findall('nd')], t)
            elif e.tag == 'relation':
                rel[e.get('id')] = ([(m.get('ref'), m.get('role')) for m in e.findall('member') if m.get('type') == 'way'], t)

    def pts(w):
        return [node[n][:2] for n in way[w][0] if n in node]

    def ring(w):
        p = pts(w)
        return p[:-1] if len(p) > 1 and p[0] == p[-1] else p

    outer = [w for w, r in rel[RELATION][0] if r == 'outer' and w in way]
    W = [q for w in outer for q in pts(w)]
    c = (sum(p[0] for p in W) / len(W), sum(p[1] for p in W) / len(W))
    park = sorted({p for p in W}, key=lambda p: math.atan2(p[1] - c[1], p[0] - c[0]))
    mid = lambda r: (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r))
    holes, tags = {}, {k: dict(v[1]) for k, v in way.items()}
    for k, (ms, t) in rel.items():
        if k == RELATION or t.get('type') != 'multipolygon':
            continue
        for ref, role in ms:
            if role == 'outer' and ref in tags:
                tags[ref] = {**t, **tags[ref]}
                holes[ref] = [ring(r) for r, o in ms if o == 'inner' and r in way]

    halls, walls, ground, names, hide = [], [], [], [], []
    skipped = 0
    for w in sorted(way):
        t, r = tags[w], ring(w)
        if len(r) < 2 or w in outer or not inside(mid(r), park):
            continue
        r_ = [[round(x, 1), round(z, 1)] for x, z in r]
        if w in MODELS or w in MUSEUM or w in LAWNS:
            continue
        if t.get('building') and t['building'] != 'roof':
            if len(r) < 3 or area(r) < 9:
                continue
            nm = t.get('name', '')
            if w in SPECIAL:
                k = SPECIAL[w]
                e = rects(r)[0] if k == 3 else (*mid(r), 1.0, 0.0, 5.2, 5.2)
                halls.append([*e, k, 0, 1])
            else:
                q = rects(r, holes.get(w, ()))
                A = sum(4 * e[4] * e[5] for e in q)
                gate = t['building'] == 'gatehouse' or (nm.endswith('문') and len(q) <= 2)
                if gate:
                    # (porches and steps drawn with a gate are left out)
                    q = q[:1]
                for e in [k for e in q if e[5] > 3 for k in wings(e)] if w == PALE else q:
                    if 4 * e[4] * e[5] < 9:
                        skipped += 1
                        continue
                    o = 0
                    if w in COURTS:
                        n = (-e[3], e[2])
                        o = 1 if (COURTS[w][0] - e[0]) * n[0] + (COURTS[w][1] - e[1]) * n[1] > 0 else -1
                    big = len(q) == 1 and e[5] > 3.4 and e[4] / e[5] < 3.4 and nm.endswith(('전', '당', '각', '헌', '합', '재'))
                    halls.append([*e, 5 if w == PALE else 2 if gate else 1 if big else 0, o, 1 if big and A > 100 or gate and A > 90 else 0])
            if nm and nm[-1] in '전당각문루정재합':
                names.append([round(mid(r)[0], 1), round(mid(r)[1], 1), nm])
        elif t.get('barrier') == 'wall':
            walls.append([[round(x, 2), round(z, 2)] for x, z in pts(w)])
        elif len(r) >= 3 and way[w][0][0] == way[w][0][-1]:
            k = 3 if t.get('natural') == 'water' else 1 if w in ('446746624', '446746626', '446679158') else 0 if t.get('natural') == 'sand' or t.get('surface') in ('sand', 'compacted') or t.get('highway') == 'pedestrian' else None
            if k is None:
                continue
            ground.append([k, r_, [[[round(x, 1), round(z, 1)] for x, z in h] for h in holes.get(w, ())]])
    halls = [[round(v, 3) for v in h] for h in halls]
    d = {'_source': '(c) OpenStreetMap contributors, ODbL 1.0 (tools/world/palace_halls.py)', 'park': [[round(x, 1), round(z, 1)] for x, z in park], 'halls': halls, 'walls': walls, 'ground': ground, 'names': names}
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(halls), 'roofs', {k: sum(h[6] == k for h in halls) for k in range(6)}, len(walls), 'walls', len(ground), 'grounds', len(names), 'names,', skipped, 'scraps')
    if len(sys.argv) > 3:
        clear_park(sys.argv[3], park, halls, ground)


main()
