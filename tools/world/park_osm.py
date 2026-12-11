"""Parks and green areas from OpenStreetMap, for crates/kta-core/examples/park_geo.rs.

Reads Overpass answers (raw JSON, never committed; see docs/implementation-plan.md (48)):
  green.json     leisure=park|garden|playground|pitch|fitness_station, landuse=grass|forest|
                 cemetery|..., natural=wood|scrub|... (ways and relations, `out geom`)
  schools.json   amenity=school|university|college|kindergarten, landuse=military (`out geom`)
  inside_*.json  footways, benches, toilets, drinking water, shelters, fitness stations,
                 playground points and trees over the box (`out geom`)
and the game's own data (web/public/data/<region>.{places,downtown}.json, riversdf.png) for the
places other layers draw already. Writes one plain text file in game metres (x east, z south of
the map origin, the projection of tools/world/river_geo.py), one record per line:

  G <cls> <sport> <hint> <id> <rings> (<n> x0 z0 x1 z1 ...)*   a green polygon (rings even-odd)
  X <n> x0 z0 ...                                              a ring other layers draw (left out)
  F <kind> <x> <z>                                             a mapped point (bench, toilets, ...)
  R <x0> <z0> <cell> <w> <h> <run> <run> ...                   the Han's banks and riverside
                                                               parks (0/1 runs, row by row, from 0)

cls: 1 park, 2 garden, 3 playground, 4 pitch, 5 grass, 6 wood, 7 cemetery, 8 fitness area
sport (pitches): 0 other, 1 soccer / baseball (dirt), 2 basketball / tennis / multi (court)
hint (parks, from the name's ending only; the name itself is not kept): 0 none, 1 children's
park, 2 small park, 3 neighbourhood park, 4 forest trail, 5 hill park
F kinds: 1 bench, 2 toilets, 3 drinking water, 4 shelter, 5 fitness station, 6 playground,
7 picnic table, 8 tree

Usage: python3 -I tools/world/park_osm.py <dl dir> <web/public/data> <out.txt>
"""
import glob
import json
import math
import os
import re
import sys

