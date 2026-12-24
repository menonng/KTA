"""Shops of the planned stations: only as many, of the size and trade, as the operator's lease register has.

  python shops.py <web/public/data/stations> shops.tsv [--write] [--table out.md] [key ...]      (needs shapely)

The official maps draw closed rooms without saying which are shops, and the register gives no place. So the
shops of a line are cut out of the closed rooms of that line's halls: first rooms once read as shops, then
nameless ones ("machine"), then offices other than the information desk; along a front that people can walk
up to, outside the gates before inside. What finds no room is left out and counted, never put elsewhere.
A room once read as a shop that the register does not bear out becomes a closed room, unless a photograph
shows it (PHOTO). plan_trace.py calls apply() as its last step; by hand it does the plans not done yet
(no "shops_done"), so a second run changes nothing.
"""
import glob, json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
# Known from photographs or another operator: station -> (what is kept as it is drawn, where it was seen)
PHOTO = {"종각": "arcade between exits 7 and 12, photographs; how many and how wide is guessed (7 m each)",
         "명동": "arcade, its rows on the map and in photographs; division into shops guessed (7 m each)"}
def register(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), "shops.tsv")):
    R = {}
    for q in open(path, encoding="utf-8"):
        n, l, no, m2, t = q.rstrip("\n").split("\t"); R.setdefault((n, int(l)), []).append((no, float(m2), t))
    return R

def apply(d, REG=None):
    """Puts the shops into a freshly traced plan (changes it): (set, without a room)."""
    done, left = station(d, REG or register()); d["shops_done"] = True
    if done: d["guess"] = d["guess"] + ["shops: how many, how large and what they sell from the operator's lease register (2025-12-31); in which closed room each lies is guessed"]
    return done, left

