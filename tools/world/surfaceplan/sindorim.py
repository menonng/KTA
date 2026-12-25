"""신도림: line 1's part at street level, laid into the station's plan (tools/world/stationplan/specs/sindorim.py makes the underground).
usage: python3 -I sindorim.py <the underground's plan.json> <out.json>
Frame: u along line 1 towards 영등포, v across it towards the south; origin (-3013, 5342). Metres.
OSM (ODbL): platforms, tracks, the station building's outline over the tracks, exits. The operator's guide map: which stair reaches what,
the hall's storeys, gates, lifts. The middle pair of tracks (platforms 2 and 3) has the trains; 1 and 4 stand beside theirs."""
import json, math, sys
n = math.hypot(.875, .485)
A = (.875 / n, -.485 / n)
O = (-3013.0, 5342.0)
HI, HALL, TOP = 1.365, 7.0, 12.8
w = lambda u, v: [round(O[0] + A[0] * u - A[1] * v, 2), round(O[1] + A[1] * u + A[0] * v, 2)]
def ccw(p):
    q = [w(*a) for a in p]
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
box = lambda u0, v0, u1, v1: ccw([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
p = json.load(open(sys.argv[1]))
old = lambda i: i in ('1-1', '1-2', '1-3', '1-2F', '1-3F')

# --- platforms: OSM's, their edges drawn to the tracks (1.85 m to a track's middle)
E2 = [(-96, 3.3), (-69, 2.2), (-4.7, 1.155), (131, 3.355), (249.8, 5.25)]
E3 = [(-94.8, 12.8), (-69, 10.7), (-4.7, 9.645), (131, 11.845), (249.7, 13.75)]
P1 = [(-146, -3.3), (-98, -8.8), (-27.2, -11.5), (72.8, -11.4), (72.8, -23.3), (-2.2, -23.6), (-2.2, -35.3), (-25.8, -35.5), (-25.8, -23.3), (-98.6, -20.2), (-147.4, -13)]
P2 = E2 + [(249.9, -4.8), (72, -7.6), (-4.5, -7.7), (-69.3, -5.5), (-96.5, -3.5)]
P3 = E3 + [(249.8, 22.3), (-5.3, 18.9), (-69.1, 19.3), (-94.2, 21)]
ax = [round(A[0], 4), round(A[1], 4)]
def floor(id, role, y, clear, o, paid=(), **k):
    return dict(id=id, line=1, role=role, y=y, clear=clear, outline=ccw(o), holes=[], paid=[ccw(q) for q in paid], steps=[], axis=ax, **k)
# the hall: the map's building over the tracks, its arms to exits 4, 5 and 6
hall = [(2.4, 40.5), (-16.3, 40.5), (-16.3, 33.9), (2.4, 33.9), (2.4, -21.2), (-5.2, -21.2), (-5.2, -25), (-17.6, -25), (-40.3, -40.1), (-36.1, -46.5), (-21.4, -37.1),
        (-15.6, -40.9), (4, -40), (4, -35.3), (9.2, -35), (12.3, -43.4), (19.5, -40.8), (16.4, -31.6), (19.4, -32.6), (29.2, -33.2), (33.8, -30.1), (36.4, -26.8), (41, -26.1),
        (42.7, -24.7), (42.5, 16.2), (37.7, 16.2), (37.7, 40.5)]
paid = [(2.4, -21.2), (27, -21.2), (27, 22), (2.4, 22)]
p['floors'] = [f for f in p['floors'] if not old(f['id'])] + [
    floor('1-1', 'platform', HI, 4.6, P1, [P1], open=True), floor('1-2', 'platform', HI, 4.6, P2, [P2], open=True), floor('1-3', 'platform', HI, 4.6, P3, [P3], open=True),
    floor('1-2F', 'hall', HALL, 3.4, hall, [paid]), floor('1-3F', 'hall', TOP, 2.8, [(18, 8.3), (30, 8.3), (30, 27), (18, 27)])]
p['platforms'] = [q for q in p['platforms'] if q['line'] != 1] + [
    {'line': 1, 'form': 'side', 'floors': ['1-2', '1-3'], 'axis': [w(-69, 6.45), w(-4.7, 5.4), w(131, 7.6)], 'edge': 4.245}]

# --- stairs, exits
def flight(a, b, P, wd, form='stair'):
    return {'from': a, 'to': b, 'path': [w(u, v) + [y] for u, v, y in P], 'w': wd, 'form': form}
def turned(u0, u1, v, y0, y1):
    m, h, d = (u0 + u1) / 2, (y0 + y1) / 2, .65 if u1 > u0 else -.65
    return [(u0, v, y0), (m - d, v, h), (m + d, v, h), (u1, v, y1)]
keep = []
for s in p['stairs']:
    if old(s['from']): continue
    if old(s['to']):                                    # from the hall below: its head at the platform's height
        s['path'] = [q if abs(q[2] - 1.1) > .02 else q[:2] + [HI] for q in s['path']]
    keep.append(s)
p['stairs'] = keep + [flight(f, '1-2F', turned(-8.8, 2.9, v, HI, HALL), 3.4) for f, v in (('1-1', -18.1), ('1-2', -4.0), ('1-3', 14.2))] + [
    flight('1-2F', '1-3F', [(24, -3, HALL), (24, 8.8, TOP)], 2.4, 'up+down')]
OUT = {'4': [(-15.9, 37.2, HALL), (-30.5, 37.2, 0)], '5': [(-37.8, -43.0, HALL), (-50, -50.9, 0)], '6': [(15.7, -41.6, HALL), (20.85, -55.2, 0)]}
for e in p['exits']:
    if e['no'] in OUT: e['path'] = [w(u, v) + [y] for u, v, y in OUT[e['no']]]

# --- gates, lifts, rooms, columns
gate = lambda a, b, n, into: {'floor': '1-2F', 'line': 1, 'a': w(*a), 'b': w(*b), 'lanes': n, 'into': w(*into)}
p['gates'] = [g for g in p['gates'] if not old(g['floor'])] + [gate((27, -20), (27, -11), 9, (23, -15.5)), gate((27, 6), (27, 14), 8, (23, 10))]
lifts = []
for l in p['lifts']:
    if '1-2F' in l['floors']:
        l['floors'] = [f for f in l['floors'] if f != '1-2F']
        if 'street' in l['floors']: continue
    lifts.append(l)
yaw = round(math.atan2(A[0], A[1]), 4)
p['lifts'] = lifts + [{'at': w(24, v), 'yaw': yaw, 'floors': [f, '1-2F']} for f, v in (('1-2', -2.8), ('1-3', 15.6))] + [
    {'at': w(1.5, -38.2), 'yaw': yaw, 'floors': ['street', '1-2F']}, {'at': w(-6, 39.2), 'yaw': yaw, 'floors': ['street', '1-2F']}]
room = lambda f, k, b, d, **q: {'floor': f, 'kind': k, 'poly': box(*b), 'door': w(*d), **q}
p['rooms'] = [r for r in p['rooms'] if not old(r['floor'])] + [
    room('1-2F', 'office', (29, 24, 37.6, 40.4), (29, 30), desk=True), room('1-2F', 'toilet', (12, 32, 24, 40.4), (18, 32)),
    room('1-3F', 'office', (30.1, 8.3, 40, 20), (30.1, 14)), room('1-3F', 'toilet', (18, 27.1, 30, 33), (24, 27.1))]
cols = [c for c in p['columns'] if not old(c['floor'])]
col = lambda f, u, v, form, size: cols.append({'floor': f, 'at': w(u, v), 'form': form, 'size': size})
mid = {'1-1': [(-140, -8.5), (-98, -14.5), (-27, -17.4), (73, -17.4)], '1-2': [(-96, 0), (-69, -1.6), (-4.6, -3.3), (72, -2.6), (250, .2)], '1-3': [(-94, 17), (-69, 15), (-5, 14.3), (250, 18)]}
busy = {'1-1': ((-10.5, 5), (-22, -14)), '1-2': ((-38.5, -16), (-10.5, 21), (22, 26)), '1-3': ((-39, -16), (-10.5, 21), (22, 26))}
def across(L, u):
    for (a, b), (c, d) in zip(L, L[1:]):
        if a <= u <= c: return b + (d - b) * (u - a) / (c - a)
for f, L in mid.items():
    for k in range(-14, 25):
        u = k * 10 + 3
        if across(L, u) is None or any(a - 1 < u < b + 1 for a, b in busy[f]): continue
        col(f, u, across(L, u), 'round', .8 if 2 < u < 43 else .45)
for u in (12, 34):
    for v in (-10, 4, 18): col('1-2F', u, v, 'round', .8)
p['columns'] = cols
p['ceil'] = [c for c in p['ceil'] if not old(c['floor'])]

# --- what stands in the street
def strip(E, F, u0, u1):                                # the platform between u0 and u1: its two edges as lines u -> v
    us = sorted({u0, u1} | {u for u, _ in E + F if u0 < u < u1})
    return ccw([(u, across(E, u)) for u in us] + [(u, across(F, u)) for u in us[::-1]])
edges = {'1-1': ([(-146, -3.3), (-98, -8.8), (-27.2, -11.5), (72.8, -11.4)], [(-147.4, -13), (-98.6, -20.2), (-25.8, -23.3), (72.8, -23.3)]),
         '1-2': (E2, [(-96.5, -3.5), (-69.3, -5.5), (-4.5, -7.7), (72, -7.6), (249.9, -4.8)]), '1-3': (E3, [(-94.8, 21), (-69.1, 19.3), (-5.3, 18.9), (249.8, 22.3)])}
canopy = [{'floor': f, 'poly': strip(*edges[f], u0, u1), 'y': y} for f, L in (
    ('1-1', ((-145.9, -10, HI + 4.4), (-10, 2.2, 9.9), (43.2, 72.7, HI + 4.4))), ('1-2', ((-95.9, -10, HI + 4.4), (-10, 2.2, 9.9), (43.2, 249.7, HI + 4.4))),
    ('1-3', ((-94.1, -10, HI + 4.4), (-10, 2.2, 9.9), (43.2, 249.6, HI + 4.4)))) for u0, u1, y in L]
part = lambda o, under=0, top=0, hall=0: {'poly': ccw(o), 'under': under, 'top': top, 'hall': hall}
p['surface'] = {
    'building': {'at': w(20, 0), 'parts': [
        part([(2.2, 41.4), (2.2, -21.3), (4, -35.3), (9, -35.1), (16.2, -31.5), (19.4, -32.8), (29.4, -33.4), (34, -30.3), (36.5, -27), (41.2, -26.3), (43, -24.8), (42.8, 16.4), (38, 16.4), (37.8, 41.4)], 15.8, 17.2, 6.1),
        part([(2.2, 41.2), (-16.4, 41.2), (-16.4, 33.6), (2.2, 33.6)], 10.6, 11.4, 6.1),
        part([(-16.4, 41.2), (-44.4, 40.8), (-44.4, 33.6), (-16.4, 33.6)], 10.6, 11.4),
        part([(2.2, -21.3), (-5.3, -21.4), (-5.2, -25.1), (-17.6, -25.2), (-40.6, -40), (-36.2, -46.8), (-21.4, -37.3), (-15.6, -41.2), (4.1, -40.2), (4, -35.3)], 10.6, 11.4, 6.1),
        part([(-40.6, -40), (-52.5, -47.7), (-48.1, -54.5), (-36.2, -46.8)], 10.6, 11.4),
        part([(9, -35.1), (12.1, -43.6), (19.7, -40.8), (16.2, -31.5)], 10.6, 11.4, 6.1),
        part([(12.1, -43.6), (17.1, -56.7), (24.6, -53.8), (19.7, -40.8)], 10.6, 11.4)]},
    'canopy': canopy, 'tracks': [{'line': 1, 'platform': len(p['platforms']) - 1, 'map': [w(0, 4.75), w(0, 7.7)], 'drop': []}],
    'clear': [[-2977.0, 5455.0]], 'walls': []}           # the register's small house on the stair of exit 2
p['guess'] = [g for g in p['guess'] if 'hall over the tracks' not in g and 'line 1' not in g] + [
    'line 1: heights (hall 7.0 m over the rails, small hall 12.8, roofs)', "line 1: trains only on the middle pair of tracks (platforms 2 and 3), standing between u -69 and 131",
    "hall over the tracks: the map's building outline; inside it gates, paid part, rooms and lifts laid in the operator's map's order", 'lifts between hall and platforms 2 and 3 stand apart from those to the hall below (one shaft on the map)',
    'stairs of exits 4, 5 and 6: 14 m run']
json.dump(p, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
