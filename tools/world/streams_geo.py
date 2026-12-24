#!/usr/bin/env python3
"""The streams (render/streams.ts, crates/kta-core/src/channel.rs): sections along each stream, the
decks that cross it and the stairs down, laid out against the map -> web/public/data/<region>.streams.json

  python3 -I tools/world/streams_geo.py <water.osm> <survey.json> <dump.json> <steps.json> <out.json> [plot.png]

water.osm    OSM extract with the waterways (ODbL; Overpass or /api/0.6/map; not committed)
survey.json  sections every 50 m: x, z, metres from the mouth, bed EL, bank EL, top width, T
             (published river plans and papers, see SRC; not committed)
dump.json    crates/kta-core/examples/stream_dump.rs: what the map holds along the streams
steps.json   OSM ways highway=steps (Overpass JSON): where stairs come down to the water

World metres: x east, z south, origin as in the tiles. Heights are metres under the street beside
the stream (its bank level), so a new height field under the map does not break them.
"""
import json
import math
import sys
import xml.etree.ElementTree as ET

LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 88248.3, 110574.0
STEP = 12.0  # between sections
R = math.hypot

# name -> OSM ways upstream to mouth, bank form, half of the low-water channel (m), terrace over
# the bed (m), half of the water (m), how deep the bed's groove is, piers under overhanging streets.
# form 0: retaining wall over a block revetment (도림천 river plan 2002, sections NO.29-31)
# form 1: sloped block revetment / grass from the street down (불광천: 한국조경학회지 40(2) 2012, fig. 6)
STREAMS = [
    dict(name='도림천', ways=[389628717, 877773357, 835202027, 835202026], form=0, low=12.0, berm=1.15, water=3.4, groove=0.45),
    dict(name='불광천', ways=[779883035], form=1, low=10.5, berm=2.2, water=6.0, groove=0.35),
    dict(name='홍제천', ways=[331765550], form=0, low=12.5, berm=1.3, water=9.5, groove=0.35),
    dict(name='안양천', ways=[361035206], form=1, low=36.0, berm=3.0, water=32.0, groove=0.5),
]
# 도림천 river plan (서울특별시 2002) read off its tables: metres from the mouth -> bank EL, bed EL, top width
DORIM = [(2600, 14.9, 7.57, 64), (2910, 15.2, 8.21, 64), (3150, 15.3, 8.7, 64.3), (3300, 15.5, 8.6, 63), (3450, 15.8, 8.7, 61), (3700, 16.2, 9.31, 60), (3900, 16.6, 9.58, 62), (4000, 16.8, 9.8, 64.7), (4250, 17.2, 10.3, 71)]

BRIDGE = 16
FOOT = 7


