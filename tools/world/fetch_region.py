#!/usr/bin/env python3
"""Download the OpenStreetMap data (ODbL) for one region of web/public/data/world.json.

The OSM editing API serves at most 50 000 nodes per request, so the region's bbox is fetched in
~500 m chunks (one request a second, well inside the API usage policy) and merged:
  data-src/osm/<id>.osm          all nodes, ways and relations in the bbox
  data-src/osm/<id>_subway.json  rail lines (with geometry), stations and entrances, in the
                                 Overpass JSON shape kta-datatool reads
Usage: python3 tools/world/fetch_region.py <region-id>
Then:  KTA_TILE=1000 cargo run --release -p kta-datatool -- data-src/osm/<id>.osm web/public/data <id> data-src/gen
"""
import json, os, sys, time, urllib.request
import xml.etree.ElementTree as ET

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
rid = sys.argv[1]
world = json.load(open(os.path.join(root, 'web/public/data/world.json'), encoding='utf8'))
reg = next(r for r in world['regions'] if r['id'] == rid)
s, w, n, e = reg['bbox']
step = 0.005
nodes, ways, rels = {}, {}, {}
lat = s
k = 0
while lat < n:
    lon = w
    while lon < e:
        url = f'https://api.openstreetmap.org/api/0.6/map?bbox={lon:.5f},{lat:.5f},{min(lon + step, e):.5f},{min(lat + step, n):.5f}'
        for attempt in range(4):
            try:
                req = urllib.request.Request(url, headers={'User-Agent': 'kta-world-fetch/1.0'})
                data = urllib.request.urlopen(req, timeout=120).read()
                break
            except Exception as ex:  # noqa: BLE001
                print('retry', url, ex)
                time.sleep(5 * (attempt + 1))
        else:
            sys.exit(f'failed: {url}')
        t = ET.fromstring(data)
        for el in t:
            d = {'node': nodes, 'way': ways, 'relation': rels}.get(el.tag)
            if d is not None:
                d[el.get('id')] = el
        k += 1
        print(f'chunk {k}: {len(nodes)} nodes {len(ways)} ways {len(rels)} relations', flush=True)
        time.sleep(1.0)
        lon += step
    lat += step

out = ET.Element('osm', {'version': '0.6', 'generator': 'kta merge of openstreetmap-cgimap chunks', 'copyright': 'OpenStreetMap and contributors',
                         'attribution': 'http://www.openstreetmap.org/copyright', 'license': 'http://opendatacommons.org/licenses/odbl/1-0/'})
ET.SubElement(out, 'bounds', {'minlat': f'{s:.7f}', 'minlon': f'{w:.7f}', 'maxlat': f'{n:.7f}', 'maxlon': f'{e:.7f}'})
for d in (nodes, ways, rels):
    for key in sorted(d, key=int):
        out.append(d[key])
osm_dir = os.path.join(root, 'data-src', 'osm')
os.makedirs(osm_dir, exist_ok=True)
ET.ElementTree(out).write(os.path.join(osm_dir, f'{rid}.osm'), encoding='UTF-8', xml_declaration=True)

# Rail extract in the Overpass "out geom" JSON shape.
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
json.dump({'generator': 'kta fetch_region.py', 'osm3s': {'copyright': 'The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.'}, 'elements': els},
          open(os.path.join(osm_dir, f'{rid}_subway.json'), 'w', encoding='utf8'), ensure_ascii=False)
print('wrote', rid, len(nodes), 'nodes', len(ways), 'ways;', len(els), 'rail elements')
