#!/usr/bin/env python3
"""Build tools/world/extent.json: the parts of the one world that are whole districts (구) rather
than squares around an area centre.

Inputs: Nominatim search results with `polygon_geojson=1` for each 구 (OSM boundary relations,
ODbL), downloaded into their own directory, e.g.
  curl -G -A station-reference-fetch/1.0 --data-urlencode "q=영등포구, 서울특별시" \
       --data-urlencode format=json --data-urlencode polygon_geojson=1 --data-urlencode limit=1 \
       https://nominatim.openstreetmap.org/search -o data-src/boundary/nom_영등포구.json
Usage: python3 -I tools/world/extent.py data-src/boundary tools/world/extent.json

Output: {"buffer": metres, "polys": [{"id", "gu", "ring": [[lat, lon], ...]}]}. A polygon is a
simplified district outline, a district outline clipped to a box (a riverside strip that joins two
districts across the Han), or a plain box (a street corridor joining two districts). kta-datatool
keeps everything inside a polygon (widened by `buffer`) or inside an area square.
"""
import json, math, os, sys

src, out = sys.argv[1], sys.argv[2]
LAT0 = 37.5572933  # world origin (홍대입구역), for metres
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574


def outline(gu):
    d = json.load(open(os.path.join(src, f'nom_{gu}.json'), encoding='utf-8'))[0]['geojson']
    rings = d['coordinates'] if d['type'] == 'Polygon' else max(d['coordinates'], key=lambda p: len(p[0]))
    return [[la, lo] for lo, la in rings[0]]


def simplify(ring, tol_m=25.0):
    """Douglas-Peucker in metres."""
    pts = [((lo - 126.9254895) * KX, (la - LAT0) * KZ) for la, lo in ring]

    def rdp(a, b):
        (x0, y0), (x1, y1) = pts[a], pts[b]
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy) or 1e-9
        best, bi = -1.0, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs((x - x0) * dy - (y - y0) * dx) / L
            if d > best:
                best, bi = d, i
        if best > tol_m:
            return rdp(a, bi)[:-1] + rdp(bi, b)
        return [a, b]

    # A closed ring: split at the vertex farthest from the first one and simplify both halves.
    far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
    keep = rdp(0, far)[:-1] + rdp(far, len(pts) - 1)
    return [[round(ring[i][0], 6), round(ring[i][1], 6)] for i in keep]


def clip(ring, s, w, n, e):
    """Sutherland-Hodgman clip of a lat/lon ring to a box."""
    def cut(poly, inside, meet):
        res = []
        for i in range(len(poly)):
            p, q = poly[i - 1], poly[i]
            if inside(q):
                if not inside(p):
                    res.append(meet(p, q))
                res.append(q)
            elif inside(p):
                res.append(meet(p, q))
        return res

    def at_lat(v):
        return lambda p, q: [v, p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0])]

    def at_lon(v):
        return lambda p, q: [p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]), v]

    r = ring
    r = cut(r, lambda p: p[0] >= s, at_lat(s))
    r = cut(r, lambda p: p[0] <= n, at_lat(n))
    r = cut(r, lambda p: p[1] >= w, at_lon(w))
    r = cut(r, lambda p: p[1] <= e, at_lon(e))
    return [[round(a, 6), round(b, 6)] for a, b in r]


def box(s, w, n, e):
    return [[s, w], [s, e], [n, e], [n, w], [s, w]]


polys = []
for pid, gu in (('yeongdeungpo', '영등포구'), ('yongsan', '용산구'), ('eunpyeong', '은평구')):
    polys.append({'id': pid, 'gu': gu, 'ring': simplify(outline(gu))})
# The Han between 홍대·신촌 and 영등포: 마포구's riverside (강변북로, 망원·합정·상수·당인 한강공원,
# the north half of 양화·서강·마포대교) south of the 홍대·신촌 squares.
polys.append({'id': 'mapo_riverside', 'gu': '마포구', 'ring': clip(simplify(outline('마포구')), 37.515, 126.885, 37.5475, 126.962)})
# Streets between 홍대 and 은평 (성산·북가좌·남가좌, 가좌역 north): a plain box.
polys.append({'id': 'gajwa_link', 'gu': '마포구·서대문구', 'ring': box(37.5660, 126.8985, 37.5815, 126.9215)})
json.dump({'_doc': 'kta-datatool world extent beyond the area squares (tools/world/extent.py). '
                   'Outlines: OpenStreetMap boundary relations via Nominatim, © OpenStreetMap contributors (ODbL).',
           'buffer': 150, 'polys': polys}, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
for p in polys:
    print(p['id'], len(p['ring']), 'points')
