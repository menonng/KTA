"""노량진, line 1's part: the station plan of a station at street level ("surface" and "open": station_surface.rs).
usage: python3 -I noryangjin.py <out.json>
Map metres. OSM (ODbL): the four platforms, tracks, the hall over their eastern end, the passage of 2015 under the tracks with its flights, exits 1 and 2.
Photographs (Seoul city's articles 929319 and 930927, 3, looked at; one of the platform, by the user: posts 0.6 m thick about 6 m apart): white panelled passage, stair heads on the platforms, blue sheet roofs.
Line 9's part is not in the tiles: the passage ends north of platform 1."""
import bisect, json, math, sys
HI, H2, B1 = 1.365, 7.0, -3.4
def ccw(q):
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return [list(a) for a in (q if s < 0 else q[::-1])]
# north edge (smaller z) and south edge, west to east
P = {'1-56': ([(1294.8, 4774.0), (1385.4, 4758.2), (1408.7, 4755.1), (1513.0, 4739.6)], [(1295.3, 4777.9), (1514.0, 4747.5)]),
     '1-34': ([(1296.0, 4785.8), (1372.5, 4776.5), (1515.1, 4756.9)], [(1296.7, 4791.5), (1373.4, 4783.2), (1515.8, 4763.2)]),
     '1-2': ([(1296.9, 4799.2), (1374.9, 4791.2), (1516.0, 4771.6)], [(1297.2, 4802.3), (1375.8, 4797.3), (1516.0, 4779.1)]),
     '1-1': ([(1297.8, 4806.4), (1376.4, 4800.3), (1509.1, 4783.6)], [(1297.7, 4809.3), (1377.1, 4805.0), (1414.7, 4800.6), (1509.7, 4788.3)])}
def at(L, x):
    i = min(max(bisect.bisect([q[0] for q in L], x), 1), len(L) - 1)
    (a, b), (c, d) = L[i - 1], L[i]
    return b + (d - b) * (x - a) / (c - a)
mid = lambda k, x: (at(P[k][0], x) + at(P[k][1], x)) / 2
wide = lambda k, x: at(P[k][1], x) - at(P[k][0], x)
floors, canopy, cols, stairs = [], [], [], []
def flight(k, xs, ys, lo, hi):
    w = 1.7 if k == '1-1' else 2.4
    stairs.append({'from': lo, 'to': hi, 'path': [[round(x, 2), round(mid(k, x), 2), round(y, 3)] for x, y in zip(xs, ys)], 'w': w, 'form': 'stair'})
for k, (N, Sx) in P.items():
    ring = ccw(N + Sx[::-1])
    floors.append(dict(id=k, line=1, role='platform', y=HI, clear=4.6, outline=ring, holes=[], paid=[ring], steps=[], axis=[.9905, -.1376], open=True))
    canopy.append({'floor': k, 'poly': ccw([(1416, at(N, 1416)), (1509, at(N, 1509)), (1509, at(Sx, 1509)), (1416, at(Sx, 1416))]), 'y': HI + 4.4})
    cols += [{'floor': k, 'at': [x, round(mid(k, x), 2)], 'form': 'round', 'size': .58} for x in range(1422, 1495, 6)]
    flight(k, (1500.0, 1505.2, 1506.5, 1511.9), (HI, (HI + H2) / 2, (HI + H2) / 2, H2), k, '1-2F')
    m = (HI + B1) / 2
    c = 1396.2 + (mid(k, 1399) - 4757) * .13               # the passage's middle under this platform
    if k != '1-1': flight(k, (c - 1.2, c - 5.6, c - 6.9, c - 11.3), (B1, m, m, HI), '1-B1', k)
    flight(k, (c + 1.2, c + 5.6, c + 6.9, c + 11.3), (B1, m, m, HI), '1-B1', k)
hall = ccw([(1511.4, 4722.8), (1534.7, 4719.8), (1539.5, 4758.0), (1562.5, 4756.0), (1566.2, 4786.6), (1541.0, 4789.6), (1529.6, 4786.4), (1511.4, 4788.0)])
floors.append(dict(id='1-2F', line=1, role='hall', y=H2, clear=3.4, outline=hall, holes=[], paid=[ccw([(1511.4, 4722.8), (1534.7, 4719.8), (1539.5, 4758.0), (1541.0, 4789.6), (1529.6, 4786.4), (1511.4, 4788.0)])], steps=[], axis=[.9905, -.1376]))
low = ccw([(1392.4, 4753.5), (1399.4, 4752.6), (1406.4, 4806.0), (1399.4, 4806.9)])
floors.append(dict(id='1-B1', line=1, role='passage', y=B1, clear=2.7, outline=low, holes=[], paid=[low], steps=[], axis=[.13, .9915]))
exits = [{'no': '1', 'osm': 1, 'floor': '1-2F', 'path': [[1547, 4788.2, H2], [1547, 4794.5, 3.5], [1547, 4796.6, 3.5], [1544.6, 4796.6, 3.5], [1538.3, 4796.6, 0]], 'w': 3.0, 'form': 'stair'},
         {'no': '2', 'osm': 2, 'floor': '1-2F', 'path': [[1556, 4787.2, H2], [1556, 4793.5, 3.5], [1556, 4794.8, 3.5], [1556, 4801.1, 0]], 'w': 4.0, 'form': 'stair'}]
plan = {'name': '노량진', 'lines': [1], 'source': {'map': 'none (OSM, photographs)', 'photos': 3, 'fit': {'residual_m': 0.0, 'exits_used': 2}}, 'floors': floors, 'stairs': stairs, 'exits': exits,
        'gates': [{'floor': '1-2F', 'line': 1, 'a': [1539.5, 4758.0], 'b': [1541.0, 4789.6], 'lanes': 10, 'into': [1534, 4774]}], 'lifts': [],
        'rooms': [{'floor': '1-2F', 'kind': 'office', 'poly': ccw([(1549, 4757.2), (1562.5, 4756.0), (1563.1, 4761), (1549.6, 4762.2)]), 'door': [1556.3, 4761.6], 'desk': True},
                  {'floor': '1-2F', 'kind': 'toilet', 'poly': ccw([(1522, 4721.4), (1534.7, 4719.8), (1535.4, 4725.4), (1522.7, 4727)]), 'door': [1529, 4726.2]}],
        'columns': cols, 'ceil': [],
        'platforms': [{'line': 1, 'form': 'island', 'floors': ['1-34', '1-2', '1-1', '1-56'], 'axis': [[1300, round(mid('1-34', 1300), 2)], [1373, round(mid('1-34', 1373), 2)], [1500, round(mid('1-34', 1500), 2)]], 'edge': 2.85}],
        'surface': {'station': [1460.6, 4768.0], 'building': {'at': [1536, 4760], 'parts': [{'poly': hall, 'under': 10.6, 'top': 12.4, 'hall': 6.1}]},
                    'tracks': [{'line': 1, 'platform': 0, 'map': [[1499.4, 4757.1], [1501.3, 4768.1]], 'drop': []}], 'clear': [], 'walls': [], 'canopy': canopy},
        'guess': ["the hall's inside: gates, rooms, one flight to each platform, 7.0 m over the street", 'exits 1 and 2: places near OSM\'s, the way their stairs run', 'the passage 3.4 m under the street, 7 m wide',
                  "line 1's trains stop at platforms 3 and 4 only; a gate straight from platform 1 to the street is known to be there and left out"]}
json.dump(plan, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