from PIL import Image

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def ll(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def join_rings(ways):
    """Member ways (lists of points) joined end to end into closed rings."""
    rings, open_ = [], [list(w) for w in ways if len(w) >= 2]
    while open_:
        cur = open_.pop(0)
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for i, w in enumerate(open_):
                if w[0] == cur[-1]:
                    cur += w[1:]
                elif w[-1] == cur[-1]:
                    cur += w[::-1][1:]
                elif w[-1] == cur[0]:
                    cur = w[:-1] + cur
                elif w[0] == cur[0]:
                    cur = w[::-1][:-1] + cur
                else:
                    continue
                open_.pop(i)
                changed = True
                break
        if cur[0] == cur[-1] and len(cur) >= 4:
            rings.append(cur)
    return rings


def rings_of(e):
    """Closed rings (lists of game points, open) of a way or a multipolygon relation."""
    if e['type'] == 'way':
        g = e.get('geometry') or []
        pts = [(p['lat'], p['lon']) for p in g]
        r = [pts] if len(pts) >= 4 and pts[0] == pts[-1] else []
    else:
        ways = [[(p['lat'], p['lon']) for p in m.get('geometry', []) if p] for m in e.get('members', []) if m.get('type') == 'way' and m.get('role') in ('outer', 'inner', '')]
        r = join_rings(ways)
    return [[ll(a, b) for a, b in ring[:-1]] for ring in r]


def fmt_ring(r):
    return '%d %s' % (len(r), ' '.join('%.1f %.1f' % p for p in r))


def park_hint(name):
    if not name:
        return 0
    if re.search(r'한강공원|선유도', name):
        return -1
    if re.search(r'어린이\s*공원|놀이터', name):
        return 1
    if re.search(r'쌈지|소공원|마을마당|쉼터|마을공원', name):
        return 2
    if re.search(r'숲길|철길|선형', name):
        return 4
    if re.search(r'산\s*근린공원|산공원|숲|자연공원|도시자연', name):
        return 5
    if re.search(r'근린공원|공원', name):
        return 3
    return 0


CLS_LEISURE = {'park': 1, 'garden': 2, 'playground': 3, 'pitch': 4, 'fitness_station': 8, 'dog_park': 5, 'nature_reserve': 6}
CLS_LANDUSE = {'grass': 5, 'meadow': 5, 'village_green': 5, 'flowerbed': 2, 'recreation_ground': 1, 'forest': 6, 'cemetery': 7}
CLS_NATURAL = {'wood': 6, 'scrub': 6, 'heath': 5, 'grassland': 5}


def main():
    dl, data, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
    out = open(out_path, 'w')
    n = {'G': 0, 'X': 0, 'F': 0}
    # ---- green polygons
    for e in json.load(open(os.path.join(dl, 'green.json')))['elements']:
        t = e.get('tags', {})
        if t.get('layer', '0').lstrip('-').isdigit() and int(t.get('layer', '0')) < 0:
            continue
        if 'building' in t or t.get('indoor') or t.get('location') in ('roof', 'rooftop', 'underground'):
            continue
        cls = CLS_LEISURE.get(t.get('leisure', '')) or CLS_LANDUSE.get(t.get('landuse', '')) or CLS_NATURAL.get(t.get('natural', ''))
        if t.get('amenity') == 'grave_yard':
            cls = 7
        if not cls:
            continue
        rings = rings_of(e)
        if not rings:
            continue
        hint = park_hint(t.get('name', '')) if cls == 1 else 0
        if hint < 0:
            # the riverside parks are render/hanriver.ts's
            for r in rings:
                out.write('X %s\n' % fmt_ring(r))
                n['X'] += 1
            continue
        sp = t.get('sport', '')
        sport = 1 if re.search(r'soccer|baseball|football|softball|gateball|futsal', sp) else 2 if re.search(r'basketball|tennis|multi|volleyball|badminton|table_tennis|handball', sp) else 0
        if cls == 4 and sport == 0:
            sport = 1 if t.get('surface', '') in ('dirt', 'sand', 'gravel', 'unpaved', 'ground', 'fine_gravel', 'compacted') else 2
        out.write('G %d %d %d %d %d %s\n' % (cls, sport, hint, e['id'], len(rings), ' '.join(fmt_ring(r) for r in rings)))
        n['G'] += 1
    # ---- what other layers draw: school and campus grounds, military land
    for e in json.load(open(os.path.join(dl, 'schools.json')))['elements']:
        for r in rings_of(e):
            if e['type'] == 'relation' and len(r) < 3:
                continue
            out.write('X %s\n' % fmt_ring(r))
            n['X'] += 1
    places = json.load(open(os.path.join(data, 'seoul.places.json')))
    for p in places['places']:
        if p['k'] in ('school', 'university') and len(p['poly']) >= 6:
            out.write('X %s\n' % fmt_ring(list(zip(p['poly'][0::2], p['poly'][1::2]))))
            n['X'] += 1
    # 서울광장 and 광화문광장 (render/plazas.ts), 덕수궁 (render/deoksu.ts)
    for box in ([4585, -975, 4685, -850], [4480, -1950, 4560, -1440]):
        x0, z0, x1, z1 = box
        out.write('X %s\n' % fmt_ring([(x0, z0), (x1, z0), (x1, z1), (x0, z1)]))
        n['X'] += 1
    down = json.load(open(os.path.join(data, 'seoul.downtown.json')))
    if down.get('deoksu', {}).get('wall'):
        out.write('X %s\n' % fmt_ring([tuple(p) for p in down['deoksu']['wall']]))
        n['X'] += 1
    # 청계천 (render/cheonggye.ts): its channel and walks, 8 m past the width on each side
    c = down.get('cheonggye', {}).get('centre') or []
    for a, b in zip(c, c[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dz) or 1
        hw = max(a[2], b[2]) / 2 + 8
        nx, nz = -dz / l * hw, dx / l * hw
        out.write('X %s\n' % fmt_ring([(a[0] + nx, a[1] + nz), (b[0] + nx, b[1] + nz), (b[0] - nx, b[1] - nz), (a[0] - nx, a[1] - nz)]))
        n['X'] += 1
    # the first 60 m of the forest-trail park across 양화로 from 애겸타워 (render/aqsite.ts PARK,
    # local u v about (87, -58), yaw -0.7176): that layer draws it from the site photographs
    AQX, AQZ, YAW = 87, -58, -0.7176
    cu, su = math.cos(YAW), -math.sin(YAW)
    aq_park = [(-103.1, -2.8), (-103.6, 2.4), (-104.7, 3.1), (-105.5, 2.9), (-132.2, -4.2), (-141.9, -6.9), (-148.4, -8.3),
               (-152.9, -9.2), (-159.3, -10.7), (-166, -12.3), (-166, -31.6), (-154.8, -28.3), (-151.3, -26.9), (-146.5, -25.4),
               (-132.4, -19.7), (-131.5, -19.3), (-120.6, -14.3), (-104.3, -7.4), (-102.8, -6.4)]
    out.write('X %s\n' % fmt_ring([(AQX + cu * u - su * v, AQZ + su * u + cu * v) for u, v in aq_park]))
    n['X'] += 1
    # ---- mapped points
    kinds = {'bench': 1, 'toilets': 2, 'drinking_water': 3, 'shelter': 4}
    seen = set()
    for f in sorted(glob.glob(os.path.join(dl, 'inside_*.json'))):
        for e in json.load(open(f))['elements']:
            if e['type'] != 'node' or e['id'] in seen:
                continue
            seen.add(e['id'])
            t = e.get('tags', {})
            k = kinds.get(t.get('amenity', ''))
            if t.get('leisure') == 'fitness_station':
                k = 5
            elif t.get('leisure') == 'playground':
                k = 6
            elif t.get('leisure') == 'picnic_table':
                k = 7
            elif t.get('natural') == 'tree':
                k = 8
            if not k:
                continue
            x, z = ll(e['lat'], e['lon'])
            out.write('F %d %.1f %.1f\n' % (k, x, z))
            n['F'] += 1
    # ---- the river and its parks (tools/world/river_geo.py): B 255 inside a riverside park,
    # R > 128 over the river side of the bank's top edge
    rb = json.load(open(os.path.join(data, 'seoul.riverbank.json')))
    im = Image.open(os.path.join(data, 'seoul.riversdf.png')).convert('RGB')
    w, h = im.size
    px = im.load()
    runs, cur, k = [], 0, 0
    for j in range(h):
        for i in range(w):
            r_, _, b_ = px[i, j]
            v = 1 if (b_ >= 128 or r_ > 128) else 0
            if v != cur:
                runs.append(k)
                cur, k = v, 0
            k += 1
    runs.append(k)
    out.write('R %.1f %.1f %.1f %d %d %s\n' % (rb['box'][0], rb['box'][1], rb['cell'], w, h, ' '.join(map(str, runs))))
    print(n, 'river raster', w, h)


main()
