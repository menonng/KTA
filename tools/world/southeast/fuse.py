"""The buildings of the south-east as rows kta-datatool reads (height, floors, kind, outline), from open data:
outlines Overture Maps 2026-12-16 (OpenStreetMap ODbL + Shi et al. 10.5281/zenodo.8174931 CC BY 4.0); height and floors
OpenStreetMap where tagged, else estimated from 3D-GloBFP (CC BY 4.0), the footprint, the shops registered on its floors
(소상공인시장진흥공단 상가정보) and the distance to a main road: a model fitted to the register of the old map and to what
OpenStreetMap knows here."""
import os
REPO = os.environ.get('REPO', '.')  # (run from the work folder: README.md)
import csv, re, math, json, sys
import xml.etree.ElementTree as ET
import numpy as np, duckdb, shapely
from shapely.strtree import STRtree
from sklearn.ensemble import HistGradientBoostingRegressor as R, HistGradientBoostingClassifier as C
K = 88250.0, 110574.0
W = REPO + '/'
num = lambda s: float(re.match(r'\s*([\d.]+)', s).group(1)) if s and re.match(r'\s*\d', s) else None
M = lambda g: shapely.transform(g, lambda a: a * np.array(K))
# OpenStreetMap's own tags
root = ET.parse('data-src/osm/se.osm').getroot()
node = {n.get('id'): (float(n.get('lon')) * K[0], float(n.get('lat')) * K[1]) for n in root.iter('node')}
tags = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
T, parts, major = {}, [], []
for w in root.iter('way'):
    t = tags(w); pts = [node[d.get('ref')] for d in w.findall('nd') if d.get('ref') in node]
    if 'building' in t or 'building:part' in t: T['w' + w.get('id')] = t
    if 'building:part' in t and len(pts) > 3 and pts[0] == pts[-1]: parts.append((t, shapely.Polygon(pts)))
    if t.get('highway') in ('primary', 'trunk', 'secondary', 'motorway') and len(pts) > 1 and 'tunnel' not in t: major.append(shapely.LineString(pts))
for r in root.iter('relation'):
    t = tags(r)
    if 'building' in t or t.get('type') == 'building': T['r' + r.get('id')] = t
road = STRtree(major)
c = duckdb.connect(); c.execute('load spatial')
rows = c.execute("select wkt, name, height, num_floors, class, subtype, is_underground, min_height, sources[1].dataset, sources[1].record_id from 'ov_b.parquet'").fetchall()
B = []
for wkt, name, h, fl, cl, sub, und, mh, ds, rid in rows:
    g = shapely.from_wkt(wkt)
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda p: p.area)
    g = M(shapely.Polygon(g.exterior))
    if not g.is_valid: g = g.buffer(0); g = max(g.geoms, key=lambda p: p.area) if g.geom_type == 'MultiPolygon' else g
    t = T.get((rid or '').split('@')[0], {}) if ds == 'OpenStreetMap' else {}
    bt = t.get('building', 'yes')
    if g.area < 12 or und or (mh or 0) > 3 or bt in ('roof', 'no', 'construction', 'canopy', 'shelter', 'carport') or cl in ('roof', 'shelter') or t.get('location') == 'underground' or (num(t.get('layer')) or 0) < 0: continue
    B.append(dict(g=g, name=t.get('name') or name or '', h=num(t.get('height')) or h, fl=num(t.get('building:levels')) or fl, bt=bt, osm=ds == 'OpenStreetMap', rid=rid, t=t))
print(len(rows), 'outlines,', len(B), 'kept')
# parts give a building its top where it has none
tp = STRtree([b['g'] for b in B])
for t, p in parts:
    h, fl = num(t.get('height')), num(t.get('building:levels'))
    for i in tp.query(p.representative_point(), predicate='intersects'):
        b = B[i]
        if h: b['ph'] = max(b.get('ph', 0), h)
        if fl: b['pf'] = max(b.get('pf', 0), fl)
for b in B: b['h'] = b['h'] or b.get('ph'); b['fl'] = b['fl'] or b.get('pf')
# shops
S = []
with open([*__import__('glob').glob('biz/x/*서울*.csv')][0], encoding='utf-8') as f:
    for r in csv.DictReader(f):
        try: lo, la = float(r['경도']), float(r['위도'])
        except ValueError: continue
        S.append((lo, la, r))
print(len(S), 'shops in Seoul')
old = []
for l in open(W + 'data-src/gis/seoul_buildings.tsv', encoding='utf-8'):
    if l[0] == '#': continue
    h, fl, k, p = l.rstrip('\n').split('\t'); fl = int(float(fl))
    q = [tuple(map(float, a.split(',')))[::-1] for a in p.split(';')]
    if fl < 1 or len(q) < 4: continue
    g = M(shapely.Polygon(q))
    if g.is_valid and g.area >= 12: old.append(dict(g=g, fl=fl, h=float(h), k=int(k)))
