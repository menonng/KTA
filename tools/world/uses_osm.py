"""Use-defining OSM points of the game area as plain text for the core's check tools.

Usage: python3 -I uses_osm.py <uses.json> <out.txt>

<uses.json> is the raw Overpass answer of the `Q_USES` query in the complexes notes (amenity,
tourism, shop and building tags with `out center tags`); it is never committed. Each line of the
output is `U kind x z` in game metres (x east, z south of the map origin), one per element:

  fuel church hospital clinic police fire civic school kinder market hotel motel mart

`crates/kta-core/examples/uses_geo.rs` reads it, places what it can (gas stations for now) and
writes web/public/data/<region>.uses.json.
"""
import json
import math
import sys

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def ll(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def kind(t):
    a = t.get('amenity', '')
    b = t.get('building', '')
    if a == 'fuel':
        return 'fuel'
    if a == 'place_of_worship' and t.get('religion', 'christian') == 'christian' or b in ('church', 'chapel', 'cathedral'):
        return 'church'
    if a == 'hospital' or b == 'hospital':
        return 'hospital'
    if a == 'clinic':
        return 'clinic'
    if a == 'police':
        return 'police'
    if a == 'fire_station' or b == 'fire_station':
        return 'fire'
    if a in ('townhall', 'community_centre', 'post_office', 'library') or b in ('civic', 'government', 'public'):
        return 'civic'
    if a == 'school' or b == 'school':
        return 'school'
    if a == 'kindergarten' or b == 'kindergarten':
        return 'kinder'
    if a == 'marketplace':
        return 'market'
    tour = t.get('tourism', '')
    if tour == 'hotel' or b == 'hotel':
        return 'hotel'
    if tour in ('motel', 'guest_house', 'hostel'):
        return 'motel'
    if t.get('shop', '') in ('supermarket', 'mall', 'department_store'):
        return 'mart'
    return None


def main():
    els = json.load(open(sys.argv[1]))['elements']
    n = {}
    with open(sys.argv[2], 'w') as out:
        for e in els:
            k = kind(e.get('tags', {}))
            if not k:
                continue
            c = e if e['type'] == 'node' else e.get('center')
            if not c:
                continue
            x, z = ll(c['lat'], c['lon'])
            out.write(f'U {k} {x:.1f} {z:.1f}\n')
            n[k] = n.get(k, 0) + 1
    print(' '.join(f'{k} {v}' for k, v in sorted(n.items())))


if __name__ == '__main__':
    main()
