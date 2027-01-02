#!/usr/bin/env python3
"""The streams (render/streams.ts, crates/kta-core/src/channel.rs): sections along each stream, the
decks that cross it and the stairs down, laid out against the map -> web/public/data/<region>.streams.json

  python3 -I tools/world/streams_geo.py <water.osm> <survey.json> <dump.json> <steps.json> <out.json> [plot.png]

water.osm    OSM extract with the waterways (ODbL; Overpass or /api/0.6/map; not committed)
survey.json  sections every 50 m: x, z, metres from the mouth, bed EL, bank EL, top width, T
             (published river plans and papers, see SRC; not committed)
dump.json    crates/kta-core/examples/stream_dump.rs: what the map holds along the streams
             (run it with PLANS=web/public/data/stations PLANS_ALL=1: without the stations' plans
             exits 1 and 6 of Guro Digital Complex start over the open channel again)
steps.json   OSM ways highway=steps (Overpass JSON): where stairs come down to the water

World metres: x east, z south, origin as in the tiles. Heights are metres under the street beside
the stream (its bank level), so a new height field under the map does not break them.
"""
import json
import os
import struct
import math
import sys
import xml.etree.ElementTree as ET

from PIL import Image

LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 88248.3, 110574.0
STEP = 12.0  # between sections
R = math.hypot

