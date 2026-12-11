"""Residential-complex outlines and building uses from OpenStreetMap, for crates/kta-core/examples/complex_geo.rs.

Reads two Overpass answers (raw JSON, never committed; see docs/implementation-plan.md (46)):
  landuse.json  way/relation[landuse=residential] with `out geom`
  uses.json     use-defining buildings and POIs with `out center tags`
and writes one plain text file in game metres (x east, z south of the map origin, the same
projection as tools/world/river_geo.py), one record per line:

  L <osm id> <named 0|1> <year or 0> <apartments 0|1> <phase or 0> <n> x0 z0 x1 z1 ...   a residential landuse ring
  A <year or 0> <levels or 0> <x> <z>                                      an OSM building=apartments (centre)
  U <use> <x> <z>                                                          a use (church, hospital, fuel, ...)

Usage: python3 -I tools/world/complex_osm.py <landuse.json> <uses.json> <out.txt>
"""
import json
import math
import re
import sys

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def ll(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def year(tags):
    for k in ('start_date', 'construction_date', 'building:start_date'):
        m = re.match(r'\s*(\d{4})', tags.get(k, ''))
        if m:
            y = int(m.group(1))
            if 1900 < y < 2035:
                return y
    return 0


def join_rings(ways):
    """Outer member ways (lists of points) joined end to end into closed rings."""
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


USE = {
    'place_of_worship': 'church', 'hospital': 'hospital', 'clinic': 'clinic', 'fire_station': 'fire',
    'police': 'police', 'townhall': 'civic', 'community_centre': 'civic', 'post_office': 'civic',
    'library': 'civic', 'fuel': 'fuel', 'marketplace': 'market', 'school': 'school', 'kindergarten': 'kinder',
}
TOURISM = {'hotel': 'hotel', 'motel': 'motel', 'guest_house': 'motel', 'hostel': 'motel'}
SHOP = {'supermarket': 'mart', 'mall': 'mart', 'department_store': 'mart'}
BUILDING = {
    'church': 'church', 'cathedral': 'church', 'chapel': 'church', 'temple': 'church', 'hospital': 'hospital',
    'school': 'school', 'kindergarten': 'kinder', 'fire_station': 'fire', 'government': 'civic', 'civic': 'civic',
    'public': 'civic', 'hotel': 'hotel', 'supermarket': 'mart', 'warehouse': 'warehouse', 'industrial': 'factory',
    'office': 'office', 'retail': 'retail', 'commercial': 'retail',
}


def main():
    land = json.load(open(sys.argv[1]))['elements']
    uses = json.load(open(sys.argv[2]))['elements']
    out = open(sys.argv[3], 'w')
    nl = 0
    for e in land:
        t = e.get('tags', {})
        if t.get('landuse') != 'residential':
            continue
        named = 1 if t.get('name') else 0
        apt = 1 if (t.get('residential') == 'apartments' or re.search(r'아파트|단지|맨션|타운|빌리지|자이|래미안|푸르지오|아이파크|힐스테이트|e편한|롯데캐슬|센트레빌|IPark|Apt|apartment', t.get('name', ''), re.I)) else 0
        y = year(t)
        # the phase in the name (1단지, 2차), 0 for none; only the number is kept, never the name
        ph = re.search(r'(\d{1,2})\s*(단지|차)', t.get('name', ''))
        ph = min(int(ph.group(1)), 31) if ph else 0
        if e['type'] == 'way':
            g = e.get('geometry') or []
            rings = [[(p['lat'], p['lon']) for p in g]] if len(g) >= 4 else []
        else:
            outers = [[(p['lat'], p['lon']) for p in m.get('geometry', [])] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('type') == 'way']
            rings = join_rings(outers)
        for r in rings:
            if r[0] != r[-1]:
                continue
            pts = [ll(a, b) for a, b in r[:-1]]
            out.write('L %d %d %d %d %d %d %s\n' % (e['id'], named, y, apt, ph, len(pts), ' '.join('%.1f %.1f' % p for p in pts)))
            nl += 1
    na = nu = 0
    for e in uses:
        t = e.get('tags', {})
        c = e.get('center') or ({'lat': e['lat'], 'lon': e['lon']} if 'lat' in e else None)
        if not c:
            continue
        x, z = ll(c['lat'], c['lon'])
        if t.get('building') == 'apartments':
            lv = t.get('building:levels', '')
            lv = int(lv) if lv.isdigit() else 0
            out.write('A %d %d %.1f %.1f\n' % (year(t), lv, x, z))
            na += 1
            continue
        u = USE.get(t.get('amenity', '')) or TOURISM.get(t.get('tourism', '')) or SHOP.get(t.get('shop', '')) or BUILDING.get(t.get('building', ''))
        if t.get('man_made') in ('water_tower', 'storage_tank'):
            u = 'tank'
        if u:
            out.write('U %s %.1f %.1f\n' % (u, x, z))
            nu += 1
    print('landuse rings', nl, 'apartments', na, 'uses', nu)


main()
