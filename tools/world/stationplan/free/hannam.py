"""한남 on the 경의중앙 line (30): laid out from free sources alone.  python3 -I free/hannam.py <out.json>

 OSM    OpenStreetMap, ODbL: platforms 624089660 (1) and 624089659 (2), tracks 405575390 and 405486067, the roofed outline 123721436, exit 1,
        and the way from it: 382012175 at street level, 888338171 through a tunnel under the road, 888338170 up to platform 1's western end
 LEVEL  data.go.kr 15041150 (no limit on use): a connecting passage; 15041253: toilets outside the gates in the hall at exit 1
 LIFTS  data.go.kr 15171070 (no limit on use): no lift and no escalator, a wheelchair lift along platform 2's stair
 PHOTO  photographs looked at (Wikimedia Commons, Mapillary): both platforms with a roof of green steel each, open over the tracks, a wall with a
        band of windows behind them; exit 1, a door in a front of pale tiles; the long wall seen from the road
Frame: s to the north-east along the platforms from their south-western end, t to the south-east from the middle of the two tracks.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from frame import Frame, write

F = Frame((7316.9, 3114.75), (7316.9, 3114.75), (7458.9, 3047.3)); A, B, R = F.at, F.box, F.ring
HI, Y1 = 1.365, -4.4
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]
P = {"name": "한남", "lines": [30], "source": {"map": "none traced: OpenStreetMap (ODbL), data.go.kr 15171070, 15041150 and 15041253", "photos": 9},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

for i, a, b in (("30-1", -9.0, -4.05), ("30-2", 4.4, 9.0)):
    q = B(-7, 159.1, a, b); P["floors"].append({"id": i, "line": 30, "role": "platform", "y": HI, "clear": 4.6, "open": True, "axis": ALONG, "outline": q, "holes": [], "steps": [], "paid": [q]})
P["platforms"].append({"line": 30, "form": "side", "floors": ["30-1", "30-2"], "axis": [A(-2.5, .2), A(157.5, .2)], "edge": 4.245})

# --- B1: the hall between exit 1 and the road, the passage under the road and the tracks
paid = [(-29, -27), (-14, -27), (-14, -23), (-18.5, -23), (-18.5, 9.0), (-24.5, 9.0), (-24.5, -23), (-29, -23)]
P["floors"].append({"id": "B1", "line": 30, "role": "hall", "y": Y1, "clear": 2.7, "axis": ACROSS, "holes": [], "steps": [], "paid": [R(*paid)], "outline": R((-29, -42.6), (-14, -42.6), *paid[1:])})
P["gates"].append({"floor": "B1", "line": 30, "a": A(-24.4, -27), "b": A(-14, -27), "lanes": 8, "into": A(-20, -24)})
P["rooms"] += [{"floor": "B1", "kind": "office", "poly": B(-28.9, -24.4, -33, -23.1), "door": A(-24.4, -30), "desk": True}, {"floor": "B1", "kind": "toilet", "poly": B(-18, -14.1, -42.5, -33), "door": A(-18, -37)}]
for p, t in (("30-1", -7.2), ("30-2", 7.3)):
    P["stairs"].append({"from": "B1", "to": p, "path": F.flight((-5.6, t), (-18.6, t), HI, Y1), "w": 3.0, "form": "stair"})
P["exits"] = [{"no": "1", "osm": 3406529998, "floor": "B1", "path": F.flight((-20.9, -52.6), (-20.9, -42), 0, Y1), "w": 4.6, "form": "stair"}]
for p, t in (("30-1", -6.9), ("30-2", 7.0)): P["columns"] += [{"floor": p, "at": A(s, t), "form": "square", "size": .4} for s in range(4, 158, 7)]

P["surface"] = {
    "tracks": [{"line": 30, "platform": 0, "map": [A(78, -1.6), A(78, 2.6)], "drop": []}],
    "canopy": [{"floor": "30-1", "poly": B(-1.8, 159, -9.3, -3.4), "y": 5.8}, {"floor": "30-2", "poly": B(-1.8, 159, 3.8, 9.3), "y": 5.8}],
    "walls": [[A(-7, -9.2), A(159.2, -9.2)], [A(-7, 9.2), A(159.2, 9.2)]], "clear": [A(78.7, 0)], "station": [7391.0, 3079.3]}
P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "the hall lies at street level beside exit 1 in truth, its door in the front (photograph), and the platforms on a bank over the road; here the tracks lie on the street, so the hall lies 4.4 m under it and exit 1 is a flight down",
    "the passage: OpenStreetMap's tunnel under the road, taken on under both tracks to platform 2; 6 m wide by rule. The open table calls it 2F; the footway drawn there to platform 1's end lies one storey over the road",
    "hall 15 by 19 m with eight gates before the passage, office and toilets by rule; the table has the toilets in the hall outside the gates",
    "a stair to each platform's south-western end, 3 m wide, by rule; the wheelchair lift along platform 2's stair (table) is left out",
    "platforms 4.6 to 5 m wide: OpenStreetMap draws strips of 3.5 m inside a roofed outline 18 m wide; the outline is taken as the back walls",
    "doors over 160 m (eight cars), the platforms' whole length",
    "the map's building over the whole station goes: photographs show two roofs with a gap over the tracks; posts every 7 m, the walls behind lower than in truth (2.4 m) and without their windows",
]
write(P, sys.argv[1])
