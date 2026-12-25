"""경복궁's outer wall into web/public/data/<region>.downtown.json (key gyeongbok).

  gyeongbok.walls  [[[x, z], ...], ...] the wall in the pieces OpenStreetMap has it in (the outer
                   ways of relation 5501517, barrier=wall / city_wall, 4 m), so it is open where
                   the gates stand: 광화문, 영추문, 신무문, 건춘문, and the way to the car park
  gyeongbok.lawns  the two lawns before it, either side of the terrace of 광화문 (landuse=grass)

Input: OSM XML files that hold the relation (not committed). Derived from OpenStreetMap, ODbL 1.0.

Usage: python3 -I tools/world/palace_wall.py <folder of .osm files> web/public/data/seoul.downtown.json
"""
import glob
import json
import math
import sys
import xml.etree.ElementTree as ET

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574
RELATION = '5501517'
LAWNS = ('1215911455', '1215911456')


def main():
    folder, path = sys.argv[1:3]
    node, way, outer = {}, {}, set()
    for f in sorted(glob.glob(folder + '/*.osm')):
        text = open(f, encoding='utf-8').read()
        if RELATION not in text and not any(w in text for w in LAWNS):
            continue
        for e in ET.fromstring(text):
            if e.tag == 'node':
                node[e.get('id')] = ((float(e.get('lon')) - ORIGIN[1]) * KX, -(float(e.get('lat')) - ORIGIN[0]) * KZ)
            elif e.tag == 'way':
                way[e.get('id')] = ([n.get('ref') for n in e.findall('nd')], {t.get('k'): t.get('v') for t in e.findall('tag')})
            elif e.tag == 'relation' and e.get('id') == RELATION:
                outer |= {m.get('ref') for m in e.findall('member') if m.get('type') == 'way' and m.get('role') == 'outer'}

    def line(w):
        return [[round(v, 2) for v in node[n]] for n in way[w][0] if n in node]

    walls = [line(w) for w in sorted(outer) if w in way and way[w][1].get('barrier') in ('wall', 'city_wall')]
    d = json.load(open(path, encoding='utf-8'))
    d['gyeongbok'] = {'walls': walls, 'lawns': [line(w) for w in LAWNS if w in way]}
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(walls), 'pieces,', round(sum(math.dist(a, b) for w in walls for a, b in zip(w, w[1:]))), 'm;', len(d['gyeongbok']['lawns']), 'lawns')


main()
