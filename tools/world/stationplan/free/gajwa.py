"""가좌 on the 경의중앙 line (30): laid out from free sources alone.  python3 -I free/gajwa.py <out.json>

 OSM    OpenStreetMap, ODbL: the platforms on the surface (1, 2) and those underground (3, 4), the tracks, exits 1 to 4
 NODES  서울 열린데이터광장 OA-21213 (no limit on use): nodes of the underground way from exits 3 and 4 to exits 1 and 2
 LIFTS  data.go.kr 15171070 (no limit on use): two escalators at each exit; two up from the passage to platforms 1 and 2; two towards 홍대입구 and
        two towards DMC inside the station; two at the southern and two at the northern end of each of platforms 3 and 4; lifts at exits 1 and 3,
        at platforms 1 and 2 and two from the hall to platforms 3 and 4
 LEVEL  data.go.kr 15041150 (no limit on use): passage and hall on B1, platforms on B4; 15041253: toilets on B1, outside the gates, near exits 1
        and 2, between the southern gates and the northern ones
 WIKI   ko.wikipedia, 가좌역: platforms 1 and 2 on the surface (the line to 서울역), 3 and 4 underground (the line to 용산)
 PHOTO  photographs looked at (Wikimedia Commons): exits 1 and 2, the surface platform with its middle row of posts, underground platform 3 with a grey stone wall; none kept
Frame: s to the north-west (DMC) along the surface platform, t to the north-east.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((-946, -1275), (-850.7, -1227.1), (-988.9, -1306.7)); A, B, R = F.at, F.box, F.ring
HI, Y1, Y3, Y4 = 1.365, -5.2, -12.6, -20.0
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
ax = lambda s: -22.85 + .0154 * (53 - s)                      # middle between the two underground tracks (OSM)
off = lambda s0, s1, a, b: R((s0, ax(s0) + a), (s1, ax(s1) + a), (s1, ax(s1) + b), (s0, ax(s0) + b))
P = {"name": "가좌", "lines": [30], "source": {"map": "none traced: OpenStreetMap (ODbL), OA-21213, data.go.kr 15171070, 15041150 and 15041253", "photos": 8},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

# --- platforms: 1 and 2 on the surface (no trains of the game), 3 and 4 underground
isl = B(-106.4, 53.1, -.65, 6.35)
P["floors"].append({"id": "30-12", "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "idle": True, "axis": ALONG, "outline": isl, "holes": [], "steps": [], "paid": [isl]})
for i, a, b in (("30-3", 4.245, 9.9), ("30-4", -9.9, -4.245)):
    q = off(-107.5, 54.5, a, b); P["floors"].append({"id": i, "line": 30, "role": "platform", "y": Y4, "clear": 3.4, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q]})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-3", "30-4"], "axis": [A(-106.5, ax(-106.5)), A(53.5, ax(53.5))], "edge": 4.245})

# --- B1: a hall on either side of the tracks, the paid passage between them
paid = [(-10, -33), (2, -33), (2, 14), (-10, 14)]
P["floors"].append({"id": "B1", "line": 30, "role": "hall", "y": Y1, "clear": 3.0, "axis": ACROSS, "holes": [], "steps": [], "paid": [R(*paid)],
                    "outline": R((-17, -50), (27, -50), (27, -33), (2, -33), (2, 14), (33, 14), (33, 27), (-26, 27), (-26, 14), (-10, 14), (-10, -33), (-17, -33))})
P["gates"] += [{"floor": "B1", "line": 30, "a": A(-10, -33), "b": A(2, -33), "lanes": 8, "into": A(-4, -30)}, {"floor": "B1", "line": 30, "a": A(-10, 14), "b": A(2, 14), "lanes": 8, "into": A(-4, 11)}]
P["rooms"] += [{"floor": "B1", "kind": "toilet", "poly": B(4, 13, -39, -33.1), "door": A(8.5, -39)}, {"floor": "B1", "kind": "office", "poly": B(15, 23, -39, -33.1), "door": A(19, -39), "desk": True},
               {"floor": "B1", "kind": "office", "poly": B(6, 15, 14.1, 17.6), "door": A(10.5, 17.6)}]
# --- the floor between: one pair of escalators from either side, then down to each platform's ends
mid = off(-52, 46, -10.65, 10.65)
P["floors"].append({"id": "B3", "line": 30, "role": "concourse", "y": Y3, "clear": 3.2, "axis": ALONG, "outline": mid, "holes": [], "steps": [], "paid": [mid]})
P["stairs"] += [{"from": "B3", "to": "B1", "path": F.flight((1.8, ax(2)), (20, ax(20)), Y1, Y3), "w": 5.0, "form": "stair+up+down"},
                {"from": "B3", "to": "B1", "path": F.flight((-9.8, ax(-10)), (-28, ax(-28)), Y1, Y3), "w": 5.0, "form": "stair+up+down"}]
for p, k in (("30-3", 1), ("30-4", -1)):
    c = k * 8.35
    P["stairs"] += [{"from": p, "to": "B3", "path": F.flight((24, ax(24) + c), (44, ax(44) + c), Y3, Y4), "w": 2.6, "form": "up+down"},
                    {"from": p, "to": "B3", "path": F.flight((-30, ax(-30) + c), (-50, ax(-50) + c), Y3, Y4), "w": 2.6, "form": "up+down"}]
    P["lifts"].append({"at": A(-8.6, ax(-8.6) + c), "yaw": F.yaw, "floors": ["B1", "B3", p]})
# --- to the surface platform
P["stairs"].append({"from": "B1", "to": "30-12", "path": F.flight((20, 2.85), (1.8, 2.85), HI, Y1), "w": 4.2, "form": "stair+up+down"})
st = P["stairs"][-1]["path"]; d = F.st(st[0])[0] - 1.8
st[:] = [F.at(F.st(p)[0] - d, 2.85) + [p[2]] for p in st]
P["lifts"] += [{"at": A(-8.6, 2.85), "yaw": F.yaw, "floors": ["B1", "30-12"]}, {"at": A(-15.6, -48.6), "yaw": F.yaw, "floors": ["B1", "street"]}, {"at": A(29.5, 25.6), "yaw": F.yaw, "floors": ["B1", "street"]}]

def out(no, osm, s0, s1, t, w):
    """From the hall's end at s0 up to the exit OSM marks at s1."""
    k = 1 if s1 > s0 else -1; q = F.flight((s1, t), (s0, t), 0, Y1); m = F.st(q[0])[0] - s0
    P["exits"].append({"no": no, "osm": osm, "floor": "B1", "path": [F.at(F.st(p)[0] - m, t) + [p[2]] for p in q], "w": w, "form": "stair+up+down"})
