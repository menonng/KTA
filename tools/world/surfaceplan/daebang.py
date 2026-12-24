"""대방, line 1's part: the station plan of a station at street level ("surface" and "open": station_surface.rs).
usage: python3 -I daebang.py <out.json>
Frame: u along the tracks towards 노량진 (east), v across them towards the south; origin (60, 4858). Metres.
OSM (ODbL): three platforms with their curve, tracks, entrances 1 to 6. Photographs (Wikimedia Commons, 4, looked at): blue-green posts, blue sheets, pale tiles.
Really the tracks lie on a bank, the hall under them level with the street, with an underpass to exits 1 to 5; here the tracks lie on the street and the hall goes under it.
The 신림선's part is another plan (its layout rests on a map that is not free); the paid bridge between them is not built."""
import bisect, json, math, sys
n = math.hypot(1, .017)
A = (1 / n, -.017 / n)
O = (60.0, 4858.0)
HI, B1 = 1.365, -4.2
w = lambda u, v: [round(O[0] + A[0] * u - A[1] * v, 2), round(O[1] + A[1] * u + A[0] * v, 2)]
def ccw(p):
    q = [w(*a) for a in p]
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
box = lambda u0, v0, u1, v1: ccw([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
# OSM's outlines, north edge and south edge
P = {'1-4': ([(-81.2, -18.1), (-52.9, -15.9), (-31.9, -15.4), (-5.4, -15.4), (133.6, -18.2)], [(-81.7, -13.6), (-52.9, -11.3), (-31.2, -10.3), (-5.4, -10.2), (133.6, -13.3)]),
     '1-32': ([(-80.7, -6.3), (-66.8, -4.8), (-36, -3.1), (-5.7, -2.2), (134.2, -6.1)], [(-81.3, .3), (-66.5, 1.8), (-36, 3.7), (-6.1, 5.2), (51.2, 4.3), (134.4, .5)]),  # its ends some 0.6 m wider each side than OSM draws, for one straight train edge
     '1-1': ([(-82.2, 7.5), (-67.9, 8.9), (-7.4, 12.2), (51.2, 11.4), (132.7, 6.9)], [(-82.9, 12.0), (-68.6, 14.0), (-10.3, 17.8), (39.2, 17.3), (51.7, 17.1), (133.0, 12.6)])}
def at(L, u):
    i = min(max(bisect.bisect([q[0] for q in L], u), 1), len(L) - 1)
    (a, b), (c, d) = L[i - 1], L[i]
    return b + (d - b) * (u - a) / (c - a)
mid = lambda k, u: (at(P[k][0], u) + at(P[k][1], u)) / 2
ax = [round(A[0], 4), round(A[1], 4)]
floors, canopy, cols, stairs = [], [], [], []
U0, U1 = 45.0, 72.0                                     # the hall under the tracks
for k, (N, Sx) in P.items():
    ring = ccw(N + Sx[::-1])
    floors.append(dict(id=k, line=1, role='platform', y=HI, clear=4.6, outline=ring, holes=[], paid=[ring], steps=[], axis=ax, open=True))
    canopy.append({'floor': k, 'poly': ccw([q for q in N] + [q for q in Sx[::-1]]), 'y': HI + 4.4})
    cols += [{'floor': k, 'at': w(u, mid(k, u)), 'form': 'round', 'size': .4} for u in range(-76, 130, 10) if not 44 < u < 66]
    p = [(62.5, B1), (56.9, -1.42), (55.6, -1.42), (50.0, HI)]
    stairs.append({'from': '1-B1', 'to': k, 'path': [w(u, mid(k, 56)) + [y] for u, y in p], 'w': 3.0 if k == '1-32' else 2.4, 'form': 'stair'})
G0, G1 = -20.0, 21.0
hall = [(U0, -25), (U1, -25), (U1, 33), (66, 33), (66, 50), (90, 50), (90, 56), (66, 56), (66, 66), (58, 66), (58, 33), (U0, 33)]
floors.append(dict(id='1-B1', line=1, role='hall', y=B1, clear=2.8, outline=ccw(hall), holes=[], paid=[box(U0, G0, U1, G1)], steps=[], axis=ax))
def up(no, u, v, du, dv, wd=3.4):
    r = [(0, B1), (4.4, -2.1), (5.7, -2.1), (10.1, 0)]
    return {'no': str(no), 'osm': no, 'floor': '1-B1', 'path': [w(u + du * t, v + dv * t) + [y] for t, y in r], 'w': wd, 'form': 'stair'}
exits = [up(1, 87.8, 50.5, 0, -1), up(2, 87.8, 55.5, 0, 1), up(3, 62, 65.5, 0, 1), up(4, 58.5, 47.4, -1, 0), up(5, 58.5, 38.4, -1, 0), up(6, 62.2, -24.5, 0, -1)]
gate = lambda v, into, lanes: {'floor': '1-B1', 'line': 1, 'a': w(U0, v), 'b': w(U1, v), 'lanes': lanes, 'into': w(58, into)}
plan = {'name': '대방', 'lines': [1], 'source': {'map': 'none (OSM, photographs)', 'photos': 4, 'fit': {'residual_m': 0.0, 'exits_used': 6}}, 'floors': floors, 'stairs': stairs, 'exits': exits,
        'gates': [gate(G1, 17, 9), gate(G0, -16, 5)], 'lifts': [],
        'rooms': [{'floor': '1-B1', 'kind': 'office', 'poly': box(U0, 24, 51, 33), 'door': w(51, 28), 'desk': True}, {'floor': '1-B1', 'kind': 'toilet', 'poly': box(67, 25, U1, 33), 'door': w(67, 29)}],
        'columns': cols, 'ceil': [],
        'platforms': [{'line': 1, 'form': 'island', 'floors': ['1-32', '1-4', '1-1'], 'axis': [w(-72, mid('1-32', -72)), w(-36, mid('1-32', -36)), w(-6, mid('1-32', -6)), w(51, mid('1-32', 51)), w(128, mid('1-32', 128))], 'edge': 3.2}],
        'surface': {'tracks': [{'line': 1, 'platform': 0, 'map': [w(-66.8, -6.4), w(-67.7, 6.9)], 'drop': []}], 'clear': [], 'walls': [], 'canopy': canopy},
        'guess': ['hall 4.2 m under the street: really level with it, under tracks on a bank', "the hall's inside: size, gates, rooms, one flight to each platform and their width",
                  "the underpass' shape and which way each exit's stair climbs (their numbers and places are OSM's)", 'the paid bridge to the 신림선 is left out: change by the street']}
json.dump(plan, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
