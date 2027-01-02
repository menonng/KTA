"""Per-area tables for the areas beyond the old squares (영등포구, 용산구, 은평구).

Writes web/src/data/west_areas.json: for every area its 행정동 (name, 8-digit code, centroid in
world metres), the subway stations in it, and the trade mix of its store-register rows; plus the
구 outlines (world.json `districts`) the client uses to tell the areas apart.

Inputs (not committed):
  1. 소상공인시장진흥공단 상가(상권)정보 (2026-09-30), Seoul CSV (공공데이터포털, 이용허락범위 제한 없음)
  2. data-src/world/seoul_subway.json (OpenStreetMap, ODbL)
  3. tools/world/extent.json (구 outlines, OpenStreetMap via Nominatim, ODbL)

Usage: python3 -I tools/world/areas.py <sangga.csv> <subway.json> <extent.json> <out.json> [<before.json>]
(<before.json>: an earlier output; only what it lacks is added, for a part of the city with an extent of its own)

The area rule is kta-datatool's area_ix (and web/src/world/areas.ts areaAt): inside a 구
outline, the nearest (square distance) of that 구's areas.
"""
import csv
import json
import math
import sys
from collections import Counter, defaultdict

ORIGIN = (37.5572933, 126.9254895)  # 홍대입구역: the world's origin
# id, name, centre (lat, lon), 구. Same list as kta-datatool AREAS (after the three squares).
AREAS = [
    ('yeouido', '여의도', 37.5250, 126.9260, '영등포구'),
    ('yeongdeungpo', '영등포역·영등포시장', 37.5170, 126.9070, '영등포구'),
    ('mullae', '문래·당산·양평', 37.5270, 126.8940, '영등포구'),
    ('singil', '신길', 37.5060, 126.9180, '영등포구'),
    ('daerim', '대림', 37.4935, 126.8960, '영등포구'),
    ('yongsan', '용산역·삼각지', 37.5300, 126.9650, '용산구'),
    ('itaewon', '이태원·한남', 37.5345, 126.9946, '용산구'),
    ('huam', '후암·남영·청파·효창', 37.5455, 126.9700, '용산구'),
    ('ichon', '이촌·서빙고', 37.5205, 126.9770, '용산구'),
    ('susaek', '수색·증산', 37.5820, 126.9010, '은평구'),
    ('eungam', '응암·역촌', 37.5960, 126.9150, '은평구'),
    ('nokbeon', '녹번·불광', 37.6050, 126.9330, '은평구'),
    ('yeonsinnae', '연신내·갈현', 37.6190, 126.9180, '은평구'),
    ('jingwan', '진관·구파발', 37.6380, 126.9190, '은평구'),
    # the south-east (docs/notes/southeast.md)
    ('banpo', '반포·잠원', 37.5065, 127.0030, '서초구'),
    ('seocho', '서초·교대', 37.4925, 127.0130, '서초구'),
    ('sinsa', '신사·압구정', 37.5200, 127.0230, '강남구'),
    ('cheongdam', '청담', 37.5220, 127.0470, '강남구'),
    ('gangnam', '강남역·역삼', 37.5000, 127.0310, '강남구'),
    ('samseong', '삼성·대치', 37.5080, 127.0600, '강남구'),
    ('jamsil', '잠실', 37.5110, 127.0830, '송파구'),
    ('seokchon', '석촌·송파', 37.5090, 127.1060, '송파구'),
]
GU = {'영등포구', '용산구', '은평구', '서초구', '강남구', '송파구'}
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574


