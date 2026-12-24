"""The lie of the land for the 3D world: a height field over the map, above the Han's streets.

The game's physics stay on one flat plane (the 'local' frame); the screen bends the world up by
this field (web/src/render/terrain.ts). Reads a terrain model resampled to the map's frame

  <dem>.f32   float32 little-endian, row z, column x, metres above sea level
  <dem>.json  {"x0", "z0", "step", "nx", "nz", "source", "license"}: sample (i, j) at
              (x0 + i * step, z0 + j * step), x east, z south (metres from the map's origin)

and writes web/public/data/<region>.terrain.bin:

  0   'KTAT'
  4   u32 version (1)
  8   f32 x0, z0, step (the first sample's position, spacing in m)
  20  u32 nx, nz
  28  f32 unit (metres per count), base (the sea-level height taken as street level, m)
  36  u16[nz][nx] T / unit, row z, column x

T = max(DEM - base, 0). base is the height of the riverside streets above sea level (--base); they
stay at local y = 0 as they always were. T is 0 over the river zone (the water and the riverside
parks) and the land's own height right up to it; river_banks.py then lays the levee roads, the
bridges and the banks between the two. (Until 2026-12-23 T was faded to 0 over a band `FADE` m wide
round the zone, which pressed the bluffs and levees flat; --fade makes that field again.)
The shipped field is made from the 1:5,000 contour model (tools/world/contour_dem.py) with base
9.6 m: its median 40-260 m inland of the river zone is 15.0 m, 5.4 m over the base, as GEDTM30's
was (16.9 m over the earlier 11.5 m, chosen from 홍대입구역 11.8 m and 여의도역 10.9 m there;
GEDTM30 stands ~1.8 m higher on the flats: buildings left in it, another vertical datum).

--synthetic draws a few round hills instead (for tests without a terrain model).

Usage: python3 -I tools/world/terrain_geo.py <data dir> <region> (<dem prefix> | --synthetic) [--base 9.6] [--out <file>] [--fade]
(--out writes elsewhere than <data dir>/<region>.terrain.bin, e.g. to compare before switching.)

Write to a file elsewhere (--out <land.bin>), then
  kta-datatool --patch-railland <data dir>/tiles <region> <land.bin>
      (the source's spot heights stand on the metro's viaducts too, and leave a ridge along them:
      kta_core::raillevel::settle_land)
  river_banks.py lay ... <land.bin> ... <data dir>/<region>.terrain.bin
      (after it, not before: the viaducts' pass would cut the bridges' abutments; see its header)
"""
import json
import math
import struct
import sys

import numpy as np
from PIL import Image

STEP = 20.0  # shipped grid (m)
UNIT = 0.02  # m per count (up to 1310 m: 북한산 stands ~780 m over the streets)
FADE = 220.0  # --fade: T reaches its full value this far from the river zone (m)
# Grid extent: the map's tiles (seoul.tiles.json, 1 km tiles) and no more; the shader clamps.


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def chamfer(mask, cell):
    """Distance (m) from every cell to the nearest True cell (8-neighbour chamfer)."""
    INF = 1e9
    d = np.where(mask, 0.0, INF)
    a, b = cell, cell * math.sqrt(2)
    h, w = d.shape
    for j in range(h):
        if j > 0:
            up = d[j - 1]
            d[j] = np.minimum(d[j], up + a)
            d[j, 1:] = np.minimum(d[j, 1:], up[:-1] + b)
            d[j, :-1] = np.minimum(d[j, :-1], up[1:] + b)
        row = d[j]
        for i in range(1, w):
            if row[i - 1] + a < row[i]:
                row[i] = row[i - 1] + a
    for j in range(h - 1, -1, -1):
        if j < h - 1:
            dn = d[j + 1]
            d[j] = np.minimum(d[j], dn + a)
            d[j, 1:] = np.minimum(d[j, 1:], dn[:-1] + b)
            d[j, :-1] = np.minimum(d[j, :-1], dn[1:] + b)
        row = d[j]
        for i in range(w - 2, -1, -1):
            if row[i + 1] + a < row[i]:
                row[i] = row[i + 1] + a
    return d


def bilinear(a, x0, z0, step, X, Z):
    """Sample grid a (row z) at points X, Z (clamped at the edges)."""
    nz, nx = a.shape
    gx = np.clip((X - x0) / step, 0, nx - 1.000001)
    gz = np.clip((Z - z0) / step, 0, nz - 1.000001)
    i = np.floor(gx).astype(int)
    j = np.floor(gz).astype(int)
    fx, fz = gx - i, gz - j
    return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fz) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fz


