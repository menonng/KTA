"""Turns a traced station map (spec, see HOWTO.md) into the game's plan file and two check pictures.

  python -I plan_trace.py <spec.py> <out.json> [--pics <prefix>] [--osm <extract.osm>] [--where u,v ...]

The last step puts in the shops of the operator's lease register (shops.py, shops.tsv).

--where prints what picture points are in metres (frame s, t and world) on a floor: --where FLOOR:u,v ...
"""
import ast, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from frame import Frame

R = lambda v: round(float(v), 2)


def way(q, on=2.2):
    """Plan of a flight and of the floor before its foot and head: no column stands there."""
    P = [np.array(p[:2]) for p in q["path"]]; e = lambda a, b: a + (a - b) / max(np.hypot(*(a - b)), .01) * on
    return LineString([e(P[0], P[1]), *P, e(P[-1], P[-2])]).buffer(q["w"] / 2 + .6, cap_style=2)


class Plan:
    def __init__(s, spec):
        s.d = spec; s.F = {k: Frame(v) for k, v in spec["frames"].items()}
        s.fl = {f["id"]: f for f in spec["floors"]}; s.res = []; s.marks = []

    def y(s, fid, w):
        if fid == "street": return 0.0
        f = s.fl[fid]; g = f.get("grade")
        if not g: return f["y"]
        a, b = (np.array(s.pt(fid, q[0])) for q in g); d = b - a; k = np.clip((np.array(w) - a) @ d / (d @ d), 0, 1)
        return g[0][1] + (g[1][1] - g[0][1]) * float(k)

    def st(s, fid, p, mark=True):
        """(frame, s, t) of any way of writing a point; None for a world point."""
        fr = s.fl[fid]["frame"]; dv = s.fl[fid].get("dv", 0)
        if isinstance(p[0], str):
            if p[0] == "m": return s.F[fr], (p[1], p[2])
            if p[0] == "w": return None, (p[1], p[2])
            return s.F[p[0]], (p[1], p[2])
        q = (p[0], p[1] - dv); m = s.F[fr].m(q)
        if len(p) > 2:  # (u, v, s, t): read on the map, laid on known metres; the difference is the residual
            s.res.append((fid, p[0], p[1], math.hypot(m[0] - p[2], m[1] - p[3]))); m = (p[2], p[3])
        return s.F[fr], m

    def pt(s, fid, p):
        f, q = s.st(fid, p); return tuple(q) if f is None else tuple(f.world(q))

    def ring(s, fid, pts):
        """World ring of a traced ring; near-equal s and t made equal, long edges along a bent axis divided."""
        Q = [s.st(fid, p) for p in pts]; free = [len(p) == 2 for p in pts]
        for k in (0, 1):
            idx = sorted((i for i in range(len(Q)) if Q[i][0] is not None), key=lambda i: Q[i][1][k])
            grp = []
            for i in idx + [None]:
                if i is not None and grp and Q[i][0] is Q[grp[-1]][0] and Q[i][1][k] - Q[grp[-1]][1][k] < s.d.get("snap", 0.9): grp.append(i); continue
                fx = [Q[j][1][k] for j in grp if not free[j]]; al = [Q[j][1][k] for j in grp]
                for j in grp:
                    if free[j]: v = fx[0] if fx else sum(al) / len(al); q = list(Q[j][1]); q[k] = v; Q[j] = (Q[j][0], tuple(q))
                grp = [i]
        out = []
        for (fa, a), (fb, b) in zip(Q, Q[1:] + Q[:1]):
            out.append(tuple(a) if fa is None else tuple(fa.world(a)))
            if fa is not None and fa is fb and len(fa.W) > 2 and abs(a[0] - b[0]) > 12:
                n = int(abs(a[0] - b[0]) // 9)
                for i in range(1, n): out.append(tuple(fa.world((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))))
        return out

    def flight(s, a, b, ya, yb, form, via=(), land=None):
        """Path with landings, bottom first. Stairs rest every 3.6 m of rise, escalators not at all."""
        L = LineString([a, *via, b]); H = yb - ya
        n = land if land is not None else (0 if form in ("up", "down", "walk") else max(0, math.ceil(H / 3.8) - 1))
        flat = 1.3; run = L.length - n * flat; out = []; d = 0.0
        ev = [(0.0, ya)]
        for i in range(n + 1):
            d += run / (n + 1); ev.append((d, ya + H * (i + 1) / (n + 1)))
            if i < n: d += flat; ev.append((d, ev[-1][1]))
        for v in via:
            q = L.project(Point(v)); ds = [e[0] for e in ev]; ev.append((q, float(np.interp(q, ds, [e[1] for e in ev])))); ev.sort()
        for d, y in ev: p = L.interpolate(d); out.append([R(p.x), R(p.y), R(y)])
        return out, H / max(run, .1)

    def given(s, q, fid, a, b, ya, yb):
        """A path with its turns written out: `turn` = [(point, y), ...] between foot and top."""
        P = [[*a, ya], *([*s.pt(fid, w), y] for w, y in q["turn"]), [*b, yb]]
        k = max((t[2] - r[2]) / max(math.dist(r[:2], t[:2]), .1) for r, t in zip(P, P[1:]))
        return [[R(v) for v in w] for w in P], k

    def track(s, q):
        """One line's platforms. The axis from one end of the screen doors to the other: `axis` = points on the first floor of
        `floors`, or `frame` with `s` = its two ends (and `t`, where it lies across the frame): follows a bent frame."""
        if "axis" in q: return {k: q[k] for k in ("line", "form", "floors")} | {"axis": [[*map(R, s.pt(q["floors"][0], p))] for p in q["axis"]], "edge": q["edge"]}
        f = s.F[q["frame"]]; a, b = q["s"]; n = max(1, int(abs(b - a) // 9)) if len(f.W) > 2 else 1
        ax = [[*map(R, f.world((a + (b - a) * i / n, q.get("t", 0.0))))] for i in range(n + 1)]
        return {"line": q["line"], "form": q["form"], "floors": q["floors"], "axis": ax, "edge": q["edge"]}

    def build(s):
        d = s.d; out = {k: d[k] for k in ("name", "lines")}
        out["source"] = {"map": d["map"], "photos": d.get("photos", 0), "fit": {}, **({"also": d["also"]} if d.get("also") else {})}; out["floors"] = []; warn = []
        for f in d["floors"]:
            pg = orient(Polygon(s.ring(f["id"], f["outline"])), -1.0)  # (counter-clockwise seen from above, z south)
            g = {k: f[k] for k in ("id", "line", "role")}
            g["y"] = f["y"]; g["clear"] = f["clear"]
            if "grade" in f: g["grade"] = [[*map(R, s.pt(f["id"], q[0])), q[1]] for q in f["grade"]]
            rr = lambda P: [[R(x), R(z)] for x, z in list(P.coords)[:-1]]
            g["outline"] = rr(pg.exterior); g["holes"] = [rr(orient(Polygon(s.ring(f["id"], h)), 1.0).exterior) for h in f.get("holes", [])]
            g["paid"] = [rr(orient(Polygon(s.ring(f["id"], h)).intersection(pg) if f.get("clip", True) else Polygon(s.ring(f["id"], h)), -1.0).exterior) for h in f.get("paid", [])]
            if "spine" in f: g["spine"] = [[*map(R, s.pt(f["id"], q))] for q in f["spine"]]
            if "rail" in f: g["rail"] = [[[*map(R, s.pt(f["id"], q))] for q in e] for e in f["rail"]]
            if "lines" in f: g["lines"] = f["lines"]
            if "axis" in f:
                a, b = (np.array(s.pt(f["id"], q)) for q in f["axis"]); v = (b - a) / np.hypot(*(b - a)); g["axis"] = [round(float(v[0]), 4), round(float(v[1]), 4)]
            g["steps"] = []; out["floors"].append(g)
        out["platforms"] = [s.track(q) for q in d.get("platforms", [])]
        out["stairs"] = []
        for q in d["stairs"]:
            a, b = s.pt(q["from"], q["a"]), s.pt(q["to"], q["b"])
            via = [s.pt(q["from"], v) for v in q.get("via", [])]
            path, k = s.given(q, q["from"], a, b, s.y(q["from"], a), s.y(q["to"], b)) if "turn" in q else s.flight(a, b, s.y(q["from"], a), s.y(q["to"], b), q["form"], via, q.get("land"))
            if k > .62: warn.append(f"steep {q['from']}>{q['to']} {k:.2f}")
            out["stairs"].append({"from": q["from"], "to": q["to"], "path": path, "w": q["w"], "form": q["form"]})
        out["exits"] = []
        for q in d["exits"]:
            a = s.pt(q["floor"], q["foot"]); b = q["top"]
            via = [s.pt(q["floor"], v) for v in q.get("via", [])]
            path, k = s.given(q, q["floor"], a, b, s.y(q["floor"], a), 0.0) if "turn" in q else s.flight(a, b, s.y(q["floor"], a), 0.0, q["form"], via, q.get("land"))
            if k > .62: warn.append(f"steep exit {q['no']} {k:.2f}")
            e = {"no": q["no"], "osm": q.get("osm", 0), "floor": q["floor"], "path": path, "w": q["w"], "form": q["form"]}
            if q.get("moved"): e["moved"] = q["moved"]
            out["exits"].append(e)
        out["gates"] = [{"floor": g["floor"], "line": g["line"], "a": [*map(R, s.pt(g["floor"], g["a"]))], "b": [*map(R, s.pt(g["floor"], g["b"]))],
                         "lanes": g["lanes"], "into": [*map(R, s.pt(g["floor"], g["into"]))], **({"transfer": True} if g.get("transfer") else {})} for g in d["gates"]]
        out["lifts"] = []
        for q in d["lifts"]:
            f, m = s.st(q["on"], q["at"]); a = f.world(m) if f else m
            v = f.world((m[0] + .5, m[1])) - f.world((m[0] - .5, m[1])) if f else np.array([0, 1.0])
            out["lifts"].append({"at": [*map(R, a)], "yaw": round(math.atan2(v[0], v[1]) + q.get("turn", 0), 4), "floors": q["floors"]})
        out["rooms"] = [{"floor": q["floor"], "kind": q["kind"], "poly": [[R(x), R(z)] for x, z in list(orient(Polygon(s.ring(q["floor"], q["poly"])), -1.0).exterior.coords)[:-1]],
                         "door": [*map(R, s.pt(q["floor"], q["door"]))]} for q in d["rooms"]]
        out["columns"] = []
        cut = {}
        for q in out["stairs"]:
            for k in (q["from"], q["to"]): cut.setdefault(k, []).append(way(q))
        for q in out["exits"]: cut.setdefault(q["floor"], []).append(way(q))
        for q in d.get("columns", []):
            f = s.F[s.fl[q["floor"]]["frame"]]; pg = Polygon(next(g for g in out["floors"] if g["id"] == q["floor"])["outline"])
            rm = [Polygon(r["poly"]).buffer(.6) for r in out["rooms"] if r["floor"] == q["floor"]] + cut.get(q["floor"], [])
            rm += [Point(r["at"]).buffer(2.4) for r in out["lifts"]] + [LineString([g["a"], g["b"]]).buffer(1.5 + q["size"] / 2) for g in out["gates"] if g["floor"] == q["floor"]]
            for t in q["t"]:
                for i in range(int((q["s"][1] - q["s"][0]) / q["step"]) + 1):
                    w = f.world((q["s"][0] + i * q["step"], t))
                    if pg.buffer(-q["size"] / 2 - .3).contains(Point(w)) and not any(r.contains(Point(w)) for r in rm):
                        out["columns"].append({"floor": q["floor"], "at": [*map(R, w)], "form": q["form"], "size": q["size"]})
        out["ceil"] = d.get("ceil", []); out["moving"] = [{"floor": q["floor"], "a": [*map(R, s.pt(q["floor"], q["a"]))], "b": [*map(R, s.pt(q["floor"], q["b"]))], "w": q["w"], "way": q["way"]} for q in d.get("moving", [])]
        if d.get("inclines"):  # a lift on a slope: the middles of its two doors
            end = lambda k, p: (lambda w: [R(w[0]), R(s.y(k, w)), R(w[1])])(s.pt(k, p))
            out["inclines"] = [{"from": q["from"], "to": q["to"], "path": [end(q["from"], q["a"]), end(q["to"], q["b"])], "w": q["w"]} for q in d["inclines"]]
        out["guess"] = d["guess"]
        r = [q[3] for q in s.res]
        out["source"]["fit"] = {"residual_m": round(float(np.sqrt(np.mean(np.square(r)))) if r else 0.0, 2), "worst_m": round(max(r), 2) if r else 0.0, "points": len(r), "exits_used": sum(1 for q in d["exits"] if q.get("osm"))}
        return out, warn


def load(p): return ast.literal_eval(open(p, encoding="utf-8").read())


if __name__ == "__main__":
    a = sys.argv[1:]; P = Plan(load(a[0]))
    if "--where" in a:
        for q in a[a.index("--where") + 1:]:
            f, c = q.split(":"); u, v = map(float, c.split(",")); fr = P.F[P.fl[f]["frame"]]
            pr = fr.par((u, v - P.fl[f].get("dv", 0))); m = fr.m((u, v - P.fl[f].get("dv", 0)))
            print(q, "ps,pt", *np.round(pr, 0), " s,t", *np.round(m, 1), " world", *np.round(fr.world(m), 1))
        sys.exit()
    out, warn = P.build(); import shops; done, left = shops.apply(out); import bays; rows, free = bays.fill(P, out); import street; old = street.put(out); import upshell; up = upshell.shell(out); out.update({"up": up} if up else {}); json.dump(out, open(a[1], "w"), ensure_ascii=False, separators=(",", ":"))
    if old: print("exits whose street end is to be looked for again (street.py):", *old)
    print(out["name"], out["source"]["fit"], *warn, f"shops: {len(done)} set, {len(left)} without a room", *(f"columns: {n} on {i}, {a} m free -> {b}" for i, n, a, b in rows), *(f"STILL FREE {i}: {b} m" for i, a, b in free), sep="\n  ")
    for f, u, v, e in sorted(P.res, key=lambda q: -q[3])[:8]: print(f"   off {e:.1f} m at {f} ({u}, {v})")
    if "--pics" in a:
        import picture
        picture.back(P, out, a[a.index("--pics") + 1] + "-back.png"); picture.top(P, out, a[a.index("--pics") + 1] + "-top.png", a[a.index("--osm") + 1] if "--osm" in a else None)
