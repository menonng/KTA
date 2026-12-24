"""Rows of columns under the halls' slabs, where a plan leaves one hanging free (called by plan_trace.py).

  python -I bays.py <plan.json> ...      the widest free span of each floor under the ground

A station box dug from the street carries the road on bays of 8 to 9 m: the photographs of the stations here
show rows of columns wherever a hall is wider than two bays, but the maps do not draw them. `fill` stands them
on the floor's own frame in bays of 8.4 x 9 m, going on from the rows the spec gives, out of the way of
flights, gates, doors and lifts, and only where more than SPAN would hang free. How thick and which section:
the look of the line's concourse (web/src/sim/stationlooks.ts, from photographs). Where they stand is a
guess and the plan says so. "clear" in a spec: { floor: why } for halls that have none in truth.
"""
import json, math, os, re, sys
import numpy as np
from shapely import contains_xy, maximum_inscribed_circle
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

SPAN, BAY, STEP = 11.5, 8.4, 9.0
LOOKS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../web/src/sim/stationlooks.ts")
NOTE = "rows of columns in the halls wider than 11.5 m: bays of 8.4 x 9 m by rule, their section from the line's look; no map shows them"
R = lambda v: round(float(v), 2)


def section(name, line):
    """(form, size) of the concourse columns of a station's line."""
    T = open(LOOKS, encoding="utf-8").read(); name = {"서울": "서울역"}.get(name, name)
    for pat in (rf"^\s*'{re.escape(name)}\|{line}': \{{(.*)$", rf"^\s*{line}: \{{ wall(.*)$"):
        m = re.search(pat, T, re.M)
        for key in ("ccol", "col"):
            q = m and re.search(rf"\b{key}: (round|square)\(([\d.]+)", m[1])
            if q and float(q[2]) >= .6: return q[1], float(q[2])
    return "round", 0.9


def open_floor(out, f):
    """The floor less its rooms, wells, flights and lifts."""
    cut = [Polygon(h) for h in f["holes"]] + [Polygon(r["poly"]).buffer(0) for r in out["rooms"] if r["floor"] == f["id"]]
    cut += [LineString([p[:2] for p in q["path"]]).buffer(q["w"] / 2, cap_style=2) for q in out["stairs"] if f["id"] in (q["from"], q["to"])]
    cut += [LineString([p[:2] for p in q["path"]]).buffer(q["w"] / 2, cap_style=2) for q in out["exits"] if f["id"] == q["floor"]]
    cut += [Point(l["at"]).buffer(1.3) for l in out["lifts"] if f["id"] in l["floors"]]
    g = Polygon(f["outline"]).buffer(0).difference(unary_union(cut)) if cut else Polygon(f["outline"]).buffer(0)
    return g


def span(g, cols):
    """The widest circle free of walls and columns: (across, where)."""
    best = (0.0, None)
    g = g.difference(unary_union([Point(c).buffer(.4) for c in cols])) if cols else g
    for p in getattr(g, "geoms", [g]):
        if p.area < 60: continue
        c = maximum_inscribed_circle(p, .25)
        if 2 * c.length > best[0]: best = (2 * c.length, c.coords[0])
    return best


def under(out, f):
    """Whether a slab lies on it that columns have to carry (not a platform, nor a storey in the air over tracks)."""
    return f["role"] != "platform" and not f.get("open") and (f["y"] < 0 or not out.get("surface"))


