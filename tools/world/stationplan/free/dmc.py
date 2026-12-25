"""디지털미디어시티: the 경의중앙 line's platforms, its hall over them and exit 6, added to the parts of line 6 and the airport railroad (specs/dmc.py, traced by plan_trace.py).

    python3 -I dmc.py <that json> <out.json>

 OSM    OpenStreetMap, ODbL: platforms 413943264 (1), 624089666 (2, 3) and 413943266 (4), the four tracks, building 413943302 with its arm over the tracks
 SHEET  서울교통공사 역이용안내도 (data.go.kr 15004974, no limit on use): draws all of this without a scale. From the transfer passage (B1) a flight
        and a lift to the south-eastern end of each platform; the 2F hall with gates between its hall and the part over the tracks; there for each
        platform escalators towards 가좌, a stair towards 수색, a lift between them; offices at the south-eastern end, toilets at the other
 LIFTS  data.go.kr 15171070 (no limit on use): escalators 1 to 16 and lifts 1 to 4 and 7 to 9 with the levels and platforms they join
 WC     data.go.kr 15041253 (no limit on use): 2F, outside the gates, beside the escalators to exit 6
 PHOTO  photographs looked at (Wikimedia Commons), none kept
Frame: s to the north-west along the platforms from their south-eastern end, t to the north-east from the middle of platforms 2 and 3.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((-2146.55, -2172.75), (-2146.55, -2172.75), (-2296.0, -2298.25)); A, B, R = F.at, F.box, F.ring
P = json.load(open(sys.argv[1])); assert 6 in P["lines"] and 30 not in P["lines"]
P["lines"] = sorted(P["lines"] + [30])
HI, Y2 = 1.365, 7.4
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
BR = next(f for f in P["floors"] if f["id"] == "BR"); YB = BR["y"]
edge = lambda t: -14.8 - .6 * (t + 22.6) / 45          # the passage's north-western wall

MID = {"30-1": 15.9, "30-23": 0.0, "30-4": -15.5}
for i, q in (("30-1", B(0, 195.1, 12.0, 19.8)), ("30-23", B(0, 195.1, -3.6, 3.6)), ("30-4", B(0, 195.6, -19.0, -11.9))):
    P["floors"].append({"id": i, "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q], **({"idle": True} if i == "30-1" else {})})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-23", "30-4"], "axis": [A(20, -7.75), A(180, -7.75)], "edge": 4.15})

# --- 2F: hall over the arm of the building (inside the gates) and in its main block (outside)
arm = [(122.2, 21.8), (122.2, -18.9), (132.6, -18.9), (132.6, 21.8)]
P["floors"].append({"id": "K-2F", "line": 30, "role": "hall", "y": Y2, "clear": 3.2, "axis": ACROSS, "holes": [], "steps": [], "paid": [R(*arm)],
                    "outline": R(*arm, (152.4, 21.8), (152.4, 47.8), (131.0, 47.8), (131.0, 39.0), (122.4, 39.0), (122.4, 47.8), (113.0, 47.8), (113.0, 21.8))})
P["gates"].append({"floor": "K-2F", "line": 30, "a": A(122.2, 21.8), "b": A(132.6, 21.8), "lanes": 10, "into": A(127.4, 18)})
P["rooms"] += [{"floor": "K-2F", "kind": "office", "poly": B(113.1, 118.5, 21.9, 33.0), "door": A(118.5, 27), "desk": True},
               {"floor": "K-2F", "kind": "toilet", "poly": B(141.5, 152.3, 21.9, 32.0), "door": A(141.5, 27)}]
for p, t in MID.items():
    P["stairs"].append({"from": p, "to": "K-2F", "path": F.flight((122.4, t), (108, t), Y2, HI), "w": 2.6, "form": "up+down"})
    P["stairs"].append({"from": p, "to": "K-2F", "path": F.flight((132.4, t), (147, t), Y2, HI), "w": 3.0, "form": "stair"})
    P["lifts"].append({"at": A(127.4, t), "yaw": F.yaw, "floors": [p, "K-2F"]})
    # from the transfer passage: flight on one side, on the other the way to the lift
    i = "T" + p[2:]; a, b = t - 3.4, t - 1.0; q = R((edge(a), a), (5.4, a), (5.4, b), (edge(b), b))
    P["floors"].append({"id": i, "line": 30, "role": "passage", "y": YB, "clear": 2.6, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q]})
    P["lifts"].append({"at": A(4.2, t - 2.2), "yaw": F.yaw, "floors": [i, p]})
    P["stairs"].append({"from": "BR", "to": p, "path": F.flight((3.0, t + 1.3), (-16, t + 1.3), HI, YB), "w": 4.2, "form": "stair+up+down"})
P["lifts"].append({"at": A(120.8, 46.4), "yaw": F.yaw, "floors": ["K-2F", "street"]})
P["exits"].append({"no": "6", "floor": "K-2F", "path": F.flight((126.7, 39.2), (126.7, 56), Y2, 0)[::-1], "w": 8.4, "form": "stair+up+down"})

busy = [(-1, 6), (107, 148)]
for p, t in MID.items():
    P["columns"] += [{"floor": p, "at": A(s, t), "form": "round", "size": .58} for s in range(12, 194, 10) if all(not a < s < b for a, b in busy)]
P["columns"] += [{"floor": "K-2F", "at": A(s, t), "form": "round", "size": .8} for s in (121, 134, 147) for t in (36,)]

M = [(101.1, 21.8), (100.7, 48.5), (115.7, 48.4), (116.0, 55.0), (137.1, 54.7), (137.5, 48.2), (152.3, 48.1), (152.9, 22.4), (132.8, 22.2), (132.8, -19.2), (122.0, -19.2), (122.0, 21.8)]
P["surface"] = {
    "tracks": [{"line": 30, "platform": len(P["platforms"]) - 1, "map": [A(100, -5.8), A(100, -9.4)], "drop": []}],
    "building": {"at": A(127, 35), "parts": [
        {"poly": R(*M), "under": 10.6, "top": 0, "hall": 6.5},
        {"poly": R((101.1, 21.9), (100.7, 48.5), (115.7, 48.4), (115.9, 54.9), (119.0, 54.9), (119.0, 21.9)), "under": 0, "top": 6.5},
        {"poly": R((131.6, 21.9), (131.6, 54.7), (137.1, 54.7), (137.5, 48.2), (152.3, 48.1), (152.9, 21.9)), "under": 0, "top": 6.5},
        {"poly": B(119.0, 131.6, 21.9, 36.0), "under": 0, "top": 6.5}]},
    "canopy": [{"floor": p, "poly": B(1.5, 193.5, t - 3.9, t + 3.9), "y": 5.8} for p, t in MID.items()],
    "walls": [[A(0, 20.2), A(195, 20.2)], [A(0, -19.4), A(195, -19.4)]], "clear": [], "station": [-2242.6, -2253.5]}
P["guess"] = [g for g in P["guess"] if not g.startswith("경의중앙 (line 30)")] + [
    "경의중앙: no map but 서울교통공사's sheet and OpenStreetMap was used. The order of things is the sheet's, the outlines OpenStreetMap's; the hall's arm over the tracks is made 3.6 m longer than there, to the far edge of platform 4",
    "경의중앙: height of the 2F floor (7.4 m), where each flight begins, their widths and pitch by rule",
    "exit 6: one flight from 2F to the front door in the middle of the building; the sheet has a stair and two pairs of escalators by a landing and a 1F hall, whose door OpenStreetMap marks 20 m further north-west",
    "the flights from the transfer passage come up at the platforms' ends as drawn; each lift stands beside its flight at the end of a narrow way",
    "game trains stop between platforms 3 and 4 (용문, 문산); platform 1 and the other side of the island (서울역) have none",
    "doors over 160 m (eight cars), their place along the platforms; the platform roofs over their whole length, posts every 10 m (photographs show round pillars in a middle row)",
]
P["source"]["free"] = "경의중앙: OpenStreetMap (ODbL), data.go.kr 15004974, 15171070, 15041253"
write(P, sys.argv[2])