def xz(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def lerp(a, b, t):
    return a + (b - a) * t


def table(rows, s):
    """Rows (s, ...) sorted by s, interpolated."""
    if s <= rows[0][0]:
        return rows[0][1:]
    for a, b in zip(rows, rows[1:]):
        if s <= b[0]:
            t = (s - a[0]) / max(b[0] - a[0], 1e-6)
            return tuple(lerp(p, q, t) for p, q in zip(a[1:], b[1:]))
    return rows[-1][1:]


def resample(p, step):
    d = [0.0]
    for a, b in zip(p, p[1:]):
        d.append(d[-1] + R(b[0] - a[0], b[1] - a[1]))
    n = max(2, int(round(d[-1] / step)) + 1)
    out, k = [], 0
    for i in range(n):
        s = d[-1] * i / (n - 1)
        while k + 2 < len(d) and d[k + 1] < s:
            k += 1
        t = (s - d[k]) / max(d[k + 1] - d[k], 1e-6)
        out.append((lerp(p[k][0], p[k + 1][0], t), lerp(p[k][1], p[k + 1][1], t)))
    return out


def gauss(v, sig):
    """Smoothed list (sigma in samples), the ends held."""
    r = int(3 * sig) + 1
    w = [math.exp(-k * k / (2 * sig * sig)) for k in range(-r, r + 1)]
    n = len(v)
    out = []
    for i in range(n):
        a = b = 0.0
        for k in range(-r, r + 1):
            j = min(max(i + k, 0), n - 1)
            a += w[k + r] * v[j]
            b += w[k + r]
        out.append(a / b)
    return out


def under(v, sig):
    """A smooth line under v: the running minimum, smoothed."""
    r = max(1, int(2 * sig))
    m = [min(v[max(0, i - r):i + r + 1]) for i in range(len(v))]
    return [min(a, b) for a, b in zip(gauss(m, sig), v)]


def seg_hit(c, n, a, b):
    """Distance along c + n t to segment a-b (None: no hit)."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    det = n[0] * -dz + n[1] * dx
    if abs(det) < 1e-9:
        return None
    ex, ez = a[0] - c[0], a[1] - c[1]
    t = (ex * -dz + ez * dx) / det
    u = (n[0] * ez - n[1] * ex) / det
    return t if -1e-6 <= u <= 1 + 1e-6 else None


def area(p):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


def inside(p, q):
    c = False
    for a, b in zip(p, p[1:] + p[:1]):
        if (a[1] > q[1]) != (b[1] > q[1]) and q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c


class Line:
    """The centreline with a nearest-point query: p -> (s, d) in metres, d > 0 on the right side."""

    def __init__(self, p):
        self.p = p
        self.s = [0.0]
        for a, b in zip(p, p[1:]):
            self.s.append(self.s[-1] + R(b[0] - a[0], b[1] - a[1]))
        self.g = {}
        for i, q in enumerate(p):
            self.g.setdefault((int(q[0] // 60), int(q[1] // 60)), []).append(i)

    def at(self, q, far=170.0):
        cx, cz = int(q[0] // 60), int(q[1] // 60)
        n = int(far // 60) + 1
        best = None
        for i in range(-n, n + 1):
            for j in range(-n, n + 1):
                for k in self.g.get((cx + i, cz + j), ()):
                    d = R(self.p[k][0] - q[0], self.p[k][1] - q[1])
                    if best is None or d < best[0]:
                        best = (d, k)
        if best is None or best[0] > far:
            return None
        k = best[1]
        out = None
        for a in (k - 1, k):
            if 0 <= a < len(self.p) - 1:
                A, B = self.p[a], self.p[a + 1]
                L = self.s[a + 1] - self.s[a]
                ux, uz = (B[0] - A[0]) / L, (B[1] - A[1]) / L
                t = (q[0] - A[0]) * ux + (q[1] - A[1]) * uz
                if a > 0:
                    t = max(t, 0)
                if a < len(self.p) - 2:
                    t = min(t, L)
                dx, dz = q[0] - A[0] - ux * t, q[1] - A[1] - uz * t
                dd = R(dx, dz)
                if out is None or dd < out[0]:
                    out = (dd, self.s[a] + t, math.copysign(dd, -uz * dx + ux * dz))
        return (out[1], out[2])


def split(p, step=3.0):
    o = [p[0]]
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.ceil(R(b[0] - a[0], b[1] - a[1]) / step)))
        o += [(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)) for k in range(1, n + 1)]
    return o


def main():
    water, survey, dumpf, stepsf, outf = sys.argv[1:6]
    root = ET.parse(water).getroot()
    nodes = {n.get('id'): xz(float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
    ways = {int(w.get('id')): [nodes[q.get('ref')] for q in w.iter('nd') if q.get('ref') in nodes] for w in root.iter('way')}
    survey = json.load(open(survey))
    dump = json.load(open(dumpf))
    sj = json.load(open(stepsf))['elements']
    sn = {e['id']: xz(e['lat'], e['lon']) for e in sj if e['type'] == 'node'}
    steps = [[sn[i] for i in e['nodes'] if i in sn] for e in sj if e['type'] == 'way']
    roads, tracks, blds = dump['roads'], dump['tracks'], dump['buildings']
    out = {'version': 1, 'source': 'OpenStreetMap contributors (ODbL); sections from published river plans, see docs/licenses.md', 'streams': [], 'decks': [], 'stairs': [], 'stones': [], 'drop': []}
    rep = {}
    for si, S in enumerate(STREAMS):
        rows = survey[S['name']]['rows']
        p = []
        for w in S['ways']:
            q = ways[w]
            if p and R(p[-1][0] - q[0][0], p[-1][1] - q[0][1]) > R(p[-1][0] - q[-1][0], p[-1][1] - q[-1][1]):
                q = q[::-1]
            p += q if not p else q[1:]
        # between the survey's ends
        q = split(p, 4.0)
        a = min(range(len(q)), key=lambda i: R(q[i][0] - rows[0][0], q[i][1] - rows[0][1]))
        b = min(range(len(q)), key=lambda i: R(q[i][0] - rows[-1][0], q[i][1] - rows[-1][1]))
        q = q[min(a, b):max(a, b) + 1]
        if a > b:
            q = q[::-1]
        q = resample(q, STEP / 2)
        q = list(zip(gauss([c[0] for c in q], 5), gauss([c[1] for c in q], 5)))
        q = resample(q, STEP)
        mouth = [(r[2], r[4], r[3], r[5]) for r in reversed(rows)]
        for turn in range(4):
            ln = Line(q)
            n = len(q)
            total = ln.s[-1]
            sec = []
            for i, c in enumerate(q):
                A, B = q[max(0, i - 1)], q[min(n - 1, i + 1)]
                L = R(B[0] - A[0], B[1] - A[1])
                u = ((B[0] - A[0]) / L, (B[1] - A[1]) / L)
                r = min(rows, key=lambda r: R(r[0] - c[0], r[1] - c[1]))
                dm = r[2]
                bank, bed, top = table(mouth, dm)
                if S['name'] == '도림천' and 2600 <= dm <= 4250:
                    bank, bed, top = table(DORIM, dm)
                sec.append(dict(c=c, n=(-u[1], u[0]), dm=dm, depth=bank - bed, half=top / 2))
            # roads: which run alongside (they bound the opening) and which cross
            along = [[], []]
            for rd in roads:
                if rd['k'] == FOOT or min(rd['y']) > 3.0:
                    continue
                sp = split([tuple(v) for v in rd['pts']], 2.0)
                sd = [ln.at(v) for v in sp]
                sd = [None if v is None or v[0] <= 0.5 or v[0] >= total - 0.5 else v for v in sd]
                ds_ = [v[1] for v in sd if v and abs(v[1]) < 60]
                if not ds_:
                    continue
                over = (min(ds_), max(ds_)) if min(ds_) < -8 and max(ds_) > 8 else (0, 0)
                for k in range(len(sp) - 1):
                    v0, v1 = sd[k], sd[k + 1]
                    if not v0 or not v1:
                        continue
                    ds, dd = v1[0] - v0[0], v1[1] - v0[1]
                    if abs(ds) < abs(dd) * 1.6:  # crossing or leaving: no edge of the opening
                        continue
                    if over[0] * 0.75 < v0[1] < over[1] * 0.75:  # the middle of a bridge or a U-turn
                        continue
                    side = 1 if v0[1] > 0 else 0
                    # pavement on the stream's side: the road's left is -n of its own direction
                    fwd = ds > 0
                    toward_left = (v0[1] > 0) == fwd
                    pav = rd['l'] if toward_left else rd['r']
                    along[side].append((min(v0[0], v1[0]), max(v0[0], v1[0]), (abs(v0[1]) + abs(v1[1])) / 2 - rd['w'] / 2 - pav))
            if turn == 3:
                break
            # the map's streets and OSM's line do not agree to a few metres: the opening's middle
            sh = []
            for i in range(n):
                e = [min([o for a, b, o in along[k] if a - 3 <= ln.s[i] <= b + 3] or [999.0]) for k in (0, 1)]
                sh.append(max(-15.0, min(15.0, (e[1] - e[0]) / 2)) if max(e) < sec[i]['half'] + 8 else None)
            have = [i for i in range(n) if sh[i] is not None]
            if not have:
                break
            full = []
            for i in range(n):
                if sh[i] is None:
                    j = min(have, key=lambda j: abs(j - i))
                    full.append(sh[j] * max(0.0, 1 - abs(j - i) / 8))
                else:
                    full.append(sh[i])
            med = [sorted(full[max(0, i - 3):i + 4])[len(full[max(0, i - 3):i + 4]) // 2] for i in range(n)]
            med = gauss(med, 2.5)
            q = [(e['c'][0] + e['n'][0] * m, e['c'][1] + e['n'][1] * m) for e, m in zip(sec, med)]
            q = resample(q, STEP)
        bl = []
        for bd in blds:
            pts = [tuple(v) for v in bd['pts']]
            c = (sum(v[0] for v in pts) / len(pts), sum(v[1] for v in pts) / len(pts))
            sc = ln.at(c)
            if not sc:
                continue
            bl.append((bd, pts, sc))
        free = [[], []]
        for i, e in enumerate(sec):
            s = ln.s[i]
            for side in (0, 1):
                f = min([o for a, b, o in along[side] if a - 3 <= s <= b + 3 and o > 1.0] or [999.0])
                free[side].append(min(f - 0.7, e['half']))
        # buildings: those standing mostly in the opening go, the others push its edge back
        for bd, pts, sc in bl:
            i = min(max(int(round(sc[0] / total * (n - 1))), 0), n - 1)
            side = 1 if sc[1] > 0 else 0
            if abs(sc[1]) < free[side][i] - 2.0:
                m = split(pts + pts[:1], 2.0)
                ins = [abs(v[1]) < free[1 if v[1] > 0 else 0][min(max(int(round(v[0] / total * (n - 1))), 0), n - 1)] for v in map(ln.at, m) if v]
                if sum(ins) > 0.6 * len(m):
                    out['drop'].append([round(sc_, 1) for sc_ in (sum(v[0] for v in pts) / len(pts), sum(v[1] for v in pts) / len(pts))] + [round(area(pts))])
                    continue
            for v in split(pts + pts[:1], 2.0):
                w = ln.at(v)
                if not w:
                    continue
                j = int(w[0] / total * (n - 1))
                for k in (j, j + 1):
                    if 0 <= k < n:
                        sd_ = 1 if w[1] > 0 else 0
                        free[sd_][k] = min(free[sd_][k], abs(w[1]) - 1.2)
        # station exits: a flight down keeps the edge off, a flight up gets a landing (below)
        land = []
        for ex in dump['exits']:
            a_, b_ = ex['pts'][0], ex['pts'][1]
            l = R(b_[0] - a_[0], b_[1] - a_[1]) or 1
            ux, uz = (b_[0] - a_[0]) / l, (b_[1] - a_[1]) / l
            out_ = (a_[0] - ux * 2.5, a_[1] - uz * 2.5)
            m = ln.at(a_)
            if not m or not 1 < m[0] < total - 1:
                continue
            side = 1 if m[1] > 0 else 0
            if ex['up']:
                v = [(c[0] + uz * w_, c[1] - ux * w_) for c in (out_, (a_[0] + ux * 4, a_[1] + uz * 4)) for w_ in (2.1, -2.1)]
                v = [ln.at(c) for c in v]
                if all(v) and abs(m[1]) < free[side][int(m[0] / total * (n - 1))] + 3:
                    land.append((min(c[0] for c in v), max(c[0] for c in v), side, min(c[1] * (1 if side else -1) for c in v)))
                continue
            for c in split([out_] + [tuple(c) for c in ex['pts']], 2.0):
                w = ln.at(c)
                if w and (w[1] > 0) == (side == 1) and abs(w[1]) < free[side][min(int(w[0] / total * (n - 1)), n - 1)] + 3.2:
                    for k in range(int((w[0] - 5) / total * (n - 1)), int((w[0] + 5) / total * (n - 1)) + 2):
                        if 0 <= k < n:
                            free[side][k] = min(free[side][k], abs(w[1]) - 3.2)
        op = [under(f, 1.6) for f in free]
        half = [gauss([e['half'] for e in sec], 3)] * 2
        dep = gauss([e['depth'] for e in sec], 3)
        rowsout = []
        for i, e in enumerate(sec):
            o = [op[0][i], op[1][i]]
            covered = o[0] < 5 or o[1] < 5 or o[0] + o[1] < 13
            if covered:
                o = [0.0, 0.0]
            W = [max(half[0][i], o[0]), max(half[1][i], o[1])]
            # ground between the opening and the plan's wall is only a street deck where a street
            # runs there; a plain bank otherwise: the wall comes to the opening
            for k in (0, 1):
                s = ln.s[i]
                street = any(a - 6 <= s <= b + 6 and off < W[k] + 2 for a, b, off in along[k])
                if not covered and (S['form'] == 1 or not street or W[k] - o[k] < 3.0):
                    W[k] = o[k]
            low = min([S['low'], (W[0] + W[1]) * 0.21] + [v * 0.53 for v in o])
            rowsout.append([e['c'][0], e['c'][1], e['n'][0], e['n'][1], o[0], o[1], W[0], W[1], dep[i], S['berm'], low, min(S['water'], low * 0.8), S['groove']])
        for k in (6, 7):  # the walls run smooth
            v = gauss([r[k] for r in rowsout], 2)
            for r, w in zip(rowsout, v):
                r[k] = max(w, r[k - 2])
        # decks: what crosses at street level
        def runs(sp, sd, pad):
            """Stretches of a line inside the opening (plus pad)."""
            r, cur = [], []
            for v, c in zip(sp, sd):
                ok = False
                if c:
                    i = min(max(int(round(c[0] / total * (n - 1))), 0), n - 1)
                    ok = abs(c[1]) < rowsout[i][5 if c[1] > 0 else 4] + pad and rowsout[i][4] > 0
                if ok:
                    cur.append((v, c))
                elif cur:
                    r.append(cur)
                    cur = []
            if cur:
                r.append(cur)
            return r
        def spans(run):
            d = [c[1] for _, c in run]
            i = min(max(int(round(run[len(run) // 2][1][0] / total * (n - 1))), 0), n - 1)
            return min(d) < -0.6 * rowsout[i][4] and max(d) > 0.6 * rowsout[i][5]
        nd = nl = 0
        for rd in roads:
            sp = split([tuple(v) for v in rd['pts']], 2.0)
            sd = [ln.at(v) for v in sp]
            if not any(sd):
                continue
            for run in runs(sp, sd, 1.5):
                L = sum(R(b[0][0] - a[0][0], b[0][1] - a[0][1]) for a, b in zip(run, run[1:]))
                i = min(max(int(round(run[len(run) // 2][1][0] / total * (n - 1))), 0), n - 1)
                O = rowsout[i][4] + rowsout[i][5]
                k0 = min(range(len(sp)), key=lambda k: R(sp[k][0] - run[0][0][0], sp[k][1] - run[0][0][1]))
                y = rd['y'][min(len(rd['y']) - 1, int(k0 / max(1, len(sp) - 1) * (len(rd['y']) - 1) + 0.5))]
                if rd['k'] == FOOT:
                    if (spans(run) and L < 1.7 * O + 8 and (rd['flags'] & BRIDGE or L < 1.25 * O + 6)) or (rd['flags'] & BRIDGE and L < 60 and y > 0.5):
                        kind = 1
                    else:
                        nl += 1
                        continue
                else:
                    if L < 4:
                        continue
                    kind = 0
                if y > 3.0:
                    continue
                pts = [v for v, _ in run]
                # one more step out at each end, onto the bank
                def ext(a, b, m):
                    l = R(a[0] - b[0], a[1] - b[1]) or 1
                    return (a[0] + (a[0] - b[0]) / l * m, a[1] + (a[1] - b[1]) / l * m)
                if len(pts) < 2:
                    continue
                pts = [ext(pts[0], pts[1], 1.5)] + pts[1:-1] + [ext(pts[-1], pts[-2], 1.5)]
                thin = pts[:1] + [v for j, v in enumerate(pts[1:-1]) if j % 4 == 0] + pts[-1:]
                l_, r_ = rd['w'] / 2 + rd['l'] + 0.25, rd['w'] / 2 + rd['r'] + 0.25
                if kind == 1:
                    l_ = r_ = max(rd['w'] / 2, 1.3) + 0.15
                out['decks'].append([si, kind, round(l_, 2), round(r_, 2)] + [round(v, 1) for c in thin for v in c])
                nd += 1
        for tr in tracks:
            sp = split([tuple(v) for v in tr['pts']], 2.0)
            sd = [ln.at(v) for v in sp]
            for run in runs(sp, sd, 1.5):
                if len(run) > 3 and spans(run) and tr['layer'] < 3:
                    pts = [run[0][0], run[-1][0]]
                    out['decks'].append([si, 2, 2.9, 2.9] + [round(v, 1) for c in pts for v in c])
                    nd += 1
        for s0, s1, side, d in land:
            x_ = min(max((s0 + s1) / 2 / total * (n - 1), 0), n - 1.001)
            i = int(x_)
            A, B, t = rowsout[i], rowsout[i + 1], x_ - i
            o = lerp(A[4 + side], B[4 + side], t)
            if d > o:
                continue
            sg = 1 if side else -1
            at_ = lambda q_: [round(lerp(A[j], B[j], t) + lerp(A[2 + j], B[2 + j], t) * q_ * sg, 1) for j in (0, 1)]
            out['decks'].append([si, 1, round((s1 - s0) / 2, 2), round((s1 - s0) / 2, 2)] + at_(o + 1.5) + at_(d))
            nd += 1
        # stairs: where OSM's steps come down, one to a side within 70 m
        st = []
        for w in steps:
            v = [ln.at(c, 60) for c in w]
            v = [c for c in v if c]
            if not v:
                continue
            c = min(v, key=lambda c: abs(c[1]))
            i = min(max(int(round(c[0] / total * (n - 1))), 0), n - 1)
            side = 1 if c[1] > 0 else 0
            o = rowsout[i][4 + side]
            if o < 9 or not (o - 14 < abs(c[1]) < o + 6):
                continue
            run = rowsout[i][8] - rowsout[i][9]  # drop to the terrace
            if not (30 < c[0] < total - 30) or any(abs(c[0] - q_[0]) < 70 and side == q_[1] for q_ in st):
                continue
            st.append((c[0], side, 1 if v[-1][0] > v[0][0] else -1))
        ends = [r_ for r_ in range(n) if rowsout[r_][4] > 9]
        # nowhere more than 260 m from a way down
        for side in (0, 1):
            have = sorted([0] + [q_[0] for q_ in st if q_[1] == side] + [total])
            for a_, b_ in zip(have, have[1:]):
                m = int((b_ - a_) // 260)
                for k in range(m):
                    st.append((a_ + (b_ - a_) * (k + 1) / (m + 1), side, 1))
        def deck_near(s, side, dr):
            """A deck over the opening's edge from the landing to the foot of the flight."""
            os_ = []
            for f in range(-3, 19):
                x_ = min(max((s + dr * f) / total * (n - 1), 0), n - 1.001)
                i = int(x_)
                t = x_ - i
                A, B = rowsout[i], rowsout[i + 1]
                if A[4] < 9 or B[4] < 9:
                    return True
                os_.append(lerp(A[4 + side], B[4 + side], t))
                if max(os_) - min(os_) > 1.0:  # (the opening's edge bends away from the flight)
                    return True
                d = (lerp(A[4 + side], B[4 + side], t) - 1.3) * (1 if side else -1)
                P = (lerp(A[0], B[0], t) + lerp(A[2], B[2], t) * d, lerp(A[1], B[1], t) + lerp(A[3], B[3], t) * d)
                if any(abs(q_[0] - P[0]) < 3.6 and abs(q_[1] - P[1]) < 3.6 for q_ in dump['piers']):
                    return True
                for dk in out['decks']:
                    pp = list(zip(dk[4::2], dk[5::2]))
                    for a_, b_ in zip(pp, pp[1:]):
                        ux, uz = b_[0] - a_[0], b_[1] - a_[1]
                        l2 = ux * ux + uz * uz or 1
                        t_ = min(max(((P[0] - a_[0]) * ux + (P[1] - a_[1]) * uz) / l2, 0), 1)
                        if R(a_[0] + ux * t_ - P[0], a_[1] + uz * t_ - P[1]) < max(dk[2], dk[3]) + 2.5:
                            return True
            return False
        ns = 0
        kept = []
        for s, side, dr in st:
            for shift in [0] + [q_ * w_ for q_ in range(8, 100, 8) for w_ in (1, -1)]:
                q_ = s + shift
                if not 24 < q_ < total - 24 or any(abs(q_ - k_[0]) < 55 and side == k_[1] for k_ in kept):
                    continue
                ok = next((d_ for d_ in (dr, -dr) if not deck_near(q_, side, d_)), None)
                if ok:
                    kept.append((q_, side))
                    out['stairs'].append([si, round(q_, 1), side, ok])
                    ns += 1
                    break
        # stepping stones: about every 400 m, away from the decks
        s = 150.0
        while s < total - 60:
            i = int(s / total * (n - 1))
            if rowsout[i][4] > 9 and not deck_near(s, 0, 1) and not deck_near(s, 1, 1):
                out['stones'].append([si, round(s, 1)])
                s += 380
            else:
                s += 25
        # sections with no street of the map near are left out at the ends
        out['streams'].append({'name': S['name'], 'form': S['form'], 'rows': [[round(v, 3 if 2 <= k <= 3 else 2) for k, v in enumerate(r)] for r in rowsout]})
        rep[S['name']] = dict(sections=n, length=round(total), covered=sum(1 for r in rowsout if r[4] == 0), decks=nd, low=nl, stairs=ns)
    flat = [len(out['streams'])]
    for q in out['streams']:
        flat += [q['form'], len(q['rows'])] + [v for r in q['rows'] for v in r]
    flat.append(len(out['decks']))
    for q in out['decks']:
        flat += q[:4] + [(len(q) - 4) // 2] + q[4:]
    for k in ('stairs', 'stones', 'drop'):
        flat.append(len(out[k]))
        flat += [v for q in out[k] for v in q]
    json.dump({'version': 1, 'source': out['source'], 'names': [q['name'] for q in out['streams']], 'flat': flat}, open(outf, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(json.dumps(rep, ensure_ascii=False, indent=1), 'drop', len(out['drop']), sorted(out['drop'], key=lambda v: -v[2])[:12])


main()
