"""Merge the region extracts into one world extract (one map, one frame).

Usage: python3 -I tools/world/merge_regions.py <out_id> <id> <id> ...
  data-src/osm/<id>.osm          -> data-src/osm/<out_id>.osm          (elements de-duplicated by id)
  data-src/osm/<id>_subway.json  -> data-src/osm/<out_id>_subway.json
  data-src/biz/<id>_stores.tsv   -> data-src/biz/<out_id>_stores.tsv   (rows de-duplicated)
The bounds of the result are the union of the inputs' bounds. Data: © OpenStreetMap contributors (ODbL).
"""
import json, os, re, sys
import xml.etree.ElementTree as ET

out, ids = sys.argv[1], sys.argv[2:]
osm = 'data-src/osm'
b = [90.0, 180.0, -90.0, -180.0]
seen = {'node': set(), 'way': set(), 'relation': set()}
order = {'node': [], 'way': [], 'relation': []}
for i in ids:
    for _, el in ET.iterparse(f'{osm}/{i}.osm', events=('end',)):
        t = el.tag
        if t == 'bounds':
            g = lambda k: float(el.get(k))
            b = [min(b[0], g('minlat')), min(b[1], g('minlon')), max(b[2], g('maxlat')), max(b[3], g('maxlon'))]
        elif t in seen:
            k = el.get('id')
            if k not in seen[t]:
                seen[t].add(k)
                for a in ('changeset', 'timestamp', 'user', 'uid', 'version', 'visible'):
                    el.attrib.pop(a, None)
                el.tail = '\n'
                order[t].append(ET.tostring(el, encoding='unicode'))
            el.clear()
with open(f'{osm}/{out}.osm', 'w', encoding='utf-8') as f:
    f.write("<?xml version='1.0' encoding='UTF-8'?>\n")
    f.write('<osm version="0.6" generator="kta merge_regions" copyright="OpenStreetMap and contributors" '
            'attribution="http://www.openstreetmap.org/copyright" license="http://opendatacommons.org/licenses/odbl/1-0/">')
    f.write(f'<bounds minlat="{b[0]:.7f}" minlon="{b[1]:.7f}" maxlat="{b[2]:.7f}" maxlon="{b[3]:.7f}" />\n')
    for t in ('node', 'way', 'relation'):
        f.writelines(order[t])
    f.write('</osm>\n')
print(out, 'osm:', {t: len(v) for t, v in order.items()}, 'bounds', b)

els, got = [], set()
for i in ids:
    p = f'{osm}/{i}_subway.json'
    if not os.path.exists(p):
        continue
    for e in json.load(open(p, encoding='utf-8')).get('elements', []):
        k = (e.get('type'), e.get('id'))
        if k not in got:
            got.add(k)
            els.append(e)
json.dump({'elements': els}, open(f'{osm}/{out}_subway.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(out, 'subway elements:', len(els))

rows, got, head = [], set(), None
for i in ids:
    p = f'data-src/biz/{i}_stores.tsv'
    if not os.path.exists(p):
        continue
    for l in open(p, encoding='utf-8'):
        if l.startswith('#'):
            head = head or l
        elif l not in got:
            got.add(l)
            rows.append(l)
if rows:
    open(f'data-src/biz/{out}_stores.tsv', 'w', encoding='utf-8').writelines([head or ''] + rows)
    print(out, 'stores:', len(rows))