def largest(g):
    G = [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon"]
    return sorted((p for p in G if p.area > 4), key=lambda p: -p.area)
def ring(p): return [[round(x, 2), round(z, 2)] for x, z in list(p.exterior.coords)[:-1]]

def station(d, REG):
    F = {f["id"]: f for f in d["floors"]}; left = []; done = []
    for r in d["rooms"]:
        if r["kind"] == "shop" and d["name"] not in PHOTO: r["kind"] = "machine"; r["_was"] = 1
        elif r["kind"] == "shop": r["shop"] = True; r["src"] = "photo"
    desk(d)
    lifts = [Point(l["at"]).buffer(1.9) for l in d.get("lifts", [])]; col = [Point(c["at"]).buffer(c["size"] / 2) for c in d.get("columns", [])]
    way = [LineString([q[:2] for q in s["path"]]).buffer(s["w"] / 2, cap_style=2) for s in d["stairs"] + d["exits"] if len({tuple(q[:2]) for q in s["path"]}) > 1]
    for line in d["lines"]:
        todo = sorted((u for u in REG.get((d["name"], line), []) if u[2] != "-"), key=lambda u: -u[1])
        halls = [f for f in d["floors"] if f["line"] == line and f["role"] in ("hall", "mid")]
        for no, m2, t in todo:
            best = None
            for f in halls:
                O = Polygon(f["outline"]).buffer(.3, join_style=2); paid = [Polygon(q) for q in f.get("paid") or []]
                rooms = [r for r in d["rooms"] if r["floor"] == f["id"]]; solid = unary_union([Polygon(r["poly"]).buffer(0) for r in rooms] + lifts + way)
                for r in rooms:
                    if r["kind"] not in ("machine", "plant", "office") or r.get("desk"): continue
                    P = Polygon(r["poly"]).buffer(0)
                    if P.geom_type != "Polygon": continue
                    c = list(P.exterior.coords)
                    for a, b in zip(c, c[1:]):
                        L = math.dist(a, b)
                        if L < 3: continue
                        u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (-u[1], u[0])
                        if not P.contains(Point((a[0] + b[0]) / 2 + n[0] * .05, (a[1] + b[1]) / 2 + n[1] * .05)): n = (-n[0], -n[1])
                        for deep in (6, 5, 4, 3, 2.2):
                            w = max(2.4, m2 / deep)
                            if w > min(L + .01, 5 * deep): continue
                            for s in {0, L - w, *[k * 1.5 for k in range(1, int((L - w) / 1.5) + 1)]}:
                                pt = lambda s, k: (a[0] + u[0] * s + n[0] * k, a[1] + u[1] * s + n[1] * k)
                                q = Polygon([pt(s, 0), pt(s + w, 0), pt(s + w, deep), pt(s, deep)])
                                if q.intersection(P).area < .985 * q.area: continue
                                front = Polygon([pt(s, -.05), pt(s + w, -.05), pt(s + w, -2), pt(s, -2)])
                                if front.intersection(O).area < .97 * front.area or front.intersection(solid).area > .03 * front.area: continue
                                m = Point(pt(s + w / 2, -.6)); inside = any(p.contains(m) for p in paid)
                                cost = (0 if r.get("_was") else 2 if r["kind"] == "office" else 1, inside, f["role"] == "mid", 0 if s in (0, L - w) else 1, abs(deep - 5), -P.area)
                                if best is None or cost < best[0]: best = (cost, r, q.intersection(P), pt(s + w / 2, -.1), O)
                            else: continue
            if not best: left.append((line, no, m2, t)); continue
            _, r, q, door, O = best
            q = largest(q)[0]; P = Polygon(r["poly"]).buffer(0); rest = largest(P.difference(q.buffer(.05, join_style=2))); at = d["rooms"].index(r)
            new = {"floor": r["floor"], "kind": "shop", "poly": ring(q), "door": [round(v, 2) for v in door], "shop": True, "trade": t, "src": "list", "no": no}
            keep = []
            for p in rest:
                p = p.simplify(.02); k = {**r, "poly": ring(p)}
                if p.distance(Point(r["door"])) > .4 or q.distance(Point(r["door"])) < .15: k["door"] = newdoor(p, O, q, r["door"])
                keep.append(k)
            d["rooms"][at:at + 1] = [new] + keep; done.append((line, no, m2, t))
    for r in d["rooms"]: r.pop("_was", None)
    return done, left

def newdoor(p, O, q, old):
    """the middle of the longest side that looks into the hall; else the old door's nearest point"""
    c = list(p.exterior.coords); best = None
    for a, b in zip(c, c[1:]):
        L = math.dist(a, b)
        if L < 1: continue
        for s in (1, -1):
            m = ((a[0] + b[0]) / 2 - s * (b[1] - a[1]) / L * .1, (a[1] + b[1]) / 2 + s * (b[0] - a[0]) / L * .1)
            if not p.contains(Point(m)) and O.contains(Point(m)) and q.distance(Point(m)) > .4 and (best is None or L > best[0]): best = (L, m)
    m = best[1] if best else p.exterior.interpolate(p.exterior.project(Point(old))).coords[0]
    return [round(m[0], 2), round(m[1], 2)]

def desk(d):
    """one information desk to a line: the office whose door is nearest to its gates, within 25 m"""
    for line in d["lines"]:
        G = [g for g in d["gates"] if g["line"] == line]; best = None
        for r in d["rooms"]:
            for g in G:
                if r["kind"] == "office" and r["floor"] == g["floor"]:
                    s = LineString([g["a"], g["b"]]).distance(Point(r["door"]))
                    if s < 25 and (best is None or s < best[0]): best = (s, r)
        if best: best[1]["desk"] = True

if __name__ == "__main__":
    A = sys.argv[1:]; write = "--write" in A; A = [a for a in A if a != "--write"]
    table = None
    if "--table" in A: i = A.index("--table"); table = A[i + 1]; del A[i:i + 2]
    D, REG, keys = A[0], register(A[1]), A[2:]
    T = ["| 역 | 임대 대장의 점포(비어 있지 않은 것) | 평면에 넣은 점포 | 업종 | 방을 찾지 못해 뺀 것 | 근거 |", "|---|---|---|---|---|---|"]; N = [0, 0, 0]
    KO = dict(convenience="편의점", food="식음료", clothes="패션", cosmetics="화장품", flower="꽃", pharmacy="약국·의원", print="무인 인쇄", goods="기타")
    for p in sorted(glob.glob(os.path.join(D, "*.json"))):
        k = os.path.basename(p)[:-5]
        if k == "index": continue
        d = json.load(open(p))
        if keys and k not in keys: continue
        if not d.get("shops_done"):
            done, left = apply(d, REG)
            if write: json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
            print(k, len(done), "set,", len(left), "without a room", end="; ")
        S = [r for r in d["rooms"] if r["kind"] == "shop"]; own = [r for r in S if r["src"] == "list"]; u = [q for l in d["lines"] for q in REG.get((d["name"], l), []) if q[2] != "-"]
        c = {}
        for r in S: t = KO.get(r.get("trade"), "모름"); c[t] = c.get(t, 0) + 1
        smrt = any(1 <= l <= 8 for l in d["lines"])
        T.append(f"| {d['name']} | {len(u) if smrt else '자료 없음'} | {len(S)} | {', '.join(f'{a} {b}' for a, b in c.items()) or '-'} | {len(u) - len(own)} | {'임대 대장' if own else ''}{' + ' if own and len(own) < len(S) else ''}{'사진(상가 통로)' if len(own) < len(S) else ''}{'' if S else ('임대 대장' if smrt else '-')} |")
        N[0] += len(u); N[1] += len(S); N[2] += len(u) - len(own)
    print(); print("register", N[0], "drawn", N[1], "left out", N[2])
    if table: open(table, "w").write("\n".join(T) + "\n")
