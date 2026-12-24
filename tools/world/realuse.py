#!/usr/bin/env python3
"""What the buildings of the map really are: web/public/data/<region>.realuse.json (docs (114)).

Joins the uses of the open map (building, amenity, office, government, railway, tourism, historic,
military, power ..., names of public bodies, and the grounds they stand in) to the game's buildings
and writes one row for each: a point inside the building and its class (kta_core::realuse::class). `grounds`: the outlines of the grounds, squares and
forecourts where no utility pole stands (corner count, then x, z of each).

    DUMP=<buildings.jsonl> BEFORE=1 cargo run --release -p kta-core --example realuse -- web/public/data seoul
    python3 -I tools/world/realuse.py <folder of .osm chunks> <buildings.jsonl> web/public/data/seoul.realuse.json [names.tsv]

The .osm chunks (API /api/0.6/map, the whole map area) and the dump are not committed. Needs shapely.
names.tsv: every row with the name the open map has, for looking through (not committed either)."""
import json, math, os, re, sys
from collections import Counter
from xml.parsers import expat
import shapely
from shapely.geometry import MultiPolygon, Point, Polygon
from shapely.ops import polygonize, unary_union

LA, LO = 37.5572933, 126.9254895
KX, KZ = 111320 * math.cos(math.radians(LA)), 110574
CIVIC, COURT, POLICE, FIRE, MILITARY, EMBASSY, STATION, CULTURE, LIBRARY, SCHOOL, UNIVERSITY, HOSPITAL, RELIGIOUS, HISTORIC, SPORTS, UTILITY, INDUSTRY, PARKING, HOMES, OTHER = range(1, 21)
MARKET, STORE, HOTEL, OFFICE, SHOPS = range(30, 35)
MAIN = ('building', 'amenity', 'office', 'government', 'railway', 'public_transport', 'tourism', 'leisure', 'landuse', 'historic', 'military', 'man_made', 'power', 'shop', 'diplomatic', 'healthcare', 'place')

# Grounds the open map outlines without saying whose they are.
GROUNDS = {682333229: CIVIC}  # the National Assembly's walls (landuse=commercial there)

# Names that say what a building is, where its tags only say "yes" (the ends of the names).
NAMED = [
    (COURT, r'(법원|검찰청|헌법재판소)$'), (POLICE, r'(경찰서|파출소|지구대|치안센터|경찰청)$'), (FIRE, r'(소방서|119안전센터|소방학교)$'),
    (EMBASSY, r'대사관$'), (CIVIC, r'(시청|구청|군청|주민센터|행정복지센터|세무서|우체국|구의회|시의회|등기소|보건소|정부청사|선거관리위원회)$'),
    (LIBRARY, r'도서관$'), (CULTURE, r'(박물관|미술관|기념관|문화회관|예술회관|아트센터)$'), (SCHOOL, r'(초등학교|중학교|고등학교|유치원|어린이집)$'),
    (HOSPITAL, r'(?<!치과)(?<!동물)병원$'), (RELIGIOUS, r'(교회|성당|수녀원|선교회)$'), (UTILITY, r'(변전소|정수장|배수지|펌프장|가압장|발전소)$'),
    (SPORTS, r'(체육관|체육센터|경기장|수영장)$'), (STATION, r'^[^타빌]+역사?$'), (PARKING, r'(주차장|주차타워)$'), (OTHER, r'(경로당|복지관|화장실|관리사무소)$'),
    (MARKET, r'(?<!전)시장$'), (STORE, r'(백화점|면세점|아울렛|쇼핑몰)$'), (HOTEL, r'(호텔|모텔)$'), (SHOPS, r'상가$'),
]
NAMED = [(c, re.compile(r)) for c, r in NAMED]


