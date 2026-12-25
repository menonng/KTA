"""Takes the river fade out of the land: banks, bluffs and levee roads back at their height.

terrain_geo.py until 2026-12-23 multiplied the land by smooth(0, 220 m, d), d the distance to the
river zone (water and riverside parks), so everything along the Han was pressed flat. The factor is
known, so it is divided out again: a stored count is 2 cm, which leaves +-0.43 m at 20 m from the
zone (the nearest point that has a height at all), +-0.22 at 28 m, +-0.11 at 40 m and better beyond.
Only points inside the zone itself hold nothing. They are made anew:

  water, parks   0, as before
  bridges        those across the river stand on piers over the parks: the land under them stays 0
                 and crates/kta-core/src/riverdeck.rs gives the deck its height, from the levee
                 roads it leaves and meets. (Viaducts along the bank, their ramps and Line 1's
                 bridge have the land under them raised.)
  levee roads    their level is read off the recovered land along the road (the map's own spot
                 heights stand on them) and carried along the road through the stretches that lie in
                 the zone; a road across the water runs straight from bank to bank; where neither
                 reaches, GEDTM30 (CC BY 4.0), moved by its median offset from the recovered shore,
                 counts a little. The ring road of 여의도 has a level of its own (LEVEE).
  steep places   a main road or ramp on the ground within EASE_IN m of the river that would climb more
                 than EASE (a lesser street: than the contours say, EASE_3 at most) gets the nearest
                 profile that does not, and the land beside it is drawn to it. Where a hill's contours
                 run on over the carriageway at its foot, the road takes the level of its lower side:
                 it stands in a cut.
  the bank       between a raised road and the park or the water the land falls within one or two
                 grid cells: on the river's side of the road.

The grid is 20 m, so its points are not set one by one but solved for: such that the *interpolated*
land is level across the carriageways and 0 in the parks (least squares, WEIGHT below).

At the end of the file a block 'RIVR' is added: one bit per grid point, 1 where the Han's water or
bank is within RIVER_REACH m. There the screen's bend is undone at the water's level
(web/src/render/terrain.ts): a viaduct over the river may then be lifted without the water under it.
Readers of the plain file (the core) do not look past the heights.

Usage, three steps:
  python3 -I tools/world/river_banks.py undo <data dir> <region> <faded terrain.bin> <land.bin>
  kta-datatool --patch-railland <data dir>/tiles <region> <land.bin>
  python3 -I tools/world/river_banks.py lay <data dir> <region> <land.bin> <ways.json> <out.bin> [--fill <dem.npz>] [--report <file.npz>]
  <faded terrain.bin>  a field straight from the old terrain_geo.py: before --patch-railland, and never
                       this script's own output (the one of 2026-12-17: git show a66553a:web/public/data/seoul.terrain.bin)
  <land.bin>           the land without the fade, 0 in the river zone; a field made anew from the
                       contour grid without a fade does as well. The viaducts are taken out of it
                       here: afterwards they would take the bridges' abutments with them
  <ways.json>          cargo run --release -p kta-core --example landways -- <data dir>/tiles <region>
  --fill               tools/world/river_banks_fill.py's window of GEDTM30
"""
import heapq
import json
import math
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terrain_geo import FADE, chamfer, smooth  # noqa: E402

LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 111320.0 * math.cos(math.radians(LAT0)), 110574.0
BAND = 160.0  # grid points up to here from the zone are solved for (m)
STEP_ROAD = 10.0  # along the ways (m)
CLEAR = 16.0  # a bank needs this much room beside a raised road before the land must be 0 (m)
RAMP = 0.08  # down from a levee road into a park
BESIDE = 10.0  # roads with no more than this between them lie on one level (m)
LEVEL_NEAR, LEVEL_FAR = 100.0, 150.0  # roads level the land up to here from the zone, and not at all from there (m)
RIVER_REACH = 12.0
EASE, EASE_3 = 0.055, 0.08
EASE_IN = 260.0
WATER_TOP = 6.4  # no higher over the water: above it the water could not be kept level (m)
# Roads that make the land: motorway .. tertiary and ramps. Smaller ones in a park lie in the park.
MAKES_LAND = {1, 2, 3, 8}
RIVER, BRIDGE, MOTORROAD = 32, 16, 8  # `ext` flags (kta_core::data)
PAVEMENT = {1: 4.0, 2: 3.2, 3: 2.6, 8: 0.7}
# 윤중제: 15.5 m (서울신문 2013-10-25) or 16 m (서울미래유산 2016-10-26); the recovered land gives
# 15.1-16.9 m, median 15.6, along it. Metres above the sea.
LEVEE = {'여의동로': 15.7, '여의서로': 15.7}
WEIGHT = dict(road=3.0, across=3.0, land=1.0, zero=1.0, fill=0.05, smooth=0.12)


