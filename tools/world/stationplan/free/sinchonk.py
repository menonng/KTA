"""신촌 on the 경의중앙 line (30), not line 2's: laid out from free sources alone.  python3 -I free/sinchonk.py <out.json>

 OSM    OpenStreetMap, ODbL: platform halves 540936008 (1) and 624089664 (2), tracks 405594535/38/39 and 1471545534, building 230178502
        (2 levels), exits 1 and 2, the indoor way between them (1415111515/16), lifts 13683819520 and 13683819524, steps 1471867078
 LIFTS  data.go.kr 15171070 (no limit on use): lifts at exits 1 and 2 and from the platform (1F) to the hall (2F); two escalators at the platform, up and down
 LEVEL  data.go.kr 15041150 (no limit on use): hall 1F and passage 2F; 15041253: toilets on 2F, outside the gates, towards exit 2
 PHOTO  photographs looked at (Wikimedia Commons): exit 1's stair between two escalators under a canopy, the hall with a skylight and
        its gates in a line along the way through, the platform under the building with a middle row of white posts, the green roof west of it
Frame: s to the east along the platform from the way through, t to the south.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((1516.0, -275.05), (1346.5, -270.1), (1561.8, -276.4)); A, B, R = F.at, F.box, F.ring
HI, Y2 = 1.365, 7.2
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
P = {"name": "신촌", "lines": [30], "source": {"map": "none traced: OpenStreetMap (ODbL), data.go.kr 15171070, 15041150 and 15041253", "photos": 8},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

# --- platform: OSM's length, its edges from the tracks on either side (t 5.3 and -8.7)
pl = B(-169.0, 45.8, -6.75, 3.45)
P["floors"].append({"id": "30", "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": ALONG, "outline": pl, "holes": [], "steps": [], "paid": [pl]})
P["platforms"].append({"line": 30, "form": "island", "floors": ["30"], "axis": [A(-137.0, -1.65), A(23.0, -1.65)], "edge": 5.1})

# --- 2F: the way through from exit 1 to exit 2, the gates along its western side, the paid hall west of them over the platform
paid = [(-5, -10), (-44, -10), (-44, 7), (-5, 7)]
P["floors"].append({"id": "2F", "line": 30, "role": "hall", "y": Y2, "clear": 3.4, "axis": ALONG, "holes": [], "steps": [], "paid": [R(*paid)],
                    "outline": R((-5, 21.5), (8, 21.5), (8, -25.7), (-14, -25.7), (-14, -14), (-5, -14), *paid, (-5, 10), (-14, 10), (-14, 19), (-5, 19))})
P["gates"].append({"floor": "2F", "line": 30, "a": A(-5, -10), "b": A(-5, 7), "lanes": 8, "into": A(-8, -1.6)})
P["rooms"] += [{"floor": "2F", "kind": "toilet", "poly": B(-13.9, -5, -25.6, -14.1), "door": A(-5, -20)}, {"floor": "2F", "kind": "office", "poly": B(-13.9, -5, 10.1, 18.9), "door": A(-5, 14.5), "desk": True}]

# --- to the platform: one stair with the two escalators, a second stair at the hall's western end; the lift
P["stairs"].append({"from": "30", "to": "2F", "path": F.flight((-15, -1.65), (-30, -1.65), Y2, HI), "w": 5.0, "form": "stair+up+down"})
P["stairs"].append({"from": "30", "to": "2F", "path": F.flight((-43.8, -1.65), (-60, -1.65), Y2, HI), "w": 3.6, "form": "stair"})
P["lifts"] += [{"at": A(-37, -1.65), "yaw": F.yaw, "floors": ["30", "2F"]}, {"at": A(6.6, 20.1), "yaw": F.yaw, "floors": ["2F", "street"]}, {"at": A(6.6, -24.3), "yaw": F.yaw, "floors": ["2F", "street"]}]

P["exits"] = [{"no": "1", "osm": 5021801267, "floor": "2F", "path": F.flight((.4, 21.3), (.4, 40), Y2, 0)[::-1], "w": 8.4, "form": "stair+up+down"},
              {"no": "2", "osm": 5021801268, "floor": "2F", "path": F.flight((-1, -25.5), (-1, -44), Y2, 0)[::-1], "w": 6.0, "form": "stair"}]

busy = [(-62, -13)]
P["columns"] = [{"floor": "30", "at": A(s, -1.65), "form": "round" if s < -112 else "square", "size": .5 if s < -112 else .7} for s in range(-164, 45, 8) if all(not a < s < b for a, b in busy)]
P["columns"] += [{"floor": "2F", "at": A(s, t), "form": "round", "size": .8} for s in (-22, -33) for t in (-7.5, 4.5)]

M = [(1406.7, -298.0), (1407.3, -243.2), (1511.0, -244.5), (1522.6, -244.6), (1522.4, -257.6), (1575.9, -260.1), (1574.5, -308.5), (1530.1, -308.2), (1530.4, -311.6), (1448.4, -310.8), (1448.3, -299.6)]
raw = lambda *q: list(q) if sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(q, q[1:] + q[:1])) < 0 else list(q)[::-1]
P["surface"] = {
    "tracks": [{"line": 30, "platform": 0, "map": [[1460.0, -267.8], [1460.0, -282.1]], "drop": []}],
    "building": {"at": [1470.0, -275.0], "parts": [
        {"poly": raw(*[list(p) for p in M]), "under": 10.8, "top": 0, "hall": 6.3},
        {"poly": raw([1407.2, -251.5], [1407.3, -243.2], [1510.4, -244.5], [1510.4, -251.5]), "under": 0, "top": 6.3},
        {"poly": raw([1448.3, -293.5], [1507.0, -293.5], [1507.0, -311.2], [1448.4, -310.8]), "under": 0, "top": 6.3},
        {"poly": raw([1522.5, -293.5], [1575.0, -293.5], [1574.5, -308.5], [1530.1, -308.2], [1530.4, -311.6], [1522.5, -311.3]), "under": 0, "top": 6.3}]},
    "canopy": [{"floor": "30", "poly": B(-166, -110, -6.9, 3.6), "y": 5.8}],
    "walls": [], "clear": [], "station": [1488.6, -275.1]}
P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "platform 10.2 m wide: OpenStreetMap draws two strips of 3.3 m, but its tracks lie 14 m apart and photographs show a platform about that wide",
    "heights: hall floor 7.2 m over the rails with 3.4 m of room; the railway lies in a cutting under the building in truth, level with the street here, so exit 2 has a full flight where a few steps lead to higher ground",
    "the table of storeys calls the hall 1F and the passage 2F, the table of lifts puts the hall on 2F; one floor here",
    "gates on the western side of the way through (a photograph shows them along it, the platform lies mostly west), eight of them by the photograph's five and more; the paid hall's size, the office and the toilets' place towards exit 2 by rule",
    "the flight with the two escalators (table) stands nearest to the gates; the second stair at the hall's western end is by rule, no source names it",
    "exit 1: a stair with an escalator on each side in the photographs, both on its right here",
    "doors over 160 m (eight cars), their place along the platform; the trains that stop here have four",
    "the building stands on the ground beside the tracks and over exits 1 and 2 above them; posts every 8 m, the roof west of the building from a photograph",
]
write(P, sys.argv[1])