# name -> OSM ways upstream to mouth, bank form, half of the low-water channel (m), terrace over
# the bed (m), half of the water (m), how deep the bed's groove is, piers under overhanging streets.
# `on`: the way on past the survey's end out into the Han (`HAN`); `wide`: half of the low channel
# there and the length over which it widens to that.
# form 0: retaining wall over a block revetment (도림천 river plan 2002, sections NO.29-31)
# form 1: sloped block revetment / grass from the street down (불광천: 한국조경학회지 40(2) 2012, fig. 6)
# No river plan at hand (the park's own drawings are not public): ESTIMATES, read off photographs (mediahub.seoul.go.kr
# 1503001, 2001365) and the levels round about: the Han's water at the mouth, line 9's hall under
# the park (its roof 8 m down) at 1,900-2,200 m. Metres along the brook from the Han at the upper
# end -> bed under the island's street, half of the water, half of the low channel, half width of
# the floor to the south and to the north.
SAETGANG = [(690, 5.6, 4.0, 8.0, 60, 30), (900, 5.8, 5.0, 9.0, 70, 60), (1300, 6.0, 5.5, 9.5, 90, 120), (1800, 6.4, 6.0, 10.0, 90, 160), (2300, 6.6, 6.0, 10.0, 90, 160), (2900, 7.2, 7.0, 11.0, 90, 160), (3500, 7.9, 8.5, 12.5, 90, 160), (4300, 8.6, 11.0, 15.0, 90, 160), (4860, 9.1, 12.0, 16.0, 60, 90)]
# Without a published section (`tab`): metres along OSM's line from its upper end -> depth under the
# street, half of the water, half of the low channel, half of the opening where no street bounds it.
# ESTIMATES from the breadths of OSM's water and bridges and from photographs.
# 구파발천 by the station: a flight of some 25 steps and walls of about eight courses in the photographs
GUPABAL = [(0, 2.6, 1.6, 2.6, 9), (900, 3.0, 1.9, 3.0, 13), (1700, 3.8, 2.4, 3.6, 14), (2300, 4.3, 2.8, 4.1, 14), (3400, 4.5, 3.0, 4.4, 15)]
CHANGNEUNG = [(0, 4.2, 7.0, 13.0, 34), (2300, 4.6, 9.0, 17.0, 42), (4900, 5.0, 11.0, 20.0, 46)]
# (난지천 runs on for 1.8 km west of the built map)
NANJI = [(0, 1.7, 1.4, 2.2, 7), (700, 1.9, 1.8, 2.8, 8), (2200, 2.2, 2.0, 3.0, 9)]
# No stream stands under the water it runs into: the level at its mouth (the Han's as
# render/hanriver.ts has it, -8.5; 안양천's and 홍제천's where 도림천 and 불광천 join them) and the fall
# upstream of there (ESTIMATE). The heights left the levees out, so banks taken from the river plans
# would put the bed that much too low.
MOUTH = {'안양천': (-8.5, 0.0001), '홍제천': (-8.45, 0.0004), '도림천': (-7.95, 0.0004), '불광천': (-8.4, 0.0004)}
STREAMS = [
    dict(name='도림천', ways=[389628717, 877773357, 835202027, 835202026], form=0, low=12.0, berm=1.15, water=3.4, groove=0.45),
    dict(name='불광천', ways=[779883035], form=1, low=10.5, berm=2.2, water=6.0, groove=0.35),
    dict(name='홍제천', ways=[331765550], form=0, low=12.5, berm=1.3, water=9.5, groove=0.35),
    dict(name='안양천', ways=[361035206], form=1, low=36.0, berm=2.2, water=32.0, groove=0.5,
         on=[(-4291.0, 310.0), (-4297.0, 255.0), (-4303.0, 200.0)], wide=(64.0, 500.0)),
    # 여의도 샛강: the old arm of the Han south of the island, a park of 130 m x 4.6 km
    # (hangang.seoul.go.kr) with a winding brook, willow woods and paths on its floor; the water
    # meanders inside it, so the sections stand across the valley, not across the brook
    dict(name='샛강', ways=[299177452, 1339883010, 612097310, 1339883012, 612097309], form=2, low=10.0, berm=2.1, water=6.0, groove=0.7,
         axis=22, reach=175, taper=6, rows=SAETGANG, sides=(1,)),  # (올림픽대로 along the south: no way down from it),
    dict(name='구파발천', ways=[545602109], form=1, low=4.0, berm=0.55, water=2.6, groove=0.25, tab=GUPABAL),
    dict(name='창릉천', ways=[461454926], form=1, low=20.0, berm=1.6, water=11.0, groove=0.4, tab=CHANGNEUNG, end=4900),
    dict(name='난지천', ways=[877766253, 877766252, 877766255, 877766254, 877758838, 877758837, 463302687], form=1, low=3.0, berm=0.45, water=2.0, groove=0.2, tab=NANJI, end=380),
    # the restored brook in the old town, between walls of dressed granite (form 3)
    dict(name='청계천', city=True, form=3, low=4.9, berm=0.5, water=3.6, groove=0.45),
]
# The south-east (docs/notes/southeast.md): without a river plan at hand. ESTIMATES from OSM's water (탄천 55 to 75 m, 양재천 12
# to 18 m wide), the roads that bound them and the Han's level at the mouth.
TANCHEON = [(0, 6.6, 26.0, 33.0, 72), (1500, 7.4, 30.0, 37.0, 78), (2900, 8.5, 34.0, 42.0, 84), (3900, 9.1, 38.0, 46.0, 88)]
YANGJAE = [(0, 4.6, 6.0, 9.5, 36), (1600, 5.2, 7.5, 11.0, 38), (2600, 6.4, 9.0, 13.0, 42)]
SOUTHEAST = [
    dict(name='탄천', ways=[1], form=1, low=36.0, berm=2.0, water=32.0, groove=0.5, tab=TANCHEON, reach=100),
    dict(name='양재천', ways=[2], form=1, low=11.0, berm=1.8, water=7.5, groove=0.4, tab=YANGJAE),
]
# 도림천 river plan (서울특별시 2002) read off its tables: metres from the mouth -> bank EL, bed EL, top width
DORIM = [(2600, 14.9, 7.57, 64), (2910, 15.2, 8.21, 64), (3150, 15.3, 8.7, 64.3), (3300, 15.5, 8.6, 63), (3450, 15.8, 8.7, 61), (3700, 16.2, 9.31, 60), (3900, 16.6, 9.58, 62), (4000, 16.8, 9.8, 64.7), (4250, 17.2, 10.3, 71)]

