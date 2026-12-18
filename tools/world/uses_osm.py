"""Use-defining OSM points of the game area as plain text for the core's check tools.

Usage: python3 -I uses_osm.py <uses.json> <out.txt> [<markets.json>]

<uses.json> is the raw Overpass answer of the `Q_USES` query in the complexes notes (amenity,
tourism, shop and building tags with `out center tags`); it is never committed. Each line of the
output is `U kind x z sub` in game metres (x east, z south of the map origin), one per element:

  fuel church hospital clinic police fire civic school kinder market hotel motel mart

`sub` says a little more: `w` an area (a building outline or grounds) or `n` a point, then for
churches `c` (Catholic), for hospitals `p` (a building of a hospital, no amenity), for civic
buildings `.gu` (district office), `.dong` (community service centre), `.post`, `.lib` or
`.other`. Names are only read to sort; none is written out.

<markets.json> (optional) is the Overpass answer of `nwr[amenity=marketplace](bbox); out geom
tags;`, also never committed: each market area becomes a line `M x z x z ...` (its outline).

`crates/kta-core/examples/uses_geo.rs` reads it, places what it can and writes
web/public/data/<region>.uses.json.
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
    if a == 'place_of_worship' and 'religion' not in t and b not in ('church', 'chapel', 'cathedral'):
        # untagged: only what its name calls a church
        n = t.get('name', '')
        return 'church' if any(w in n for w in ('교회', '성당', '예배', 'church', 'Church', 'chapel')) else None
    if a == 'place_of_worship' and t.get('religion') == 'christian' or b in ('church', 'chapel', 'cathedral'):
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


def sub(k, e):
    t = e.get('tags', {})
    s = 'n' if e['type'] == 'node' else 'w'
    name = t.get('name', '')
    if k == 'church' and (t.get('denomination') in ('catholic', 'roman_catholic') or '성당' in name):
        s += 'c'
    if k == 'hospital' and t.get('amenity') != 'hospital':
        s += 'p'
    if k == 'civic':
        a = t.get('amenity', '')
        if '구청' in name:
            s += '.gu'
        elif a == 'community_centre' or any(w in name for w in ('주민센터', '행정복지센터', '동사무소')):
            s += '.dong'
        elif a == 'post_office' or '우체국' in name:
            s += '.post'
        elif a == 'library' or '도서관' in name:
            s += '.lib'
        else:
            s += '.other'
    return s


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
            out.write(f'U {k} {x:.1f} {z:.1f} {sub(k, e)}\n')
            n[k] = n.get(k, 0) + 1
        if len(sys.argv) > 3:
            for e in json.load(open(sys.argv[3]))['elements']:
                if e['type'] != 'way' or len(e.get('geometry', [])) < 4:
                    continue
                pts = [ll(p['lat'], p['lon']) for p in e['geometry']]
                out.write('M ' + ' '.join(f'{x:.1f} {z:.1f}' for x, z in pts) + '\n')
                n['market_area'] = n.get('market_area', 0) + 1
    print(' '.join(f'{k} {v}' for k, v in sorted(n.items())))


if __name__ == '__main__':
    main()
