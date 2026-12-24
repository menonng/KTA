"""수색 on the 경의중앙 line (30): laid out from free sources alone.  python3 -I free/susaek.py <out.json>

 OSM    OpenStreetMap, ODbL: platforms 413944814 (1), 413944815 (2), 413944816 (3, 4) and 413944817 (5, 6) with their edges, the tracks, the
        building 179262338 with its arm over the tracks, exit 1 at the end of its eastern wing
 LIFTS  data.go.kr 15171070 (no limit on use): two escalators at the main entrance, two at platform 2, two at 3 and 4, two at 5 and 6;
        lifts at exit 1 and at each of the four platforms
 LEVEL  data.go.kr 15041150 (no limit on use): hall on 3F, platforms on 1F; 15041253: toilets on 3F, outside the gates, before exit 1
 PHOTO  photographs looked at (Wikimedia Commons), none kept. One from a high place shows the whole station: from the building and its arm one
        covered flight to each platform, all to the north-west, then about 40 m of waved roofs
Frame: s to the north-west along the platforms, t to the north-east.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((-2630, -2603.5), (-2557.4, -2529.8), (-2717.1, -2664.6)); A, B, R = F.at, F.box, F.ring
HI, Y3 = 1.365, 7.8
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
P = {"name": "수색", "lines": [30], "source": {"map": "none traced: OpenStreetMap (ODbL), data.go.kr 15171070, 15041150 and 15041253", "photos": 7},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

PL = {"30-1": (-103.2, 106, 5.95, 12.3), "30-2": (-103.1, 106, -9.5, -2.5), "30-34": (-102.9, 84.7, -20.8, -14.0), "30-56": (-101.9, 84, -36.3, -29.2)}
for i, v in PL.items():
    q = B(*v); P["floors"].append({"id": i, "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q], **({} if i in ("30-1", "30-2") else {"idle": True})})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-1", "30-2"], "axis": [A(-78, 1.73), A(82, 1.73)], "edge": 4.23})

# --- 3F: the way over the tracks and the part over platform 1 inside the gates, the hall before them, its wing towards exit 1
paid = [(-1, -34.3), (8.4, -34.3), (8.4, -2.3), (23.6, -2.3), (23.6, 5.8), (31, 5.8), (31, 14.4), (-1, 14.4)]
P["floors"].append({"id": "3F", "line": 30, "role": "hall", "y": Y3, "clear": 3.4, "axis": ACROSS, "holes": [], "steps": [], "paid": [R(*paid)],
                    "outline": R(*paid[:-1], (32.3, 14.4), (32.2, 22.2), (51.2, 22.2), (51.2, 31.3), (-20.5, 30.9), (-20.5, 7.9), (-1, 7.9))})
P["gates"].append({"floor": "3F", "line": 30, "a": A(-1, 14.4), "b": A(11, 14.4), "lanes": 10, "into": A(5, 11)})
P["rooms"] += [{"floor": "3F", "kind": "office", "poly": B(-20.4, -2, 8, 14.3), "door": A(-9, 14.3), "desk": True}, {"floor": "3F", "kind": "toilet", "poly": B(22, 32.1, 14.6, 21.9), "door": A(22, 18)}]

for p, s, t, w, form in (("30-1", 30.8, 9.1, 3.4, "stair"), ("30-2", 8.2, -6.1, 4.4, "stair+up+down"), ("30-34", 8.2, -17.4, 4.4, "stair+up+down"), ("30-56", 8.2, -32.0, 4.4, "stair+up+down")):
    P["stairs"].append({"from": p, "to": "3F", "path": F.flight((s, t), (s + 16, t), Y3, HI), "w": w, "form": form})
    P["lifts"].append({"at": A(1.2 if p != "30-1" else 21, t), "yaw": F.yaw, "floors": [p, "3F"]})
P["lifts"].append({"at": A(48.6, 30), "yaw": F.yaw, "floors": ["3F", "street"]})
P["exits"] = [{"no": "1", "osm": 3405014082, "floor": "3F", "path": F.flight((51, 26.7), (69, 26.7), Y3, 0)[::-1], "w": 7.6, "form": "stair+up+down"}]

ROOF = {"30-1": (46, 86), "30-2": (23, 68), "30-34": (23, 66), "30-56": (23, 66)}
for p, (a, b, c, d) in PL.items():
    P["columns"] += [{"floor": p, "at": A(s, (c + d) / 2 if p != "30-1" else 9.4), "form": "round", "size": .45} for s in range(ROOF[p][0] + 4, ROOF[p][1], 9)]
P["columns"] += [{"floor": "3F", "at": A(s, 22.5), "form": "round", "size": .8} for s in (-14, 0, 14)]

M = [(-20.6, 14.4), (-20.5, 7.9), (-1.1, 7.9), (-.6, -34.4), (8.5, -34.4), (8.5, -2.4), (23.7, -2.4), (23.7, 5.7), (31.1, 5.7), (31.1, 14.4), (32.2, 14.4), (32.2, 22), (67.6, 22.1), (67.5, 31.5), (-40.8, 30.9), (-40.7, 26.1), (-48.5, 22.1), (-48.5, 14.4)]
P["surface"] = {
    "tracks": [{"line": 30, "platform": 0, "map": [A(5, -.2), A(5, 3.75)], "drop": []}],
    "building": {"at": A(3.7, 0), "parts": [
        {"poly": R(*M), "under": 11.4, "top": 0, "hall": 6.9},
        {"poly": R((-48.5, 14.4), (32.2, 14.4), (32.2, 30.9), (-40.8, 30.9), (-40.7, 26.1), (-48.5, 22.1)), "under": 0, "top": 6.9}]},
    "canopy": [{"floor": p, "poly": B(*ROOF[p], c - .3, d + .3), "y": 5.8} for p, (a, b, c, d) in PL.items()],
    "walls": [], "clear": [], "station": [-2641.8, -2594.6]}
P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "3F: the hall's outline is the building's, its western wing left out and the corner by platforms 1 and 2 made square; the gates stand before the arm over the tracks, ten lanes, by rule; so do the office and the toilets, which the table has before exit 1",
    "heights: hall floor 7.8 m over the rails with 3.4 m of room, by rule",
    "to each platform one flight, all on the north-western side, as in a photograph from a high place; the table gives platforms 2, 3 and 4, 5 and 6 two escalators each, a stair beside them is by rule; platform 1, for which the table names no escalator, has a stair alone",
    "exit 1: stair and the two escalators of the main entrance inside the building's wing, one straight flight",
    "platforms 1 and 2 have the game's trains; 3 to 6 have none",
    "doors over 160 m (eight cars), their place along platforms of 209 m; roofs only from the foot of the flights on for some 40 m (photograph, length estimated); their waves, the V-shaped posts and the stepped roofs over the flights are not in the plan",
]
write(P, sys.argv[1])
