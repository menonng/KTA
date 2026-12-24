"""영등포 (1): laid out from free sources alone. python -I free/yeongdeungpo.py <out.json>

 OSM   OpenStreetMap, ODbL: platforms ref 1-9, tracks, station building (min_height 6, height 24), exits 1-6
 LIFTS data.go.kr 15171070 한국철도공사 역별승강기현황 and 15041389 / 15041367 국가철도공단 수도권1호선 엘리베이터 / 에스컬레이터 (no limit on use): every
       lift and escalator with the levels and places it joins. 3F: "이동 통로" to exits 1, 2, 3, the railway's 맞이방 with 6-7 and 8-9, the metro's
       "표 내는 곳 내" with 1, 2-3, 4-5. B1: 맞이방 with exit 3, "표 내는 곳 내 이동 통로" with 1, 2-3, 4-5 and exit 4
 WC    data.go.kr 15041254 (no limit on use): 3F by the information desk and opposite the metro's gates near exit 3; B1 (exits 5, 6) in the hall and inside the gates
 WALK  data.seoul.go.kr OA-21213 지하철역 연계 지하도 공간정보 (no limit on use): three ways across the tracks: s -42 (exit 6; on to exit 4 at s -57),
       s -10 (exit 3 to exits 1, 2), s 14 (exit 5)
 PLAT  data.go.kr 15041192 / 15041187 승강장 정보 (no limit on use)
 PHOTO photographs looked at (Wikimedia Commons, Mapillary), none kept
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import Frame, write

F = Frame((-1600.0, 4610.0), (-1716.6, 4678.0), (-1472.3, 4552.9))   # OSM edge between 4 and 5; s towards 신길, t towards exits 1, 2, 4
A, B, R = F.at, F.box, F.ring
HI, LO, Y3, YB = 1.365, 0.96, 7.6, -4.4
P = {"name": "영등포", "lines": [1], "source": {"map": "none traced: OpenStreetMap (ODbL), data.go.kr 15171070, 15041254, 15041367 and 15041389, data.seoul.go.kr OA-21213", "photos": 12},
     **{k: [] for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving")}}
ALONG, ACROSS = [round(v, 5) for v in F.d], [round(v, 5) for v in F.r]

def platform(i, y, poly, metro):
    P["floors"].append({"id": i, "line": 1, "role": "platform", "y": y, "clear": 4.6, "open": True, "axis": ALONG, "outline": poly, "holes": [], "steps": [], "paid": [poly] if metro else [], **({} if metro else {"railway": True})})
def floor(i, role, y, clear, poly, paid=(), axis=ACROSS):
    P["floors"].append({"id": i, "line": 1, "role": role, "y": y, "clear": clear, "axis": axis, "outline": poly, "holes": [], "steps": [], "paid": list(paid)})

# --- platforms (OSM)
platform("1", HI, B(-136.1, 138.4, -30.9, -22.4), True)
platform("23", HI, B(-135.3, 139.2, -13.9, -5.9), True)
platform("45", HI, B(-134.8, 139.7, 3.7, 10.6), True)
P["floors"][-1]["idle"] = True                                     # no game train stops here
platform("K-67", LO, R((-381.4, 24.7), (78.4, 18.6), (78.6, 25.4), (-335.4, 30.6), (-381.4, 30.7)), False)
platform("K-89", LO, R((-367.1, 40.4), (78.8, 34.2), (79.1, 43.7), (-314.8, 45.6), (-366.9, 46.2)), False)
P["platforms"] = [{"line": 1, "form": "side", "floors": ["1", "23"], "axis": [A(-98.5, -18.15), A(101.5, -18.15)], "edge": 4.25}]
t67 = lambda s: 22.0 - (s - 78.5) * 0.0135; t89 = lambda s: 39.0 - (s - 79.0) * 0.0095

# --- 3F: C the way across from exit 3 to exits 1 and 2 (WALK s -10), M the metro's hall inside its gates, K the railway's hall. Which side of C: GUESS
floor("C", "hall", Y3, 3.2, B(-15.0, -4.0, -53.5, 60.4))
floor("M", "hall", Y3, 3.2, B(-4.0, 32.0, -33.0, 13.0), [B(1.0, 32.0, -33.0, 13.0)], ALONG)
floor("K", "hall", Y3, 3.2, B(-4.0, 62.0, 14.0, 61.0), (), ALONG)
# --- B1: BH the hall under the front square, BW and BE the ways under the tracks (WALK s -42 and 14), BS on to exit 4 (WALK s -57)
floor("BH", "hall", YB, 2.8, R((-34.0, -91.0), (29.0, -91.0), (29.0, -42.0), (-47.0, -42.0), (-47.0, -80.0), (-34.0, -80.0)), (), ALONG)
floor("BW", "passage", YB, 2.8, B(-47.0, -37.0, -42.0, 19.0), [B(-47.0, -37.0, -37.0, 19.0)])
floor("BE", "passage", YB, 2.8, B(9.0, 19.0, -42.0, 12.0), [B(9.0, 19.0, -37.0, 12.0)])
floor("BS", "passage", YB, 2.8, R((-47.0, 13.0), (-47.0, 19.0), (-50.0, 19.0), (-50.0, 75.4), (-56.0, 75.4), (-56.0, 13.0)), [R((-47.0, 13.0), (-47.0, 19.0), (-50.0, 19.0), (-50.0, 60.0), (-56.0, 60.0), (-56.0, 13.0))])
P["gates"] = [{"floor": "M", "line": 1, "a": A(1.0, -33.0), "b": A(1.0, 13.0), "lanes": 10, "into": A(3.5, -10.0)},
              {"floor": "BW", "line": 1, "a": A(-47.0, -37.0), "b": A(-37.0, -37.0), "lanes": 6, "into": A(-42.0, -34.5)},
              {"floor": "BE", "line": 1, "a": A(9.0, -37.0), "b": A(19.0, -37.0), "lanes": 6, "into": A(14.0, -34.5)},
              {"floor": "BS", "line": 1, "a": A(-56.0, 60.0), "b": A(-50.0, 60.0), "lanes": 4, "into": A(-53.0, 57.5)}]

# --- flights: one from each level to each of the metro's platforms, GUESS but for the levels (LIFTS); the railway's with the sides of their escalators (LIFTS)
def st(lo, hi, ylo, yhi, t, foot, way, w, form):
    n = (yhi - ylo) / 0.5 + 1.4; P["stairs"].append({"from": lo, "to": hi, "path": F.flight((foot + way * n, t(foot + way * n)), (foot, t(foot)), yhi, ylo), "w": w, "form": form})
for p, t, w in (("1", -26.9, 3.6), ("23", -9.9, 3.6), ("45", 7.15, 2.8)):
    q = lambda s, t=t: t
    st(p, "M", HI, Y3, q, 20.4, -1, w, "stair"); st("BW", p, YB, HI, q, -46.7, -1, w, "stair"); st("BE", p, YB, HI, q, 18.7, 1, w, "stair")
    P["lifts"] += [{"at": A(25.0, t), "yaw": F.yaw, "floors": [p, "M"]}, {"at": A(-42.0, t), "yaw": F.yaw, "floors": ["BW", p]}]
for p, t, w, so, no in (("K-67", t67, 2.8, "stair+up", "stair+up"), ("K-89", t89, 4.0, "stair+down", "stair")):
    st(p, "K", LO, Y3, t, 7.3, 1, w, so); st(p, "K", LO, Y3, t, 54.7, -1, w, no)
    P["lifts"].append({"at": A(31.0, t(31.0)), "yaw": F.yaw, "floors": [p, "K"]})

# --- exits (OSM for the places; forms and levels: LIFTS)
up = lambda top, foot, y1, y0: F.flight(top, foot, y1, y0)
P["exits"] = [
    {"no": "1", "osm": 3404991293, "floor": "K", "path": up((18.5, 60.8), (18.5, 79.0), Y3, 0)[::-1], "w": 4.0, "form": "stair+up"},
    {"no": "2", "osm": 3404991292, "floor": "C", "path": up((-6.2, 60.2), (-6.2, 78.0), Y3, 0)[::-1], "w": 4.0, "form": "stair+up"},
    {"no": "3", "osm": 8211568112, "floor": "C", "path": up((-9.6, -53.3), (-9.6, -70.0), Y3, 0)[::-1], "w": 4.4, "form": "stair+up+down"},
    {"no": "3", "floor": "BH", "path": up((-17.2, -70.0), (-17.2, -59.8), 0, YB), "w": 4.4, "form": "stair+up+down"},
    {"no": "4", "osm": 3404991294, "floor": "BS", "path": up((-53.0, 85.5), (-53.0, 75.3), 0, YB), "w": 4.4, "form": "stair+up+down"},
    {"no": "5", "osm": 3404991290, "floor": "BH", "path": up((39.1, -88.5), (28.9, -88.5), 0, YB), "w": 4.0, "form": "stair"},
    {"no": "6", "osm": 3404991291, "floor": "BH", "path": up((-44.1, -86.4), (-33.9, -86.4), 0, YB), "w": 4.0, "form": "stair"}]
P["lifts"] += [{"at": A(24.5, 58.0), "yaw": F.yaw, "floors": ["K", "street"]}, {"at": A(-24.0, -66.0), "yaw": F.yaw, "floors": ["BH", "street"]}, {"at": A(-13.0, -45.0), "yaw": F.yaw, "floors": ["C", "street"]}]

def room(fl, kind, s0, s1, t0, t1, door, **k): P["rooms"].append({"floor": fl, "kind": kind, "poly": B(s0, s1, t0, t1), "door": A(*door), **k})
room("C", "toilet", -24.0, -15.0, -30.0, -18.0, (-15.0, -24.0)); room("K", "toilet", 52.0, 61.9, 46.0, 60.9, (52.0, 53.0)); room("K", "office", 42.0, 50.0, 55.0, 60.9, (46.0, 55.0), desk=True)
room("BH", "toilet", 18.0, 28.9, -66.0, -56.0, (18.0, -61.0)); room("BE", "toilet", 19.0, 27.0, -23.4, -13.2, (19.0, -18.0))

# --- roof posts west of the building, pillars under it (PHOTO: round turquoise posts 0.55 m, round pillars of concrete or steel about 1.0 m)
for p, t, busy, s0 in (("1", lambda s: -26.9, [(-61, -46), (-44, -40), (5, 34)], -125), ("23", lambda s: -9.9, [(-61, -46), (-44, -40), (5, 34)], -125), ("45", lambda s: 7.15, [(-61, -46), (-44, -40), (5, 34)], -125),
                       ("K-67", t67, [(5, 24), (29, 33), (38, 57)], -335), ("K-89", t89, [(5, 24), (29, 33), (38, 57)], -335)):
    s = s0
    while s < (136 if s0 == -125 else 76):
        if all(not a - 1.6 < s < b + 1.6 for a, b in busy): P["columns"].append({"floor": p, "at": A(s, t(s)), "form": "round", "size": 0.55 if s < -46 else 1.0})
        s += 10
P["columns"] = [c for c in P["columns"]]
P["ceil"] = [{"floor": f["id"], "form": "flat", "rise": 0} for f in P["floors"]]

M = [(-46.0, -34.0), (142.3, -34.0), (145.6, 32.0), (91.5, 35.6), (93.5, 72.7), (85.7, 79.6), (-70.9, 82.0), (-71.4, 57.8)]
P["surface"] = {
    "tracks": [{"line": 1, "platform": 0, "map": [A(1.5, -20.6), A(1.5, -16.2)], "drop": []}],
    "building": {"at": A(60.0, 0.0), "parts": [
        {"poly": R(*M), "under": 11.4, "top": 0, "hall": 6.7}, {"poly": B(-20.0, -3.0, -69.7, -34.0), "under": 11.4, "top": 0, "hall": 6.7},
        {"poly": R((-40.3, -61.7), (-36.9, -69.1), (-20.0, -69.7), (-20.0, -34.0), (-46.0, -34.0)), "under": 0, "top": 0}, {"poly": R((-3.0, -69.7), (78.3, -68.6), (81.9, -63.8), (82.2, -34.0), (-3.0, -34.0)), "under": 0, "top": 0}]},
    "canopy": [{"floor": "1", "poly": B(-128.0, -47.0, -30.9, -22.0), "y": 5.8}, {"floor": "23", "poly": B(-128.0, -47.0, -14.3, -5.5), "y": 5.8}, {"floor": "45", "poly": B(-128.0, -47.0, 3.3, 11.0), "y": 5.8},
               {"floor": "K-67", "poly": R((-340.0, 23.8), (-60.0, 20.0), (-60.0, 27.6), (-340.0, 31.0)), "y": 5.4}, {"floor": "K-89", "poly": R((-340.0, 39.6), (-70.0, 35.8), (-70.0, 44.8), (-340.0, 46.2)), "y": 5.4}],
    "walls": [[A(-136.0, -31.2), A(-46.0, -31.2)]], "clear": [[-1558.0, 4678.5]], "station": A(1.5, 0)}

P["guess"] = [
    "no map of this station was used; every place that the notes below do not name comes from OpenStreetMap",
    "heights: OSM puts the building's underside at 6 m; the 3F floor is taken 7.6 m, the B1 floor 4.4 m under the street, both with 3 m of room",
    "the three ways across the tracks lie where the city's network of walking lines has them; their widths (10 or 11 m, 6 m to exit 4) and the B1 hall's outline are by rule",
    "3F: that the metro's gates open off the way between exit 3 and exits 1 and 2, on its east side, and the railway's hall south of them, is by rule; that all three are on this floor comes from the tables of lifts and toilets",
    "gate lines and the number of gates by rule; one stands before exit 4, because the tables place its escalators on the passage inside the gates and the toilets by it outside",
    "flights to the metro's platforms: one from each level by rule, no table names a stair. The railway's: which side and which way the escalators run from KORAIL's table, the rest by rule; no escalator is listed at the north end of 8-9",
    "lifts: levels and platforms from the tables, places by rule. Left out: the staff's lift to B5",
    "exit 3 has two flights side by side, down to B1 and up to 3F, as its four escalators do in the tables",
    "game trains stop between platforms 1 and 2; platforms 3, 4 and 5 are walked but have none",
    "roofs: photographs show trussed roofs on round posts west of the building; how far they reach and the posts' spacing of 10 m are judged from them. The brick wall behind platform 1 from a photograph",
    "building: the department store before the tracks stands on the ground, but for a passage 17 m wide to exit 3, whose place is by rule; over the tracks it stands above 3F",
    "a strip of 18 x 5 m before exits 1 and 2, in the map a tower of 24 m (the building's height by default), is taken for the roof over the way in and left out"]
write(P, sys.argv[1])
