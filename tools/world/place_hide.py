"""Leave out of the map the buildings that are built by hand after photographs
(web/src/render/photoplaces.ts): their points go into data/seoul.campus.json's list of hidden
buildings (kta_core::campus). Run again after tools/world/campus_osm.py; a second run changes
nothing.   python3 -I tools/world/place_hide.py web/public/data/seoul.campus.json"""
import json, sys

HIDE = [
    (4484.6, -1546.5), (4484.6, -1569.9),  # 광화문광장: the shop building and the one with the clock
    (4538.0, -1726.4),  # 광화문광장: the seated king's plinth, a two-storey house in the map (render/placefigures.ts)
    (5023.9, -1527.8), (5009.1, -1492.4),  # 종각: the white tower and its wing
    (5100.8, -1574.0), (5100.5, -1561.4), (5123.7, -1619.4), (5131.7, -1565.5), (5158.8, -1566.0), (5183.6, -1553.2),  # the black pair
    # the old houses where the glass pair west of it has stood since 2014
    (4948.9, -1566.9), (4955.0, -1560.3), (4965.7, -1539.1), (4961.5, -1554.7), (4951.9, -1551.2), (4937.9, -1568.6), (4941.5, -1547.0), (4944.5, -1557.1), (4926.1, -1565.0), (4921.1, -1553.2), (4909.4, -1547.5), (4931.3, -1548.0), (4927.1, -1543.5),
    (4955.7, -1540.7), (4910.8, -1534.2), (4931.5, -1513.2), (4912.3, -1518.0), (4924.4, -1537.5), (4934.8, -1534.5), (4928.6, -1526.4), (4950.2, -1532.8), (4943.9, -1530.8), (4940.6, -1537.6), (4949.6, -1537.1), (4947.1, -1518.4), (4942.2, -1524.6),
    (4954.6, -1526.1), (4966.8, -1527.4), (4963.4, -1519.5), (4954.6, -1512.7), (4960.0, -1485.2), (4941.4, -1512.5), (4938.7, -1493.0), (4936.2, -1498.7), (4933.6, -1483.8), (4925.8, -1480.2), (4919.3, -1479.1), (4926.8, -1469.5), (4919.1, -1468.5),
    (4919.5, -1495.0), (4907.6, -1492.0), (4914.5, -1473.6), (4912.4, -1480.2), (4905.4, -1477.3), (4906.0, -1468.7), (4913.8, -1454.1), (4907.0, -1456.2), (4926.4, -1455.9), (4939.4, -1454.9), (4947.4, -1460.0), (4954.5, -1453.3), (4966.0, -1455.4),
    (5110.4, -1973.0), (5106.0, -1960.0),  # 인사동: the grey house and the office tower
    (4477.0, -671.4), (4462.0, -660.0), (4472.0, -681.0), (4485.0, -704.0), (4418.0, -672.0),  # 세종대로 80, over the road
]
path = sys.argv[1]
d = json.load(open(path))
f = d['flat']
i = 1
for _ in range(int(f[0])):
    i += 2 + 2 * int(f[i + 1])
n = int(f[i])
have = [(f[i + 1 + 2 * k], f[i + 2 + 2 * k]) for k in range(n)]
new = [p for p in HIDE if p not in have]
d['flat'] = f[:i] + [n + len(new)] + [v for p in have + new for v in p] + f[i + 1 + 2 * n:]
raw = open(path).read()
json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{n} hidden before, {len(new)} added; {len(raw)} -> {len(open(path).read())} bytes')
