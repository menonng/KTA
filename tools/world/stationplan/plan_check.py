"""Checks a station plan (web/public/data/stations/<key>.json, format: FORMAT.md).

  python -I plan_check.py <plan.json> [<other plan.json> ...] [--osm <extract.osm>] [--paths]

FAIL lines must be none. Walks each plan on a 0.4 m grid: a body 0.5 m wide, walls on the outlines, rooms, wells and
lifts solid, the border of `paid` a fence open only at gates. Every exit has to reach every platform through gates,
and none without them. The trains stop as in the game (web/src/sim/boxline.ts planModules): before each door there has
to be floor to step out on, and each gate line parts free from paid ground (or, "transfer", two rings). --paths also prints the walking length between the platforms of different lines.
"""
import heapq, json, math, sys
import numpy as np
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

G = 0.4; HEAD = 2.2; SLAB = 0.4


def y_at(f, p):
    g = f.get("grade")
    if not g: return f["y"]
    a, b = np.array(g[0][:2]), np.array(g[1][:2]); d = b - a; k = np.clip((np.array(p) - a) @ d / (d @ d), 0, 1); return g[0][2] + (g[1][2] - g[0][2]) * float(k)


def well(q, y1, w=0.0):
    """Plan of the part of a flight whose headroom needs a hole in the floor at y1, and its whole plan."""
    P = q["path"]; whole = LineString([p[:2] for p in P]).buffer(q["w"] / 2 + w, cap_style=2); cut = []
    for a, b in zip(P, P[1:]):
        n = max(1, int(math.dist(a[:2], b[:2]) / .2))
        for i in range(n + 1):
            k = i / n
            if a[2] + (b[2] - a[2]) * k > y1 - SLAB - HEAD: cut.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
    return (LineString(cut).buffer(q["w"] / 2 + w, cap_style=2) if len(cut) > 1 else None), whole


def dense(P, d=.2):
    out = []
    for a, b in zip(P, P[1:]):
        n = max(1, int(math.dist(a[:2], b[:2]) / d)); out += [[a[m] + (b[m] - a[m]) * i / n for m in range(3)] for i in range(n + 1)]
    return out


