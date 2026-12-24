"""남영: the station plan of a station at street level ("surface" and "open": station_surface.rs).
usage: python3 -I namyeong.py <out.json>
Frame: u along the tracks towards 서울역 (north), v across them towards the east; origin (4045, 1913). Metres.
OSM (ODbL): platform, tracks, the building at the platform's north end, the foot tunnel under the tracks with exit 1.
Photographs (Wikimedia Commons, 2 of the platform, looked at): island platform with screen doors, green steel, silver columns.
Really the tracks lie on a bank and the hall under them is level with the street; here the tracks lie on the street, so the hall goes under it."""
import json, math, sys
n = math.hypot(.017, 1)
A = (.017 / n, -1 / n)
O = (4045.0, 1913.0)
HI, B1 = 1.365, -4.2
w = lambda u, v: [round(O[0] + A[0] * u - A[1] * v, 2), round(O[1] + A[1] * u + A[0] * v, 2)]
def ccw(p):
    q = [w(*a) for a in p]
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
box = lambda u0, v0, u1, v1: ccw([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
mid = lambda u: 1.2 - (u + 50) * (4.4 / 225.9)          # the platform's middle; 6.8 m wide
E = 3.4
plat = [(-63.7, mid(-63.7) + E), (175.8, mid(175.8) + E), (175.8, mid(175.8) - E), (-63.7, mid(-63.7) - E)]
hall = [(163.5, -6.6), (190, -6.6), (190, 3.6), (179, 3.6), (179, .4), (163.5, .4)]
ax = [round(A[0], 4), round(A[1], 4)]
floors = [dict(id='1-P', line=1, role='platform', y=HI, clear=4.6, outline=ccw(plat), holes=[], paid=[ccw(plat)], steps=[], axis=ax, open=True),
          dict(id='1-B1', line=1, role='hall', y=B1, clear=2.8, outline=ccw(hall), holes=[], paid=[box(163.5, -6.6, 174, .4)], steps=[], axis=ax)]
v = mid(156)
stairs = [{'from': '1-B1', 'to': '1-P', 'path': [w(164, v) + [B1], w(158.4, v) + [-1.42], w(157.1, v) + [-1.42], w(151.5, v) + [HI]], 'w': 3.4, 'form': 'stair'}]
exits = [{'no': '1', 'osm': 1, 'floor': '1-B1', 'path': [w(184.5, 3.1) + [B1], w(184.5, 7.3) + [-2.1], w(184.5, 8.6) + [-2.1], w(184.5, 12.8) + [0]], 'w': 4.0, 'form': 'stair'}]
cols = [{'floor': '1-P', 'at': w(u, mid(u)), 'form': 'round', 'size': .5} for u in range(-55, 146, 10)]
plan = {'name': '남영', 'lines': [1], 'source': {'map': 'none (OSM, photographs)', 'photos': 4, 'fit': {'residual_m': 0.0, 'exits_used': 1}}, 'floors': floors, 'stairs': stairs, 'exits': exits,
        'gates': [{'floor': '1-B1', 'line': 1, 'a': w(174, -6.6), 'b': w(174, .4), 'lanes': 6, 'into': w(170, -3.1)}], 'lifts': [],
        'rooms': [{'floor': '1-B1', 'kind': 'office', 'poly': box(175.5, -10.1, 183, -6.7), 'door': w(179, -6.7), 'desk': True}, {'floor': '1-B1', 'kind': 'toilet', 'poly': box(184, -10.1, 190, -6.7), 'door': w(187, -6.7)}],
        'columns': cols, 'ceil': [], 'platforms': [{'line': 1, 'form': 'island', 'floors': ['1-P'], 'axis': [w(-53, mid(-53)), w(147, mid(147))], 'edge': E}],
        'surface': {'station': w(60.3, -1.4), 'tracks': [{'line': 1, 'platform': 0, 'map': [w(170, -9.1), w(-46.7, 8.1)], 'drop': []}], 'clear': [], 'walls': [],
                    'canopy': [{'floor': '1-P', 'poly': ccw([(-60, mid(-60) + E), (175, mid(175) + E), (175, mid(175) - E), (-60, mid(-60) - E)]), 'y': HI + 4.4}]},
        'guess': ['hall 4.2 m under the street: really level with it, under tracks on a bank', "the hall's inside: gates, rooms, the stair's width; one stair at the north end and one exit are known",
                  'exit 1 climbs to the street east of the tracks', 'trains stop between u -53 and 147']}
json.dump(plan, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