def synthetic(X, Z):
    """Round hills where the real ones are (heights above the riverside streets, roughly)."""
    hills = [
        (1924, -1902, 260, 520),  # 안산
        (2834, -2930, 300, 600),  # 인왕산
        (2700, -300, 45, 260),  # 북아현동
        (90, 586, 45, 300),  # 와우산
        (5535, 675, 240, 650),  # 남산
    ]
    h = np.zeros_like(X)
    for x, z, a, r in hills:
        h += a * np.exp(-((X - x) ** 2 + (Z - z) ** 2) / (2 * (r / 2) ** 2))
    return h + 8.0 * smooth(1500, 6000, -Z)  # the land rises gently to the north


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    data, region, src = sys.argv[1], sys.argv[2], sys.argv[3]
    base_arg = float(sys.argv[sys.argv.index('--base') + 1]) if '--base' in sys.argv else (0.0 if src == '--synthetic' else 9.6)
    tiles = json.load(open(f'{data}/{region}.tiles.json'))
    T = tiles['tile']
    ix = [t['ix'] for t in tiles['tiles']]
    iz = [t['iz'] for t in tiles['tiles']]
    X0, Z0 = min(ix) * T, min(iz) * T
    nx = int(round((max(ix) + 1 - min(ix)) * T / STEP)) + 1
    nz = int(round((max(iz) + 1 - min(iz)) * T / STEP)) + 1
    X, Z = np.meshgrid(X0 + np.arange(nx) * STEP, Z0 + np.arange(nz) * STEP)

    if src == '--synthetic':
        dem = synthetic(X, Z)
        meta = {'source': 'synthetic test hills', 'license': '-'}
    else:
        meta = json.load(open(src + '.json'))
        a = np.fromfile(src + '.f32', dtype='<f4').reshape(meta['nz'], meta['nx']).astype(np.float64)
        a = np.where(np.isfinite(a), a, np.nanmedian(a))
        # Average over a STEP-wide square centred on each point first (no aliasing of 10 m detail),
        # then sample. With an even ratio the square's edge rows fall on points: half weight there.
        # (Until 2026-12-17 a plain 2 x 2 box was used, centred half a source step off: the shipped
        # field sat 5 m east and 5 m south of the model.)
        k = max(1, int(round(STEP / meta['step'])))
        if k > 1:
            w = np.ones(k + 1 if k % 2 == 0 else k)
            if k % 2 == 0:
                w[0] = w[-1] = 0.5
            w /= w.sum()
            r = len(w) // 2
            for axis in (0, 1):
                n = a.shape[axis]
                p = np.pad(a, [(r, r) if ax == axis else (0, 0) for ax in (0, 1)], mode='edge')
                a = sum(w[q] * np.take(p, np.arange(q, q + n), axis=axis) for q in range(len(w)))
        dem = bilinear(a, meta['x0'], meta['z0'], meta['step'], X, Z)

    # The river zone: the water side of the banks and the riverside parks (riversdf.png, R > 128
    # over the river, B = 255 in a park), on its own 4 m raster.
    rb = json.load(open(f'{data}/{region}.riverbank.json'))
    bx0, bz0, bx1, bz1 = rb['box']
    cell = rb['cell']
    img = np.asarray(Image.open(f'{data}/{region}.riversdf.png').convert('RGB')).astype(np.int32)
    zone_hi = (img[..., 0] > 128) | (img[..., 2] > 127)
    # Down to the shipped grid: a 20 m cell is in the zone if any of its 4 m cells is.
    river = np.zeros((nz, nx), bool)
    jj, ii = np.nonzero(zone_hi)
    gx = np.round((bx0 + (ii + 0.5) * cell - X0) / STEP).astype(int)
    gz = np.round((bz0 + (jj + 0.5) * cell - Z0) / STEP).astype(int)
    ok = (gx >= 0) & (gx < nx) & (gz >= 0) & (gz < nz)
    river[gz[ok], gx[ok]] = True
    dist = chamfer(river, STEP)

    # Street level (reported: the model's median along the riverside, just inland of the zone, sits
    # higher, ~17 m, as the embankment roads stand over the riverside streets behind them).
    ring = (dist > 40) & (dist < 260)
    print(f'riverside median {float(np.median(dem[ring])):.1f} m (base used: {base_arg} m)')
    base = base_arg
    t = np.maximum(dem - base, 0.0) * (smooth(0.0, FADE, dist) if '--fade' in sys.argv else dist > 0)
    # Where the river's raster does not reach (east and west of its box) the water is unknown:
    # the zone above only acts inside the box.
    q = np.clip(np.round(t / UNIT), 0, 65535).astype('<u2')

    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else f'{data}/{region}.terrain.bin'
    with open(out, 'wb') as f:
        f.write(b'KTAT')
        f.write(struct.pack('<I3f2I2f', 1, X0, Z0, STEP, nx, nz, UNIT, base))
        f.write(q.tobytes())
    print(f'{out}: {nx} x {nz} at {STEP} m, base {base:.1f} m, T max {t.max():.1f} m, mean {t.mean():.1f} m, '
          f'source {meta.get("source")}, {len(q.tobytes()) / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