def xz(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def in_ring(p, ring):
    x, z = p
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, zi = ring[i]
        xj, zj = ring[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi:
            c = not c
        j = i
    return c


def main():
    sangga, subway, extent, out = sys.argv[1:5]
    ext = json.load(open(extent, encoding='utf-8'))
    districts = [(p['gu'], [xz(a, b) for a, b in p['ring']]) for p in ext['polys'] if p['gu'] in GU]
    centres = [(a[0], xz(a[2], a[3]), a[4]) for a in AREAS]

    def area_of(lat, lon):
        p = xz(lat, lon)
        gu = next((g for g, r in districts if in_ring(p, r)), None)
        if gu is None:
            return None
        best = min((c for c in centres if c[2] == gu), key=lambda c: max(abs(p[0] - c[1][0]), abs(p[1] - c[1][1])))
        return best[0]

    # 행정동 centroids and trade mix from the register (rows with coordinates, in the three 구).
    dong_pts = defaultdict(list)
    dong_gu = {}
    mix = defaultdict(Counter)
    rows = defaultdict(int)
    with open(sangga, encoding='utf-8-sig', errors='ignore') as f:
        rd = csv.DictReader(f)
        for r in rd:
            if r['시군구명'] not in GU:
                continue
            try:
                lat, lon = float(r['위도']), float(r['경도'])
            except ValueError:
                continue
            code = r['행정동코드'][:8]
            dong_pts[(code, r['행정동명'])].append((lat, lon))
            dong_gu[code] = r['시군구명']
            a = area_of(lat, lon)
            if a:
                mix[a][r['상권업종대분류명']] += 1
                rows[a] += 1
    dongs = []
    for (code, name), pts in sorted(dong_pts.items()):
        lat = sum(p[0] for p in pts) / len(pts)
        lon = sum(p[1] for p in pts) / len(pts)
        x, z = xz(lat, lon)
        dongs.append({'name': name, 'code': code, 'gu': dong_gu[code], 'x': round(x), 'z': round(z), 'area': area_of(lat, lon), 'stores': len(pts)})

    # Stations (OSM railway=station nodes) inside the three 구, one per name.
    j = json.load(open(subway, encoding='utf-8'))
    seen = {}
    for e in j['elements']:
        t = e.get('tags', {})
        if e['type'] != 'node' or t.get('railway') != 'station':
            continue
        name = t.get('name', '')
        name = '서울역' if name == '서울' else name
        a = area_of(e['lat'], e['lon'])
        if not a or not name or name in seen:
            continue
        x, z = xz(e['lat'], e['lon'])
        seen[name] = {'name': name, 'x': round(x), 'z': round(z), 'area': a}
    stations = sorted(seen.values(), key=lambda s: (s['area'], s['name']))

    areas = []
    for a in AREAS:
        tot = sum(mix[a[0]].values()) or 1
        areas.append({
            'id': a[0], 'name': a[1], 'gu': a[4], 'origin': [a[2], a[3]],
            'stores': rows[a[0]],
            'mix': {k: round(100 * v / tot, 1) for k, v in mix[a[0]].most_common(8)},
            'dongs': sorted({d['code'] for d in dongs if d['area'] == a[0]}),
        })
    doc = {
        '_doc': 'tools/world/areas.py. 행정동 중심·업종 비율: 소상공인시장진흥공단 상가(상권)정보 2026-09-30 (공공데이터포털). 역: OpenStreetMap(ODbL). 구 경계: OpenStreetMap via Nominatim(ODbL). 좌표는 홍대입구역 원점 월드 미터(x 동쪽, z 남쪽).',
        'areas': areas,
        'dongs': dongs,
        'stations': stations,
        'districts': [{'gu': p['gu'], 'ring': p['ring']} for p in ext['polys'] if p['gu'] in GU or p['gu'] == '마포구'],
    }
    if len(sys.argv) > 5:
        was = json.load(open(sys.argv[5], encoding='utf-8'))
        gus = {p['gu'] for p in ext['polys']}
        doc['areas'] = was['areas'] + [a for a in areas if a['gu'] in gus and a['id'] not in {q['id'] for q in was['areas']}]
        doc['dongs'] = was['dongs'] + [d for d in dongs if d['gu'] in gus and d['area'] and d['code'] not in {q['code'] for q in was['dongs']}]
        doc['stations'] = was['stations'] + [q for q in stations if q['name'] not in {w['name'] for w in was['stations']}]
        doc['districts'] = was['districts'] + [q for q in doc['districts'] if q['gu'] in gus and q['gu'] not in {w['gu'] for w in was['districts']}]
    json.dump(doc, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    for a in areas:
        print(a['id'], a['stores'], len(a['dongs']), a['mix'])
    print(len(dongs), 'dongs', len(stations), 'stations:', ' '.join(s['name'] for s in stations))


main()
