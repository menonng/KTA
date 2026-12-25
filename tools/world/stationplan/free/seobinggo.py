"""서빙고 on the 경의중앙 line (30): laid out from free sources alone.  python3 -I free/seobinggo.py <out.json>

 OSM    OpenStreetMap, ODbL: platforms 416550385 (1) and 416550386 (2), tracks 405575390 and 405486067, the building over the tracks 416550381
        with an arm down to each platform's eastern end, exits 1 and 2
 NODES  서울 열린데이터광장 OA-21213 (no limit on use): nodes of the way from exit 1 along the building and over the yard to exit 2
 LIFTS  data.go.kr 15171070 (no limit on use): lifts from the hall (2F) to each platform and from the passage to the square at exit 1
 WC     data.go.kr 15041253 (no limit on use): on 1F, by the lift at exit 1 and inside the gates by the stair of platform 1
 PHOTO  photographs looked at (Wikimedia Commons): the passage with the platform stairs behind wide openings on its paid side and a glass rail
        between that and the free side; platform with a row of round posts under a green steel roof; five gates; the front with a stair along it
Frame: s to the east along the platforms from their eastern end, t to the south from the middle of the two tracks.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((5643, 4164.3), (5438.2, 4175.05), (5643, 4164.3)); A, B, R = F.at, F.box, F.ring
HI, Y2 = 1.365, 7.2
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
P = {"name": "서빙고", "lines": [30], "source": {"map": "none traced: OpenStreetMap (ODbL), OA-21213, data.go.kr 15171070 and 15041253", "photos": 10},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

# --- platforms (OSM), each with a way beside its flight to the lift
N = R((-204.8, -10.8), (8, -10.8), (8, -7.4), (23.4, -7.4), (23.4, -4.32), (-204.8, -4.32))
S_ = R((-205.3, 10.9), (8, 10.9), (8, 6.8), (23.4, 6.8), (23.4, 4.35), (-205.3, 4.35))
for i, q in (("30-1", N), ("30-2", S_)):
    P["floors"].append({"id": i, "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q]})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-1", "30-2"], "axis": [A(-172, 0), A(-12, 0)], "edge": 4.3})

# --- 2F: the hall north of the tracks, the way over them: paid side west, free side east; the free way on over the yard
paid = [(14, -16), (26, -16), (26, 9.7), (20, 9.7), (20, -10.8), (14, -10.8)]
P["floors"].append({"id": "2F", "line": 30, "role": "hall", "y": Y2, "clear": 3.0, "axis": ACROSS, "holes": [], "steps": [], "paid": [R(*paid)],
                    "outline": R((9.2, -26.4), (20, -26.4), (20, -31.4), (29.8, -31.4), (29.8, 9.7), (20, 9.7), (20, -10.8), (9.2, -10.8))})
way = R((26.2, 9.7), (29.6, 9.7), (29.6, 44.2), (21.6, 44.2), (21.6, 40.8), (26.2, 40.8))
P["floors"].append({"id": "W2", "line": 30, "role": "passage", "y": Y2, "clear": 2.7, "axis": ACROSS, "outline": way, "holes": [], "steps": [], "paid": []})
P["gates"].append({"floor": "2F", "line": 30, "a": A(20, -16), "b": A(26, -16), "lanes": 5, "into": A(23, -13)})
P["rooms"] += [{"floor": "2F", "kind": "toilet", "poly": B(14, 20, -16, -10.9), "door": A(20, -13)}, {"floor": "2F", "kind": "office", "poly": B(9.3, 19.8, -26.3, -20.5), "door": A(16, -20.5), "desk": True}]

for p, t, l in (("30-1", -9.2, -6.0), ("30-2", 8.3, 5.65)):
    P["stairs"].append({"from": p, "to": "2F", "path": F.flight((20.2, t), (6, t), Y2, HI), "w": 2.7, "form": "stair"})
    P["lifts"].append({"at": A(21.9, l), "yaw": F.yaw, "floors": [p, "2F"]})
P["lifts"].append({"at": A(28.4, -30), "yaw": F.yaw, "floors": ["2F", "street"]})
P["exits"] = [{"no": "1", "osm": 3406517417, "floor": "2F", "path": F.flight((20.2, -29.6), (4, -29.6), Y2, 0)[::-1], "w": 3.2, "form": "stair"},
              {"no": "2", "osm": 3406517418, "floor": "W2", "path": F.flight((23.4, 44), (23.4, 62), Y2, 0)[::-1], "w": 3.2, "form": "stair"}]
for p, t in (("30-1", -8.2), ("30-2", 8.2)): P["columns"] += [{"floor": p, "at": A(s, t), "form": "round", "size": .55} for s in range(-196, 0, 9)]

ring = lambda *q: R(*q)
P["surface"] = {
    "tracks": [{"line": 30, "platform": 0, "map": [A(-92, -1.4), A(-92, 3.2)], "drop": []}],
    "building": {"at": A(25, -20), "parts": [
        {"poly": ring((9.1, -26.5), (9.1, -10.6), (19.9, -10.6), (19.9, 9.8), (29.9, 9.8), (30, -26.5)), "under": 10.5, "top": 0, "hall": 6.3},
        {"poly": B(9.1, 30, -26.5, -12.5), "under": 0, "top": 6.3}]},
    "canopy": [{"floor": "30-1", "poly": B(-200, 4, -11.1, -4.0), "y": 5.8}, {"floor": "30-2", "poly": B(-200, 4, 4.0, 11.2), "y": 5.8}],
    "walls": [], "clear": [], "station": [5544.5, 4170.7]}
P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "2F: the hall fills the building's northern block, the way over the tracks its 10 m wide arm; paid side 6 m and free side 3.8 m with a rail between (photograph), widths by rule",
    "gates between the northern block and the way over the tracks, their place by rule; five of them in a photograph",
    "heights: hall floor 7.2 m over the rails with 3 m of room; flights by their pitch from the building's arms to the platforms, which end where OpenStreetMap ends them",
    "a way of 2.5 to 3 m beside each flight to the lift under the hall; the table gives the lifts, no source their place",
    "exit 1: one flight along the northern front falling to the west, the glass lift tower at its eastern end (photograph); the lower turn of the stair is left out, its foot 6 m from OpenStreetMap's mark",
    "exit 2: the free way goes on over the yard's tracks to the mark in OpenStreetMap, its line from the nodes of OA-21213, bent once near its end; a closed bridge 3.4 m wide by rule",
    "toilets: the table has them on 1F, one by the lift on the square and one inside the gates by platform 1's stair; one here, in the hall inside the gates beside that stair",
    "doors over 160 m (eight cars), their place along platforms of 205 m; roofs over the whole platforms (a photograph shows one without an end), posts every 9 m",
    "photographs show screen doors on platform 1, the open table says none",
    "the stepped roofs over the flights to the platforms (photograph) are not in the plan; behind each platform runs a yard track with a rail before it",
]
write(P, sys.argv[1])