class Grid:
    def __init__(self, path):
        self.head = open(path, 'rb').read()
        b = self.head
        assert b[:4] == b'KTAT'
        self.x0, self.z0, self.step, self.nx, self.nz, self.unit, self.base = struct.unpack('<3f2I2f', b[8:36])
        self.t = np.frombuffer(b[36:36 + self.nx * self.nz * 2], '<u2').reshape(self.nz, self.nx) * float(self.unit)

    def cell(self, x, z):
        gx = np.clip((np.asarray(x) - self.x0) / self.step, 0, self.nx - 1.001)
        gz = np.clip((np.asarray(z) - self.z0) / self.step, 0, self.nz - 1.001)
        i, j = gx.astype(int), gz.astype(int)
        u, v = gx - i, gz - j
        k = j * self.nx + i
        return np.stack([k, k + 1, k + self.nx, k + self.nx + 1], -1), np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], -1)

    def at(self, a, x, z):
        k, w = self.cell(x, z)
        return (a.ravel()[k] * w).sum(-1)


def dense(p, step):
    """A polyline with points no further apart than step; which of them are its own vertices."""
    p = np.asarray(p, float)
    out, own = [p[0]], [True]
    for a, b in zip(p[:-1], p[1:]):
        n = max(1, math.ceil(np.hypot(*(b - a)) / step))
        for k in range(1, n + 1):
            out.append(a + (b - a) * k / n)
            own.append(k == n)
    return np.array(out), np.array(own)


