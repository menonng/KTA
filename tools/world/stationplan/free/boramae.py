"""보라매: the Sillim line's floors and exits 6, 7 and 8, added to line 7's part (specs/boramae.py, traced by plan_trace.py).

    python3 -I boramae.py <line 7's json> <out.json>

Sources: 서울교통공사's own sheet of the station (data.go.kr 15004974), which draws the Sillim line's concourse (B1),
its gates, lifts, flights and platforms (B3) without a scale; OpenStreetMap for the tracks, the station point and the
exits; the city's network of walking lines (OA-21213) for the feet of exits 7 and 8; photographs looked at.
Frame: s to the north along the Sillim line's tracks from line 7's northern wall, t to the east of their middle.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((-451.9, 6337.0), (-452.6, 6340.0), (-443.6, 6304.0))
P = json.load(open(sys.argv[1]))
assert P["lines"] == [7]
P["lines"] = [7, 0]
B1, B2, B3 = -10.02, -15.75, -21.5
hall7 = [F.st(p) for p in ((-469.38, 6337.35), (-459.5, 6337.59), (-449.62, 6337.87), (-439.75, 6338.18), (-434.0, 6338.36))]
paid = [(15, -10), (15, 10), (22, 10), (22, 6.4), (46, 6.4), (46, -10)]

def floor(id, role, y, clear, out, pay):
    P["floors"].append({"id": id, "line": 0, "role": role, "y": y, "clear": clear, "outline": F.ring(*out), "holes": [], "paid": [F.ring(*r) for r in pay], "steps": []})

floor("0-B1", "hall", B1, 3.0, hall7 + [(16, 18), (16, 10), (22, 10), (22, 6.4), (46, 6.4), (46, -10), (4.6, -10), (4.6, -17)], [paid])
q = [(35, -11.5), (35, 11.5), (46, 11.5), (46, -11.5)]
floor("0-B2", "passage", B2, 2.8, q, [q])
for n, k in (("W", -1), ("E", 1)):
    q = [(5, k * 4.245), (5, k * 11.5), (49, k * 11.5), (49, k * 4.245)]
    floor("0-B3" + n, "platform", B3, 3.0, q, [q])
P["platforms"].append({"line": 0, "form": "side", "floors": ["0-B3W", "0-B3E"], "axis": [F.at(9, 0), F.at(45, 0)], "edge": 4.245})

def stair(a, b, top, foot, y1, y0, w):
    P["stairs"].append({"from": a, "to": b, "path": F.flight(top, foot, y1, y0), "w": w, "form": "stair+up"})

stair("0-B2", "0-B1", (23, -1.8), (40, -1.8), B1, B2, 4.2)
stair("0-B3W", "0-B2", (36, -9.6), (20, -9.6), B2, B3, 3.6)
stair("0-B3E", "0-B2", (36, 9.6), (20, 9.6), B2, B3, 3.6)

def out(no, osm, top, foot, w, form):
    P["exits"].append({"no": no, "osm": osm, "floor": "0-B1", "path": F.flight(F.st(top), foot, 0.0, B1), "w": w, "form": form})

out("6", 3401289398, (-459.2, 6308.8), (4.2, -14.0), 4.6, "stair+up")
out("7", 3401289397, (-434.1, 6303.4), (15.9, 14.2), 3.2, "stair")
out("8", 3401289396, (-412.0, 6336.9), (9.8, 17.0), 2.4, "up+down")

for a, b in ((-8, -1), (1, 8)):
    P["gates"].append({"floor": "0-B1", "line": 0, "a": F.at(15, a), "b": F.at(15, b), "lanes": 4, "into": F.at(20, (a + b) / 2)})
for n, t in (("W", -8.2), ("E", 8.2)):
    P["lifts"].append({"at": F.at(19, t), "yaw": F.yaw, "floors": ["0-B3" + n, "0-B1"]})
for s in (2, 10): P["columns"] += [{"floor": "0-B1", "at": F.at(s, t), "form": "round", "size": 1.0} for t in (-4, 5)]
for s in (29, 38): P["columns"].append({"floor": "0-B1", "at": F.at(s, 3.4), "form": "round", "size": 1.0})

P["guess"] = [g for g in P["guess"] if not g.startswith("the change to the Sillim line is closed")] + [
    "Sillim line: the sheet has no scale. The order of the rooms, the two gate lines of four, the lifts, the landing between B1 and B3 and the way each flight runs are the sheet's; their sizes are set by the exits and by the pitch of the flights",
    "Sillim line: its concourse level with line 7's (the sheet draws them as one floor; the few steps it shows by exit 8 are left out)",
    "Sillim line: depths of B2 (-15.75) and of the platforms (-21.5): no free source gives them; they are what lets its tracks pass under line 7's",
    "Sillim line: the platforms lie wholly north of line 7 (the sheet, and OpenStreetMap's station point), 44 m long with the screen doors over 36 m (three cars of 9.64 m, and what the format asks at least), 7.3 m wide from the photograph of a flight beside a passage",
    "Sillim line: tracks brought to the game's distance; OpenStreetMap has them 9 to 11 m apart",
    "exit 7's stair turned a little east of straight, so that its foot stands beside exit 8's as in the city's network",
    "exits 6, 7 and 8: widths; the lift from exit 6 to the street is left out",
]
write(P, sys.argv[2])
