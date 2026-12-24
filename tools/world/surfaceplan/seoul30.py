"""서울역, the 경의중앙선 station north of the old station building: its own plan ("surface" and "open": station_surface.rs).
usage: python3 -I seoul30.py <out.json>
Map metres. OSM (ODbL): platform and its one track, the entrance (exit 1). Written description only (one platform, gates and platform on one level,
trains of four cars, entrance at the north end of the old station): no photograph of the inside was seen, so the hall's size and place are guessed.
Lines 1, 4 and 31 are in their own plan; the way between is by the street, as in truth."""
import json, sys
HI = 1.365
def ccw(q):
    s = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    return q if s < 0 else q[::-1]
XW = 4039.15                                            # 1.85 m from the track at x 4037.3
E0, E1, H0, H1 = 4043.1, 4057.2, 78.0, 98.0
N, G = 64.0, 4047.0                                       # the way out goes past the north end of the old station (z 75.4), which stands from x 4057.6 on
floor = [(XW, -47.4), (E0, -47.4), (E0, H0), (XW, H0)]
hall = [(XW, H0), (G, H0), (G, N), (E1, N), (E1, H1), (XW, H1)]
rest = [(4042, H1 + .3), (E1, H1 + .3), (4057, 195), (4051, 195), (4052, 136), (4046, 136), (4046, 130), (4042, 130)]   # what the map has south of it
paid = [(XW, H0), (4047, H0), (4047, H1), (XW, H1)]
roof = [(XW, -47.4), (E0, -47.4), (E0, H0 - 1), (XW, H0 - 1)]
plan = {'name': '서울', 'lines': [30], 'source': {'map': 'none (OSM, a written description)', 'photos': 0, 'fit': {'residual_m': 0.0, 'exits_used': 1}},
        'floors': [dict(id='30-1F', line=30, role='platform', y=HI, clear=4.0, outline=ccw(floor), holes=[], paid=[ccw(floor)], steps=[], axis=[0, 1], open=True),
                   dict(id='30-H', line=30, role='hall', y=HI, clear=3.4, outline=ccw(hall), holes=[], paid=[ccw(paid)], steps=[], axis=[1, 0])],
        'stairs': [], 'exits': [{'no': '1', 'osm': 1, 'floor': '30-H', 'path': [[4056.7, 68.5, HI], [4060.1, 68.5, 0]], 'w': 4.0, 'form': 'stair'}],
        'gates': [{'floor': '30-H', 'line': 30, 'a': [4047, H0], 'b': [4047, H1], 'lanes': 5, 'into': [4042, 88]}], 'lifts': [],
        'rooms': [{'floor': '30-H', 'kind': 'office', 'poly': ccw([(4048.5, 93.5), (4052.5, 93.5), (4052.5, H1), (4048.5, H1)]), 'door': [4050.5, 93.5], 'desk': True},
                  {'floor': '30-H', 'kind': 'toilet', 'poly': ccw([(4053, 93.5), (E1, 93.5), (E1, H1), (4053, H1)]), 'door': [4055, 93.5]}],
        'columns': [{'floor': '30-1F', 'at': [4041.9, z], 'form': 'round', 'size': .4} for z in range(-42, 75, 9)], 'ceil': [],
        'platforms': [{'line': 30, 'form': 'single', 'floors': ['30-1F'], 'axis': [[4041.1, -42], [4041.1, 40]], 'edge': 1.95}],
        'surface': {'building': {'at': [4055, 88], 'parts': [{'poly': ccw(hall), 'under': 4.85, 'top': 6.2, 'hall': HI}, {'poly': ccw(rest), 'under': 0, 'top': 0}]},
                    'canopy': [{'floor': '30-1F', 'poly': ccw(roof), 'y': HI + 4.0}], 'tracks': [{'line': 30, 'platform': 0, 'map': [[4037.3, 4.0], [4037.9, 70.0]], 'drop': []}], 'clear': [], 'walls': []},
        'guess': ["the hall: place, size, gates, office and toilets (only 'level with the platform, on the site of the old station's platforms, entered at the north end' is known)",
                  'platform 1.365 m over the rail, so three or so steps down to the square; the platform of 4 cars stands from z -42 to 40', "the roof's height and posts"]}
json.dump(plan, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