# Heads of flights where something of the street stands in the way (examples/streamcheck found them)
AVOID = [(87.4, -8348.3), (1048.5, -10504.9)] + [(-709.0 - k * 0.6, -8733.0 - k * 12) for k in range(12)] + [(-3427.0, 2880.5), (-3957.2, 866.3), (-4066.6, 623.0), (-4036.9, 706.9), (12662.2, 5705.9), (12596.0, 4440.5)]

BRIDGE = 16
FOOT = 7


def city(path):
    """청계천 from <region>.downtown.json (downtown_extras.py: OSM's line and the walls either side):
    centres in the middle between the walls, normals to the south, sides, ways down, stepping stones.
    Depths are ESTIMATES from photographs: a wall of seven or eight courses and a planted ledge."""
    d = json.load(open(path))['cheonggye']
    q = d['centre'][::3]
    c, n, side = [], [], []
    for i, e in enumerate(q):
        a, b = q[max(0, i - 1)], q[min(len(q) - 1, i + 1)]
        l = R(b[0] - a[0], b[1] - a[1])
        m = (-(b[1] - a[1]) / l, (b[0] - a[0]) / l)  # (the stream runs east: its right side is south)
        o = (e[3] - e[2]) / 2
        c.append((e[0] + m[0] * o, e[1] + m[1] * o))
        n.append(m)
        side.append((e[2] + e[3]) / 2)
    c = list(zip(gauss([v[0] for v in c], 2), gauss([v[1] for v in c], 2)))
    s, rows = 0.0, []
    for i, h in enumerate(gauss(side, 1.5)):
        s += R(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) if i else 0
        dep = table([(0, 4.4), (350, 4.9), (1450, 5.2)], s)[0]
        rows.append((s, dep, min(3.6, h * 0.34), min(4.9, h * 0.47), h, h))
    return c, n, rows, d


