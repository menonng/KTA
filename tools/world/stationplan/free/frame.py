"""Station plans laid out from free sources (OpenStreetMap, open data tables, photographs): no map is traced.

A spec works in the station's own frame: s metres along the tracks, t metres across them. `Frame(o, a, b)`: o = the
map point s = 0, t = 0; s runs from map point a towards b; t is 90 degrees to the right of it (seen from above with
x east and z south: s north, t east).
"""
import json, math, sys

class Frame:
    def __init__(f, o, a, b):
        n = math.dist(a, b); f.o = o; f.d = ((b[0] - a[0]) / n, (b[1] - a[1]) / n); f.r = (-f.d[1], f.d[0]); f.yaw = round(math.atan2(*f.d), 4)
    def at(f, s, t): return [round(f.o[0] + s * f.d[0] + t * f.r[0], 2), round(f.o[1] + s * f.d[1] + t * f.r[1], 2)]
    def st(f, p): x, z = p[0] - f.o[0], p[1] - f.o[1]; return x * f.d[0] + z * f.d[1], x * f.r[0] + z * f.r[1]
    def ring(f, *q):
        """Points (s, t), turned counter-clockwise as seen from above."""
        p = [f.at(*v) for v in q]; a = sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1]))
        return p if a < 0 else p[::-1]
    def box(f, s0, s1, t0, t1): return f.ring((s0, t0), (s1, t0), (s1, t1), (s0, t1))
    def flight(f, top, foot, y1, y0, pitch=0.5, rest=1.4, runs=2):
        """Path bottom first from (s, t) foot towards top: `runs` flights with a landing of `rest` between them; the foot is where the pitch puts it."""
        (a, b), (c, d) = top, foot; n = math.dist(top, foot); u = ((c - a) / n, (d - b) / n)
        go = (y1 - y0) / pitch / runs; P = []; q = 0.0; y = y1
        for i in range(runs):
            P.append((q, y)); q += go; y -= (y1 - y0) / runs; P.append((q, y))
            if i < runs - 1: q += rest
        return [f.at(a + u[0] * q, b + u[1] * q) + [round(y, 3)] for q, y in reversed(P)]

def write(plan, out):
    for k in ("floors", "platforms", "stairs", "exits", "gates", "lifts", "rooms", "columns", "ceil", "moving", "guess"): plan.setdefault(k, [])
    plan["shops_done"] = True
    json.dump(plan, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
    print(plan["name"], {k: len(v) for k, v in plan.items() if isinstance(v, list)})
