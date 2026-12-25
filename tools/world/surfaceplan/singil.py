"""신길: line 1's part at street level, laid into the station's plan (tools/world/stationplan/specs/singil.py, after Seoul Metro's own map, holds both lines).
usage: python3 -I singil.py <the plan.json> <out.json>
Frame: u along line 1 towards 대방, v across it towards the south; origin (-586, 4494). Metres.
Raises the platforms to the height of a high platform over the rail, puts them in the open and adds what the street has to give way with."""
import json, math, sys
n = math.hypot(.914, .407)
A = (.914 / n, .407 / n)
O = (-586.0, 4494.0)
HI = 1.365
w = lambda u, v: [round(O[0] + A[0] * u - A[1] * v, 2), round(O[1] + A[1] * u + A[0] * v, 2)]
def loc(q):
    d = (q[0] - O[0], q[1] - O[1])
    return d[0] * A[0] + d[1] * A[1], -d[0] * A[1] + d[1] * A[0]
def turn(q):
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
ccw = lambda p: turn([w(*a) for a in p])
p = json.load(open(sys.argv[1]))
PLAT = ('1-S', '1-M', '1-N')
ax = [round(A[0], 4), round(A[1], 4)]
edges = {}
for f in p['floors']:
    if f['id'] not in PLAT: continue
    f.update(y=HI, clear=4.6, open=True, axis=ax)
    L = [loc(q) for q in f['outline']]                  # one side out, the other back
    half = len(L) // 2
    edges[f['id']] = (sorted(L[:half]), sorted(L[half:]))
for s in p['stairs']:
    if s['from'] in PLAT or s['to'] in PLAT:            # their ends on a platform, the landing half way
        lo, hi = s['path'][0], s['path'][-1]
        for q in (lo, hi):
            if abs(q[2] - 1.1) < .02: q[2] = HI
        for q in s['path'][1:-1]: q[2] = round((lo[2] + hi[2]) / 2, 3)
def across(L, u):
    for (a, b), (c, d) in zip(L, L[1:]):
        if a <= u <= c: return b + (d - b) * (u - a) / (c - a)
    return L[0][1] if u < L[0][0] else L[-1][1]
def strip(f, u0, u1):
    E, F = edges[f]
    us = sorted({u0, u1} | {u for u, _ in E if u0 + 1 < u < u1 - 1})
    return ccw([(u, across(E, u)) for u in us] + [(u, across(F, u)) for u in us[::-1]])
canopy = []
for f in PLAT:
    canopy += [{'floor': f, 'poly': strip(f, -111, 107), 'y': HI + 4.4}, {'floor': f, 'poly': strip(f, -124, -111), 'y': 9.9}]
hall = [(-175, 1.5), (-172.7, 13.6), (-171.6, 19.2), (-169, 31), (-158.5, 40.5), (-154.4, 39.6), (-148.6, 38.4), (-130, 34.5), (-122.8, 20.8), (-125.5, 0), (-126.5, -10.8), (-138.2, -10.5), (-148, -7), (-166.5, -.8)]
p['surface'] = {'building': {'at': w(-150, 15), 'parts': [{'poly': ccw(hall), 'under': 10.6, 'top': 12.4, 'hall': 6.1}]}, 'canopy': canopy,
                'tracks': [{'line': 1, 'platform': next(i for i, q in enumerate(p['platforms']) if q['line'] == 1), 'map': [w(75, -10.1), w(73.5, 7.0)], 'drop': []}], 'clear': [], 'walls': []}
# exit 2 opens on 영등포로, which passes the hall's west end on its deck (really about level with the hall; here that deck
# stands 3 m over the tracks' ground, so a stair goes down to it)
for x in p['exits']:
    if x['no'] == '2':
        x.update(path=[[-749.5, 4459.5, 7.0], [-756.4, 4462.15, 2.97], [-757.7, 4462.65, 2.97]], w=4, form='stair', road=True, moved='on to the deck of 영등포로 beside the hall')
G = ["roof of the hall over line 1: 12.4 m; the platforms' roofs: whole length", "exit 2's stair down to the deck of 영등포로: really all but level"]
p['guess'] = [g.replace("line 1's platforms 1.1 m over the street as at 신도림", "line 1's platforms 1.365 m over the rails") for g in p['guess'] if g not in G] + G 
json.dump(p, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