def xz(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def lerp(a, b, t):
    return a + (b - a) * t


def heights(path):
    """T at a point: <region>.terrain.bin (nearest cell)."""
    b = open(path, 'rb').read()
    x0, z0, step = struct.unpack('<3f', b[8:20])
    nx, nz = struct.unpack('<2I', b[20:28])
    u = struct.unpack('<f', b[28:32])[0]

    def at(x, z):
        i, j = max(0, min(nx - 1, round((x - x0) / step))), max(0, min(nz - 1, round((z - z0) / step)))
        return struct.unpack_from('<H', b, 36 + (j * nx + i) * 2)[0] * u
    return at


def river(png, box, cell):
    """Signed distance to the Han's bank top, m, > 0 over the river (as hanriver.ts RiverField)."""
    im = Image.open(png)
    w, h = im.size
    px = im.convert('RGB').load()

    def at(x, z):
        fx, fz = (x - box[0]) / cell - 0.5, (z - box[1]) / cell - 0.5
        if not (0 <= fx < w - 1 and 0 <= fz < h - 1):
            return -32.0
        i, j = int(fx), int(fz)
        v = lerp(lerp(px[i, j][0], px[i + 1, j][0], fx - i), lerp(px[i, j + 1][0], px[i + 1, j + 1][0], fx - i), fz - j)
        return (v - 128) / 4
    return at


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


class Frame(Line):
    """A line whose sections stand along given normals: p -> (s, d), d along the normal."""

    def __init__(self, p, nrm, w):
        Line.__init__(self, p)
        self.n = nrm
        self.g = {}
        for i in range(len(p) - 1):
            q = [(p[j][0] + nrm[j][0] * d, p[j][1] + nrm[j][1] * d) for j in (i, i + 1) for d in (-w, w)]
            for a in range(int(min(v[0] for v in q) // 60), int(max(v[0] for v in q) // 60) + 1):
                for b in range(int(min(v[1] for v in q) // 60), int(max(v[1] for v in q) // 60) + 1):
                    self.g.setdefault((a, b), []).append(i)

    def at(self, q, far=170.0):
        best = None
        for i in self.g.get((int(q[0] // 60), int(q[1] // 60)), ()):
            A, B, m, k = self.p[i], self.p[i + 1], self.n[i], self.n[i + 1]

            def f(t):
                c = (lerp(A[0], B[0], t), lerp(A[1], B[1], t))
                n = (lerp(m[0], k[0], t), lerp(m[1], k[1], t))
                return (q[0] - c[0]) * n[1] - (q[1] - c[1]) * n[0], c, n
            a, b = f(0.0)[0], f(1.0)[0]
            if a * b > 0 or a == b:
                continue
            t = a / (a - b)
            _, c, n = f(t)
            d = (q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1]
            if abs(d) < far and (best is None or abs(d) < abs(best[1])):
                best = (lerp(self.s[i], self.s[i + 1], t), d)
        return best


def split(p, step=3.0):
    o = [p[0]]
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.ceil(R(b[0] - a[0], b[1] - a[1]) / step)))
        o += [(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)) for k in range(1, n + 1)]
    return o


def verges(out, roads, blds, exits):
    """The strips between a parapet and the pavement beside it (planted in the photographs): runs of
    [stream, side, metres along the stream where it begins, count, width in cm every 3 m ..]."""
    g = {}
    def put(a, b, w, l, r):
        for i in range(int((min(a[0], b[0]) - w) // 12), int((max(a[0], b[0]) + w) // 12) + 1):
            for j in range(int((min(a[1], b[1]) - w) // 12), int((max(a[1], b[1]) + w) // 12) + 1):
                g.setdefault((i, j), []).append((a, b, l, r))
    for rd in roads:
        if min(rd['y']) > 2.0:
            continue
        l, r = rd['w'] / 2 + rd['l'], rd['w'] / 2 + rd['r']
        for a, b in zip(rd['pts'], rd['pts'][1:]):
            put(a, b, max(l, r) + 1, l, r)
    for bd in blds:
        for a, b in zip(bd['pts'], bd['pts'][1:] + bd['pts'][:1]):
            put(a, b, 1.5, 0.4, 0.4)
    for ex in exits:
        for a, b in zip(ex['pts'], ex['pts'][1:]):
            put(a, b, 5, 4, 4)
    for dk in out['decks']:
        p = list(zip(dk[4::2], dk[5::2]))
        for a, b in zip(p, p[1:]):
            put(a, b, max(dk[2], dk[3]) + 1, dk[2] + 0.2, dk[3] + 0.2)
    def hit(p):
        for a, b, l, r in g.get((int(p[0] // 12), int(p[1] // 12)), ()):
            ux, uz = b[0] - a[0], b[1] - a[1]
            t = min(max(((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / (ux * ux + uz * uz or 1), 0), 1)
            if R(a[0] + ux * t - p[0], a[1] + uz * t - p[1]) < (l if uz * (p[0] - a[0]) - ux * (p[1] - a[1]) > 0 else r):
                return True
        return False
    runs = []
    for si, st in enumerate(out['streams']):
        q = st['rows']
        s = [0.0]
        for a, b in zip(q, q[1:]):
            s.append(s[-1] + R(b[0] - a[0], b[1] - a[1]))
        for side in (0, 1):
            sg = 1 if side else -1
            gaps = [t[1] for t in out['stairs'] if t[0] == si and t[2] == side]
            w, i = [], 0
            last = min([m[1 + side] - 4 for m in out['mouths'] if m[0] == si] or [s[-1]])  # (none over the Han)
            for k in range(int(last / 3) + 1):
                v = k * 3.0
                while i + 2 < len(s) and s[i + 1] <= v:
                    i += 1
                t = (v - s[i]) / (s[i + 1] - s[i])
                A, B = q[i], q[i + 1]
                o = lerp(A[4 + side], B[4 + side], t)
                wide = 0.0
                if min(A[4 + side], B[4 + side]) > 4 and not any(abs(v - m) < 2.6 for m in gaps):
                    while wide < 3.4 and not hit([lerp(A[j], B[j], t) + lerp(A[2 + j], B[2 + j], t) * sg * (o + 0.34 + wide) for j in (0, 1)]):
                        wide += 0.1
                w.append(wide if wide > 0.35 else 0.0)
            # (a narrower neighbour holds a strip back: it never lies on a pavement between two samples)
            w = [min(w[max(0, k - 1):k + 2]) if w[k] else 0.0 for k in range(len(w))]
            k = 0
            while k < len(w):
                e = k
                while e < len(w) and w[e] > 0:
                    e += 1
                if e - k >= 2:
                    runs.append([si, side, k * 3, e - k] + [int(round(v * 100)) for v in w[k:e]])
                k = e + 1
    return runs


def join(a, b):
    """Two flat lists as one: the second's streams numbered on from the first's."""
    def parts(f):
        i, n = 1, int(f[0])
        for _ in range(n):
            i += 2 + int(f[i + 1]) * 13
        out, m = [(n, f[1:i])], int(f[i])
        i += 1
        s = i
        for _ in range(m):
            i += 5 + 2 * int(f[i + 4])
        out.append((m, f[s:i]))
        rest = f[i:]
        return out, rest
    (sa, da), ra = parts(a)
    (sb, db), rb = parts(b)
    n = sa[0]
    d, i = list(db[1]), 0
    while i < len(d):
        d[i] += n
        i += 5 + 2 * int(d[i + 4])
    flat = [sa[0] + sb[0]] + sa[1] + sb[1] + [da[0] + db[0]] + da[1] + d
    # stairs, stones, drop, verges, mouths: a count, then the rows (a verge's length is its fourth number)
    i = j = 0
    for name, w in (('stairs', 4), ('stones', 2), ('drop', 3), ('verges', 0), ('mouths', 3)):
        rows = [[], []]
        ends = []
        for k, (f, at) in enumerate(((ra, i), (rb, j))):
            m = int(f[at])
            at += 1
            for _ in range(m):
                l = w or 4 + int(f[at + 3])
                q = list(f[at:at + l])
                if k and name != 'drop':
                    q[0] += n
                rows[k] += q
                at += l
            ends.append((m, at))
        (p, i), (q, j) = ends
        flat += [p + q] + rows[0] + rows[1]
    assert i == len(ra) and j == len(rb)
    return flat


def main():
    global STREAMS
    add = None
    if '--southeast' in sys.argv:  # only those of the south-east, put behind the others of an earlier output
        k = sys.argv.index('--southeast')
        add = json.load(open(sys.argv[k + 1]))
        STREAMS = SOUTHEAST
        del sys.argv[k:k + 2]
    water, survey, dumpf, stepsf, outf = sys.argv[1:6]
    base = os.path.join(os.path.dirname(outf), 'seoul.')  # (the heights and the Han's banks beside it)
    terr = heights(base + 'terrain.bin')
    bank = json.load(open(base + 'riverbank.json'))
    han = river(base + 'riversdf.png', bank['box'], bank['cell'])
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
        if S.get('city'):
            q0, nrm, S['rows'], town = city(base + 'downtown.json')
            steps = steps + [[(v[0], v[1]), (v[2], v[3])] for v in town['steps']]
        own = S.get('rows')  # (sections of the tool's own: no recentring, normals across the valley)
        p = []
        for w in S.get('ways', ()):
            q = ways[w]
            if p and R(p[-1][0] - q[0][0], p[-1][1] - q[0][1]) > R(p[-1][0] - q[-1][0], p[-1][1] - q[-1][1]):
                q = q[::-1]
            p += q if not p else q[1:]
        # between the survey's ends
        q = q0 if S.get('city') else split(p, 4.0)
        if own and not S.get('city'):
            q = resample(p, 4.0)
            q = q[int(own[0][0] / 4):int(own[-1][0] / 4) + 1]
            q = resample(list(zip(gauss([c[0] for c in q], 3), gauss([c[1] for c in q], 3))), STEP)
            ax = list(zip(gauss([c[0] for c in q], S['axis']), gauss([c[1] for c in q], S['axis'])))
            nrm = []
            for i in range(len(q)):
                A, B = ax[max(0, i - 1)], ax[min(len(q) - 1, i + 1)]
                L = R(B[0] - A[0], B[1] - A[1])
                nrm.append((-(B[1] - A[1]) / L, (B[0] - A[0]) / L))
        tab = S.get('tab')
        if tab:
            q = split(p, 4.0)[:int(S.get('end', 1e6) / 4)]
        rows = [] if own or tab else survey[S['name']]['rows']
        a = 0 if own or tab else min(range(len(q)), key=lambda i: R(q[i][0] - rows[0][0], q[i][1] - rows[0][1]))
        b = len(q) - 1 if own or tab else min(range(len(q)), key=lambda i: R(q[i][0] - rows[-1][0], q[i][1] - rows[-1][1]))
        q = q[min(a, b):max(a, b) + 1]
        if a > b:
            q = q[::-1]
        if not own:
            q = resample(q, STEP / 2)
            q = list(zip(gauss([c[0] for c in q], 5), gauss([c[1] for c in q], 5)))
            q = resample(q, STEP)
        if S.get('on'):
            q = resample(q + S['on'], STEP)
            q = resample(list(zip(gauss([c[0] for c in q], 2), gauss([c[1] for c in q], 2))), STEP)
        mouth = [(r[2], r[4], r[3], r[5]) for r in reversed(rows)]
        for turn in range(4):
            ln = Frame(q, nrm, 175.0) if own else Line(q)
            n = len(q)
            total = ln.s[-1]
            sec = []
            for i, c in enumerate(q):
                if own:
                    v = table(own, own[0][0] + (own[-1][0] - own[0][0]) * i / (n - 1))
                    e = min(i, n - 1 - i) / S['taper'] if 'taper' in S else 1  # (it closes at its ends)
                    k = min(1.0, 0.12 + 0.88 * e * e * (3 - 2 * e)) if e < 1 else 1.0
                    sec.append(dict(c=c, n=nrm[i], dm=0, depth=v[0], water=v[1], low=v[2], half=max(v[3], v[4]), side=(max(7.0, v[3] * k), max(7.0, v[4] * k))))
                    continue
                A, B = q[max(0, i - 1)], q[min(n - 1, i + 1)]
                L = R(B[0] - A[0], B[1] - A[1])
                u = ((B[0] - A[0]) / L, (B[1] - A[1]) / L)
                if tab:
                    v = table(tab, tab[0][0] + min(ln.s[i], 1e6))
                    sec.append(dict(c=c, n=(-u[1], u[0]), dm=0, depth=v[0], water=v[1], low=v[2], half=v[3]))
                    continue
                r = min(rows, key=lambda r: R(r[0] - c[0], r[1] - c[1]))
                dm = r[2]
                bank, bed, top = table(mouth, dm)
                if S['name'] == '도림천' and 2600 <= dm <= 4250:
                    bank, bed, top = table(DORIM, dm)
                sec.append(dict(c=c, n=(-u[1], u[0]), dm=dm, depth=bank - bed, half=top / 2))
            # roads: which run alongside (they bound the opening) and which cross
            along = [[], []]
            for rd in roads:
                if rd['k'] == FOOT or min(rd['y']) > 3.0 or (S.get('on') and rd['flags'] & BRIDGE):
                    continue
                sp = split([tuple(v) for v in rd['pts']], 2.0)
                sd = [ln.at(v) for v in sp]
                sd = [None if v is None or v[0] <= 0.5 or v[0] >= total - 0.5 else v for v in sd]
                ds_ = [v[1] for v in sd if v and abs(v[1]) < S.get('reach', 60)]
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
            if turn == 3 or own:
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
                free[side].append(min(f - 0.7, e['side'][side] if own else e['half']))
        # buildings: those standing mostly in the opening go, the others push its edge back
        for bd, pts, sc in bl:
            i = min(max(int(round(sc[0] / total * (n - 1))), 0), n - 1)
            side = 1 if sc[1] > 0 else 0
            if abs(sc[1]) < free[side][i] - 2.0 and not (own and abs(sc[1]) > 45) and not (S.get('tab') and abs(sc[1]) > sec[i]['low'] + 5):  # (a house on the bank stays: the edge goes round it)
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
        half = [[e['side'][k] for e in sec] for k in (0, 1)] if own else [gauss([e['half'] for e in sec], 3)] * 2
        dep = gauss([e['depth'] for e in sec], 3)
        if S['name'] in MOUTH:
            lv, fall = MOUTH[S['name']]
            T = [terr(*e['c']) for e in sec]
            T = [sum(T[max(0, i - 3):i + 4]) / len(T[max(0, i - 3):i + 4]) for i in range(n)]
            dep = gauss([min(d, T[i] + S['groove'] - 0.1 - lv - fall * (total - ln.s[i])) for i, d in enumerate(dep)], 2)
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
                if not covered and (S['form'] >= 1 or not street or W[k] - o[k] < 3.0):
                    W[k] = o[k]
            low = min([e.get('low', S['low']), (W[0] + W[1]) * 0.21] + [v * 0.53 for v in o])
            water = S['water']
            if S.get('wide'):
                k = max(0.0, 1 - (total - ln.s[i]) / S['wide'][1])
                low = max(low, min(lerp(low, S['wide'][0], k * k * (3 - 2 * k)), min(o) * 0.6))
                water = max(water, low - 3.0)
            rowsout.append([e['c'][0], e['c'][1], e['n'][0], e['n'][1], o[0], o[1], W[0], W[1], dep[i], S['berm'], low, min(e.get('water', water), low * (0.95 if S.get('wide') and low > S['low'] else 0.8)), S['groove']])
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
            rs = runs(sp, sd, 1.5)
            if S.get('on') and rd['flags'] & BRIDGE and max(rd['y']) > 3.0:  # (a ramp: a slab only under its low end)
                hy = {}
                for k, v in enumerate(sp):
                    x_ = k / max(1, len(sp) - 1) * (len(rd['y']) - 1)
                    j = min(int(x_), len(rd['y']) - 2)
                    hy[v] = lerp(rd['y'][j], rd['y'][j + 1], x_ - j)
                rs = [q_ for q_ in ([e_ for e_ in run if hy[e_[0]] < 1.2] for run in rs) if len(q_) > 1]
            for run in rs:
                L = sum(R(b[0][0] - a[0][0], b[0][1] - a[0][1]) for a, b in zip(run, run[1:]))
                i = min(max(int(round(run[len(run) // 2][1][0] / total * (n - 1))), 0), n - 1)
                O = rowsout[i][4] + rowsout[i][5]
                k0 = min(range(len(sp)), key=lambda k: R(sp[k][0] - run[0][0][0], sp[k][1] - run[0][0][1]))
                y = 0.0 if S.get('on') and rd['flags'] & BRIDGE and max(rd['y']) > 3.0 else rd['y'][min(len(rd['y']) - 1, int(k0 / max(1, len(sp) - 1) * (len(rd['y']) - 1) + 0.5))]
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
            if side not in S.get('sides', (0, 1)) or o < 9 or not (o - 14 < abs(c[1]) < o + 6):
                continue
            run = rowsout[i][8] - rowsout[i][9]  # drop to the terrace
            if not (30 < c[0] < total - 30) or any(abs(c[0] - q_[0]) < 70 and side == q_[1] for q_ in st):
                continue
            st.append((c[0], side, 1 if v[-1][0] > v[0][0] else -1))
        ends = [r_ for r_ in range(n) if rowsout[r_][4] > 9]
        # nowhere more than 260 m from a way down
        for side in S.get('sides', (0, 1)):
            have = sorted([0] + [q_[0] for q_ in st if q_[1] == side] + [total])
            for a_, b_ in zip(have, have[1:]):
                m = int((b_ - a_) // 260)
                for k in range(m):
                    st.append((a_ + (b_ - a_) * (k + 1) / (m + 1), side, 1))
        near_house = {(int(c[0] // 3), int(c[1] // 3)) for _, pts, _ in bl for c in split(pts + pts[:1], 1.5)}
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
                if S['form'] == 2 and A[6 + side] - A[4 + side] > 1.2:  # (a step between slope and street)
                    return True
                if max(os_) - min(os_) > 1.0:  # (the opening's edge bends away from the flight)
                    return True
                d = (lerp(A[4 + side], B[4 + side], t) - 1.3) * (1 if side else -1)
                P = (lerp(A[0], B[0], t) + lerp(A[2], B[2], t) * d, lerp(A[1], B[1], t) + lerp(A[3], B[3], t) * d)
                if S.get('tab') and f == 0:  # (room at the head: not against a house)
                    d = (os_[-1] + 1.6) * (1 if side else -1)
                    h_ = (lerp(A[0], B[0], t) + lerp(A[2], B[2], t) * d, lerp(A[1], B[1], t) + lerp(A[3], B[3], t) * d)
                    if any((int(h_[0] // 3) + i_, int(h_[1] // 3) + j_) in near_house for i_ in (-1, 0, 1) for j_ in (-1, 0, 1)):
                        return True
                if S.get('on') and han(*P) > -6:
                    return True
                if any(R(q_[0] - P[0], q_[1] - P[1]) < 8 for q_ in AVOID):
                    return True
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
        for v in town['stones'] if S.get('city') else ():
            m = ln.at(((v[0] + v[2]) / 2, (v[1] + v[3]) / 2))
            if m and 20 < m[0] < total - 20:
                out['stones'].append([si, round(m[0], 1)])
        while s < total - 60 and not S.get('city'):
            i = int(s / total * (n - 1))
            if rowsout[i][4] > 9 and rowsout[i][11] < 36 and not deck_near(s, 0, 1) and not deck_near(s, 1, 1):
                out['stones'].append([si, round(s, 1)])
                s += 380
            else:
                s += 25
        # sections with no street of the map near are left out at the ends
        out['streams'].append({'name': S['name'], 'form': S['form'], 'rows': [[round(v, 3 if 2 <= k <= 3 else 2) for k, v in enumerate(r)] for r in rowsout]})
        rep[S['name']] = dict(sections=n, length=round(total), covered=sum(1 for r in rowsout if r[4] == 0), decks=nd, low=nl, stairs=ns)
    # where the edges of a stream's opening meet the Han's bank: stream, then the distance along it
    # on either side (no parapet beyond, no wall across the end)
    out['mouths'] = []
    for si, S in enumerate(STREAMS):
        if S.get('on'):
            rows = out['streams'][si]['rows']
            m = [si]
            for side in (0, 1):
                s = 0.0
                for i, e in enumerate(rows):
                    if i:
                        s += R(e[0] - rows[i - 1][0], e[1] - rows[i - 1][1])
                    d = e[4 + side] * (1 if side else -1)
                    v, was = han(e[0] + e[2] * d, e[1] + e[3] * d), v if i else -32
                    if v > 0.3:
                        s -= STEP * (v - 0.3) / max(0.1, v - was)
                        break
                m.append(round(s, 1))
            out['mouths'].append(m)
            print(S['name'], 'mouth', m)
    out['verges'] = verges(out, roads, blds, dump['exits'])
    flat = [len(out['streams'])]
    for q in out['streams']:
        flat += [q['form'], len(q['rows'])] + [v for r in q['rows'] for v in r]
    flat.append(len(out['decks']))
    for q in out['decks']:
        flat += q[:4] + [(len(q) - 4) // 2] + q[4:]
    for k in ('stairs', 'stones', 'drop', 'verges', 'mouths'):
        flat.append(len(out[k]))
        flat += [v for q in out[k] for v in q]
    if add:
        flat = join(add['flat'], flat)
        out['streams'] = [{'name': n} for n in add['names']] + out['streams']
    json.dump({'version': 1, 'source': out['source'], 'names': [q['name'] for q in out['streams']], 'flat': flat}, open(outf, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(json.dumps(rep, ensure_ascii=False, indent=1), 'drop', len(out['drop']), sorted(out['drop'], key=lambda v: -v[2])[:12])


main()