CAT = ('음식', '소매', '교육', '과학·기술', '부동산', '보건의료', '수리·개인', '숙박', '예술·스포츠', '시설관리·임대')
def feats(L, glof, box, with_road):
    G = [b['g'] for b in L]; t = STRtree(G); n = len(L)
    X = np.full((n, 11 + len(CAT)), np.nan); X[:, 3:7] = 0; X[:, 11:] = 0
    gl = [(a, M(shapely.from_wkt(b))) for a, b in c.execute(f"select Height, st_astext(geom) from st_read('{glof}') where st_intersects(geom, st_makeenvelope({box}))").fetchall()] if isinstance(glof, str) else glof
    gt = STRtree([g for _, g in gl]); gh = np.array([h for h, _ in gl]); gg = np.array([g for _, g in gl])
    for i, g in enumerate(G):
        X[i, 1] = g.area; X[i, 2] = g.area / max(1, g.length) ** 2
        j = gt.query(g, predicate='intersects')
        if len(j):
            a = shapely.area(shapely.intersection(gg[j], g)); k = a > 0.15 * g.area
            if k.any(): X[i, 0] = (gh[j][k] * a[k]).sum() / a[k].sum()
    ps = [(shapely.Point(lo * K[0], la * K[1]), r) for lo, la, r in S if box4(box)[0] < lo < box4(box)[2] and box4(box)[1] < la < box4(box)[3]]
    tops = {}
    idx, d = t.query_nearest([p for p, _ in ps], max_distance=6, return_distance=True, all_matches=False)
    for q, i in zip(*idx):
        r = ps[q][1]; f = r['층정보'].strip()
        X[i, 3] += 1
        v = num(f)
        if v and v < 70: tops.setdefault(i, []).append(v); X[i, 5] += v > 1; X[i, 6] += v >= 4
        for q2, cn in enumerate(CAT):
            if r['상권업종대분류명'].startswith(cn): X[i, 11 + q2] += 1
    for i, v in tops.items(): v.sort(); X[i, 4] = v[-2] if len(v) > 1 else min(v[0], 9)  # (one shop alone may be an error)
    if with_road:
        idx, d = road.query_nearest([g.centroid for g in G], return_distance=True, all_matches=False); X[idx[0], 7] = d
    cen = shapely.centroid(G); pt = STRtree(cen)
    for i in range(n):  # the neighbourhood: coarse height and footprint of what is round it
        j = pt.query(cen[i].buffer(70), predicate='intersects'); j = j[j != i]
        if len(j): X[i, 8] = np.nanmean(X[j, 0]) if np.isfinite(X[j, 0]).any() else np.nan; X[i, 9] = np.median(X[j, 1]); X[i, 10] = len(j)
    return X
box4 = lambda s: [float(v) for v in s.split(',')]
glo_se = [(a, M(shapely.from_wkt(b))) for a, b in c.execute("select Height, wkt from 'glo.parquet'").fetchall()]
X1 = feats(B, glo_se, '126.985,37.484,127.118,37.548', True)
X0 = feats(old, 'glo/a/2423_126.25_37.5_127.5_38.75_KN_KS.shp', '126.90,37.5418,127.015,37.58', False)
y0 = np.log([b['fl'] for b in old])
fl1 = np.array([b['fl'] or (b['h'] and max(1, round((b['h'] - 0.6) / 3.4))) or np.nan for b in B], float); known = np.isfinite(fl1) & (fl1 > 0)
y1 = np.log(np.where(known, fl1, 1))
rng = np.random.RandomState(1); fold = rng.randint(0, 5, len(B)); kn = np.nonzero(known)[0]
mk = lambda: R(max_iter=350, learning_rate=0.06, max_leaf_nodes=24, min_samples_leaf=25, loss='absolute_error')
fit = lambda m: mk().fit(np.vstack([X0, X1[m]]), np.concatenate([y0, y1[m]]), sample_weight=np.concatenate([np.full(len(y0), 0.5), np.full(len(m), 2.0)]))
pr = np.zeros(len(B))
for f in range(5): pr[kn[fold[kn] == f]] = fit(kn[fold[kn] != f]).predict(X1[kn[fold[kn] == f]])
e = np.exp(pr[kn]) - fl1[kn]; print('held-out here: floors off by', np.percentile(np.abs(e), [50, 75, 90]).round(1), 'bias', np.median(e).round(2), 'corr', np.corrcoef(pr[kn], y1[kn])[0, 1].round(3))
for lo, hi in ((1, 3), (4, 5), (6, 9), (10, 15), (16, 25), (26, 70)):
    m = (fl1[kn] >= lo) & (fl1[kn] <= hi); print(f'  {lo}-{hi}: {m.sum()} known, estimate median {np.median(np.exp(pr[kn][m])):.1f} of {np.median(fl1[kn][m]):.0f}')
m = fit(kn); est = np.exp(m.predict(X1))
# an unknown block of flats among known ones: its neighbours' floors
flats = [i for i, b in enumerate(B) if b['bt'] == 'apartments' and known[i]]; ft = STRtree([B[i]['g'].centroid for i in flats])
for i, b in enumerate(B):
    if known[i] or b['bt'] != 'apartments': continue
    j = [flats[q] for q in ft.query(b['g'].centroid.buffer(160), predicate='intersects') if 0.6 < B[flats[q]]['g'].area / b['g'].area < 1.7]
    if j: est[i] = np.median(fl1[j]); b['near'] = 1