def lay(fr, g, ok, have, rows, starts, given, box):
    """The rows that leave the least hanging free: places of the new columns, or None."""
    s0, t0, s1, t1 = box; best = None
    for o in rows:
        for b in starts:
            T = [o + BAY * k for k in range(int((t0 - o) // BAY), int((t1 - o) // BAY) + 1)]
            if given: T = sorted({t for q in given for t in q["t"]} | {t for t in T if all(abs(t - u) > 5.5 for q in given for u in q["t"])})
            S = [b + STEP * k for k in range(int((s0 - b) // STEP), int((s1 - b) // STEP) + 1)]
            W = np.array([fr.world((s, t)) for t in T for s in S])
            if not len(W): continue
            W = W[contains_xy(ok, W[:, 0], W[:, 1])]; new = []
            for w in W:
                if all(math.dist(w, c) > 6 for c in [*have, *new]): new.append(tuple(w))
            # (even about the frame's axis if it makes no odds)
            k = round(span(g, [*have, *new])[0], 1) + .02 * len(new) / max(1, g.area / 100) + (0 if given else .01 * abs((o % BAY) - BAY / 2))
            if new and (best is None or k < best[0]): best = (k, new)
    return best and best[1]


def fill(plan, out):
    """Adds to out["columns"]; returns the floors it did and those that still hang free."""
    d = plan.d; done = []; left = []; clear = d.get("clear", {})
    for f in out["floors"]:
        if not under(out, f) or f["id"] in clear: continue
        g = open_floor(out, f); have = [c["at"] for c in out["columns"] if c["floor"] == f["id"]]
        w0, _ = span(g, have)
        if w0 <= SPAN: continue
        fr = plan.F[plan.fl[f["id"]]["frame"]]; P = Polygon(f["outline"]); given = [q for q in d.get("columns", []) if q["floor"] == f["id"]]
        # nothing stands within a walk's width of these
        no = [Polygon(r["poly"]).buffer(1.7) for r in out["rooms"] if r["floor"] == f["id"]] + [Point(r["door"]).buffer(2.6) for r in out["rooms"] if r["floor"] == f["id"]]
        for q in [*(q for q in out["stairs"] if f["id"] in (q["from"], q["to"])), *(q for q in out["exits"] if q["floor"] == f["id"])]:
            A = [np.array(p[:2]) for p in q["path"]]; e = lambda a, b: a + (a - b) / max(np.hypot(*(a - b)), .01) * 3.2
            no.append(LineString([e(A[0], A[1]), *A, e(A[-1], A[-2])]).buffer(q["w"] / 2 + 1.0, cap_style=2))
        no += [Point(l["at"]).buffer(3.0) for l in out["lifts"] if f["id"] in l["floors"]] + [LineString([q["a"], q["b"]]).buffer(2.6) for q in out["gates"] if q["floor"] == f["id"]]
        no += [LineString([q["a"], q["b"]]).buffer(1.8) for q in out["moving"] if q["floor"] == f["id"]] + [Polygon(p).exterior.buffer(.9) for p in f["paid"]]
        form, size = section(out["name"], f["line"]); ok = P.buffer(-2.0).difference(unary_union(no)) if no else P.buffer(-2.0)
        if given: form, size = given[0]["form"], given[0]["size"]
        st = np.array([fr.st(p) for p in f["outline"]]); (s0, t0), (s1, t1) = st.min(0), st.max(0)
        rows = [given[0]["t"][0]] if given else [k * .7 for k in range(12)]
        starts = [given[0]["s"][0]] if given else [k * 1.5 for k in range(6)]
        best = lay(fr, g, ok, have, rows, starts, given, (s0, t0, s1, t1))
        more = best or []
        # (where the given rows' own grid finds no room: rows of its own over what still hangs free)
        if span(g, [*have, *more])[0] > SPAN + 1: more = [*more, *(lay(fr, g, ok, [*have, *more], [k * .7 for k in range(12)], [k * 1.5 for k in range(6)], [], (s0, t0, s1, t1)) or [])]
        best = more
        if not best: left.append((f["id"], round(w0, 1), round(w0, 1))); continue
        out["columns"] += [{"floor": f["id"], "at": [R(w[0]), R(w[1])], "form": form, "size": size} for w in best]
        w1 = span(g, [*have, *best])[0]; done.append((f["id"], len(best), round(w0, 1), round(w1, 1)))
        if w1 > 14: left.append((f["id"], round(w0, 1), round(w1, 1)))
    if done and NOTE not in out["guess"]: out["guess"] = [*out["guess"], NOTE]
    return done, left


if __name__ == "__main__":
    for p in sys.argv[1:]:
        q = json.load(open(p, encoding="utf-8"))
        for f in q["floors"]:
            if not under(q, f): continue
            w, at = span(open_floor(q, f), [c["at"] for c in q["columns"] if c["floor"] == f["id"]])
            if w > SPAN: print(f"{os.path.basename(p)[:-5]:16}{f['id']:9} {w:5.1f} m free at {at[0]:.0f}, {at[1]:.0f}")
