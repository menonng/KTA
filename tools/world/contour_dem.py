"""A bare-earth height model for the map from the national 1:5,000 digital topographic map.

Reads the contour lines (N3L_F001: 5 m 주곡선, 25 m 계곡선, 2.5 m 간곡선 where drawn; attribute
HEIGHT) and the spot heights (N3P_F002: HEIGHT) of 국토지리정보원's 1:5,000 수치지형도, in
Korean 1985 / Modified Central Belt (EPSG:5174: Bessel 1841, TM 127°00'10.405"E, 38°N, 200 km E,
500 km N), and writes a height grid in the map's local frame, the format tools/world/terrain_geo.py
reads:

  <out>.f32   float32 little-endian, row z, column x, metres above mean sea level (인천만)
  <out>.json  {"x0", "z0", "step", "nx", "nz", ...}: sample (i, j) at (x0 + i * step, z0 + j * step)

Two sets can be given: --new (used wherever it holds: its data closed by a NEW_REACH disc, so the
river and parks inside it count, its outer edge at the city line does not) and --old (a wider older
edition, used outside that). Where neither reaches (the river's middle, outside Seoul where the old
set's contours stop part-way up a hill), --fill (a DEM in the same grid format, e.g. GEDTM30) is
used, shifted by its median offset from the spot heights, as weak data in the solve and blended
in FILL_NEAR..FILL_FAR m from the nearest data.

How the surface is made: a tension spline (GMT 'surface'-like; minimises (1 - TAU) |lap z|^2 +
TAU |grad z|^2, TAU = 0.35 as recommended for steep topography) through every contour vertex
(densified to DENS m) and spot height, solved coarse to fine (1280 m .. 5 m) by damped Jacobi
sweeps, the finest level then averaged 2 x 2 down to the output step. A data point constrains
the cell it falls in; its height is carried to the cell centre along the slope of the previous
(coarser) level, so the zig-zag of a contour across the cells does not print. Between two contours
the spline runs smoothly (no flat terraces at the contour levels, as a plain TIN leaves where a
triangle's three corners sit on one line), and the tension keeps it from bulging past the data.
Spot heights that disagree with the contours round them (bridges, embankment tops drawn as spot
heights; checked against a contours-only surface) are left out.

The datum shift (Bessel / Korean 1985 -> WGS 84) is PROJ's EPSG transformation 'Korean 1985 to
WGS 84 (1)' via EPSG:5174; without it the map would sit about 300 m off.

Usage (about 11 minutes on this machine):
  python3 -I tools/world/contour_dem.py <out prefix> --like <grid.json> --new <set dir> \
      [--old <set dir>] [--fill <dem prefix>] [--sweeps 6]
--like takes the grid (x0, z0, step, nx, nz) from a DEM's json, e.g. the GEDTM30 one given to --fill
(10 m, x -6500..10500, z -13500..10500). A set dir holds contour5000/N3L_F001.* and spot5000/N3P_F002.*. The source files are raw data: they
are not committed (data-src rules), nor is the output grid; terrain_geo.py turns it into the
shipped data/<region>.terrain.bin.
"""
import json
import math
import sys
import time

import numpy as np
import shapefile
from pyproj import Transformer
from scipy import ndimage

LAT0, LON0 = 37.5572933, 126.9254895
KX = 111320.0 * math.cos(math.radians(LAT0))
KZ = 110574.0
DENS = 2.5  # contour vertices are added along a line so that none is further apart (m)
LONG = 80.0  # a straighter run than this is a join at a sheet edge, not a drawn line: not filled
TAU = 0.35  # spline tension
FINE = 5.0  # finest solve step (m)
NEW_REACH = 300.0  # the newer set's coverage: its data closed by a disc this wide (m)
FILL_NEAR, FILL_FAR = 200.0, 400.0  # from data: the fill model blends in between these (m)
SWEEPS = 6.0  # sweeps per level, times 400 (40 m and coarser), 250 (20, 10 m), 200 (5 m). 3 against 6
# moved the map by p99 0.58 m (max 3.9 m, in data gaps); 1 against 3 by p99 0.87 m. About 11 minutes.
SPOT_TOL = 4.0  # near a contour, a spot height more than 5 m + this off the contours is left out (m)