est = np.maximum(est, X1[:, 4])  # (a shop is registered up there)
# small things of a housing estate or a parish, whatever stands round them
for i, b in enumerate(B):
    if not known[i] and re.search(r'(어린이집|유치원|경로당|노인정|커뮤니티|주민센터|복지관|관리사무소|관리동|교회|성당|도서관|상가|독서실|치안센터|파출소|우체국|사$|헌$)', b['name']): est[i] = min(est[i], 5 if b['g'].area > 400 else 3)
# looked up (storeys, metres): what the estimates cannot know
SURE = {'롯데월드': (9, 42.0), '도심공항타워': (20, 82.0), 'Lotte World Tower': (123, 555.0)}
for i, b in enumerate(B):
    if b['name'] in SURE: fl1[i], b['h'] = SURE[b['name']]; known[i] = True
# what it is
KIND = dict(apartments=5, residential=1, house=1, detached=1, terrace=1, semidetached_house=1, dormitory=1, office=6, commercial=2, retail=2, hotel=2, mixed=2, supermarket=2, industrial=7, warehouse=7, factory=7, school=3, university=3, college=3, church=3, cathedral=3, temple=3, public=3, civic=3, hospital=3, government=3, library=3, museum=3, kindergarten=3, stadium=3, sports_centre=3, train_station=4, transportation=4)
def kind(b):
    k = KIND.get(b['bt'])
    if k is not None: return k
    if re.search(r'^\d{2,4}동?$|^[A-Z가-라]동$|아파트|캐슬|래미안|자이|푸르지오|힐스테이트|아이파크$|맨션|빌라', b['name']): return 5 if b['g'].area > 250 else 1
    t = b['t']
    if t.get('amenity') in ('school', 'university', 'hospital', 'police', 'fire_station', 'place_of_worship', 'townhall', 'library', 'kindergarten', 'theatre', 'community_centre', 'courthouse'): return 3
    if t.get('office'): return 6
    if t.get('shop') or t.get('tourism') == 'hotel' or t.get('amenity') in ('restaurant', 'cafe', 'bank'): return 2
    return None
k1 = [kind(b) for b in B]; kk = [i for i in range(len(B)) if k1[i] is not None]
fo = np.array([b['fl'] for b in old], float)[:, None]; f1 = np.where(known, fl1, est)[:, None]
w0 = [b['k'] for b in old]
cl = C(max_iter=200, learning_rate=0.08, max_leaf_nodes=20, min_samples_leaf=30).fit(np.vstack([np.hstack([X0, fo]), np.hstack([X1[kk], f1[kk]])]), w0 + [k1[i] for i in kk], sample_weight=[1.0] * len(w0) + [0.5] * len(kk))
guess = cl.predict(np.hstack([X1, f1]))
n = dict(height=0, floors=0, near=0, model=0); hist = np.zeros(8, int); out = open('se_buildings.tsv', 'w', encoding='utf-8'); js = open('se_buildings.jsonl', 'w', encoding='utf-8')
out.write('# ' + __doc__.replace('\n', ' ') + '\n')
for i, b in enumerate(B):
    k = k1[i] if k1[i] is not None else int(guess[i]);     f = max(1, round(fl1[i] if known[i] else est[i]))
    if k1[i] is None and (f >= 9 and b['g'].area > 350 and X1[i, 7] < 120 or f >= 20): k = 6  # (a tower on a main road that nothing names)
    hist[k] += 1
    per = 3.0 if k == 5 else 3.9 if f > 8 and k in (2, 6, 0) else 3.3
    h = b['h'] or f * per + 0.8; src = 'height' if b['h'] else 'floors' if b['fl'] else 'near' if b.get('near') else 'model'; n[src] += 1
    p = list(b['g'].exterior.coords)
    out.write(f"{h:.1f}\t{f}\t{k}\t" + ';'.join(f'{z / K[1]:.7f},{x / K[0]:.7f}' for x, z in p) + '\n')
    q = b['g'].centroid; js.write(json.dumps(dict(x=round(q.x - 126.9254895 * K[0], 1), z=round(37.5572933 * K[1] - q.y, 1), h=round(h, 1), f=f, k=k, src=src, name=b['name'], area=round(b['g'].area), osm=b['rid'] if b['osm'] else ''), ensure_ascii=False) + '\n')
print(n, 'kinds', hist.tolist())
with open('se_stores.tsv', 'w', encoding='utf-8') as o:
    o.write('# lat\tlon\tcat1\tcat2\tcat3\tname\tfloor\taddr\n')
    for lo, la, r in S:
        if 126.985 < lo < 127.118 and 37.484 < la < 37.548: o.write('\t'.join([r['위도'], r['경도'], r['상권업종대분류명'], r['상권업종중분류명'], r['상권업종소분류명'], r['상호명'], r['층정보'], r['도로명주소']]) + '\n')