class Walk:
    def __init__(s, d, fences=True):
        s.d = d; s.fl = {f["id"]: f for f in d["floors"]}; s.free = {}; s.tag = {}; s.o = {}; s.solid = {}
        for f in d["floors"]:
            pg = Polygon(f["outline"], f["holes"]); x0, z0, x1, z1 = pg.bounds; nx, nz = int((x1 - x0) / G) + 2, int((z1 - z0) / G) + 2
            X, Z = np.meshgrid(x0 + np.arange(nx) * G, z0 + np.arange(nz) * G)
            solid = [Polygon(r["poly"]) for r in d["rooms"] if r["floor"] == f["id"]] + [Point(l["at"]).buffer(1.1, cap_style=3) for l in d["lifts"] if f["id"] in l["floors"]]
            for q in d["stairs"]:
                if q["to"] == f["id"]:
                    c, _ = well(q, q["path"][-1][2], .1)
                    if c is not None: solid.append(c)
                if q["from"] == f["id"]: solid.append(well(q, 1e9)[1] if False else LineString([p[:2] for p in q["path"]]).buffer(q["w"] / 2, cap_style=2))
                elif q["to"] != f["id"] and pg.intersects(LineString([p[:2] for p in q["path"]])) and q["path"][0][2] < f["y"] - 1 < f["y"] + 1 < q["path"][-1][2]:
                    cut = [p for p in dense(q["path"]) if f["y"] - SLAB - HEAD < p[2] < f["y"] + f["clear"] - .5]
                    if len(cut) > 1: solid.append(LineString([p[:2] for p in cut]).buffer(q["w"] / 2 + .1, cap_style=2))
            solid += [Point(c["at"]).buffer(c["size"] / 2) for c in d["columns"] if c["floor"] == f["id"]]
            u = unary_union(solid) if solid else None; s.solid[f["id"]] = u; ok = contains_xy(pg.buffer(-.1), X, Z)
            if u is not None: ok &= ~contains_xy(u, X, Z)
            s.free[f["id"]] = ok; s.o[f["id"]] = (x0, z0)
            t = np.zeros(ok.shape, int)
            for i, h in enumerate(f["paid"]): t[contains_xy(Polygon(h), X, Z)] = i + 1
            s.tag[f["id"]] = t
        s.fences = fences; s.gate = [(g["floor"], LineString([g["a"], g["b"]]).buffer(.7)) for g in d["gates"]]; s.link()

    def cell(s, fid, p, r=2.2):
        x0, z0 = s.o[fid]; ok = s.free[fid]; i, j = int(round((p[0] - x0) / G)), int(round((p[1] - z0) / G)); best = None; n = int(r / G)
        for b in range(max(0, j - n), min(ok.shape[0], j + n + 1)):
            for a in range(max(0, i - n), min(ok.shape[1], i + n + 1)):
                e = math.hypot(a - i, b - j)
                if ok[b, a] and e * G <= r and (best is None or e < best[0]): best = (e, a, b)
        return None if best is None else (fid, best[1], best[2])

    def link(s):
        s.J = {}; s.bad = []
        def join(a, b, w): s.J.setdefault(a, []).append((b, w)); s.J.setdefault(b, []).append((a, w))
        for q in s.d["stairs"]:
            P = q["path"]; L = sum(math.dist(a, b) for a, b in zip(P, P[1:]))
            ends = []
            for fid, p, r in ((q["from"], P[0], P[1]), (q["to"], P[-1], P[-2])):
                v = np.array(p[:2]) - np.array(r[:2]); v = v / np.hypot(*v); c = s.cell(fid, np.array(p[:2]) + v * .7, 1.2); ends.append(c)
                if c is None: s.bad.append(f"flight {q['from']}>{q['to']} has no floor before it on {fid}")
            if None not in ends: join(*ends, L)
        # floors that touch at the same height open into each other
        F = s.d["floors"]
        for i, f in enumerate(F):
            for g in F[i + 1:]:
                pf, pg = Polygon(f["outline"]), Polygon(g["outline"]); c = pf.buffer(.15).intersection(pg.buffer(.15))
                if c.is_empty: continue
                m = c.representative_point(); m = (m.x, m.y)
                if abs(y_at(f, m) - y_at(g, m)) > .25: continue
                J = []
                for q in ([c] if c.geom_type == "Polygon" else list(c.geoms)):
                    x0, z0, x1, z1 = q.bounds; n = max(2, int(math.hypot(x1 - x0, z1 - z0)))
                    for k in range(n * 3):
                        r = q.exterior.interpolate(k / (n * 3), normalized=True); a, b = s.cell(f["id"], (r.x, r.y), .7), s.cell(g["id"], (r.x, r.y), .7)
                        if a and b: J.append((a, b, bool(s.tag[f["id"]][a[2], a[1]]), bool(s.tag[g["id"]][b[2], b[1]]), (r.x, r.y)))
                for a, b, u, v, r in J:  # where a fence runs on from floor to floor, the cells on its two sides are not neighbours
                    if u != v and all(any(x == y == k and math.dist(r, r2) < 1.6 for _, _, x, y, r2 in J) for k in (True, False)): continue
                    join(a, b, .5)
        s.out = {}
        for e in s.d["exits"]:
            P = e["path"]; v = np.array(P[0][:2]) - np.array(P[1][:2]); v = v / np.hypot(*v); c = s.cell(e["floor"], np.array(P[0][:2]) + v * .7, 1.2)
            if c is None: s.bad.append(f"exit {e['no']} has no floor before it")
            else: s.out[e["no"]] = c

    def run(s, src, gates=True, transfer=True):
        D = {c: 0.0 for c in (src if isinstance(src, list) else [src])}; Q = [(0.0, c) for c in D]; s.prev = {}
        while Q:
            d, c = heapq.heappop(Q)
            if d > D[c]: continue
            fid, i, j = c; ok = s.free[fid]; T = s.tag[fid]; x0, z0 = s.o[fid]
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                i2, j2 = i + a, j + b
                if not (0 <= j2 < ok.shape[0] and 0 <= i2 < ok.shape[1]) or not ok[j2, i2]: continue
                if a and b and not (ok[j, i2] and ok[j2, i]): continue
                if s.fences and T[j, i] != T[j2, i2]:
                    if not gates: continue
                    p = Point(x0 + (i + a / 2) * G, z0 + (j + b / 2) * G)
                    if not any(f == fid and g.contains(p) for f, g in s.gate): continue
                s.push(D, Q, d + G * math.hypot(a, b), (fid, i2, j2), c)
            for n, w in s.J.get(c, ()): s.push(D, Q, d + w, n, c)
        return D

    def push(s, D, Q, d, n, c):
        if d < D.get(n, 1e18): D[n] = d; s.prev[n] = c; heapq.heappush(Q, (d, n))


