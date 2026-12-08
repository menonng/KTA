"""Build web/src/data/regions.json: per-region population and traffic profiles from open data.

Inputs (not committed, large raw files):
  1. Seoul living population by 행정동, one month (data.seoul.go.kr OA-14991, LOCAL_PEOPLE_DONG_YYYYMM.csv)
  2. Text of "2024 서울특별시 교통량 조사자료.pdf" (data.seoul.go.kr OA-15064), from `pdftotext -layout`

Usage: python3 -I region_stats.py LOCAL_PEOPLE_DONG_202511.csv traffic2024.txt out.json [areas.json]
(pass - for the traffic text to keep the traffic profile already in out.json; areas.json is
web/src/data/west_areas.json from tools/world/areas.py, whose areas are added as regions: their
행정동 and, as the core, the 행정동 with the most register rows)

Both datasets are 공공누리 1유형 (attribution); the output keeps only aggregates.
"""
import csv, datetime, json, re, sys
from collections import defaultdict

# Regions are groups of 행정동. Later regions (중구, 김포공항, 인천공항) are added here.
REGIONS = {
    'hongdae': {
        'name': '홍대',
        'gu': '마포구',
        # The playable map is mostly 서교동; 합정동 and 연남동 border it.
        'core': '11440660',
        'dongs': {'11440660': '서교동', '11440680': '합정동', '11440710': '연남동'},
        'center': [37.5571, 126.9245],
    },
    'junggu': {
        'name': '명동·시청·을지로',
        'gu': '중구',
        # The map runs from 시청 to 명동 and 서울역: 명동 is where the street crowd is.
        'core': '11140550',
        'dongs': {'11140520': '소공동', '11140540': '회현동', '11140550': '명동', '11140605': '을지로동', '11140680': '중림동'},
        'center': [37.5636, 126.9820],
    },
}
# Ten-year groups (the source bands are 0-9, 10-14, 15-19, ..., 65-69, 70+).
AGE_GROUPS = [('child', 0, 10), ('10s', 10, 20), ('20s', 20, 30), ('30s', 30, 40), ('40s', 40, 50), ('50s', 50, 60), ('60s', 60, 70), ('70up', 70, 200)]


def living_population(path):
    want = {c: r for r, reg in REGIONS.items() for c in reg['dongs']}
    f = open(path, encoding='utf-8-sig', errors='ignore')
    rd = csv.reader(f)
    head = [h.strip().strip('"') for h in next(rd)]
    agecols = []
    for i, h in enumerate(head):
        m = re.match(r'(남자|여자)(\d+)세', h)
        if m:
            agecols.append((i, 'm' if m.group(1) == '남자' else 'f', int(m.group(2))))
    tot = defaultdict(float)
    n = defaultdict(int)
    ages = defaultdict(float)
    for row in rd:
        code = row[2].strip().strip('"')
        if code not in want:
            continue
        day = row[0].strip().strip('"')
        hour = int(row[1].strip().strip('"'))
        wk = 'weekend' if datetime.date(int(day[:4]), int(day[4:6]), int(day[6:8])).weekday() >= 5 else 'weekday'
        num = lambda s: float(s.strip().strip('"') or 0) if re.fullmatch(r'[\d.]+', s.strip().strip('"') or '0') else 0.0
        tot[(code, wk, hour)] += num(row[3])
        n[(code, wk, hour)] += 1
        for i, sex, a in agecols:
            ages[(code, wk, hour, sex, a)] += num(row[i])
    return tot, n, ages, agecols


def traffic_profile(path):
    """Arterial roads (간선), inbound + outbound, thousand vehicles per hour, 135 survey points."""
    lines = open(path, encoding='utf-8').read().split('\n')
    out = {}
    for key, title in (('weekday', '시간대별 교통특성(주중)'), ('weekend', '시간대별 교통특성(주말)')):
        start = max(i for i, l in enumerate(lines) if title in l and '·' not in l)
        rows = []
        for l in lines[start:start + 60]:
            m = re.match(r'\s*(\d\d)~(\d\d)시\s+(.*)', l)
            if m:
                v = [int(x.replace(',', '')) for x in m.group(3).split()]
                # columns: 전체 도심 시계 교량 간선 도시고속 | 전체 도심 시계 교량 간선 도시고속
                rows.append(v[4] + v[10])
        assert len(rows) == 24, (key, len(rows))
        out[key] = rows
    return out


def main(pop_csv, traffic_txt, out_path):
    tot, n, ages, agecols = living_population(pop_csv)
    res = {
        'sources': {
            'population': '서울시 생활인구(행정동별, 내국인) 2025-11, 서울 열린데이터광장 OA-14991, 공공누리 1유형',
            'traffic': '2024 서울특별시 교통량 조사자료, 서울 열린데이터광장 OA-15064, 간선도로 42개 지점 유입+유출 평균(천대/시), 공공누리 1유형',
        },
        'regions': {},
        'traffic': json.load(open(out_path))['traffic'] if traffic_txt == '-' else {'arterial': traffic_profile(traffic_txt)},
    }
    for rid, reg in REGIONS.items():
        r = {k: reg[k] for k in ('name', 'gu', 'center')}
        r['dongs'] = {}
        for code, name in reg['dongs'].items():
            d = {}
            for wk in ('weekday', 'weekend'):
                d[wk] = [round(tot[(code, wk, h)] / max(1, n[(code, wk, h)])) for h in range(24)]
            # 04시 생활인구 ≈ 상주인구 (사람들이 집에 있는 시간), 최대 ≈ 주간인구.
            d['night'] = min(min(d['weekday']), min(d['weekend']))
            d['day'] = max(max(d['weekday']), max(d['weekend']))
            r['dongs'][code] = {'name': name, **d}
        # Age and sex mix of the core 행정동 between 10 and 22 h (people out and about).
        core = reg['core']
        mix = defaultdict(float)
        for wk, w in (('weekday', 5), ('weekend', 2)):
            for h in range(10, 22):
                cnt = max(1, n[(core, wk, h)])
                for _, sex, a in agecols:
                    g = next(g for g, lo, hi in AGE_GROUPS if lo <= a < hi)
                    mix[f'{sex}_{g}'] += w * ages[(core, wk, h, sex, a)] / cnt
        s = sum(mix.values())
        r['core'] = core
        r['ageSex'] = {k: round(v / s, 4) for k, v in sorted(mix.items())}
        res['regions'][rid] = r
    json.dump(res, open(out_path, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(res['regions']['hongdae']['ageSex'], ensure_ascii=False))
    print(res['traffic'])


def add_areas(path):
    j = json.load(open(path, encoding='utf-8'))
    for a in j['areas']:
        ds = [d for d in j['dongs'] if d['area'] == a['id']]
        if not ds:
            continue
        core = max(ds, key=lambda d: d['stores'])['code']
        REGIONS[a['id']] = {'name': a['name'], 'gu': a['gu'], 'core': core, 'dongs': {d['code']: d['name'] for d in ds}, 'center': a['origin']}


if __name__ == '__main__':
    if len(sys.argv) > 4:
        add_areas(sys.argv[4])
    main(*sys.argv[1:4])