def own(t):
    """The class a feature's own tags give it (0: none)."""
    g = t.get
    b, a, o, gov, n = g('building'), g('amenity'), g('office'), g('government'), g('name', '')
    if g('railway') in ('station', 'halt') or b == 'train_station' or (g('public_transport') == 'station') or b == 'transportation':
        return STATION
    if a == 'courthouse' or gov in ('judicial', 'prosecutor'):
        return COURT
    if a == 'police' or b == 'police':
        return POLICE
    if a == 'fire_station' or b == 'fire_station':
        return FIRE
    if g('military') or g('landuse') == 'military' or b in ('barracks', 'bunker'):
        return MILITARY
    if o == 'diplomatic' or g('diplomatic') or a == 'embassy':
        return EMBASSY
    if g('tourism') in ('museum', 'gallery') or a in ('theatre', 'arts_centre') or b == 'museum':
        return CULTURE
    if a == 'library':
        return LIBRARY
    if a in ('school', 'kindergarten', 'childcare') or b in ('school', 'kindergarten'):
        return SCHOOL
    if a in ('university', 'college') or b in ('university', 'college'):
        return UNIVERSITY
    if a == 'hospital' or b == 'hospital' or g('healthcare') == 'hospital':
        return HOSPITAL
    if a in ('place_of_worship', 'monastery') or b in ('church', 'temple', 'cathedral', 'chapel', 'shrine', 'mosque', 'monastery') or g('landuse') == 'religious':
        return RELIGIOUS
    if o in ('government', 'administrative') or gov or a in ('townhall', 'post_office', 'public_building', 'community_centre') or b in ('government', 'civic'):
        return CIVIC
    for c, r in NAMED[:-1]:
        if r.search(n) and (b or c in (COURT, POLICE, FIRE)):
            return c
    if g('historic') in ('castle', 'building', 'manor', 'city_gate', 'tomb', 'monument', 'shrine', 'palace') or (g('historic') == 'yes' and b):
        return HISTORIC
    if b in ('stadium', 'sports_hall', 'sports_centre') or g('leisure') in ('stadium', 'sports_centre', 'sports_hall'):
        return SPORTS
    if g('power') in ('plant', 'substation') or g('man_made') in ('water_works', 'pumping_station', 'wastewater_plant'):
        return UTILITY
    if b in ('industrial', 'warehouse', 'factory', 'manufacture') or g('man_made') == 'works':
        return INDUSTRY
    if b in ('parking', 'parkingbuilding', 'garages') or (b and a == 'parking'):
        return PARKING
    if a == 'marketplace':
        return MARKET
    if g('shop') in ('mall', 'department_store'):
        return STORE
    if g('tourism') in ('hotel', 'motel', 'hostel') or b == 'hotel':
        return HOTEL
    if b == 'public':
        return CIVIC
    if b == 'office' or (b and o):
        return OFFICE
    if b in ('retail', 'supermarket') or (b and g('shop')) or (b and SHOP_NAME.search(n)):
        return SHOPS
    if b == 'commercial':
        return -SHOPS  # (shops or offices: by its storeys)
    if b in ('apartments', 'house', 'residential', 'terrace', 'detached', 'dormitory'):
        return HOMES
    if a in ('toilets', 'social_facility', 'ranger_station', 'waste_transfer_station', 'grave_yard') or g('landuse') == 'cemetery' or b in ('service', 'gatehouse', 'guardhouse', 'gate', 'pavilion', 'greenhouse', 'ruins'):
        return OTHER
    return 0


SHOP_NAME = NAMED[-1][1]


def grounds(i, t):
    """The class of whatever stands inside an area (0: the area says nothing)."""
    if i in GROUNDS:
        return GROUNDS[i]
    if t.get('landuse') == 'railway':
        return STATION
    if t.get('leisure') == 'park':
        return OTHER
    c = own(t) if 'building' not in t else 0
    return c if c not in (PARKING, -SHOPS, HOMES, HOTEL, OFFICE, SHOPS) else 0


def read(folder):
    N, W, R, P = {}, {}, {}, {}
    cur = [None]

    def start(n, a):
        if n == 'node':
            i = int(a['id'])
            N[i] = ((float(a['lon']) - LO) * KX, (LA - float(a['lat'])) * KZ)
            cur[0] = ('node', i, {}, None)
        elif n in ('way', 'relation'):
            cur[0] = (n, int(a['id']), {}, [])
        elif n == 'tag' and cur[0]:
            cur[0][2][a['k']] = a['v']
        elif n == 'nd':
            cur[0][3].append(int(a['ref']))
        elif n == 'member' and a['type'] == 'way':
            cur[0][3].append((int(a['ref']), a['role']))

    def end(n):
        c = cur[0]
        if not c or n not in ('node', 'way', 'relation'):
            return
        k = any(q in c[2] for q in MAIN) or c[2].get('highway') == 'pedestrian'
        if n == 'node' and k:
            P[c[1]] = c[2]
        elif n == 'way':
            W[c[1]] = (c[3], c[2] if k else None)
        elif n == 'relation' and k:
            R[c[1]] = (c[3], c[2])
        cur[0] = None

    for f in sorted(os.listdir(folder)):
        if f.endswith('.osm'):
            x = expat.ParserCreate()
            x.StartElementHandler, x.EndElementHandler = start, end
            with open(os.path.join(folder, f), 'rb') as h:
                x.ParseFile(h)
    line = lambda w: [N[i] for i in W[w][0] if i in N] if w in W else []
    for i, (_, t) in W.items():
        g = line(i)
        if t and len(g) >= 4 and g[0] == g[-1]:
            yield 'w', i, Polygon(g), t
    for i, (m, t) in R.items():
        if t.get('type') not in ('multipolygon', 'building') or any(w not in W for w, r in m if r != 'inner'):
            continue
        ring = lambda want: unary_union(list(polygonize(unary_union([shapely.LineString(line(w)) for w, r in m if (r == 'inner') == want and len(line(w)) > 1]))) or [Polygon()])
        yield 'r', i, ring(False).difference(ring(True)), t
    for i, t in P.items():
        yield 'n', i, Point(N[i]), t