def tracks(d, fl, P, bad, note):
    """`platforms`: one for each line, its axis true to the platforms' edges, its trains clear of the other floors."""
    # `"railway": true`: a platform of main line trains, which the game does not run and which stand outside the gates;
    # `"idle": true`: a platform of the metro at which no game train stops
    pl = d.get("platforms", []); roles = {f["id"] for f in d["floors"] if f["role"] == "platform" and not f.get("railway") and not f.get("idle")}
    for n in d["lines"]:
        if not any(q["line"] == n for q in pl): bad.append(f"line {n} has no entry in `platforms`")
    for i in roles - {f for q in pl for f in q["floors"]}: bad.append(f"platform floor {i} is in no entry of `platforms`")
    for q in pl:
        k = f"platforms of line {q['line']}"; L = LineString(q["axis"]); side = q["form"] == "side"
        if any(f not in roles for f in q["floors"]): bad.append(f"{k}: a floor that is no platform"); continue
        if not (35 if q["line"] == 0 else 60) <= L.length <= 215: bad.append(f"{k}: axis of {L.length:.0f} m")
        if q["edge"] > 13 and not side: bad.append(f"{k}: edge {q['edge']} over 13 m")
        if side and len(q["floors"]) != 2: note.append(f"{k}: side, with {len(q['floors'])} floor(s)")
        y = fl[q["floors"][0]]["y"]; off = [0.0, 0.0]
        for j in range(1, 20):
            c = L.interpolate(j / 20, normalized=True); e = L.interpolate(min(1, j / 20 + .01), normalized=True); v = np.array([e.x - c.x, e.y - c.y]); v /= np.hypot(*v)
            for m, sg in enumerate((1, -1)):
                w = np.array([-v[1], v[0]]) * sg; r = np.arange(0, 15, .1); U = unary_union([P[f] for f in q["floors"]])
                on = contains_xy(U, c.x + w[0] * r, c.y + w[1] * r); x = r[np.argmax(on if side else ~on)] if (on if side else ~on).any() else 15.0
                if side and not on.any() and len(q["floors"]) < 2: x = q["edge"]
                off[m] = max(off[m], abs(x - q["edge"]), key=abs)
        if max(off) > 1.05: bad.append(f"{k}: platform edge up to {max(off):.1f} m from `edge` {q['edge']}")
        way = L.buffer(q["edge"] if side else q["edge"] + 3.4, cap_style=2)
        if not side: way = way.difference(L.buffer(q["edge"], cap_style=2))
        for f in d["floors"]:
            if f["id"] in q["floors"]: continue
            a = way.intersection(P[f["id"]])
            if a.area < 2: continue
            g = a.representative_point(); yo = y_at(f, (g.x, g.y))
            if yo >= y and yo - y < 3.9 or yo < y and y - 1.2 - .5 < yo + f["clear"]: bad.append(f"{k}: the trains run through {f['id']} ({a.area:.0f} m2, {yo - y:+.1f} m)")


