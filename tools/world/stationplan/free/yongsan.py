"""용산 (1, 경의중앙): laid out from free sources alone. python -I free/yongsan.py <out.json>

Sources (each marked where it is used):
 OSM   OpenStreetMap, ODbL: platforms ref 1-13, tracks, building outlines, footways of level 3, front steps, footbridge, exits
 LIFTS data.go.kr 15171070 한국철도공사 역별승강기현황 (no limit on use): every escalator and lift with its platform and "북쪽/중앙쪽/남쪽"
 DOORS data.go.kr 15041367 and 15041389 국가철도공단 수도권1호선 에스컬레이터 / 엘리베이터 (no limit on use): the train door before each ride of
       platforms 5 and 6: up 2-4 / 3-1, lift 4-3 / 5-1, down 6-1 / 6-3, up 10-2; all "1F 3F(전철출입게이트)". Counted from the south on both, the pairs lie within 10 m
 WC    data.go.kr 15041254 국가철도공단 수도권1호선 화장실 (no limit on use): on 3F, one before exit 2, one each "right" and "left of exit 1, inside the
       metro's gates": the metro has gates on both sides of the great hall
 FAST  data.go.kr 15151816 국토교통부 철도역 빠른 환승 정보 (no limit on use): the changes 1 <-> 경의중앙 are nearest car 10 door 2 (north-bound), car 1 door 1
       (south-bound), and car 8 door 4 / car 1 door 2 of the 경의중앙 trains: the south ends of all trains
 WALK  data.seoul.go.kr OA-21213 지하철역 연계 지하도 공간정보 (no limit on use): the walk between exits 1, 2 and 3 over level 3
 PHOTO photographs looked at (Wikimedia Commons, Mapillary), none kept
 WIKI  ko.wikipedia 용산역: which train stops at which platform, the hall and the footbridge on 3F, the 2017 passage between railway and metro
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import Frame, write

F = Frame((3480.0, 3050.0), (3359.4, 3193.9), (3615.9, 2959.9))   # OSM edge of platform 1 (way 1471179697); s north-east, t towards the front square
A, B, R = F.at, F.box, F.ring
HI, LO, Y = 1.365, 0.96, 8.7            # floors of high and low platforms; hall on 3F (GUESS: see below)
CL = 4.6
P = {"name": "용산", "lines": [1, 30], "source": {"map": "none traced: OpenStreetMap (ODbL), data.go.kr 15171070, 15041254, 15041367, 15041389 and 15151816, data.seoul.go.kr OA-21213", "photos": 14}, **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}

def platform(i, line, y, poly, metro):
    P["floors"].append({"id": i, "line": line, "role": "platform", "y": y, "clear": CL, "open": True, "axis": [round(v, 5) for v in F.d], "outline": poly, "holes": [], "steps": [], "paid": [poly] if metro else [], **({} if metro else {"railway": True})})
def hall(i, line, role, poly, clear, paid, **k):
    P["floors"].append({"id": i, "line": line, "role": role, "y": Y, "clear": clear, "axis": k.pop("axis", [round(v, 5) for v in F.d]), "outline": poly, "holes": [], "steps": [], "paid": paid, **k})

# --- platforms: OSM outlines in the tracks' frame. The two edges the game's trains use are laid parallel, 0.4 m off OSM at most
S0, S1 = -186.2, 161.5; M = -12.3                                 # M = middle of the platforms
C = -45.5                                                          # the trains' middle: the one place where DOORS leaves the great hall free
e30 = lambda s: 18.98 + (s - M) * 0.0043                          # middle between OSM's edges of platforms 1 and 2
platform("30-1", 30, HI, R((S0, e30(S0) + 5.9), (S0, 30.1), (S1, 30.0), (S1, e30(S1) + 5.9)), True)
platform("1-23", 1, HI, R((S0, 4.3), (S1, 7.2), (S1, e30(S1) - 5.9), (S0, e30(S0) - 5.9)), True)
platform("1-45", 1, HI, B(S0, S1, -11.65, -3.85), True)
platform("1-6", 1, HI, B(-204.5, S1, -29.9, -20.8), True)
platform("K-78", 1, LO, R((-253.6, -47.8), (-253.7, -40.3), (165.6, -38.5), (165.7, -49.1), (-197.2, -49.3)), False)
platform("K-910", 1, LO, R((-216.6, -57.8), (204.4, -57.2), (204.4, -65.9), (163.7, -66.7), (-190.9, -65.9), (-205.2, -64.2), (-216.6, -62.5)), False)
platform("K-1213", 1, LO, R((-222.4, -78.5), (204.3, -78.9), (203.6, -86.6), (159.1, -88.5), (-184.1, -88.7), (-222.8, -86.3)), False)
P["platforms"] = [
    {"line": 30, "form": "side", "floors": ["1-23", "30-1"], "axis": [A(C - 100, e30(C - 100)), A(C + 100, e30(C + 100))], "edge": 5.9},
    {"line": 1, "form": "side", "floors": ["1-6", "1-45"], "axis": [A(C - 100, -16.225), A(C + 100, -16.225)], "edge": 4.575}]

# --- 3F. The great hall between OSM's level 3 footway (s -48) and the building's step at s 17.4, from the head of the front steps (t 38) to the
#     footbridge (t -87). South of it, under OSM's block way 492727625 (s -118..-48), and north of it, the metro's own halls inside the gates.
H0, H1 = -48.0, 17.4
hall("H", 1, "hall", B(H0, H1, -88.0, 38.0), 14.0, [], axis=[round(v, 5) for v in F.r])
hall("S", 1, "hall", B(-116.0, H0, -33.0, 33.0), 3.4, [B(-116.0, -50.3, -33.0, 33.0)])
hall("N", 1, "hall", B(H1, 50.0, -33.0, 32.4), 3.4, [B(20.6, 50.0, -33.0, 32.4)])
hall("E2", 1, "passage", B(H1, 98.6, 33.2, 38.2), 3.2, [])
a, b, w = (14.9, -88.0), (45.7, -228.0), 2.0                        # OSM way 599424766, the footbridge of layer 3; its head moved 9 m on to the hall
n = math.dist(a, b); u = ((b[0] - a[0]) / n, (b[1] - a[1]) / n); v = (-u[1], u[0])
hall("E3", 1, "passage", [], 2.8, [])
P["floors"][-1].pop("axis")
P["floors"][-1]["outline"] = R((a[0] + v[0] * w, a[1]), (a[0] - v[0] * w, a[1]), (b[0] - v[0] * w, -228.0), (44.2, -231.6), (50.9, -236.4), (53.9, -232.0), (b[0] + v[0] * w, -227.0))
P["floors"][-1]["grade"] = [A(*a) + [Y], A(*b) + [6.6]]

# --- flights. Sides ("북쪽", "중앙쪽", "남쪽") and which way each escalator runs: LIFTS. Feet on the metro's platforms: DOORS for platform 5, the others in
#     the same rows (car n door k = C - 100 + 20 (n - 1) + 5 (k - 1) + 2.5). Which way they climb, pitch 0.5, one landing: GUESS
def st(floor, y, hallid, t, top, way, w, form):
    P["stairs"].append({"from": floor, "to": hallid, "path": F.flight((top, t), (top + way, t), Y, y), "w": w, "form": form})
t23 = lambda s: (4.3 + (s - S0) * 0.0083 + e30(s) - 5.9) / 2
for floor, t, w, c, no, so in (("30-1", 28.45, 2.6, "up+down", "stair", "stair"), ("1-23", None, 3.4, "up+down", "stair", "stair"),
                               ("1-45", -7.75, 3.7, "stair+down", "stair+up", "stair+up"), ("1-6", -25.6, 3.9, "stair+down", "stair+up", "stair+up")):
    q = lambda s: round(t if t is not None else t23(s), 2)
    st(floor, HI, "S", q(-96), -91.9, -1, w, so)
    st(floor, HI, "S", q(-48), -59.1, 1, 2.4 if c == "up+down" else w, c)
    st(floor, HI, "N", q(38), 26.0, 1, w, no)
for floor, t, w, c, no, so in (("K-78", -43.9, 5.0, "stair+down", "stair+down", "stair+down"), ("K-910", -61.9, 4.0, "stair+up", "stair+up", "stair+up"), ("K-1213", -83.4, 4.0, "stair+up", "stair+up", "stair+up")):
    st(floor, LO, "H", t, -30.5, -1, w, so); st(floor, LO, "H", t, -19.0, 1, w, c); st(floor, LO, "H", t, 0.5, 1, w, no)

# --- gates: across the metro's halls (PHOTO: none shows them; GUESS)
P["gates"] = [{"floor": "S", "line": 1, "a": A(-50.3, 33.0), "b": A(-50.3, -33.0), "lanes": 14, "into": A(-53.0, 0.0)},
              {"floor": "N", "line": 1, "a": A(20.6, -33.0), "b": A(20.6, 32.4), "lanes": 10, "into": A(23.0, 0.0)}]

# --- exits
def path(q): return [A(s, t) + [round(y, 3)] for s, t, y in q]
front = [(-39.8, 37.8, Y)]; t, y = 42.05, Y                       # OSM way 406447428: head at t 38, foot at t 71.6; PHOTO: the floor goes on level for some 4 m
for i in range(5):                                                # beyond the building before the first step
    front.append((-39.8, t, y)); t += 4.65; y -= Y / 5; front.append((-39.8, t, y)); t += 1.55
P["exits"] = [
    {"no": "1", "osm": 3413981740, "floor": "H", "path": path(front), "w": 15.0, "form": "stair",
     "moved": "OSM draws the steps as one line at their south edge; here is their middle"},
    {"no": "2", "floor": "E2", "path": path([(98.4, 35.7, Y), (107.1, 35.7, Y / 2), (108.5, 35.7, Y / 2), (117.2, 35.7, 0)]), "w": 4.0, "form": "stair",
     "moved": "OSM has the node inside the building, at the hall's north door on 3F; the way on leads over the parking decks, which the game has not"},
    {"no": "3", "osm": 3413981742, "floor": "E3", "path": path([(52.6, -234.0, 6.6), (57.9, -237.6, 3.3), (59.1, -238.4, 3.3), (64.4, -242.0, 0)]), "w": 2.6, "form": "stair"}]

# --- lifts: one to every platform, a second one "남쪽" on 7-8 and 12-13 (LIFTS); where on the platform: GUESS
for floor, t in (("30-1", 28.4), ("1-23", 9.0), ("1-45", -7.75), ("1-6", -25.6)): P["lifts"].append({"at": A(-73.0, t), "yaw": F.yaw, "floors": [floor, "S"]})
for floor, t in (("K-78", -43.9), ("K-910", -61.9), ("K-1213", -83.4)): P["lifts"].append({"at": A(-24.75, t), "yaw": F.yaw, "floors": [floor, "H"]})

# --- the hall's furniture: white round columns in a row along one side, shops along both long walls (PHOTO Mapillary, the hall)
P["columns"] = [{"floor": "H", "at": A(9.0, t), "form": "round", "size": 1.6} for t in (28, 16, 4, -8, -20, -32)]
flights = [(-109, -91), (-60, -42), (25, 43)]
def pillars(floor, t, busy, s0=-180, s1=158, size=1.0):            # white tiled square pillars down the middle of every platform (PHOTO)
    s = s0
    while s <= s1:
        if all(not (a - 1.6 < s < b + 1.6) for a, b in busy): P["columns"].append({"floor": floor, "at": A(s, t(s)), "form": "square", "size": size, "yaw": F.yaw})
        s += 12
low = [(-49, -30), (-28, -21), (-19, 0), (0, 19)]
for f, t in (("1-23", t23), ("1-45", lambda s: -7.75), ("1-6", lambda s: -25.35)): pillars(f, t, flights + [(-75.5, -70.5)])
for f, t in (("K-78", lambda s: -43.9), ("K-910", lambda s: -61.9), ("K-1213", lambda s: -83.4)): pillars(f, t, low)
def room(floor, kind, s0, s1, t0, t1, door, **k): P["rooms"].append({"floor": floor, "kind": kind, "poly": B(s0, s1, t0, t1), "door": A(*door), **k})
for i, (a, b) in enumerate(((-86.0, -76.0), (-74.0, -64.0), (-62.0, -52.0), (-50.0, -40.0))):
    room("H", "shop", H0 + 0.05, -42.5, a, b, (-42.5, (a + b) / 2), shop=True, src="photo", **({"trade": "food"} if i % 2 else {}))
room("S", "toilet", -115.9, -108.0, 20.0, 32.9, (-108.0, 26.0)); room("N", "toilet", 42.5, 49.9, 20.0, 32.3, (42.5, 26.0)); room("H", "toilet", 11.0, H1 - 0.05, 23.0, 32.0, (11.0, 27.5))   # WC
P["ceil"] = [{"floor": f["id"], "form": "vault" if f["id"] == "H" else "flat", "rise": 4 if f["id"] == "H" else 0} for f in P["floors"]]

# --- the city round it
def part(poly, under, top, **k): return {"poly": poly, "under": under, "top": top, **k}
P["surface"] = {
    "tracks": [{"line": 30, "platform": 0, "map": [A(C, 22.0), A(C, 14.9)], "drop": []}, {"line": 1, "platform": 1, "map": [A(C, -13.2), A(C, -17.8)], "drop": []}],
    "building": {"at": A(-150.0, -20.0), "parts": [
        part(B(-118.2, H0, -33.2, 33.2), 12.5, 0, hall=7.8), part(B(-118.2, H0, -88.3, -33.2), 7.8, 0),
        part(B(H1, 98.0, -88.3, 33.0), 12.5, 15.0, hall=7.8), part(B(H1, 98.4, 33.0, 38.6), 12.3, 15.0, hall=7.8),
        part(B(-190.0, -118.2, -78.2, 33.4), 7.8, 9.2), part(B(98.0, 160.5, -88.3, 30.4), 7.8, 9.2),
        # the wing right of the front steps: the map has it 5 m too far out into the square (PHOTO: its corner's bearing from the head of the steps)
        part(R((-62.8, 60.5), (-99.8, 65.5), (-106.8, 66.5), (-107.8, 62.5), (-97.8, 59.5), (-77.8, 56.5), (-62.8, 55.5)), 0, 23.7)]},
    # the glass runs over the hall's length from the windows of one long wall to the row of columns (PHOTO); drum: OSM way 492705276
    "great": {"floor": "H", "a": A((H0 + H1) / 2, -88.0), "b": A((H0 + H1) / 2, 38.0), "w": round(H1 - H0, 2), "vault": 44.0}, "portal": {"exit": "1", "height": 14.0}, "drum": True,
    "canopy": [], "walls": [[A(S0, 30.6), A(S1, 30.5)]],
    # that wing as the map has it, and two blocks beside it where OSM has open square and the photograph a garden and a booth
    "clear": [A(-85.0, 66.0), A(-77.8, 80.5), A(-50.8, 69.5)], "station": A(M, 0)}

P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "height of the 3F hall: 8.7 m. OSM's front steps take 33.5 m to it, which with four landings is a slope of 0.32, as broad outdoor steps are; the footbridge's own steps at exit 3 are 13 m long, so its deck is taken 6.6 m up there and slopes",
    "the great hall's sides: OSM's level 3 footway on the south, the step in the building's outline on the north, 65 m apart; its height of 14 m and the vault are judged from one photograph, so is the glass, 44 m wide; the soffit over the front steps, 14 m up, from another",
    "the metro's halls south and north of the great hall: that they lie on both sides of it follows from the toilet table (gates right and left of exit 1); their outlines and both gate lines with the number of gates are laid out by rule. Known are only the flights they must hold",
    "flights: platform, side and sense of every escalator from KORAIL's table, the doors before those of platforms 5 and 6 from the rail authority's; the other metro platforms have theirs in the same rows. Which way a flight climbs, its width, pitch and landing by rule (2 m kept clear before the train doors). The north and south stairs on platforms 1 and 2-3 and the plain stairs beside the rides are in no source",
    "not built: a stair without a ride whose foot a photograph shows at door 9-2 of platform 5, climbing south; moving the hall or the trains does not mend it: that stair and the central rides leave 40 m between their heads, and the hall is 65 m wide between OSM's level 3 footway and the way to exit 2",
    "lifts: number and platform from KORAIL's table, the door before those of 4-5 and 6 from the rail authority's, the others in the same row; on the railway's platforms by rule. The second lifts on 7-8 and 12-13 (south) are left out: nothing says where they reach the hall",
    "the trains' middle, 33 m south of the platforms' middle, follows from those doors and the great hall's place; OSM's two stop points lie at opposite ends. The ministry's table names the southernmost doors for the change between the lines, 25 to 35 m from the south flights here",
    "the rail authority's table of floors calls the hall 2F and 3F and 4F passages; its tables of lifts and escalators, KORAIL's and OSM say 3F: 3F taken",
    "exit 2: the real one leaves the hall at 3F level towards the parking decks; here a passage along the front and an outdoor stair to the square, at the edge of OSM's paved area",
    "front steps: about 22 m wide between the round building and the next block; the format takes 15 m",
    "round columns: one row, 12 m apart; shops: photographs show them along the hall's long walls, not which unit lies where; platform pillars every 12 m",
    "the parts of the building: the blocks OSM outlines keep the map's height; the decks north and south of them (parking) are taken 9 m high"]
write(P, sys.argv[1])