out("1", 3405024659, -16.8, -28.8, -40.6, 6.4); out("2", 3405024658, 26.8, 39.2, -45.3, 6.4); out("3", 3405024656, 32.8, 44.8, 21.1, 6.0); out("4", 3405024657, -25.8, -38.1, 20.0, 6.0)

P["columns"] = [{"floor": "30-12", "at": A(s, 2.85), "form": "round", "size": .45} for s in range(-100, 50, 10) if not (-11 < s < 19)]
P["columns"] += [{"floor": "B3", "at": A(s, ax(s) + c), "form": "square", "size": .8} for s in (-38, 32) for c in (-3.5, 3.5)]
P["surface"] = {"tracks": [], "canopy": [{"floor": "30-12", "poly": B(-104, 51, -.9, 6.6), "y": 5.8}], "walls": [], "clear": [], "station": [-920.1, -1259.0]}
P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "B1: a passage under the tracks between a hall at exits 1 and 2 and one at exits 3 and 4; its line from the three nodes of OA-21213, its width (12 m) and both halls' outlines from the exits' places by rule",
    "gates at both ends of the passage: the table of toilets names a southern and a northern gate; eight lanes each by rule",
    "heights: B1 at 5.2 m, a floor between at 12.6 m, platforms 3 and 4 at 20 m under the street; only the storeys' names (B1, B4) have a source, no depth was found",
    "the floor between B1 and the underground platforms is by rule: the table names two escalators towards 홍대입구 and two towards DMC besides those at the platforms' southern and northern ends, so the way down is in two parts",
    "a stair beside each pair of escalators from B1; the platforms' own flights are escalators alone, as in the table",
    "platforms 3 and 4 are 5.7 m wide and 160 m long from OpenStreetMap; eight cars",
    "the surface platform 7 m wide between its two tracks (OpenStreetMap draws a strip of 5.6 m); no trains of the game stop there (line to 서울역); photographs show screen doors on it, the open table says none",
    "the four entrances have a stair between two escalators under a glazed canopy in photographs of 1 and 2; 3 and 4 taken alike; both escalators stand on the stair's right here",
    "lift at the hall's end by exits 1 and 3 (table), their exact place by rule; toilets beside the southern gates",
]
write(P, sys.argv[1])
