"""Lays the land level across the roads that go down into it.

The land (data/<region>.terrain.bin) is a grid of 20 m, and a contour map knows nothing of the notch a
road is cut into a hillside through: at the mouth of a tunnel under a mountain the field falls straight
across the carriageway, by 1 m in 2 at worst, and the game draws the road, its walls and the roof with
that lean (render/terrain.ts). Here the grid points beside those roads are moved, as little as it takes,
until the interpolated land is as high at both edges of the road as in its middle. What stands beside
the road follows the land as ever; no street gets steeper by it (checked on 2026-12-29: 29.7 km steeper
than 30 % before, 29.8 after).

Solved for all roads at once: least squares over the changes of the points, with weights on how far a
point moves (KEEP) and on how unevenly its neighbours do (SMOOTH), by conjugate gradients; a few rounds,
since deep down the screen bends by a smoothed field of its own (Tu) that follows from the land. Deep in
a mountain Tu alone counts: what lean it leaves there (0.28 at worst, 남산 and 용마산) is taken out the same
way by moving points of Tu, kept in the file as a block 'DEEP' (count, then uint32 point and int16
difference in `unit` m each), which the game and the core add to the Tu they work out. Points over the
river ('RIVR', tools/world/river_banks.py) are left alone.

Usage (after river_banks.py; not on its own output):
  cargo run --release -p kta-core --example sunkroads -- web/public/data/tiles seoul > sunk.json
  python3 -I tools/world/road_level.py <terrain.bin> sunk.json <out.bin>
"""
import json
import struct
import sys

import numpy as np

SMOOTH, KEEP = 0.03, 0.02
ROUNDS = 6
REACH = 0.6  # m past the edge of the lanes
SLACK = 0.02  # a lean that stays (m per m)


def box(a, r, axis):
    a = np.moveaxis(a, axis, 0)
    p = np.concatenate([np.repeat(a[:1], r, 0), a, np.repeat(a[-1:], r, 0)])
    c = np.cumsum(np.concatenate([np.zeros_like(p[:1]), p]), 0)
    return np.moveaxis((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1), 0, axis)


def deep(t, river):
    """Tu of web/src/render/terrain.ts setTerrain."""
    tu, near = t.copy(), t.copy()
    for _ in range(3):
        tu = box(box(tu, 7, 1), 7, 0)
    for _ in range(2):
        near = box(box(near, 2, 1), 2, 0)
    tu = np.minimum(np.minimum(tu, near), t + 0.5)
    tu[river] = -t[river] * (8 / 6.5 - 1)
    return tu


