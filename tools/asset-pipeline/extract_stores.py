"""Stores inside a map from the store register (소상공인시장진흥공단 상가(상권)정보, CSV per 시도).

Usage: python3 extract_stores.py <서울.csv> <out.tsv> [lat0 lat1 lon0 lon1]
The bounds default to the Hongdae map; pass a region's own (its OSM bounds) for another.
"""
import csv, sys, collections
src, out = sys.argv[1], sys.argv[2]
LAT0, LAT1, LON0, LON1 = (float(v) for v in sys.argv[3:7]) if len(sys.argv) >= 7 else (37.5525, 37.5610, 126.918, 126.930)
rows = []
with open(src, encoding='utf-8') as f:
    r = csv.DictReader(f)
    for d in r:
        try: lat, lon = float(d['위도']), float(d['경도'])
        except: continue
        if LAT0 <= lat <= LAT1 and LON0 <= lon <= LON1:
            rows.append(d)
print('stores in map:', len(rows))
c1 = collections.Counter(d['상권업종대분류명'] for d in rows)
print(c1.most_common())
c2 = collections.Counter(d['상권업종중분류명'] for d in rows)
print(c2.most_common(25))
c3 = collections.Counter(d['상권업종소분류명'] for d in rows)
print(c3.most_common(40))
cv = [d for d in rows if d['상권업종소분류명'] == '편의점']
print('편의점', len(cv), collections.Counter(d['상호명'].split()[0][:6] for d in cv).most_common(10))
fl = collections.Counter(d['층정보'] for d in rows)
print('floors', fl.most_common(10))
with open(out, 'w', encoding='utf-8') as o:
    o.write('# lat\tlon\tcat1\tcat2\tcat3\tname\tfloor\taddr\n')
    for d in rows:
        o.write('\t'.join([d['위도'], d['경도'], d['상권업종대분류명'], d['상권업종중분류명'], d['상권업종소분류명'], d['상호명'], d['층정보'], d['도로명주소']]) + '\n')
