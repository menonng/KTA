"""What one sees of an elevated station from the street: from its floors, the outline of the storey under the
platforms (and of what stands beside it), and the width of the roof along the track. render/upplan.ts draws it.

    "up": {"line", "yp", "edge",
           "along": [[x, z, nx, nz, l, r], …]     points of the track's middle line 3 m apart, the way to its left,
                                                 how far the platforms reach to the left and to the right
           "bodies": [{"y", "clear", "top", "roof", "ring": [[x, z], …], "sides": [[x0, z0, x1, z1, kind], …]}, …]}

kind 0: wall; 1: a stair or a way goes out through it; 2: another body stands against it.
A plan is elevated if a platform of it lies over 3 m and it has no "surface" block (those are drawn by surfaceplan.ts).
"""
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

R = lambda v: round(float(v), 2)
UNDER = .3   # from the platform's floor down to the wall under it


def polys(g):
    return [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon" and q.area > 2]


def shell(plan):
    F = {f["id"]: f for f in plan["floors"]}
    up = [p for p in plan["platforms"] if all(F[f]["y"] > 3 for f in p["floors"])]
    if not up or "surface" in plan: return None
    p = up[0]; yp = F[p["floors"][0]]["y"]; own = unary_union([Polygon(F[f]["outline"]).buffer(.01) for f in p["floors"]])
    A = np.array(p["axis"], float)
    # (the middle line, as long as the platforms are)
    a, b = A[0] - A[1], A[-1] - A[-2]
    L = LineString([A[0] + a / np.hypot(*a) * 40, *A[1:-1], A[-1] + b / np.hypot(*b) * 40]) if len(A) > 2 else LineString([A[0] + a / np.hypot(*a) * 40, A[-1] + b / np.hypot(*b) * 40])
    S = [L.project(Point(q)) for g in polys(own) for q in g.exterior.coords]; s0, s1 = min(S), max(S); n = max(2, round((s1 - s0) / 3))
    along = []
    for k in range(n + 1):
        s = s0 + (s1 - s0) * k / n; q = np.array(L.interpolate(s).coords[0]); d = np.array(L.interpolate(s + .5).coords[0]) - np.array(L.interpolate(s - .5).coords[0]); d /= np.hypot(*d); m = np.array([d[1], -d[0]])
        reach = []
        for e in (1, -1):
            c = LineString([q + m * e * (p["edge"] - .3), q + m * e * 40]).intersection(own)
            reach.append(max([abs((np.array(z) - q) @ m) for g in (c.geoms if hasattr(c, "geoms") else [c]) for z in getattr(g, "coords", [])] or [p["edge"]]))
        along.append([*q, *m, *reach])
    # (a corner cut by the sampling leaves no gap in the roof)
    for k in (0, -1):
        for i in (4, 5): along[k][i] = max(along[k][i], along[1 if k == 0 else -2][i])
    # (what goes on sideways from a platform, a way to another line, is a body of its own)
    for i in (4, 5):
        mid = float(np.median([q[i] for q in along]))
        for q in along: q[i] = min(q[i], mid + .8)
    way = Polygon([np.array(q[:2]) + np.array(q[2:4]) * (q[4] + .3) for q in along] + [np.array(q[:2]) - np.array(q[2:4]) * (q[5] + .3) for q in reversed(along)]).buffer(0)
    outs = [(e["path"], e["w"], e["floor"]) for e in plan["exits"]] + [(s["path"], s["w"], None) for s in plan["stairs"]]
    levels = {}
    for f in plan["floors"]:
        if f["y"] > 3 and f["role"] != "platform": levels.setdefault((f["y"], f["clear"]), []).append(f)
    bodies = []
    off = [{"id": f, "outline": list(g.exterior.coords)} for f in p["floors"] for g in polys(Polygon(F[f]["outline"]).difference(way).buffer(-.8, join_style=2).buffer(.8, join_style=2))]
    if off: levels[yp, F[p["floors"][0]]["clear"]] = off
    for (y, clear), fl in levels.items():
        ids = {f["id"] for f in fl}
        whole = unary_union([Polygon(f["outline"]).buffer(.05, join_style=2) for f in fl] + [Polygon(r["poly"]).buffer(.05, join_style=2) for r in plan.get("rooms", []) if r["floor"] in ids and y < yp])
        doors = []
        for path, w, _ in outs:
            for q, r in zip(path, path[1:]):
                for u, v in ((q, r), (r, q)):
                    if abs(u[2] - y) < .3 and abs(v[2] - y) > .3:
                        d = np.array(v[:2]) - np.array(u[:2]); d /= np.hypot(*d) or 1
                        doors.append(LineString([np.array(u[:2]) - d * 2, np.array(u[:2]) + d * 2]).buffer(w / 2 + .15, cap_style=2))
        doors = unary_union(doors) if doors else Polygon()
        # (what stands out of the platforms' line by less than a room's depth is the same body)
        beside = whole.difference(way.buffer(.02) if y == yp else way); beside = beside.buffer(-1.6, join_style=2).buffer(1.62, join_style=2).intersection(beside) if whole.intersects(way) and y < yp else beside
        parts = [(g, True) for g in polys(whole.difference(beside).buffer(-.02).buffer(.02))] + [(g, False) for g in polys(beside)]
        parts = [(g, u and g.intersection(way).area > .3 * g.area) for g, u in parts]
        for g, under in parts:
            g = g.buffer(.24, join_style=2).simplify(.05); ring = [q for q in g.exterior.coords][:-1]
            if Polygon(ring).exterior.is_ccw: ring.reverse()
            other = unary_union([h for h, _ in [*parts, *([(way, True)] if y == yp else [])] if h is not None and not h.buffer(-.3).intersects(g.buffer(-.6))]) if len(parts) > 1 or y == yp else Polygon()
            sides = []
            for a, b in zip(ring, ring[1:] + ring[:1]):
                e = LineString([a, b])
                if e.length < .05: continue
                cuts = {0., e.length}
                for h in (doors, other.buffer(.5)):
                    c = e.intersection(h) if not h.is_empty else None
                    for q in (c.geoms if hasattr(c, "geoms") else [c] if c is not None else []):
                        for z in getattr(q, "coords", []): cuts.add(e.project(Point(z)))
                T = sorted(cuts)
                for s, t in zip(T, T[1:]):
                    if t - s < .04: continue
                    m = e.interpolate((s + t) / 2); u, v = e.interpolate(s).coords[0], e.interpolate(t).coords[0]
                    kind = 2 if not other.is_empty and other.buffer(.5).contains(m) else 1 if doors.contains(m) else 0
                    sides.append([*map(R, (*u, *v)), kind])
            bodies.append({"y": y, "clear": clear, "top": R(yp - UNDER if under else y + clear + .7 if y == yp else min(yp - UNDER, y + clear + .7)), "roof": not under, "ring": [[R(q[0]), R(q[1])] for q in ring], "sides": sides})
    return {"line": p["line"], "yp": yp, "edge": p["edge"], "along": [[R(v) if i not in (2, 3) else round(float(v), 4) for i, v in enumerate(q)] for q in along], "bodies": bodies}


if __name__ == "__main__":
    import json, sys
    for f in sys.argv[1:]:
        P = json.load(open(f)); s = shell(P)
        if s: P["up"] = s; json.dump(P, open(f, "w"), ensure_ascii=False, separators=(",", ":"))
        print(f, "no" if not s else (len(s["along"]), [(b["top"], b["roof"], len(b["sides"]), sorted({q[4] for q in b["sides"]})) for b in s["bodies"]]))