def main(src, ways, dst):
    raw = open(src, 'rb').read()
    x0, z0, step = struct.unpack('<3f', raw[8:20])
    nx, nz = struct.unpack('<2I', raw[20:28])
    unit = struct.unpack('<f', raw[28:32])[0]
    q0 = np.frombuffer(raw, '<u2', nx * nz, 36).reshape(nz, nx)
    tail = raw[36 + nx * nz * 2:]
    river = np.zeros((nz, nx), bool)
    if tail[:4] == b'RIVR':
        river = np.unpackbits(np.frombuffer(tail, 'u1', (nx * nz + 7) // 8, 4), bitorder='little')[:nx * nz].reshape(nz, nx).astype(bool)
    t0 = q0 * float(unit)

    # a place on every road below the street, every 4 m: x, y, z, its left, how far its edge is
    at = []
    for half, pts in json.load(open(ways)):
        for a, b in zip(pts, pts[1:]):
            dx, dz = b[0] - a[0], b[2] - a[2]
            l = float(np.hypot(dx, dz))
            if l < 0.01:
                continue
            n = max(1, int(l / 4))
            for k in range(n):
                u = (k + 0.5) / n
                p = [a[i] + (b[i] - a[i]) * u for i in range(3)]
                if p[1] < 0:
                    at.append((*p, dz / l, -dx / l, half + REACH))
    X, Y, Z, NX, NZ, E = np.array(at).T

    def cell(x, z):
        gx, gz = np.clip((x - x0) / step, 0, nx - 1.001), np.clip((z - z0) / step, 0, nz - 1.001)
        i, j = gx.astype(int), gz.astype(int)
        u, v = gx - i, gz - j
        return np.stack([j * nx + i, j * nx + i + 1, (j + 1) * nx + i, (j + 1) * nx + i + 1]), np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v])

    mid, sides = cell(X, Z), [cell(X + NX * E * s, Z + NZ * E * s) for s in (1, -1)]

    def on(f, c):
        return (f.ravel()[c[0]] * c[1]).sum(0)

    def spread(rs):
        o = np.zeros(nx * nz)
        for c, r in zip(sides, rs):
            for k in range(4):
                o += np.bincount(c[0][k], c[1][k] * r, nx * nz) - np.bincount(mid[0][k], mid[1][k] * r, nx * nz)
        return o

    def rough(d):
        d = d.reshape(nz, nx)
        o = np.zeros_like(d)
        g = np.diff(d, axis=0)
        o[:-1] -= g
        o[1:] += g
        g = np.diff(d, axis=1)
        o[:, :-1] -= g
        o[:, 1:] += g
        return o.ravel()

    fixed = river.ravel()

    def step_of(d, w):
        d = np.where(fixed, 0, d)
        return np.where(fixed, 0, spread([w * (on(d, c) - on(d, mid)) for c in sides]) + SMOOTH * rough(d) + KEEP * d)

    def drawn(t, tu, c):
        a = on(t, c)
        d = a - on(tu, c)
        return a - d * np.clip((-2 - Y) / np.maximum(8, d), 0, 1)

    def leans(t, tu):
        """How much higher each edge is drawn than the middle, and how much of it is the land's own."""
        m = drawn(t, tu, mid)
        d = on(t, mid) - on(tu, mid)
        return [drawn(t, tu, c) - m for c in sides], np.where(d < 1, 1.0, 1 - np.clip((-2 - Y) / np.maximum(8, d), 0, 1))

    def report(tag, t, tu):
        r, _ = leans(t, tu)
        q = np.abs(r[0] - r[1]) / (2 * E)
        print(tag, *(f'>{v}: {(q > v).sum()}' for v in (0.03, 0.06, 0.1, 0.2, 0.3)), f'worst {q.max():.2f}')

    def level(r, w, w2):
        """The change of the field that takes the leans `r` out where it counts (`w`)."""
        b = np.where(fixed, 0, -spread([w2 * np.sign(q) * np.maximum(np.abs(q) - SLACK * E, 0) for q in r]))
        d, res, p = np.zeros_like(b), b.copy(), b.copy()
        rs = res @ res
        for _ in range(300):
            q = step_of(p, w)
            al = rs / (p @ q)
            d += al * p
            res -= al * q
            r2 = res @ res
            if r2 < 1e-6 * (b @ b):
                break
            p, rs = res + r2 / rs * p, r2
        return d.reshape(nz, nx)

    t = t0.copy()
    report('places leaning, before:', t, deep(t, river))
    for _ in range(ROUNDS):
        r, own = leans(t, deep(t, river))
        t = t + level(r, own * own, own * own / np.maximum(own, 0.3))
    report('land moved:', t, deep(t, river))
    out = np.where(np.abs(t - t0) < 1.5 * unit, q0, np.clip(np.round(t / unit), 0, 65535)).astype('<u2')
    # (the deep field from here on follows from what the file holds)
    t = out * float(unit)
    tu0 = deep(t, river)
    tu = tu0.copy()
    for _ in range(ROUNDS):
        r, own = leans(t, tu)
        w = (1 - own) ** 2
        tu = np.minimum(tu + level(r, w, w / np.maximum(1 - own, 0.3)), np.maximum(tu0, t + 0.5))
    diff = np.round((tu - tu0) / unit).astype(int)
    diff[np.abs(diff) < 2] = 0
    at = np.flatnonzero(diff)
    report('deep field moved:', t, tu0 + diff * float(unit))
    block = b'DEEP' + struct.pack('<I', len(at)) + b''.join(struct.pack('<Ih', k, v) for k, v in zip(at, diff.ravel()[at]))
    rivr = tail[:4 + (nx * nz + 7) // 8] if tail[:4] == b'RIVR' else b''
    open(dst, 'wb').write(raw[:36] + out.tobytes() + rivr + block)
    print((out != q0).sum(), 'of', nx * nz, f'points moved, {np.abs(t - t0).max():.1f} m at most; deep:', len(at), f'points, {np.abs(diff).max() * unit:.1f} m at most')


main(*sys.argv[1:4])