def ease(g, t, land, d, doc):
    """The steep places of the main roads, on the finished field t (changed in place)."""
    ids, px, pz, half, lim, edges, runs = {}, [], [], [], [], [], []
    for r in doc['roads']:
        if r['k'] not in MAKES_LAND:
            continue
        q, own = dense(r['p'], STEP_ROAD)
        if len(q) < 2 or g.at(d, q[:, 0], q[:, 1]).min() > EASE_IN + 100:
            continue
        # on the ground: not where a deck or a dip has a height of its own; a river bridge counts
        # as far as the land carries it
        o = [0]
        for a, b in zip(r['p'][:-1], r['p'][1:]):
            o += [o[-1] + max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_ROAD))]
        y = np.interp(np.arange(len(q)), o, np.abs(r['y']))
        z = g.at(t, q[:, 0], q[:, 1])
        ok = (y < 0.3) & (g.at(d, q[:, 0], q[:, 1]) > 0)
        if r['f'] & (RIVER | BRIDGE | MOTORROAD) == RIVER | BRIDGE:
            ok &= z > 1.0
        u = np.gradient(q, axis=0)
        u /= np.hypot(u[:, 0], u[:, 1])[:, None] + 1e-9
        h = r['w'] / 2 + PAVEMENT[r['k']]
        ll = np.where(np.isfinite(land), land, 0.0)
        zl = g.at(ll, q[:, 0], q[:, 1])
        n = []
        for i in range(len(q)):
            if not ok[i]:
                n.append(-1)
                continue
            kk = (round(q[i, 0] * 4), round(q[i, 1] * 4)) if own[i] else None
            if kk is None or kk not in ids:
                e = 15.0 * np.array([-u[i, 1], u[i, 0]])
                s1, s0 = float(g.at(t, *(q[i] + e))), float(g.at(t, *(q[i] - e)))
                b = min(s0, s1) if abs(s1 - s0) > 0.12 * 30 else float(z[i])
                j0, j1 = max(0, i - 1), min(len(q) - 1, i + 1)
                gl = abs(zl[j1] - zl[j0]) / max(1.0, np.hypot(*(q[j1] - q[j0])))
                px.append(q[i, 0]), pz.append(q[i, 1]), half.append(h)
                lim.append((b, float(np.clip(gl, EASE, EASE_3)) if r['k'] == 3 else EASE))
                if kk is not None:
                    ids[kk] = len(px) - 1
                n.append(len(px) - 1)
            else:
                n.append(ids[kk])
                half[ids[kk]] = max(half[ids[kk]], h)
        for i in range(1, len(n)):
            if n[i] >= 0 and n[i - 1] >= 0 and n[i] != n[i - 1]:
                edges.append((n[i - 1], n[i], float(np.hypot(*(q[i] - q[i - 1])))))
        runs.append((n, u, h, r))
    b = np.array([v[0] for v in lim])
    # (and carriageways side by side on one level)
    P, hh = np.stack([px, pz], 1), np.array(half)
    lt = np.array([v[1] for v in lim])
    e = [(i, j, max(lt[i], lt[j]) * l) for i, j, l in edges]
    for i, j in cKDTree(P).query_pairs(BESIDE + 2 * hh.max(), output_type='ndarray'):
        l = float(np.hypot(*(P[i] - P[j])))
        if l < hh[i] + hh[j] + BESIDE:
            e.append((i, j, 0.03 * l))
    ei, ej, el = np.array([v[0] for v in e]), np.array([v[1] for v in e]), np.array([v[2] for v in e])
    # The nearest profile: whatever climbs too much gives way at both ends, again and again; the land
    # further inland is as it was, so nothing of a hill is carried away from the river.
    # (a little further where the road lies in the side of a hill, 공항대로 under 용왕산)
    z0, dd = g.at(t, P[:, 0], P[:, 1]), g.at(d, P[:, 0], P[:, 1])
    free = (dd < EASE_IN) | (dd < EASE_IN + 100) & (b < z0 - 0.5)
    level = np.where(free, b, z0)
    ni, nj = free[ei].astype(float), free[ej].astype(float)
    share = np.maximum(ni + nj, 1)
    for _ in range(4000):
        dz = level[ej] - level[ei]
        over = np.sign(dz) * np.maximum(np.abs(dz) - el, 0)
        if (np.abs(over) * np.minimum(ni + nj, 1)).max() < 0.02:
            break
        hit = over != 0
        m = np.bincount(ei[hit], (over * ni / share)[hit], len(b)) - np.bincount(ej[hit], (over * nj / share)[hit], len(b))
        c = np.bincount(ei[hit], minlength=len(b)) + np.bincount(ej[hit], minlength=len(b))
        level += 1.5 * m / np.maximum(c, 1)
    now = g.at(t, np.array(px), np.array(pz))
    off = np.abs(level - now) > 0.15
    # with some of the road before and after
    for _ in range(3):
        o2 = off.copy()
        for i, j, _l in edges:
            o2[i] |= off[j]
            o2[j] |= off[i]
        off = o2
    sx, sz, sv, so = [], [], [], []
    for n, u, h, r in runs:
        for i, k in enumerate(n):
            if k >= 0:
                for o in np.linspace(-h, h, max(3, 2 * math.ceil(h / 5) + 1)):
                    sx.append(px[k] - u[i, 1] * o), sz.append(pz[k] + u[i, 0] * o), sv.append(level[k] if off[k] else now[k]), so.append(off[k])
    if not any(so):
        return
    sx, sz, sv, so = np.array(sx), np.array(sz), np.array(sv), np.array(so)
    X, Z = np.meshgrid(g.x0 + np.arange(g.nx) * g.step, g.z0 + np.arange(g.nz) * g.step)
    near = cKDTree(np.stack([sx, sz], 1)[so]).query(np.stack([X.ravel(), Z.ravel()], 1), distance_upper_bound=26.0)[0]
    free = np.nonzero(np.isfinite(near))[0]
    num = np.full(g.nx * g.nz, -1)
    num[free] = np.arange(len(free))
    k, w = g.cell(sx, sz)
    f = num[k]
    k, w, sv = (q[(f >= 0).any(1)] for q in (k, w, sv))
    f = num[k]
    v = sv - np.where(f < 0, t.ravel()[k] * w, 0).sum(-1)
    row = np.repeat(np.arange(len(sv))[:, None], 4, 1)
    A = sparse.coo_matrix((w[f >= 0], (row[f >= 0], f[f >= 0])), (len(sv), len(free))).tocsr()
    was = t.ravel()[free]
    hold = 0.02
    new = spsolve((A.T @ A + hold * sparse.identity(len(free))).tocsc(), A.T @ v + hold * was)
    t.ravel()[free] = np.maximum(new, 0.0)
    m = np.abs(new - was)
    print(f'steep places eased: {off.sum()} road points, {(m > 0.3).sum()} grid points by more than 0.3 m, at most {m.max():.1f} m')


