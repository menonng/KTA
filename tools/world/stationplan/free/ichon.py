"""이촌: the 경의중앙 line's platforms and its B1 passage, added to line 4's part (specs/ichon.py, traced by plan_trace.py).

    python3 -I ichon.py <line 4's json> <out.json>

 OSM    OpenStreetMap, ODbL: platforms 405493980 and 405493981, tracks 405575390 and 405486067, footway 1469006169, exits
 SHEET  서울교통공사 역이용안내도 (data.go.kr 15004974, no limit on use): draws both platforms, from the paid passage to each of
        them one stair to the east and escalators to the west, a lift by the free passage, gates, exit 4 and its lift; no scale
 LIFTS  data.go.kr 15171070 (no limit on use): two escalators, up and down, and one lift for each platform, all from B1; a lift at exit 4
 WC     data.go.kr 15041253 (no limit on use): B1, inside the gates, beside them on the side of exit 4
 PHOTO  photographs looked at (Wikimedia Commons, Mapillary), none kept
Frame: s to the east along the tracks from the free passage, t to the south from the northern track.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((4238.3, 3856.7), (4238.3, 3856.7), (4312.0, 3886.3)); A, B, R = F.at, F.box, F.ring
P = json.load(open(sys.argv[1])); assert P["lines"] == [4]
P["lines"] = [4, 30]
HI, YB = 1.365, -3.2
K = next(f for f in P["floors"] if f["id"] == "K-A")
P["rooms"] = [r for r in P["rooms"] if r["floor"] != "K-A"]; P["gates"] = [g for g in P["gates"] if g["floor"] != "K-A"]
P["lifts"] = [l for l in P["lifts"] if "K-A" not in l["floors"]]

# --- B1: free passage s -4..0, hall to the gates at s 18, paid part with the passage from line 4 (s 33..36.8)
K.update(line=30, axis=[round(v, 5) for v in F.d], outline=R((-4.1, -5.1), (-3.8, 3.5), (-5.9, 3.6), (-5.6, 11.3), (0.4, 11.3), (0.4, 14.3), (3.2, 14.3), (3.2, 11.3), (22, 11.3), (22, 8.3),
         (33, 8.3), (33, 12), (36.8, 12), (36.8, -7), (33, -7), (33, 1.9), (31, 1.9), (31, -2.4), (24, -2.4), (24, 2.3), (0, 3.4), (-.1, -1.9), (2.6, -1.9), (2.6, -4.9), (-.3, -4.9)),
         paid=[R((18, 2.6), (18, 11.3), (22, 11.3), (22, 8.3), (33, 8.3), (33, 12), (36.8, 12), (36.8, -7), (33, -7), (33, 1.9), (31, 1.9), (31, -2.4), (24, -2.4), (24, 2.3))])
P["gates"].append({"floor": "K-A", "line": 30, "a": A(18, 2.6), "b": A(18, 11.3), "lanes": 10, "into": A(20, 7)})
P["rooms"] += [{"floor": "K-A", "kind": "office", "poly": B(9, 15, 8.8, 11.2), "door": A(12, 8.8), "desk": True}, {"floor": "K-A", "kind": "toilet", "poly": B(24.1, 30.9, -2.3, 1.7), "door": A(27.5, 1.7)}]

# --- platforms (OSM)
N = R((76.6, -7.0), (76.5, -1.8), (-11.9, -1.8), (-49.2, -.8), (-97.6, 2.9), (-98.2, -3.2), (-49.1, -6.2), (-11.5, -7.5))
S_ = R((76.2, 11.3), (76.2, 6.4), (5.4, 6.1), (-26.9, 6.7), (-62.6, 7.8), (-96.9, 10.4), (-96.4, 15.3), (-62.3, 12.5), (-4.5, 12.2))
for i, q in (("30-N", N), ("30-S", S_)):
    P["floors"].append({"id": i, "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": [round(v, 5) for v in F.d], "outline": q, "holes": [], "steps": [], "paid": [q]})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-N", "30-S"], "axis": [A(-88, 5.8), A(-49.2, 3.3), A(-11.9, 2.2), A(72, 2.2)], "edge": 4.245})

# --- from the paid passage: stairs east, escalators west (SHEET)
for p, t in (("30-N", -5.5), ("30-S", 10.2)):
    P["stairs"].append({"from": "K-A", "to": p, "path": F.flight((47.2, t), (36.7, t), HI, YB), "w": 2.8, "form": "stair"})
    P["stairs"].append({"from": "K-A", "to": p, "path": F.flight((22.6, t), (33.1, t), HI, YB), "w": 2.6, "form": "up+down"})
P["lifts"] += [{"at": A(1.3, -3.4), "yaw": F.yaw, "floors": ["K-A", "30-N"]}, {"at": A(6.0, 10.0), "yaw": F.yaw, "floors": ["K-A", "30-S"]}, {"at": A(1.8, 13.4), "yaw": F.yaw, "floors": ["K-A", "street"]}]

# --- roofs (PHOTO: green steel with a green trapezoid deck over the platforms, a glazed back wall towards the road)
busy = [(20, 50), (-1, 9)]
for p, t in (("30-N", lambda s: -5.5 if s > -30 else -5.5 + (-30 - s) * .055), ("30-S", lambda s: 10.2 if s > -30 else 10.2 + (-30 - s) * .035)):
    P["columns"] += [{"floor": p, "at": A(s, t(s)), "form": "round", "size": .5} for s in range(-90, 76, 8) if all(not a < s < b for a, b in busy)]
off = lambda q, d: [(s, t + d) for s, t in q]
P["surface"] = {
    "tracks": [{"line": 30, "platform": len(P["platforms"]) - 1, "map": [A(-8, 0.0), A(-8, 4.25)], "drop": []}],
    "canopy": [{"floor": "30-N", "poly": R((74, -7.3), (74, -1.6), (-11.9, -1.6), (-49.2, -.6), (-94, 2.6), (-94, -3.6), (-49.1, -6.5), (-11.5, -7.8)), "y": 5.8},
               {"floor": "30-S", "poly": R((74, 11.6), (74, 6.2), (5.4, 5.9), (-26.9, 6.5), (-62.6, 7.6), (-94, 9.9), (-94, 15.4), (-62.3, 12.8), (-4.5, 12.5)), "y": 5.8}],
    "walls": [[A(76.6, -7.5), A(-11.5, -8.0)], [A(-11.5, -8.0), A(-49.1, -6.7)], [A(-49.1, -6.7), A(-98.0, -3.7)], [A(76.2, 11.8), A(-4.5, 12.7)], [A(-4.5, 12.7), A(-62.3, 13.0)], [A(-62.3, 13.0), A(-96.4, 15.8)]],
    "clear": [], "station": A(-15, 3.0)}
P["guess"] = [g for g in P["guess"] if not g.startswith(("the surface platforms of", "the free passage lies on"))] + [
    "경의중앙: no map but 서울교통공사's sheet and OpenStreetMap was used. The free passage lies on OpenStreetMap's footway 1469006169 (46 m from the hall's middle to exit 4), the paid one 37 m east of it as drawn; widths 3.8 m, a photograph caption calls them narrow",
    "경의중앙: the gates stand across the hall between the two passages; the sheet draws them along the tracks, which leaves no room between exit 4 and the southern platform",
    "경의중앙: where the flights leave the passage by the places of the platforms, their pitch and widths by rule; which of the two flights is to the east from the sheet",
    "경의중앙: lifts stand by the free passage as drawn; on the sheet each has a gate of its own, left out",
    "경의중앙: the tracks lie on a bank above the road in truth, level with the street here",
    "경의중앙: doors over 160 m (eight cars), their place along the platform; roofs taken as covering the whole platform (one photograph from the road shows a long run), posts every 8 m; walls behind the platforms",
]
P["source"]["free"] = "경의중앙: OpenStreetMap (ODbL), data.go.kr 15004974, 15171070, 15041253"
write(P, sys.argv[2])