T0 = time.time()


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


TR = Transformer.from_crs('EPSG:5174', 'EPSG:4326', always_xy=True)


def to_local(tx, ty):
    lon, lat = TR.transform(tx, ty)
    return (np.asarray(lon) - LON0) * KX, -(np.asarray(lat) - LAT0) * KZ


def load_set(d, box):
    """Contour vertices (densified) and spot heights of one set, local, inside box (x0, z0, x1, z1)."""
    r = shapefile.Reader(f'{d}/contour5000/N3L_F001', encoding='cp949')
    xs, ys, hs, ids = [], [], [], []
    skipped = 0
    for k, sr in enumerate(r.iterShapeRecords()):
        h = float(sr.record['HEIGHT'])
        pts = np.asarray(sr.shape.points, dtype=np.float64)
        parts = list(sr.shape.parts) + [len(pts)]
        for a, b in zip(parts[:-1], parts[1:]):
            p = pts[a:b]
            if len(p) == 0:
                continue
            if len(p) == 1:
                xs.append(p[:, 0]); ys.append(p[:, 1]); hs.append(np.full(1, h)); ids.append(np.full(1, k))
                continue
            seg = p[1:] - p[:-1]
            ln = np.hypot(seg[:, 0], seg[:, 1])
            n = np.where(ln > LONG, 1, np.maximum(1, np.ceil(ln / DENS))).astype(int)
            skipped += int(np.sum(ln > LONG))
            si = np.repeat(np.arange(len(seg)), n)
            # position of each new point along its segment: 0, 1/n, ..., (n-1)/n
            off = np.arange(len(si)) - np.repeat(np.cumsum(n) - n, n)
            t = off / np.repeat(n, n)
            q = p[si] + seg[si] * t[:, None]
            q = np.vstack([q, p[-1:]])
            xs.append(q[:, 0]); ys.append(q[:, 1]); hs.append(np.full(len(q), h)); ids.append(np.full(len(q), k))
    cx, cy = np.concatenate(xs), np.concatenate(ys)
    ch, cid = np.concatenate(hs), np.concatenate(ids)
    s = shapefile.Reader(f'{d}/spot5000/N3P_F002', encoding='cp949')
    sp = np.array([sh.points[0] for sh in s.iterShapes()], dtype=np.float64)
    sh = np.array([rec['HEIGHT'] for rec in s.iterRecords()], dtype=np.float64)
    lx, lz = to_local(cx, cy)
    sx, sz = to_local(sp[:, 0], sp[:, 1])
    x0, z0, x1, z1 = box
    ci = (lx >= x0) & (lx <= x1) & (lz >= z0) & (lz <= z1)
    si = (sx >= x0) & (sx <= x1) & (sz >= z0) & (sz <= z1)
    log(f'{d}: {len(r)} lines -> {len(lx)} vertices ({skipped} long joins not filled), {ci.sum()} in box; '
        f'{len(sh)} spot heights, {si.sum()} in box')
    return (dict(x=lx[ci], z=lz[ci], h=ch[ci], line=cid[ci]), dict(x=sx[si], z=sz[si], h=sh[si]))


class Grid:
    def __init__(self, x0, z0, step, nx, nz):
        self.x0, self.z0, self.step, self.nx, self.nz = x0, z0, step, nx, nz

    def cell(self, x, z):
        i = np.round((x - self.x0) / self.step).astype(np.int64)
        j = np.round((z - self.z0) / self.step).astype(np.int64)
        ok = (i >= 0) & (i < self.nx) & (j >= 0) & (j < self.nz)
        return i, j, ok

    def sample(self, a, x, z, order=1):
        gx = (np.asarray(x) - self.x0) / self.step
        gz = (np.asarray(z) - self.z0) / self.step
        return ndimage.map_coordinates(a, [gz, gx], order=order, mode='nearest')

    def coords(self):
        return self.x0 + np.arange(self.nx) * self.step, self.z0 + np.arange(self.nz) * self.step