# What a point inside a building says of the whole building, when its rough kind allows it.
POINTS = {COURT, POLICE, FIRE, CIVIC, EMBASSY, LIBRARY, HOSPITAL, SCHOOL, CULTURE, RELIGIOUS, UTILITY}


def main():
    folder, dump, out = sys.argv[1:4]
    blds = [json.loads(l) for l in open(dump)]
    geo = [Polygon(b['p']).buffer(0) if len(b['p']) >= 3 else Polygon() for b in blds]
    tree = shapely.STRtree(geo)
    got = {}  # building: (rank, size, class, name, id)

    def offer(i, rank, size, c, t, ref):
        v = (rank, size, c, t.get('name', ''), ref)
        if i not in got or v[:2] < got[i][:2]:
            got[i] = v

    # Districts laid out with their lines underground: the avenues of 상암 DMC, as photographed
    # (Mapillary, 14 panoramas, none with a utility pole).
    lots = [shapely.box(-3620, -2720, -2680, -2130)]
    # and the grounds, squares and forecourts
    for kind, oid, g, t in read(folder):
        ref = f'{kind}{oid}'
        if kind == 'n':
            c = own(t)
            if c in POINTS and not (c == CULTURE and t.get('tourism') == 'gallery'):
                for i in tree.query(g, predicate='within'):
                    b = blds[i]
                    if b['k'] in (0, 3) and b['lv'] <= (12 if c == HOSPITAL else 6) and geo[i].area < 6000:
                        offer(i, 3, geo[i].area, c, t, ref)
            continue
        if not g.is_valid:
            g = g.buffer(0)
        if g.is_empty or g.area < 6:
            continue
        if t.get('place') == 'square' or t.get('highway') == 'pedestrian':
            if t.get('area') == 'yes' or t.get('place') == 'square' or kind == 'r':
                lots.append(g)
            continue
        c = own(t)
        built = 'building' in t and t['building'] not in ('roof', 'construction', 'no', 'bridge', 'shelter')
        if built and (c == STATION and g.area > 300 or c in (CIVIC, COURT, POLICE) and g.area > 1500):
            lots.append(g.buffer(25 if c == STATION else 15, join_style='mitre'))  # its forecourt
        if built and c:
            for i in tree.query(g, predicate='intersects'):
                a = geo[i].area
                if not a:
                    continue
                cut = geo[i].intersection(g).area
                if cut > 0.6 * a or (cut > 0.4 * a and cut > 0.7 * g.area):
                    offer(i, 0, g.area, c, t, ref)
        elif not built and (c := grounds(oid if kind == 'w' else -1, t)):
            if c < MARKET and (c != RELIGIOUS or g.area > 3000):
                lots.append(g)
            for i in tree.query(g, predicate='intersects'):
                if geo[i].area and geo[i].intersection(g).area > 0.7 * geo[i].area:
                    offer(i, 1 if c not in (OTHER, STATION) else 2, g.area, c, t, ref)

    ground = []
    x0, z0, x1, z1 = shapely.total_bounds(geo)
    for g in getattr(unary_union(lots).buffer(0.5).buffer(-0.5), 'geoms', ()):
        g = Polygon(g.exterior).simplify(1.5)
        if g.area > 150 and g.intersects(shapely.box(x0, z0, x1, z1)):
            ground += [len(g.exterior.coords) - 1] + [round(v, 1) for q in g.exterior.coords[:-1] for v in q]
    rows, names, n = [], [], Counter()
    for i, (rank, _, c, name, ref) in sorted(got.items()):
        b = blds[i]
        k, lv = b['k'], b['lv']
        if c == -SHOPS:
            c = OFFICE if lv >= 10 else SHOPS
        # the building register's own word (kinds 1, 2, 5, 6, 7) against the open map's
        if c == HOMES and k != 0:
            continue
        if c in (OFFICE, SHOPS) and k != 0:
            continue
        if c == HOTEL and k in (1, 5, 7) or c in (MARKET, STORE) and k in (1, 5):
            continue
        if rank == 2 and (k in (1, 2, 5, 6) and not (c == STATION and k == 2 and lv <= 4)):
            continue
        if rank == 1 and (k == 5 or (k == 1 and c not in (MILITARY, HISTORIC, UTILITY, UNIVERSITY))):
            continue
        p = geo[i].representative_point()
        rows += [round(p.x, 1), round(p.y, 1), c]
        n[c] += 1
        names.append((c, name, ref, rank, round(p.x), round(p.y), k, lv, round(geo[i].area)))
    with open(out, 'w') as f:
        json.dump({'note': 'kta_core::realuse; tools/world/realuse.py; (c) OpenStreetMap contributors, ODbL', 'flat': rows, 'grounds': ground}, f, separators=(',', ':'))
    if len(sys.argv) > 4:
        with open(sys.argv[4], 'w') as f:
            for r in sorted(names, key=str):
                print(*r, sep='\t', file=f)
    print(len(rows) // 3, 'buildings', dict(sorted(n.items())))


main()
