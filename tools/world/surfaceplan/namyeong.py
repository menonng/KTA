"""남영: the station plan of a station at street level ("surface" and "open": station_surface.rs).
usage: python3 -I namyeong.py <out.json>
Frame: u along the tracks towards 서울역 (north), v across them towards the east; origin (4045, 1913). Metres.
OSM (ODbL): platform, tracks, the building at the platform's north end, the foot tunnel under the tracks with exit 1.
Photographs (Wikimedia Commons, 2 of the platform, looked at): island platform with screen doors, green steel, silver columns.
The tracks lie on a bank and the hall under them is level with the street that runs beneath: here that street goes down to it (roadlevel.rs), and exit 1 opens on it."""
import json, math, sys
n = math.hypot(.017, 1)
A = (.017 / n, -1 / n)
O = (4045.0, 1913.0)
HI, B1 = 1.365, -5.73          # the pavement of 한강대로77길 where it runs under the tracks
w = lambda u, v: [round(O[0] + A[0] * u - A[1] * v, 2), round(O[1] + A[1] * u + A[0] * v, 2)]
def ccw(p):
    q = [w(*a) for a in p]
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
box = lambda u0, v0, u1, v1: ccw([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
mid = lambda u: 1.2 - (u + 50) * (4.4 / 225.9)          # the platform's middle; 6.8 m wide
E = 3.4
plat = [(-63.7, mid(-63.7) + E), (175.8, mid(175.8) + E), (175.8, mid(175.8) - E), (-63.7, mid(-63.7) - E)]
hall = [(155.5, -6.6), (174.5, -6.6), (174.5, 3.6), (166, 3.6), (166, .4), (155.5, .4)]
ax = [round(A[0], 4), round(A[1], 4)]
floors = [dict(id='1-P', line=1, role='platform', y=HI, clear=4.6, outline=ccw(plat), holes=[], paid=[ccw(plat)], steps=[], axis=ax, open=True),
          dict(id='1-B1', line=1, role='hall', y=B1, clear=2.8, outline=ccw(hall), holes=[], paid=[box(155.5, -6.6, 163.5, .4)], steps=[], axis=ax)]
v = mid(148)
stairs = [{'from': '1-B1', 'to': '1-P', 'path': [w(156, v) + [B1], w(149.7, v) + [-2.18], w(148.4, v) + [-2.18], w(142.1, v) + [HI]], 'w': 3.4, 'form': 'stair'}]
exits = [{'no': '1', 'osm': 3404991268, 'floor': '1-B1', 'path': [w(174.3, -4.1) + [B1], w(188.1, -4.1) + [B1]], 'w': 3.6, 'road': True, 'moved': 'level on to the pavement of the street under the tracks, 7 m north of the point in the map', 'form': 'level'}]
cols = [{'floor': '1-P', 'at': w(u, mid(u)), 'form': 'round', 'size': .5} for u in range(-55, 136, 10)]
plan = {'name': '남영', 'lines': [1], 'source': {'map': 'none (OSM, photographs)', 'photos': 4, 'fit': {'residual_m': 0.0, 'exits_used': 1}}, 'floors': floors, 'stairs': stairs, 'exits': exits,
        'gates': [{'floor': '1-B1', 'line': 1, 'a': w(163.5, -6.6), 'b': w(163.5, .4), 'lanes': 6, 'into': w(160, -3.1)}], 'lifts': [],
        'rooms': [{'floor': '1-B1', 'kind': 'office', 'poly': box(164.5, -10.1, 169.5, -6.7), 'door': w(167, -6.7), 'desk': True}, {'floor': '1-B1', 'kind': 'toilet', 'poly': box(170, -10.1, 174.5, -6.7), 'door': w(172.2, -6.7)}],
        'columns': cols, 'ceil': [], 'platforms': [{'line': 1, 'form': 'island', 'floors': ['1-P'], 'axis': [w(-53, mid(-53)), w(147, mid(147))], 'edge': E}],
        'surface': {'station': w(60.3, -1.4), 'tracks': [{'line': 1, 'platform': 0, 'map': [w(170, -9.1), w(-46.7, 8.1)], 'drop': []}], 'clear': [[4045.0, 1733.0]], 'walls': [],
                    'canopy': [{'floor': '1-P', 'poly': ccw([(-60, mid(-60) + E), (175, mid(175) + E), (175, mid(175) - E), (-60, mid(-60) - E)]), 'y': HI + 4.4}]},
        'guess': ['the hall lies as deep as the street under the tracks does here (5.7 m): really that street is level and the tracks stand on a bank', "the hall's inside: gates, rooms, the stair's width; one stair at the north end and one exit are known",
                  'how long the passage from the hall to the street is', 'trains stop between u -53 and 147']}
json.dump(plan, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