def constraints(g, x, z, h, prev=None):
    """Per cell: the mean height of the data in it (carried to the cell centre along prev's slope)."""
    i, j, ok = g.cell(x, z)
    i, j, x, z, h = i[ok], j[ok], x[ok], z[ok], h[ok]
    if prev is not None:
        pg, pz = prev
        gz_, gx_ = np.gradient(pz, pg.step)
        cx = g.x0 + i * g.step
        cz = g.z0 + j * g.step
        sx = pg.sample(gx_, x, z)
        sz = pg.sample(gz_, x, z)
        h = h + sx * (cx - x) + sz * (cz - z)
    k = j * g.nx + i
    n = np.bincount(k, minlength=g.nx * g.nz)
    s = np.bincount(k, weights=h, minlength=g.nx * g.nz)
    fixed = n > 0
    val = np.zeros(g.nx * g.nz)
    val[fixed] = s[fixed] / n[fixed]
    return fixed.reshape(g.nz, g.nx), val.reshape(g.nz, g.nx)


def relax(z, fixed, val, iters, tau=TAU, w=0.55):
    """Damped Jacobi sweeps of the tension spline (13-point biharmonic + 5-point Laplacian)."""
    z = z.astype(np.float32)
    z[fixed] = val[fixed]
    fv = val[fixed].astype(np.float32)
    den = 20.0 * (1 - tau) + 4.0 * tau
    for _ in range(iters):
        p = np.pad(z, 2, mode='edge')
        c = p[2:-2, 2:-2]
        sn = p[1:-3, 2:-2] + p[3:-1, 2:-2] + p[2:-2, 1:-3] + p[2:-2, 3:-1]
        sd = p[1:-3, 1:-3] + p[1:-3, 3:-1] + p[3:-1, 1:-3] + p[3:-1, 3:-1]
        sf = p[:-4, 2:-2] + p[4:, 2:-2] + p[2:-2, :-4] + p[2:-2, 4:]
        new = ((1 - tau) * (8 * sn - 2 * sd - sf) + tau * sn) / den
        z = c + w * (new - c)
        z[fixed] = fv
    return z


def residual(z, fixed, tau=TAU):
    p = np.pad(z, 2, mode='edge')
    c = p[2:-2, 2:-2]
    sn = p[1:-3, 2:-2] + p[3:-1, 2:-2] + p[2:-2, 1:-3] + p[2:-2, 3:-1]
    sd = p[1:-3, 1:-3] + p[1:-3, 3:-1] + p[3:-1, 1:-3] + p[3:-1, 3:-1]
    sf = p[:-4, 2:-2] + p[4:, 2:-2] + p[2:-2, :-4] + p[2:-2, 4:]
    den = 20.0 * (1 - tau) + 4.0 * tau
    new = ((1 - tau) * (8 * sn - 2 * sd - sf) + tau * sn) / den
    r = np.abs(new - c)
    r[fixed] = 0
    return float(r.max()), (float(np.percentile(r[~fixed], 99)) if (~fixed).any() else 0.0)


def solve(out_grid, x, z, h, fine=FINE, extra=None, iters=None, quiet=False, more=1.0):
    """Coarse-to-fine spline through the points; returns the grid at step `fine` covering out_grid.

    extra: (fixed, val) on the finest grid, weak-data cells (the fill model) added as constraints."""
    ext_x = (out_grid.nx - 1) * out_grid.step
    ext_z = (out_grid.nz - 1) * out_grid.step
    steps = [fine * 2 ** k for k in range(8, -1, -1)]  # 1280 .. 5
    prev = None
    for lv, s in enumerate(steps):
        g = Grid(out_grid.x0, out_grid.z0, s, int(math.ceil(ext_x / s)) + 1, int(math.ceil(ext_z / s)) + 1)
        fixed, val = constraints(g, x, z, h, prev)
        if extra is not None:
            ef, ev = extra
            # extra lives on the finest grid: take its cells' mean per coarse cell
            jj, ii = np.nonzero(ef)
            ef2, ev2 = constraints(g, out_grid.x0 + ii * fine, out_grid.z0 + jj * fine, ev[jj, ii])
            add = ef2 & ~fixed
            fixed = fixed | add
            val = np.where(add, ev2, val)
        if prev is None:
            z0 = np.full((g.nz, g.nx), float(np.median(h)), np.float32)
        else:
            X, Z = g.coords()
            XX, ZZ = np.meshgrid(X, Z)
            z0 = prev[0].sample(prev[1], XX, ZZ, order=3).astype(np.float32)
        n = iters[lv] if iters else int(more * (400 if s >= 40 else (250 if s >= 10 else 200)))
        zz = relax(z0, fixed, val, n)
        if not quiet:
            rm, r99 = residual(zz, fixed)
            log(f'  level {s:6.0f} m: {g.nx} x {g.nz}, {int(fixed.sum())} fixed cells, {n} sweeps, '
                f'residual max {rm:.3f} p99 {r99:.4f} m')
        prev = (g, zz)
    return prev


