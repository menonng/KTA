#!/usr/bin/env python3
"""Download the OpenStreetMap data (ODbL) for the district polygons of tools/world/extent.json.

Like fetch_region.py, but for whole districts: the OSM editing API serves at most 50 000 nodes per
request, so the area is fetched in 0.005° chunks (one request a second), only the chunks that
touch a polygon (widened by its buffer) and are not already inside an area square. Every chunk is
kept in <cache>/ so an interrupted run carries on where it stopped. Then everything is merged:
  data-src/osm/<out>.osm          all nodes, ways and relations
  data-src/osm/<out>_subway.json  rail lines (with geometry), stations and entrances (Overpass shape)
Usage: python3 -I tools/world/fetch_extent.py tools/world/extent.json <out-id> <cache-dir> [poly-id ...]
"""
import json, math, os, sys, time, urllib.request
import xml.etree.ElementTree as ET

root = os.getcwd()  # run from the main checkout: raw data goes to its data-src/
ext_path, out_id, cache = sys.argv[1], sys.argv[2], sys.argv[3]
only = set(sys.argv[4:])
ext = json.load(open(ext_path, encoding='utf-8'))
LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
# Area squares already fetched (fetch_region.py): centre lat/lon, ±1.4 km.
SQUARES = [(37.5572933, 126.9254895), (37.5585, 126.95075), (37.5644035, 126.9759626)]
LIMIT = 1400.0
STEP = 0.005


def m(la, lo):
    return ((lo - LON0) * KX, (LAT0 - la) * KZ)


polys = [[m(la, lo) for la, lo in p['ring']] for p in ext['polys'] if not only or p['id'] in only]
buf = ext.get('buffer', 150) + 60


def inside_poly(x, z, ring):
    c = False
    for i in range(len(ring)):
        (x0, z0), (x1, z1) = ring[i - 1], ring[i]
        if (z0 > z) != (z1 > z) and x < x0 + (x1 - x0) * (z - z0) / (z1 - z0):
            c = not c
    return c


def dist_ring(x, z, ring):
    best = 1e18
    for i in range(len(ring)):
        (x0, z0), (x1, z1) = ring[i - 1], ring[i]
        dx, dz = x1 - x0, z1 - z0
        t = max(0.0, min(1.0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz or 1e-9)))
        best = min(best, math.hypot(x0 + dx * t - x, z0 + dz * t - z))
    return best


def wanted(s, w):
    pts = [m(s + STEP * i / 4, w + STEP * j / 4) for i in range(5) for j in range(5)]
    in_sq = all(any(abs(x - sx) < LIMIT and abs(z - sz) < LIMIT for sx, sz in (m(*q) for q in SQUARES)) for x, z in pts)
    if in_sq:
        return False
    return any(inside_poly(x, z, r) or dist_ring(x, z, r) < buf for x, z in pts for r in polys)


lats = [la for p in ext['polys'] for la, _ in p['ring']]
lons = [lo for p in ext['polys'] for _, lo in p['ring']]
s0, n0 = math.floor(min(lats) / STEP) * STEP - STEP, max(lats) + STEP
w0, e0 = math.floor(min(lons) / STEP) * STEP - STEP, max(lons) + STEP
chunks = []
la = s0
while la < n0:
    lo = w0
    while lo < e0:
        if wanted(la, lo):
            chunks.append((round(la, 5), round(lo, 5)))
        lo += STEP
    la += STEP
print(len(chunks), 'chunks', flush=True)
os.makedirs(cache, exist_ok=True)
for k, (la, lo) in enumerate(chunks):
    path = os.path.join(cache, f'c_{la:.3f}_{lo:.3f}.osm')
    if os.path.exists(path) and os.path.getsize(path) > 0:
        continue
    url = f'https://api.openstreetmap.org/api/0.6/map?bbox={lo:.5f},{la:.5f},{lo + STEP:.5f},{la + STEP:.5f}'
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'station-reference-fetch/1.0'})
            data = urllib.request.urlopen(req, timeout=180).read()
            break
        except Exception as ex:  # noqa: BLE001
            print('retry', url, ex, flush=True)
            time.sleep(5 * (attempt + 1))
    else:
        sys.exit(f'failed: {url}')
    open(path + '.part', 'wb').write(data)
    os.replace(path + '.part', path)
    print(f'chunk {k + 1}/{len(chunks)} {len(data) // 1024} KB', flush=True)
    time.sleep(1.0)

nodes, ways, rels = {}, {}, {}
for la, lo in chunks:
    t = ET.parse(os.path.join(cache, f'c_{la:.3f}_{lo:.3f}.osm')).getroot()
    for el in t:
        d = {'node': nodes, 'way': ways, 'relation': rels}.get(el.tag)
        if d is not None:
            for a in ('changeset', 'timestamp', 'user', 'uid', 'version', 'visible'):
                el.attrib.pop(a, None)
            d[el.get('id')] = el
s = min(la for la, _ in chunks)
w = min(lo for _, lo in chunks)
n = max(la for la, _ in chunks) + STEP
e = max(lo for _, lo in chunks) + STEP
out = ET.Element('osm', {'version': '0.6', 'generator': 'kta fetch_extent', 'copyright': 'OpenStreetMap and contributors',
                         'attribution': 'http://www.openstreetmap.org/copyright', 'license': 'http://opendatacommons.org/licenses/odbl/1-0/'})
ET.SubElement(out, 'bounds', {'minlat': f'{s:.7f}', 'minlon': f'{w:.7f}', 'maxlat': f'{n:.7f}', 'maxlon': f'{e:.7f}'})
for d in (nodes, ways, rels):
    for key in sorted(d, key=int):
        d[key].tail = '\n'
        out.append(d[key])
osm_dir = os.path.join(root, 'data-src', 'osm')
os.makedirs(osm_dir, exist_ok=True)
ET.ElementTree(out).write(os.path.join(osm_dir, f'{out_id}.osm'), encoding='UTF-8', xml_declaration=True)

tags = lambda el: {t.get('k'): t.get('v') for t in el.findall('tag')}
els = []
for wy in ways.values():
    tg = tags(wy)
    if tg.get('railway') in ('subway', 'rail', 'light_rail'):
        geom = [{'lat': float(nodes[r.get('ref')].get('lat')), 'lon': float(nodes[r.get('ref')].get('lon'))} for r in wy.findall('nd') if r.get('ref') in nodes]
        els.append({'type': 'way', 'id': int(wy.get('id')), 'tags': tg, 'geometry': geom})
for nd in nodes.values():
    tg = tags(nd)
    if tg.get('railway') in ('station', 'subway_entrance') or tg.get('entrance') == 'subway':
        els.append({'type': 'node', 'id': int(nd.get('id')), 'lat': float(nd.get('lat')), 'lon': float(nd.get('lon')), 'tags': tg})
json.dump({'generator': 'kta fetch_extent.py', 'osm3s': {'copyright': 'The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.'}, 'elements': els},
          open(os.path.join(osm_dir, f'{out_id}_subway.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('wrote', out_id, len(nodes), 'nodes', len(ways), 'ways', len(rels), 'relations;', len(els), 'rail elements')
