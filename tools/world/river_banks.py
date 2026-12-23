"""Takes the river fade out of the land: banks, bluffs and levee roads back at their height.

terrain_geo.py until 2026-12-23 multiplied the land by smooth(0, 220 m, d), d the distance to the
river zone (water and riverside parks), so everything along the Han was pressed flat. The factor is
known, so it is divided out again: a stored count is 2 cm, which leaves +-0.43 m at 20 m from the
zone (the nearest point that has a height at all), +-0.22 at 28 m, +-0.11 at 40 m and better beyond.
Only points inside the zone itself hold nothing. They are made anew:

  water, parks   0, as before (the bridges' piers, the water and the parks stand on it)
  levee roads    their level is read off the recovered land along the road (the map's own spot
                 heights stand on them) and carried along the road through the stretches that lie in
                 the zone; a road across the water runs straight from bank to bank; where neither
                 reaches, GEDTM30 (CC BY 4.0), moved by its median offset from the recovered shore,
                 counts a little. The ring road of 여의도 has a level of its own (LEVEE).
  the bank       between a raised road and the park or the water the land falls within one or two
                 grid cells: on the river's side of the road.

The grid is 20 m, so its points are not set one by one but solved for: such that the *interpolated*
land is level across the carriageways and 0 in the parks (least squares, WEIGHT below).

At the end of the file a block 'RIVR' is added: one bit per grid point, 1 where the Han's water or
bank is within RIVER_REACH m. There the screen's bend is undone at the water's level
(web/src/render/terrain.ts): a deck over the river may then be lifted without the water under it.
Readers of the plain file (the core) do not look past the heights.

Usage: python3 -I tools/world/river_banks.py <data dir> <region> <faded terrain.bin> <ways.json> <out.bin>
           [--fill <dem.npz>] [--report <file.npz>]
  <faded terrain.bin>  a field straight from the old terrain_geo.py: before --patch-railland, and never
                       this script's own output (the one of 2026-12-17: git show a66553a:web/public/data/seoul.terrain.bin)
  <ways.json>          cargo run --release -p kta-core --example landways -- <data dir>/tiles <region>
  --fill               tools/world/river_banks_fill.py's window of GEDTM30
then  kta-datatool --patch-railland <data dir>/tiles <region> <out.bin>
"""
import json
import math
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from terrain_geo import FADE, chamfer, smooth  # noqa: E402

LAT0, LON0 = 37.5572933, 126.9254895
KX, KZ = 111320.0 * math.cos(math.radians(LAT0)), 110574.0
BAND = 120.0  # grid points up to here from the zone are solved for (m)
STEP_ROAD = 10.0  # along the ways (m)
CLEAR = 16.0  # a bank needs this much room beside a raised road before the land must be 0 (m)
RIVER_REACH = 12.0
WATER_TOP = 6.4  # no higher over the water: above it the water could not be kept level (m)
# Roads that make the land: motorway .. tertiary and ramps. Smaller ones in a park lie in the park.
MAKES_LAND = {1, 2, 3, 8}
PAVEMENT = {1: 4.0, 2: 3.2, 3: 2.6, 8: 0.7}
# 윤중제: 15.5 m (서울신문 2013-10-25) or 16 m (서울미래유산 2016-10-26); the recovered land gives
# 15.1-16.9 m, median 15.6, along it. Metres above the sea.
LEVEE = {'여의동로': 15.7, '여의서로': 15.7}
WEIGHT = dict(road=3.0, land=1.0, zero=0.6, fill=0.05, smooth=0.03)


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


def main():
    a = sys.argv[1:]
    opt = lambda k: a[a.index(k) + 1] if k in a else None  # noqa: E731
    data, region, src, ways, out = a[:5]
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
    land = np.where(d > 0, g.t / np.maximum(fade, 1e-9), np.nan)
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

    def add(p, half, ring=None, key=''):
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
                wt = 1.0 if near[i] >= 28 else 0.4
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
                v, wt = (v * wt + ring * 0.5) / (wt + 0.5), wt + 0.5
            n.append(len(px))
            px.append(q[i, 0]), pz.append(q[i, 1]), tgt.append(v), wgt.append(wt), wet.append(s[i] > 4)
            if kk is not None:
                ids[kk] = n[-1]
        for i in range(1, len(n)):
            if n[i] != n[i - 1]:
                edges.append((n[i - 1], n[i], max(1.0, float(np.hypot(*(q[i] - q[i - 1]))))))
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
        i = 0
        while i < len(p):
            j = i
            while j + 1 < len(p) and flat[i] and flat[j + 1]:
                j += 1
            if j > i:
                add(p[i:j + 1], r['w'] / 2 + PAVEMENT[r['k']], LEVEE[r['n']] - g.base if r['n'] in LEVEE else None)
            i = j + 1
    for r in doc['rails']:
        if r['line'] not in (1, 2, 4):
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
    tgt, wgt, wet = np.array(tgt), np.array(wgt), np.array(wet)
    px, pz = np.array(px), np.array(pz)
    ea, eb, el = (np.array(v) for v in zip(*edges))
    KEEP = 60.0  # the data are evened out over about this length (m)
    w = KEEP ** 2 / (el * STEP_ROAD)
    L = sparse.coo_matrix((np.r_[w, w, -w, -w], (np.r_[ea, eb, ea, eb], np.r_[ea, eb, eb, ea])), (n, n)).tocsr()
    loose = 1e-5  # a road nothing says anything about stays at 0
    for _ in range(6):
        lev = spsolve(L + sparse.diags(wgt + loose), wgt * tgt)
        hi = wet & (lev > WATER_TOP + 0.1)
        if not hi.any():
            break
        tgt = np.where(hi, WATER_TOP, tgt)
        wgt = np.where(hi, 5.0, wgt)
    lev = np.maximum(lev, 0.0)
    print(f'ways: {n} points; level over the river {np.quantile(lev[wet], [0, .5, 1]).round(1)}')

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
    for ids_, half in strips:
        q = np.stack([px[ids_], pz[ids_]], 1)
        t = np.gradient(q, axis=0) if len(q) > 1 else np.array([[1.0, 0.0]])
        t /= np.hypot(t[:, 0], t[:, 1])[:, None] + 1e-9
        nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        for o in np.linspace(-half, half, max(3, 2 * math.ceil(half / 5) + 1)):
            e = q + nrm * o
            sx.append(e[:, 0]), sz.append(e[:, 1]), sv.append(lev[ids_])
            i4, j4 = ((e[:, 0] - bx0) / c).astype(int), ((e[:, 1] - bz0) / c).astype(int)
            k = (i4 >= 0) & (j4 >= 0) & (i4 < w4) & (j4 < h4) & (lev[ids_] > 0.3)
            corridor[j4[k], i4[k]] = True
    sx, sz, sv = np.concatenate(sx), np.concatenate(sz), np.concatenate(sv)
    k, w = g.cell(sx, sz)
    # one vote per spot: strips crowd where roads meet
    spot = np.round(sx / 5).astype(np.int64) * 100003 + np.round(sz / 5).astype(np.int64)
    _, inv, cnt = np.unique(spot, return_inverse=True, return_counts=True)
    rows_of(k, w, sv, WEIGHT['road'] / cnt[inv])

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