def main():
    a = sys.argv[1:]
    opt = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None  # noqa: E731
    undo = a[0] == 'undo'
    data, region, src = a[1:4]
    g = Grid(src)
    nx, nz = g.nx, g.nz

    # the river zone, exactly as the fade saw it
    rb = json.load(open(f'{data}/{region}.riverbank.json'))
    bx0, bz0 = rb['box'][:2]
    c = rb['cell']
    img = np.asarray(Image.open(f'{data}/{region}.riversdf.png').convert('RGB')).astype(np.int32)
    zone4 = (img[..., 0] > 128) | (img[..., 2] > 127)
    jj, ii = np.nonzero(zone4)
    gx = np.round((bx0 + (ii + 0.5) * c - g.x0) / g.step).astype(int)
    gz = np.round((bz0 + (jj + 0.5) * c - g.z0) / g.step).astype(int)
    ok = (gx >= 0) & (gx < nx) & (gz >= 0) & (gz < nz)
    zone = np.zeros((nz, nx), bool)
    zone[gz[ok], gx[ok]] = True
    d = chamfer(zone, g.step)
    fade = smooth(0.0, FADE, d)
    if undo:
        q = np.clip(np.round(np.where(d > 0, g.t / np.maximum(fade, 1e-9), 0) / g.unit), 0, 65535).astype('<u2')
        with open(a[4], 'wb') as f:
            f.write(g.head[:36])
            f.write(q.tobytes())
        m = (d > 0) & (d < FADE)
        print(f'{m.sum()} points between the zone and {FADE:.0f} m: median {np.median(g.t[m]):.1f} -> {np.median(q[m] * g.unit):.1f} m; rounding error up to {(g.unit / 2 / fade[m]).max():.2f} m')
        return
    ways, out = a[4:6]
    land = np.where(d > 0, g.t, np.nan)
    err = np.where(d > 0, g.unit / 2 / np.maximum(fade, 1e-9), np.inf)

    def raster(ch, x, z):
        h, w = ch.shape
        return ndimage.map_coordinates(ch, [(np.asarray(z) - bz0) / c - 0.5, (np.asarray(x) - bx0) / c - 0.5], order=1, mode='nearest') if h else 0

    R = img[..., 0].astype(np.float32)
    sdf = lambda x, z: np.where((np.asarray(x) > bx0) & (np.asarray(x) < rb['box'][2]) & (np.asarray(z) > bz0) & (np.asarray(z) < rb['box'][3]), (raster(R, x, z) - 128) / 4, -32.0)  # noqa: E731
    gd = np.stack(np.gradient(ndimage.gaussian_filter(np.minimum(d, 400.0), 1.5)), 0)  # d grows inland
    X, Z = np.meshgrid(g.x0 + np.arange(nx) * g.step, g.z0 + np.arange(nz) * g.step)

    # the open model, moved to the recovered shore
    fill = np.full((nz, nx), np.nan)
    if opt('--fill'):
        q = np.load(opt('--fill'))
        t = q['t']
        lon, lat = LON0 + X / KX, LAT0 - Z / KZ
        fill = ndimage.map_coordinates(q['a'].astype(np.float64), [(lat - t[5]) / t[4] - 0.5, (lon - t[2]) / t[0] - 0.5], order=1, mode='constant', cval=np.nan) - g.base
        m = (d >= 20) & (d <= 60) & np.isfinite(fill) & (land > 0.3)
        off = np.median((fill - land)[m])
        sc = 1.4826 * np.median(np.abs((fill - land)[m] - off))
        print(f'fill: {off:+.2f} m off the recovered shore (n {m.sum()}, spread {sc:.2f} m), moved by that')
        fill = np.maximum(fill - off, 0.0)

    # --- the ways' levels ---------------------------------------------------------------------
    doc = json.load(open(ways))
    ids, px, pz, tgt, wgt, wet, edges = {}, [], [], [], [], [], []
    strips = []  # (point ids, half width)
    air = set()  # points of the bridges across the river: they lend their neighbours a level, no land

    def add(p, half, ring=None, key='', deck=False):
        q, own = dense(p, STEP_ROAD)
        s = sdf(q[:, 0], q[:, 1])
        k, w = g.cell(q[:, 0], q[:, 1])
        near = d.ravel()[k].min(-1)
        n = []
        for i in range(len(q)):
            kk = (key, round(q[i, 0] * 4), round(q[i, 1] * 4)) if own[i] else None
            if kk is not None and kk in ids:
                n.append(ids[kk])
                continue
            v, wt = 0.0, 0.0
            if near[i] > 0:
                v = float((land.ravel()[k[i]] * w[i]).sum())
                wt = 3.0 if near[i] >= 48 else 1.0 if near[i] >= 28 else 0.4
                if near[i] < 28:
                    # the recovered points on the river's side are the bank's foot: look 15 m inland
                    gj, gi = np.unravel_index(k[i, 0], (nz, nx))
                    e = np.array([gd[1, gj, gi], gd[0, gj, gi]])
                    e /= np.hypot(*e) + 1e-9
                    kk2, ww2 = g.cell(q[i, 0] + 15 * e[0], q[i, 1] + 15 * e[1])
                    if d.ravel()[kk2].min() > 0:
                        v = max(v, min(float((land.ravel()[kk2] * ww2).sum()), v + 2.0))
            elif s[i] < -6 and np.isfinite(fill.ravel()[k[i]]).all():
                v, wt = float((fill.ravel()[k[i]] * w[i]).sum()), WEIGHT['fill']
            if ring is not None:
                v, wt = (v * wt + ring * 1.5) / (wt + 1.5), wt + 1.5
            n.append(len(px))
            px.append(q[i, 0]), pz.append(q[i, 1]), tgt.append(v), wgt.append(wt), wet.append(s[i] > 4)
            if kk is not None:
                ids[kk] = n[-1]
        for i in range(1, len(n)):
            if n[i] != n[i - 1]:
                edges.append((n[i - 1], n[i], max(1.0, float(np.hypot(*(q[i] - q[i - 1]))))))
        if deck:
            air.update(n)
        else:
            strips.append((n, half))

    for r in doc['roads']:
        if r['k'] not in MAKES_LAND:
            continue
        p = np.asarray(r['p'], float)
        y = np.asarray(r['y'], float)
        q, _ = dense(p, 20)
        k, _ = g.cell(q[:, 0], q[:, 1])
        if d.ravel()[k].min() > 100:
            continue
        # only where it stands on the street plane: a deck or a dip has a height of its own
        flat = np.abs(y) < 0.3
        deck = r['f'] & (RIVER | BRIDGE | MOTORROAD) == RIVER | BRIDGE
        i = 0
        while i < len(p):
            j = i
            while j + 1 < len(p) and flat[i] and flat[j + 1]:
                j += 1
            if j > i:
                add(p[i:j + 1], r['w'] / 2 + PAVEMENT[r['k']], LEVEE[r['n']] - g.base if r['n'] in LEVEE else None, deck=deck)
            i = j + 1
    # (Line 1's bridge stands at street level like the roads; 2 and 4 cross at the level of their
    # viaducts, straight whatever the land does: web/src/render/raillevel.ts)
    for r in doc['rails']:
        if r['line'] != 1:
            continue
        q, _ = dense(r['p'], 10)
        s = sdf(q[:, 0], q[:, 1]) > -24
        i = 0
        while i < len(q):
            j = i
            while j + 1 < len(q) and s[i] and s[j + 1]:
                j += 1
            if j - i > 10 and (sdf(q[i:j + 1, 0], q[i:j + 1, 1]) > 0).any():
                add(q[max(0, i - 3):j + 4], 6.0, key='rail')
            i = j + 1
    n = len(px)
    air = np.isin(np.arange(n), list(air - {i for i_, _ in strips for i in i_}))
    tgt, wgt, wet = np.array(tgt), np.array(wgt), np.array(wet)
    px, pz = np.array(px), np.array(pz)
    ea, eb, el = (np.array(v) for v in zip(*edges))
    # carriageways side by side share one land: tied across the gap
    reach = np.zeros(n)
    for i_, half in strips:
        reach[i_] = np.maximum(reach[i_], half)
    pr = cKDTree(np.stack([px, pz], 1)).query_pairs(BESIDE + 2 * reach.max(), output_type='ndarray')
    gap = np.hypot(px[pr[:, 0]] - px[pr[:, 1]], pz[pr[:, 0]] - pz[pr[:, 1]])
    k = gap < reach[pr[:, 0]] + reach[pr[:, 1]] + BESIDE
    pr, gap = pr[k], gap[k]
    ea, eb, el = np.r_[ea, pr[:, 0]], np.r_[eb, pr[:, 1]], np.r_[el, np.maximum(gap, STEP_ROAD)]
    KEEP = 60.0  # the data are evened out over about this length (m)
    w = KEEP ** 2 / (el * STEP_ROAD)
    L = sparse.coo_matrix((np.r_[w, w, -w, -w], (np.r_[ea, eb, ea, eb], np.r_[ea, eb, eb, ea])), (n, n)).tocsr()
    loose = 1e-5  # a road nothing says anything about stays at 0
    for _ in range(6):
        lev = spsolve(L + sparse.diags(wgt + loose), wgt * tgt)
        hi = wet & ~air & (lev > WATER_TOP + 0.1)
        if not hi.any():
            break
        tgt = np.where(hi, WATER_TOP, tgt)
        wgt = np.where(hi, 5.0, wgt)
    lev = np.maximum(lev, 0.0)

    # The parks' own drives leave the levee road on a ramp, down to the park at RAMP
    small, seed = {}, {}
    drives = []
    for r in doc['roads']:
        if r['k'] not in (4, 5) or max(map(abs, r['y'])) >= 0.3:
            continue
        q, own = dense(r['p'], STEP_ROAD)
        if d.ravel()[g.cell(q[:, 0], q[:, 1])[0]].min() > 0:
            continue
        kk = [(round(a * 4), round(b * 4)) if o else (len(drives), i) for i, ((a, b), o) in enumerate(zip(q, own))]
        drives.append((q, kk, r['w'] / 2))
        for a, b, l in zip(kk[:-1], kk[1:], np.hypot(*np.diff(q, axis=0).T)):
            small.setdefault(a, []).append((b, l)), small.setdefault(b, []).append((a, l))
        for a in kk:
            if ('',) + a in ids:
                seed[a] = lev[ids[('',) + a]]
    high, heap = {}, [(-v, a) for a, v in seed.items()]
    heapq.heapify(heap)
    while heap:
        v, a = heapq.heappop(heap)
        if a in high or v >= 0:
            continue
        high[a] = -v
        for b_, l in small[a]:
            if b_ not in high:
                heapq.heappush(heap, (v + RAMP * l, b_))
    ramps = [(q, np.array([high.get(a, 0.0) for a in kk]), half) for q, kk, half in drives if any(a in high for a in kk)]
    print(f'ways: {n} points; {len(ramps)} drives come down into the parks; level over the river {np.quantile(lev[wet], [0, .5, 1]).round(1)}')

    # --- the grid -----------------------------------------------------------------------------
    free = d <= BAND
    num = np.full(nz * nx, -1)
    num[free.ravel()] = np.arange(free.sum())
    m = int(free.sum())
    known = np.where(np.isfinite(land), land, 0.0).ravel()
    rows, cols, vals, rhs = [], [], [], []

    def rows_of(k, w, v, wt):
        """Weighted equations sum(w * T[k]) = v."""
        o = len(rhs) and sum(len(q) for q in rhs)
        f = num[k]
        s = np.sqrt(wt)
        v = v - np.where(f < 0, known[k] * w, 0).sum(-1)
        r = np.repeat(np.arange(len(v))[:, None], k.shape[1], 1) + o
        keep = f >= 0
        rows.append(r[keep]), cols.append(f[keep]), vals.append((w * s[:, None])[keep]), rhs.append(v * s)

    corridor = np.zeros(zone4.shape, bool)
    h4, w4 = zone4.shape
    sx, sz, sv = [], [], []
    pieces = [(np.stack([px[i_], pz[i_]], 1), lev[i_], half) for i_, half in strips]
    for q, h, half in ramps:
        # (where it runs on recovered land it follows that)
        k = (h > 0) & (g.at((d == 0).astype(float), q[:, 0], q[:, 1]) > 0.5)
        for run in np.split(np.arange(len(q)), np.nonzero(np.diff(k.astype(int)))[0] + 1):
            if k[run[0]] and len(run) > 1:
                pieces.append((q[run], h[run], half))
    for q, h, half in pieces:
        t = np.gradient(q, axis=0) if len(q) > 1 else np.array([[1.0, 0.0]])
        t /= np.hypot(t[:, 0], t[:, 1])[:, None] + 1e-9
        nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        for o in np.linspace(-half, half, max(3, 2 * math.ceil(half / 5) + 1)):
            e = q + nrm * o
            sx.append(e[:, 0]), sz.append(e[:, 1]), sv.append(h)
            i4, j4 = ((e[:, 0] - bx0) / c).astype(int), ((e[:, 1] - bz0) / c).astype(int)
            k = (i4 >= 0) & (j4 >= 0) & (i4 < w4) & (j4 < h4) & (h > 0.3)
            corridor[j4[k], i4[k]] = True
    sx, sz, sv = np.concatenate(sx), np.concatenate(sz), np.concatenate(sv)
    k, w = g.cell(sx, sz)
    # one vote per spot: strips crowd where roads meet
    spot = np.round(sx / 5).astype(np.int64) * 100003 + np.round(sz / 5).astype(np.int64)
    _, inv, cnt = np.unique(spot, return_inverse=True, return_counts=True)
    # near the zone the road makes the land; further in the recovered land is good as it is
    near = np.clip((LEVEL_FAR - g.at(d, sx, sz)) / (LEVEL_FAR - LEVEL_NEAR), 0, 1)
    keep = near > 0.01
    rows_of(k[keep], w[keep], sv[keep], (WEIGHT['road'] / cnt[inv] * near)[keep])

    # Under a bridge the land may fall along it, not across: the screen bends the deck with the land,
    # and one edge of it would hang lower than the other.
    ax, az, bx_, bz_, aw = [], [], [], [], []
    for r in doc['roads']:
        if r['k'] not in MAKES_LAND or not r['f'] & BRIDGE:
            continue
        q, _ = dense(r['p'], STEP_ROAD)
        near = np.clip((LEVEL_FAR - g.at(d, q[:, 0], q[:, 1])) / (LEVEL_FAR - LEVEL_NEAR), 0, 1)
        if near.max() <= 0.01 or len(q) < 2:
            continue
        t = np.gradient(q, axis=0)
        t /= np.hypot(t[:, 0], t[:, 1])[:, None] + 1e-9
        nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        half = r['w'] / 2 + PAVEMENT[r['k']] * bool(r['f'] & RIVER)
        for o in (-half, -half / 2, half / 2, half):
            e = q + nrm * o
            ax.append(q[:, 0]), az.append(q[:, 1]), bx_.append(e[:, 0]), bz_.append(e[:, 1]), aw.append(near)
    aw = np.concatenate(aw)
    keep = aw > 0.01
    k0, w0 = g.cell(np.concatenate(ax)[keep], np.concatenate(az)[keep])
    k1, w1 = g.cell(np.concatenate(bx_)[keep], np.concatenate(bz_)[keep])
    rows_of(np.concatenate([k0, k1], 1), np.concatenate([w0, -w1], 1), np.zeros(keep.sum()), WEIGHT['across'] * aw[keep])

    corridor = ndimage.binary_closing(corridor, iterations=2) | corridor
    room = ndimage.distance_transform_edt(~corridor) * c
    j4, i4 = np.nonzero(zone4 & (room > CLEAR))
    pick = (i4 % 2 == 0) & (j4 % 2 == 0)
    x, z = bx0 + (i4[pick] + 0.5) * c, bz0 + (j4[pick] + 0.5) * c
    k, w = g.cell(x, z)
    rows_of(k, w, np.zeros(len(x)), np.full(len(x), WEIGHT['zero'] / 4))

    # the recovered points; those next to the zone less (their error, and a bank between them)
    kk = np.nonzero(free.ravel() & (d.ravel() > 0))[0]
    rows_of(kk[:, None], np.ones((len(kk), 1)), known[kk], WEIGHT['land'] / (1 + (err.ravel()[kk] / 0.15) ** 2))
    # points the zone only brushed: neither water nor park where they stand
    brushed = free & (d == 0) & (raster(zone4.astype(np.float32), X, Z) < 0.5) & np.isfinite(fill)
    kk = np.nonzero(brushed.ravel())[0]
    rows_of(kk[:, None], np.ones((len(kk), 1)), fill.ravel()[kk], np.full(len(kk), WEIGHT['fill']))
    # evenness (rows of the discrete Laplacian)
    kk = np.nonzero(free.ravel())[0]
    kj, ki = np.unravel_index(kk, (nz, nx))
    inn = (kj > 0) & (kj < nz - 1) & (ki > 0) & (ki < nx - 1)
    kk = kk[inn]
    rows_of(np.stack([kk, kk - 1, kk + 1, kk - nx, kk + nx], 1), np.tile([1.0, -.25, -.25, -.25, -.25], (len(kk), 1)), np.zeros(len(kk)), np.full(len(kk), WEIGHT['smooth']))
    A = sparse.coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (sum(len(q) for q in rhs), m)).tocsr()
    b = np.concatenate(rhs)
    sol = spsolve((A.T @ A + 1e-6 * sparse.identity(m)).tocsc(), A.T @ b)
    t = np.where(np.isfinite(land), land, 0.0)
    t[free] = np.maximum(sol, 0.0)
    ease(g, t, land, d, doc)

    q = np.clip(np.round(t / g.unit), 0, 65535).astype('<u2')
    river = sdf(X, Z) > -RIVER_REACH
    with open(out, 'wb') as f:
        f.write(g.head[:36])
        f.write(q.tobytes())
        f.write(b'RIVR')
        f.write(np.packbits(river, bitorder='little').tobytes())
    r = g.at(t, sx, sz) - sv
    print(f'solved {m} points, {brushed.sum()} of them brushed by the zone; road strips: land minus level p5 {np.quantile(r, .05):+.2f}, median {np.median(r):+.2f}, p95 {np.quantile(r, .95):+.2f} m')
    zz = g.at(t, x, z)
    print(f'parks and water clear of a road: over 0.5 m on {(zz > .5).mean() * 100:.1f} %, over 1.5 m on {(zz > 1.5).mean() * 100:.1f} %')
    print(f'recovered points moved by the solve: {np.quantile(np.abs(t - land)[free & (d >= 28)], [.5, .9, .99]).round(2)} m (p50, p90, p99, from 28 m)')
    if opt('--report'):
        np.savez(opt('--report'), t=t, land=land, d=d, fill=fill, px=px, pz=pz, lev=lev, wet=wet, sdf=sdf(X, Z))


if __name__ == '__main__':
    main()