def edge_line(A, x):
    """The line x to the right of the axis (left: negative), the axis' corners rounded as the turn runs between its points' middles."""
    A = np.array(A, float); d = np.diff(A, axis=0); l = np.hypot(*d.T); u = d / l[:, None]; s = np.concatenate([[0], np.cumsum(l)]); n = max(2, int(s[-1] / .25)); q = np.linspace(0, s[-1], n + 1)
    v = np.vstack([u[:1], (u[1:] + u[:-1]) / 2, u[-1:]]); v = np.stack([np.interp(q, s, v[:, k]) for k in (0, 1)], 1); v /= np.hypot(*v.T)[:, None]
    c = np.stack([np.interp(q, s, A[:, k]) for k in (0, 1)], 1); return c + x * np.stack([-v[:, 1], v[:, 0]], 1), v


def doors(d, P, w, bad):
    """Before each door of a stopped train somebody has to be able to stand (tools/checks/plantrains.mjs says the same in the game)."""
    for q in d.get("platforms", []):
        L = LineString(q["axis"]).length; cars = int(L // 20); n = int(L / 5 + .02); side = q["form"] == "side"; first = -n * 2.5 + (n - 4 * cars) // 2 * 5 + 2.5
        fs = [f for f in q["floors"] if f in P]; ok = unary_union([P[f].buffer(-.25) if w.solid[f] is None else P[f].buffer(-.25).difference(w.solid[f].buffer(.25)) for f in fs]); al = unary_union([P[f] for f in fs])
        for sg in (1, -1):
            E, v = edge_line(q["axis"], sg * q["edge"]); r = np.hypot(*np.diff(E, axis=0).T); s = np.concatenate([[0], np.cumsum(r)]); s -= s[-1] / 2; shut = []
            if side and len(fs) < 2 and not al.buffer(.3).intersects(LineString(E + v[:, ::-1] * [-1, 1] * sg)): continue  # one platform beside the line: no doors on its other side
            for k in range(4 * cars):
                at = [np.array([np.interp(first + 5 * k + e, s, E[:, m]) for m in (0, 1)]) for e in (0, -.35, .35)]; u = np.array([np.interp(first + 5 * k, s, v[:, m]) for m in (0, 1)]); o = np.array([-u[1], u[0]]) * sg * (.75 if side else -.75)
                if not any(ok.covers(Point(p + o)) for p in at): shut.append(at[0] + o)
            if shut: bad.append(f"line {q['line']}: {len(shut)} of {4 * cars} doors open on no free floor, at " + ", ".join(f"{p[0]:.1f},{p[1]:.1f}" for p in shut[:6]) + (" ..." if len(shut) > 6 else ""))


def gates(d, P, bad):
    fl = {f["id"]: f for f in d["floors"]}
    for g in d["gates"]:
        a, b = np.array(g["a"]), np.array(g["b"]); v = (b - a) / np.hypot(*(b - a)); m = (a + b) / 2; y = y_at(fl[g["floor"]], m); on = []
        for sg in (1, -1):
            p = Point(m + np.array([-v[1], v[0]]) * sg * 1.0); f = [f for f in d["floors"] if P[f["id"]].covers(p) and abs(y_at(f, (p.x, p.y)) - y) < .3]
            on.append(None if not f else next(((f[0]["id"], i) for i, h in enumerate(f[0]["paid"]) if Polygon(h).covers(p)), 0))
        w = f"gate on {g['floor']} at {m[0]:.1f},{m[1]:.1f}"
        if None in on: bad.append(f"{w}: no floor on one side")
        elif on == [0, 0]: bad.append(f"{w}: no paid ground on either side")
        elif 0 not in on and not g.get("transfer"): bad.append(f"{w}: paid ground on both sides, and no transfer gate")
        elif g.get("transfer") and 0 in on: bad.append(f"{w}: a transfer gate with free ground on one side")


def lanes(d, P, bad):
    """Each lane of a gate line has to be free for 1.4 m either way: no lift, room or column, floor of its height all along."""
    fl = {f["id"]: f for f in d["floors"]}
    def lift(L):  # the shaft, whichever way round its yaw is read
        (x, z), c, s = L["at"], math.cos(L.get("yaw", 0)), math.sin(L.get("yaw", 0)); q = [(-1.2, -1.2), (1.2, -1.2), (1.2, 1.2), (-1.2, 1.2)]
        return unary_union([Polygon([(x + a * c + e * b * s, z - e * a * s + b * c) for a, b in q]) for e in (1, -1)])
    for g in d["gates"]:
        f = g["floor"]; a, b = np.array(g["a"], float), np.array(g["b"], float); v = (b - a) / np.hypot(*(b - a)); n = np.array([-v[1], v[0]])
        S = [("a lift", lift(L)) for L in d["lifts"] if f in L["floors"]] + [("a room", Polygon(r["poly"]).buffer(0)) for r in d["rooms"] if r["floor"] == f] + [("a column", Point(c["at"]).buffer(c["size"] / 2)) for c in d["columns"] if c["floor"] == f]
        y = y_at(fl[f], (a + b) / 2); out = unary_union([P[q["id"]].buffer(.02) for q in d["floors"] if abs(y_at(q, (a + b) / 2) - y) < .3]); hit = {}
        for j in range(g["lanes"]):
            for r in (.6, 1, 1.4, -.6, -1, -1.4):
                p = Point(a + (b - a) * (j + .5) / g["lanes"] + n * r); w = next((k for k, s in S if s.contains(p)), None) or (None if out.covers(p) else "the wall")
                if w: hit.setdefault(w, set()).add(j + 1)
        m = (a + b) / 2
        for w, j in hit.items(): bad.append(f"gate on {f} at {m[0]:.1f},{m[1]:.1f}: {w} stands before lane {', '.join(map(str, sorted(j)))} of {g['lanes']}")


def crossing(d, bad):
    """Flights (to the street too) that run through each other's sides: over or under one another they need a head's height."""
    Q = []
    for k, q in [(f"flight {q['from']}>{q['to']}", q) for q in d["stairs"]] + [(f"exit {q['no']}", q) for q in d["exits"]]:
        for a, b in zip(q["path"], q["path"][1:]):
            if math.dist(a[:2], b[:2]) > .05: Q.append((k, q, a, b, LineString([a[:2], b[:2]]).buffer(q["w"] / 2 - .05, cap_style=2)))
    def y(a, b, p):
        v = np.array(b[:2]) - np.array(a[:2]); return a[2] + (b[2] - a[2]) * float(np.clip((np.array(p) - np.array(a[:2])) @ v / (v @ v), 0, 1))
    seen = set()
    for i, (k, q, a, b, u) in enumerate(Q):
        for k2, q2, a2, b2, u2 in Q[i + 1:]:
            if q2 is q or (id(q), id(q2)) in seen: continue
            c = u.intersection(u2)
            if c.area < .1: continue
            h = min((abs(y(a, b, p) - y(a2, b2, p)), p) for p in (c.exterior.coords if c.geom_type == "Polygon" else [c.representative_point().coords[0]]))
            if h[0] < HEAD + .1: seen.add((id(q), id(q2))); bad.append(f"{k} and {k2} run into each other at {h[1][0]:.0f},{h[1][1]:.0f}: {h[0]:.1f} m apart in height")


def check(path, osm=None, paths=False):
    d = json.load(open(path)); bad = []; note = []; fl = {f["id"]: f for f in d["floors"]}
    P = {}
    for f in d["floors"]:
        p = Polygon(f["outline"], f["holes"]); P[f["id"]] = p
        if not p.is_valid: bad.append(f"{f['id']}: outline crosses itself")
        a = f["outline"]; ar = sum(q[0] * r[1] - r[0] * q[1] for q, r in zip(a, a[1:] + a[:1]))
        if ar > 0: bad.append(f"{f['id']}: outline runs clockwise")
        if f["clear"] < HEAD: bad.append(f"{f['id']}: clear {f['clear']}")
        nar = p.buffer(-.6)
        if nar.geom_type != "Polygon": note.append(f"{f['id']}: narrower than 1.2 m somewhere")
        for h in f["paid"]:
            if not Polygon(h).is_valid: bad.append(f"{f['id']}: paid ring crosses itself")
    tracks(d, fl, P, bad, note)
    ids = list(P)
    for i, a in enumerate(ids):  # floors over each other: the game digs both, so where they lie over each other the lower needs its height and the slab
        for b in ids[i + 1:]:
            c = P[a].intersection(P[b])
            if c.area < .5: continue
            for g in ([c] if c.geom_type == "Polygon" else [g for g in c.geoms if g.geom_type == "Polygon" and g.area > .3]):
                r = g.representative_point(); low, at = 1e9, (r.x, r.y)
                if g.buffer(-.1).is_empty and abs(y_at(fl[a], at) - y_at(fl[b], at)) < .05: continue  # the seam of two floors that go on into each other
                for q in [*g.exterior.coords, (r.x, r.y)]:
                    ya, yb = y_at(fl[a], q[:2]), y_at(fl[b], q[:2]); lo = fl[a] if ya < yb else fl[b]; low = min(low, abs(ya - yb) - SLAB + .1 - lo["clear"])
                if low < 0: bad.append(f"{a} and {b} cut into each other at {at[0]:.0f},{at[1]:.0f}: {g.area:.1f} m2 in common, {low:+.2f} m of room")
    crossing(d, bad)
    for k, q in [(f"flight {q['from']}>{q['to']}", q) for q in d["stairs"]] + [(f"exit {q['no']}", {**q, "from": q["floor"], "to": None}) for q in d["exits"]]:
        a, b = q["path"][0], q["path"][-1]
        if P[q["from"]].buffer(.4).distance(Point(a[:2])) > 0: bad.append(f"{k}: foot off its floor")
        if abs(a[2] - y_at(fl[q["from"]], a[:2])) > .05: bad.append(f"{k}: foot not at floor height")
        if q["to"]:
            if P[q["to"]].buffer(.4).distance(Point(b[:2])) > 0: bad.append(f"{k}: head off its floor")
            if abs(b[2] - y_at(fl[q["to"]], b[:2])) > .05: bad.append(f"{k}: head not at floor height")
        for r, t in zip(q["path"], q["path"][1:]):
            run, rise = math.dist(r[:2], t[:2]), t[2] - r[2]
            if rise > .05 and rise > .66 * run: bad.append(f"{k}: too steep, {rise:.1f} m in {run:.1f} m")
        # headroom under the other floors
        for f in d["floors"]:
            if f["id"] in (q["from"], q["to"]): continue
            for r, t in zip(q["path"], q["path"][1:]):
                n = max(1, int(math.dist(r[:2], t[:2])))
                for i in range(n + 1):
                    p = [r[m] + (t[m] - r[m]) * i / n for m in range(3)]
                    if P[f["id"]].contains(Point(p[:2])):
                        y = y_at(f, p[:2])
                        if q["to"] and q["path"][0][2] < y - 1 and q["path"][-1][2] > y + 1: note.append(f"{k}: passes {f['id']} in a well"); break
                        if y - SLAB - HEAD < p[2] < y + f["clear"]: bad.append(f"{k}: runs through {f['id']} at {p[0]:.0f},{p[1]:.0f}"); break
                else: continue
                break
    if osm:
        import xml.etree.ElementTree as ET
        LAT, LON = 37.5572933, 126.9254895; root = ET.parse(osm).getroot(); N = {n.get("id"): ((float(n.get("lon")) - LON) * 111320 * math.cos(math.radians(LAT)), -(float(n.get("lat")) - LAT) * 110574) for n in root.findall("node")}
        # some entrances are mapped at the foot of the open stair: then the end of the mapped stair line counts as well
        tops = [N[w.findall("nd")[i].get("ref")] for w in root.findall("way") if any(t.get("k") == "highway" and t.get("v") == "steps" for t in w.findall("tag")) for i in (0, -1)]
        for e in d["exits"]:
            if str(e.get("osm")) in N:
                r = math.dist(N[str(e["osm"])], e["path"][-1][:2])
                if r > 3 and r < 14 and min((math.dist(t, e["path"][-1][:2]) for t in tops), default=9) < 1.5: note.append(f"exit {e['no']}: at the end of its mapped stair, {r:.1f} m from the entrance point"); continue
                if 3 < r <= 16 and e.get("moved"): note.append(f"exit {e['no']}: {r:.1f} m from the entrance point: {e['moved']}"); continue
                if r > 3: bad.append(f"exit {e['no']}: {r:.1f} m from its street entrance")
            else: note.append(f"exit {e['no']}: no OSM entrance")
    for q in [*d["stairs"], *d["exits"]]:  # nothing in the way at a foot or a head
        for i, j, k in ((0, 1, q.get("from", q.get("floor"))), (-1, -2, q.get("to"))):
            a, b = np.array(q["path"][i][:2]), np.array(q["path"][j][:2]); v = (a - b) / max(math.dist(a, b), .01); box = LineString([a, a + v * 1.5]).buffer(q["w"] / 2, cap_style=2)
            for c in d["columns"]:
                if c["floor"] == k and box.distance(Point(c["at"])) < c["size"] / 2: bad.append(f"column at {c['at']} on {k} stands before a flight")
    for g in d["gates"]:
        L = math.dist(g["a"], g["b"])
        if not .75 <= L / g["lanes"] <= 1.9: note.append(f"gate on {g['floor']}: {g['lanes']} lanes in {L:.1f} m")
    w = Walk(d); bad += w.bad; doors(d, P, w, bad); gates(d, P, bad); lanes(d, P, bad); plats = [f for f in d["floors"] if f["role"] == "platform"]
    def lands(D, f): return min([v for c, v in D.items() if c[0] == f["id"]], default=None)
    for no, c in w.out.items():
        D = w.run(c); E = w.run(c, gates=False)
        miss = [f["id"] for f in plats if lands(D, f) is None]; leak = [f["id"] for f in plats if lands(E, f) is not None and not f.get("railway")]
        if miss: bad.append(f"exit {no} does not reach {miss}")
        if leak: bad.append(f"exit {no} reaches {leak} without a gate")
    if paths:
        for i, f in enumerate(plats):
            # nearest to nearest: from the platform's whole floor; inside the gates where that is possible
            src = [(f["id"], int(x), int(y)) for y, x in zip(*np.nonzero(w.free[f["id"]]))]; D, G2 = w.run(src, gates=False), None
            for g in plats[i + 1:]:
                e = min((D[c] for c in D if c[0] == g["id"]), default=None); out = ""
                if e is None:
                    G2 = G2 or w.run(src); e = min((G2[c] for c in G2 if c[0] == g["id"]), default=None); out = " (through gates)"
                if e is None: bad.append(f"{f['id']} does not reach {g['id']}"); continue
                if f["line"] != g["line"]: print(f"   walk {f['id']} to {g['id']}: {e:.0f} m{out}")
    for b in bad: print("FAIL", d["name"], b)
    for b in note: print("note", d["name"], b)
    print(d["name"], "ok" if not bad else f"{len(bad)} faults", f"({len(d['floors'])} floors, {len(d['stairs'])} flights, {len(d['exits'])} exits, {len(d['gates'])} gates)")
    return P, fl, d, len(bad)


if __name__ == "__main__":
    a = sys.argv[1:]; osm = None
    if "--osm" in a: i = a.index("--osm"); osm = a[i + 1]; del a[i:i + 2]
    pa = "--paths" in a; R = [check(p, osm, pa) for p in a if not p.startswith("--")]; n = sum(r[3] for r in R)
    for i, (P, fl, d, _) in enumerate(R):
        for P2, fl2, d2, _ in R[i + 1:]:
            for a1, p in P.items():
                for a2, q in P2.items():
                    if p.intersects(q) and p.intersection(q).area > .5 and fl[a1]["y"] - .4 < fl2[a2]["y"] + fl2[a2]["clear"] and fl2[a2]["y"] - .4 < fl[a1]["y"] + fl[a1]["clear"]:
                        n += 1; print("FAIL", d["name"], a1, "runs through", d2["name"], a2)
    sys.exit(1 if n else 0)