def down2(a):
    """2 x 2 mean of a grid whose points sit at half the target spacing (point-centred): weights
    1/4 at the centre, 1/8 on the edges, 1/16 at the corners (the cell's own footprint)."""
    p = np.pad(a, 1, mode='edge')
    k = (p[:-2, :-2] + p[:-2, 2:] + p[2:, :-2] + p[2:, 2:]) / 16 + \
        (p[1:-1, :-2] + p[1:-1, 2:] + p[:-2, 1:-1] + p[2:, 1:-1]) / 8 + p[1:-1, 1:-1] / 4
    return k[::2, ::2]


def main():
    args = sys.argv[1:]
    if len(args) < 3 or '--like' not in args or '--new' not in args:
        print(__doc__)
        sys.exit(1)
    out = args[0]

    def opt(name):
        return args[args.index(name) + 1] if name in args else None

    like = json.load(open(opt('--like')))
    G = Grid(like['x0'], like['z0'], like['step'], like['nx'], like['nz'])
    pad = G.step / 2  # data beyond the grid's own cells cannot constrain it
    box = (G.x0 - pad, G.z0 - pad, G.x0 + (G.nx - 1) * G.step + pad, G.z0 + (G.nz - 1) * G.step + pad)
    nc, ns = load_set(opt('--new'), box)
    report = {}

    # Where the newer set holds: its data cells closed by a disc of NEW_REACH (dilated, then eroded
    # back), so that its holes (the river, a park) count as covered but its outer edge (the city
    # boundary, along ridges in the north-west) stays where its data ends and the older set
    # carries on from there without a gap.
    i, j, ok = G.cell(np.concatenate([nc['x'], ns['x']]), np.concatenate([nc['z'], ns['z']]))
    m = np.zeros((G.nz, G.nx), bool)
    m[j[ok], i[ok]] = True
    dil = ndimage.distance_transform_edt(~m) * G.step <= NEW_REACH
    new_has = ndimage.distance_transform_edt(dil) * G.step > NEW_REACH - 2 * G.step
    cx, cz, chh = [nc['x']], [nc['z']], [nc['h']]
    spx, spz, sph = [ns['x']], [ns['z']], [ns['h']]
    if opt('--old'):
        oc, os_ = load_set(opt('--old'), box)
        i, j, ok = G.cell(oc['x'], oc['z'])
        keep_c = ~ok | ~new_has[np.clip(j, 0, G.nz - 1), np.clip(i, 0, G.nx - 1)]
        i, j, ok = G.cell(os_['x'], os_['z'])
        inside_s = ok & new_has[np.clip(j, 0, G.nz - 1), np.clip(i, 0, G.nx - 1)]
        log(f'old set: {keep_c.sum()} contour vertices and {(~inside_s).sum()} spot heights used (outside the new set\'s reach)')
        cx.append(oc['x'][keep_c]); cz.append(oc['z'][keep_c]); chh.append(oc['h'][keep_c])
        spx.append(os_['x'][~inside_s]); spz.append(os_['z'][~inside_s]); sph.append(os_['h'][~inside_s])
        old_in = dict(cx=oc['x'][~keep_c], cz=oc['z'][~keep_c], ch=oc['h'][~keep_c],
                      sx=os_['x'][inside_s], sz=os_['z'][inside_s], sh=os_['h'][inside_s])
    else:
        old_in = None
    cx, cz, chh = np.concatenate(cx), np.concatenate(cz), np.concatenate(chh)
    spx, spz, sph = np.concatenate(spx), np.concatenate(spz), np.concatenate(sph)

    # Spot heights against the contours: near a contour (within 60 m) a ground spot lies within
    # one contour interval (5 m) of a contours-only surface; one further off than that plus
    # SPOT_TOL is on a bridge, an embankment road or a wall top and is left out.
    log('contours-only surface (spot height check)')
    gC, zC = solve(G, cx, cz, chh, fine=10.0, iters=[300] * 4 + [200] * 4 + [150], quiet=True)
    sC = gC.sample(zC, spx, spz)
    # The distance from each spot to the nearest contour vertex: far from any contour (flats) the
    # contours-only surface knows nothing and the check is off.
    i, j, ok = gC.cell(cx, cz)
    m = np.zeros((gC.nz, gC.nx), bool)
    m[j[ok], i[ok]] = True
    dC = ndimage.distance_transform_edt(~m) * gC.step
    sd = gC.sample(dC, spx, spz, order=0)
    res = sph - sC
    bad = (np.abs(res) > 5.0 + SPOT_TOL) & (sd < 60)
    log(f'spot heights: {len(sph)} in all, {int(bad.sum())} left out (more than {5 + SPOT_TOL:.0f} m off the contours '
        f'within 60 m); residual near contours median {np.median(res[sd < 60]):+.2f} m, '
        f'p95 |r| {np.percentile(np.abs(res[sd < 60]), 95):.2f} m')
    report['spots_dropped'] = int(bad.sum())
    report['spots_used'] = int((~bad).sum())
    report['contour_vertices'] = int(len(cx))
    keep = ~bad
    px = np.concatenate([cx, spx[keep]])
    pz = np.concatenate([cz, spz[keep]])
    ph = np.concatenate([chh, sph[keep]])

    # The fill model where no data reaches.
    extra = None
    fineG = Grid(G.x0, G.z0, FINE, (G.nx - 1) * int(G.step / FINE) + 1, (G.nz - 1) * int(G.step / FINE) + 1)
    # 'Data' for the fill's distance: contour vertices, and spot heights inside the newer set's
    # coverage. Outside it (beyond the city line) the older set's contours stop at some height on a
    # few hills, leaving a spot or two on top: a spline dome over those is worse than the fill.
    i, j, ok = G.cell(px, pz)
    sj, si = np.clip(j, 0, G.nz - 1), np.clip(i, 0, G.nx - 1)
    is_spot = np.arange(len(px)) >= len(cx)
    ok &= ~is_spot | new_has[sj, si]
    has = np.zeros((G.nz, G.nx), bool)
    has[j[ok], i[ok]] = True
    dist = ndimage.distance_transform_edt(~has) * G.step
    lone = is_spot & ~ok & (dist[sj, si] > FILL_NEAR)  # left to the fill (it would fight it)
    log(f'{int(lone.sum())} spot heights beyond the newer set and away from contours left to the fill model')
    px, pz, ph = px[~lone], pz[~lone], ph[~lone]
    fill = None
    if opt('--fill'):
        fm = json.load(open(opt('--fill') + '.json'))
        fa = np.fromfile(opt('--fill') + '.f32', dtype='<f4').reshape(fm['nz'], fm['nx']).astype(np.float64)
        fg = Grid(fm['x0'], fm['z0'], fm['step'], fm['nx'], fm['nz'])
        X, Z = G.coords()
        XX, ZZ = np.meshgrid(X, Z)
        fill = fg.sample(fa, XX, ZZ)
        off = float(np.median(sph[keep] - fg.sample(fa, spx[keep], spz[keep])))
        log(f'fill model: median (spot - fill) {off:+.2f} m, applied where no data reaches')
        report['fill_offset'] = off
        fill = fill + off
        # Weak data: fill cells further than FILL_FAR from data, on the finest grid.
        far = dist > FILL_FAR
        fx = np.zeros((fineG.nz, fineG.nx), bool)
        fv = np.zeros((fineG.nz, fineG.nx))
        r = int(G.step / FINE)
        fx[::r, ::r] = far
        fv[::r, ::r] = fill
        extra = (fx, fv)

    log(f'spline through {len(px)} points (fine {FINE} m)')
    gF, zF = solve(G, px, pz, ph, fine=FINE, extra=extra, more=float(opt('--sweeps') or SWEEPS))
    z = down2(zF.astype(np.float64)) if FINE * 2 == G.step else gF.sample(zF, *np.meshgrid(*G.coords()))
    z = z[: G.nz, : G.nx]
    if fill is not None:
        a = np.clip((dist - FILL_NEAR) / (FILL_FAR - FILL_NEAR), 0, 1)
        a = a * a * (3 - 2 * a)
        z = z * (1 - a) + fill * a
        report['cells_fill'] = float(np.mean(a > 0.5))

    # Checks: how well the surface keeps its data (at 10 m, the data's own cell).
    zc = G.sample(z, cx, cz)
    rc = zc - chh
    report['contour_fit'] = dict(median=float(np.median(rc)), p95_abs=float(np.percentile(np.abs(rc), 95)))
    zs = G.sample(z, spx[keep], spz[keep])
    rs = zs - sph[keep]
    report['spot_fit'] = dict(median=float(np.median(rs)), p95_abs=float(np.percentile(np.abs(rs), 95)))
    log(f'fit: contours median {np.median(rc):+.2f} p95|r| {np.percentile(np.abs(rc), 95):.2f} m; '
        f'spots median {np.median(rs):+.2f} p95|r| {np.percentile(np.abs(rs), 95):.2f} m')
    if old_in is not None and len(old_in['sx']):
        do = G.sample(z, old_in['sx'], old_in['sz']) - old_in['sh']
        dc = G.sample(z, old_in['cx'], old_in['cz']) - old_in['ch']
        report['old_vs_new'] = dict(
            spots=dict(n=int(len(do)), median=float(np.median(do)), p95_abs=float(np.percentile(np.abs(do), 95))),
            contours=dict(n=int(len(dc)), median=float(np.median(dc)), p95_abs=float(np.percentile(np.abs(dc), 95))))
        log(f'old set inside the new one: spots n={len(do)} median {np.median(do):+.2f} p95|d| {np.percentile(np.abs(do), 95):.2f} m; '
            f'contours n={len(dc)} median {np.median(dc):+.2f} p95|d| {np.percentile(np.abs(dc), 95):.2f} m')

    z.astype('<f4').tofile(out + '.f32')
    meta = dict(
        x0=G.x0, z0=G.z0, step=G.step, nx=G.nx, nz=G.nz,
        layout='float32 little-endian, row-major, row index = z (z0 + j*step, z increases southward), column index = x '
               '(x0 + i*step, x increases eastward); value = ground elevation in metres above mean sea level (Korean '
               'vertical datum, 인천만 평균해수면), bare earth from contours',
        origin=dict(lat0=LAT0, lon0=LON0),
        projection='x=(lon-lon0)*111320*cos(lat0), z=-(lat-lat0)*110574',
        source='국토지리정보원 1:5,000 수치지형도 (National Geographic Information Institute, Korea, 1:5,000 digital '
               'topographic map): contour lines N3L_F001 and spot heights N3P_F002, ' +
               ('newer edition (R21*) where it reaches, older edition (2015001) filling the gaps' if opt('--old') else
                'one edition') + (', GEDTM30 v1.2 (CC BY 4.0) shifted and blended in where neither reaches' if fill is not None else ''),
        license='국토지리정보원 수치지형도: user-supplied files (2026-12-17); terms shown at download not seen, generally '
                '공공누리 (to be confirmed). GEDTM30 fill: CC BY 4.0',
        processing=[
            'EPSG:5174 -> WGS 84 with PROJ (Korean 1985 to WGS 84 (1)), then the local frame',
            f'contours densified to {DENS} m (straight joins over {LONG} m not filled); spot heights more than '
            f'{5 + SPOT_TOL:.0f} m off a contours-only surface within 60 m of a contour left out',
            f'tension spline (tension {TAU}) solved coarse to fine down to {FINE} m, then averaged to {G.step} m',
            f'fill model blended in {FILL_NEAR}-{FILL_FAR} m from the nearest data' if fill is not None else 'no fill',
        ],
        stats=dict(min=float(z.min()), max=float(z.max()), mean=float(z.mean())),
        report=report,
    )
    json.dump(meta, open(out + '.json', 'w'), ensure_ascii=False, indent=1)
    log(f'{out}.f32: {G.nx} x {G.nz} at {G.step} m, {z.min():.1f}..{z.max():.1f} m')


if __name__ == '__main__':
    main()
