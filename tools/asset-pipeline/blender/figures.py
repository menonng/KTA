"""Two bronze figures of our own design for 광화문광장 (web/src/render/placefigures.ts), at the place and size
of the square's statues: a king with an open book on his knees, an admiral with both hands on his sword.
They are not copies of the statues that stand there (their sculptors hold the rights).

Smoothly joined solids -> surface nets -> Blender's collapse decimation -> data/figures.bin:
per figure u32 vertices, u32 indices, then i16 x y z (1/4000 m... `SC`) and u16 indices.
    python3 figures.py <out.bin> [preview.png]"""
import sys
import bpy
import numpy as np

SC = 4000
STEP = 0.05
FACES = 10000


def grid(lo, hi):
    ax = [np.arange(lo[i], hi[i], STEP, dtype=np.float32) for i in range(3)]
    return ax, np.stack(np.meshgrid(*ax, indexing='ij'), -1)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def ell(P, c, r):
    q = (P - np.float32(c)) / np.float32(r)
    a = np.linalg.norm(q, axis=-1)
    b = np.linalg.norm(q / np.float32(r), axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-4)


def cap(P, a, b, ra, rb=None):
    a, b = np.float32(a), np.float32(b)
    rb = ra if rb is None else rb
    d = b - a
    h = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - h[..., None] * d, axis=-1) - (ra + (rb - ra) * h)


def box(P, c, half, r=0.04, tilt=0.0):
    q = P - np.float32(c)
    if tilt:
        s, k = np.sin(tilt), np.cos(tilt)
        q = np.stack([q[..., 0], q[..., 1] * k - q[..., 2] * s, q[..., 1] * s + q[..., 2] * k], -1)
    q = np.abs(q) - (np.float32(half) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def both(f):
    return np.minimum(f(1), f(-1))


def face(P, y, z, d):
    """Brow, nose, sockets, ears, moustache and beard about a head centred at (0, y, z)."""
    d = smin(d, cap(P, (0, y + .10, z + .40), (0, y - .10, z + .50), .045, .075), .06)
    d = smin(d, both(lambda s: cap(P, (s * .07, y + .16, z + .40), (s * .27, y + .15, z + .32), .045)), .05)
    d = np.maximum(d, -(both(lambda s: ell(P, (s * .16, y + .06, z + .47), (.085, .05, .07)))))
    d = smin(d, both(lambda s: ell(P, (s * .15, y + .05, z + .37), (.07, .035, .05))), .02)
    d = smin(d, both(lambda s: ell(P, (s * .41, y + .0, z), (.05, .14, .09))), .03)
    d = smin(d, both(lambda s: cap(P, (s * .03, y - .19, z + .45), (s * .22, y - .27, z + .34), .04, .025)), .03)
    return smin(d, ell(P, (0, y - .52, z + .33), (.16, .33, .12)), .08)


def king(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    seat = np.minimum(box(P, (0, .2, .25), (2.05, .2, 2.1)), box(P, (0, .95, -.35), (1.62, .6, 1.2)))
    seat = np.minimum(seat, box(P, (0, 1.6, -.35), (1.72, .09, 1.3)))
    seat = np.minimum(seat, box(P, (0, 2.9, -1.5), (1.5, 1.45, .12)))
    seat = np.minimum(seat, both(lambda s: cap(P, (s * 1.55, .4, -1.5), (s * 1.55, 4.55, -1.5), .13)))
    seat = np.minimum(seat, both(lambda s: ell(P, (s * 1.55, 4.72, -1.5), (.2, .22, .2))))
    seat = np.minimum(seat, both(lambda s: cap(P, (s * 1.6, 2.5, -1.5), (s * 1.6, 2.5, .75), .12)))
    seat = np.minimum(seat, both(lambda s: cap(P, (s * 1.6, .4, .75), (s * 1.6, 2.5, .75), .1)))
    seat = np.minimum(seat, cap(P, (-1.55, 4.35, -1.5), (1.55, 4.35, -1.5), .14))
    # the robe over knees and shins, folds running down
    r = both(lambda s: cap(P, (s * .42, 2.2, -.5), (s * .66, 2.2, .95), .60, .56))
    r = smin(r, both(lambda s: cap(P, (s * .66, 2.1, .95), (s * .78, .75, 1.25), .54, .66)), .25)
    r = smin(r, box(P, (0, 1.35, 1.0), (.75, .85, .3), .25), .35)
    r = np.maximum(r, .4 - y)
    fold = np.clip((2.35 - y) / .8, 0, 1) * np.clip(z - .3, 0, 1)
    r = r - .05 * fold * np.sin(x * 11 + .8 * np.sin(y * 2.2)) - .025 * fold * np.sin(x * 23 + y * 1.5)
    t = ell(P, (0, 3.35, -.5), (.98, 1.3, .74))
    t = smin(t, cap(P, (-.78, 4.2, -.5), (.78, 4.2, -.5), .4), .35)
    t = t - .03 * np.exp(-((y - 3.05 + .12 * np.cos(x * 1.6)) / .09) ** 2)
    t = smin(t, r, .22)
    a = both(lambda s: cap(P, (s * 1.0, 4.12, -.5), (s * 1.38, 3.2, -.05), .38, .47))
    a = smin(a, both(lambda s: cap(P, (s * 1.36, 3.15, -.05), (s * .66, 2.98, .92), .44, .36)), .2)
    a = smin(a, both(lambda s: ell(P, (s * 1.02, 2.62, .52), (.42, .62, .38))), .25)
    a = a - .03 * np.sin((x + y) * 9 + z * 5) * np.clip((4.0 - y) / .8, 0, 1)
    t = smin(t, a, .1)
    t = smin(t, both(lambda s: ell(P, (s * .46, 3.03, 1.2), (.15, .12, .22))), .04)
    t = np.minimum(t, both(lambda s: ell(P, (s * .62, .5, 1.95), (.26, .17, .42))))
    book = np.minimum(box(P, (.31, 3.0, 1.32), (.31, .045, .42), .02, .45), box(P, (-.31, 3.0, 1.32), (.31, .045, .42), .02, .45))
    t = np.minimum(t, book)
    h = smin(ell(P, (0, 5.18, -.38), (.39, .50, .43)), cap(P, (0, 4.4, -.5), (0, 4.8, -.42), .25), .12)
    h = smin(h, ell(P, (0, 4.45, -.42), (.42, .12, .40)), .06)
    h = face(P, 5.18, -.38, h)
    cp = np.maximum(ell(P, (0, 5.5, -.42), (.45, .40, .48)), 5.42 - y)
    cp = smin(cp, ell(P, (0, 5.88, -.62), (.34, .30, .27)), .06)
    cp = np.minimum(cp, both(lambda s: ell(P, (s * .2, 6.02, -.93), (.13, .28, .035))))
    return np.minimum(np.minimum(smin(t, h, .05), cp), seat)


def admiral(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    d = box(P, (0, .12, 0), (1.15, .12, 1.0))
    leg = both(lambda s: cap(P, (s * .52, .45, .05), (s * .36, 2.5, -.05), .24, .40))
    leg = smin(leg, both(lambda s: ell(P, (s * .56, .36, .28), (.22, .2, .46))), .1)
    leg = leg - .02 * np.exp(-((y - 1.45) / .06) ** 2)
    # the armoured coat to the knee: plates in rows
    co = np.sqrt((x / 1.0) ** 2 + ((z + .05) / .78) ** 2) - (.62 + .17 * np.clip((3.3 - y) / 1.7, 0, 1.2))
    co = np.maximum(np.maximum(co * .8, 1.55 - y), y - 3.45)
    ang = np.arctan2(x, z + .05)
    row = np.floor(y / .16)
    plate = np.abs(np.sin(ang * 13 + row * np.pi / 2)) ** .5 * (y / .16 - row)
    split = np.exp(-((x) / .05) ** 2) * (z > 0) * (y < 3.0)
    co = co - .035 * (1 - plate) + .05 * split
    to = ell(P, (0, 4.0, -.08), (.78, .95, .58))
    to = smin(to, cap(P, (-.62, 4.55, -.1), (.62, 4.55, -.1), .34), .25)
    to = to - .022 * (1 - plate) * (y < 4.6)
    b = smin(co, to, .12)
    b = np.minimum(b, np.maximum(np.sqrt((x / 1.0) ** 2 + ((z + .06) / .8) ** 2) * .85 - .60, np.abs(y - 3.38) - .11))
    b = smin(b, leg, .05)
    arm = both(lambda s: cap(P, (s * .86, 4.55, -.1), (s * 1.16, 3.72, .12), .30, .24))
    arm = smin(arm, both(lambda s: cap(P, (s * 1.16, 3.72, .12), (s * .12, 3.42, .98), .23, .16)), .08)
    pad = both(lambda s: ell(P, (s * .92, 4.6, -.1), (.42, .32, .42)))
    b = np.minimum(smin(b, arm, .06), pad - .02 * np.sin(y * 34))
    b = smin(b, ell(P, (0, 3.40, 1.02), (.21, .17, .17)), .05)
    # the long sword, point down before him, and the cloak behind
    sw = np.minimum(cap(P, (0, 3.1, 1.03), (0, .3, 1.12), .085, .065), cap(P, (0, 3.1, 1.03), (0, 4.02, 1.0), .075))
    sw = np.minimum(sw, ell(P, (0, 3.12, 1.03), (.24, .05, .2)))
    w = 1.0 + .35 * np.clip((4.6 - y) / 3.6, 0, 1)
    zz = -.62 - .35 * np.clip((4.6 - y) / 3.6, 0, 1) + .22 * (x / w) ** 2 + .07 * np.sin(x * 8 + .5 * np.sin(y * 1.7)) * np.clip((4.6 - y) / 1.5, 0, 1)
    ck = np.maximum(np.maximum(np.abs(z - zz) * .8 - .06, np.abs(x) - w), np.maximum(y - 4.75, .5 - y))
    b = smin(b, ck, .08)
    h = smin(ell(P, (0, 5.36, 0), (.34, .43, .38)), cap(P, (0, 4.7, -.08), (0, 5.1, -.03), .22), .1)
    h = face(P, 5.36, -.05, h)
    he = np.maximum(ell(P, (0, 5.52, -.02), (.41, .50, .45)), 5.5 - y)
    he = np.minimum(he, np.maximum(ell(P, (0, 5.52, .04), (.53, .06, .60)), 5.46 - y))
    he = smin(he, cap(P, (0, 5.95, -.02), (0, 6.42, -.02), .05, .03), .05)
    he = np.minimum(he, ell(P, (0, 6.3, -.02), (.11, .12, .11)))
    flap = np.maximum(np.abs(np.sqrt(x ** 2 + (z + .05) ** 2) - .45) - .04, np.maximum(np.abs(y - 5.12) - .4, z - .12))
    he = np.minimum(he, flap)
    return np.minimum(np.minimum(np.minimum(smin(b, h, .05), he), sw), d)


def nets(D, ax):
    """Surface nets: one vertex in each cell the surface runs through."""
    s = D < 0
    c = [s[i:s.shape[0] - 1 + i, j:s.shape[1] - 1 + j, k:s.shape[2] - 1 + k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    n = sum(q.astype(np.int8) for q in c)
    cell = (n > 0) & (n < 8)
    idx = -np.ones(cell.shape, np.int32)
    I = np.argwhere(cell)
    idx[cell] = np.arange(len(I))
    acc, cnt = np.zeros((len(I), 3)), np.zeros(len(I))
    for a in range(3):
        o = [q for q in range(3) if q != a]
        for u in (0, 1):
            for v in (0, 1):
                p = I.copy(); p[:, o[0]] += u; p[:, o[1]] += v
                q = p.copy(); q[:, a] += 1
                d0, d1 = D[tuple(p.T)], D[tuple(q.T)]
                m = (d0 < 0) != (d1 < 0)
                f = p.astype(float)
                f[:, a] += np.where(m, d0 / np.where(m, d0 - d1, 1), 0)
                acc[m] += f[m]; cnt[m] += 1
    V = acc / cnt[:, None] * STEP + np.array([a[0] for a in ax])
    F = []
    for a in range(3):
        b, c_ = (a + 1) % 3, (a + 2) % 3
        q = [slice(1, -1)] * 3
        q[a] = slice(0, -1)
        r = list(q); r[a] = slice(1, None)
        s0, s1 = s[tuple(q)], s[tuple(r)]
        for m, flip in ((s0 & ~s1, False), (~s0 & s1, True)):
            p = np.argwhere(m) + np.array([0 if i == a else 1 for i in range(3)])
            def at(db, dc):
                t = p.copy(); t[:, b] -= db; t[:, c_] -= dc
                return idx[tuple(t.T)]
            Q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1)
            F.append(Q[:, ::-1] if flip else Q)
    return V, np.concatenate(F)


def small(V, F, name):
    me = bpy.data.meshes.new(name)
    me.from_pydata(V.tolist(), [], F.tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new('d', 'DECIMATE')
    m.ratio = FACES / (2 * len(F))
    m.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([q.co[:] for q in ev.vertices])
    f = np.array([p.vertices[:] for p in ev.polygons])
    print(name, len(V), '->', len(v), 'vertices', len(f), 'faces', v.min(0).round(2), v.max(0).round(2))
    return v, f


def preview(parts, path):
    """Shaded front and side views, drawn by a plain z-buffer."""
    H, S = 620, 95
    img = np.zeros((H, 4 * 420), np.uint8) + 40
    L = np.array([.5, .7, .55]); L /= np.linalg.norm(L)
    col = 0
    for v, f in parts:
        for yaw in (.35, 1.75):
            k, s = np.cos(yaw), np.sin(yaw)
            w = np.stack([v[:, 0] * k - v[:, 2] * s, v[:, 1], v[:, 0] * s + v[:, 2] * k], 1)
            T = w[f]
            n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
            zb = np.full((H, 420), -1e9)
            for t, q in zip(T, n):
                if q[2] <= 0: continue
                X, Y = 210 + t[:, 0] * S, H - 10 - t[:, 1] * S
                x0, x1, y0, y1 = int(max(0, X.min())), int(min(419, X.max() + 1)), int(max(0, Y.min())), int(min(H - 1, Y.max() + 1))
                den = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
                if x1 < x0 or y1 < y0 or abs(den) < 1e-9: continue
                gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1]
                a = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / den
                b = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / den
                zz = a * t[0, 2] + b * t[1, 2] + (1 - a - b) * t[2, 2]
                m = (a >= -.01) & (b >= -.01) & (a + b <= 1.01) & (zz > zb[y0:y1 + 1, x0:x1 + 1])
                zb[y0:y1 + 1, x0:x1 + 1][m] = zz[m]
                img[y0:y1 + 1, col + x0:col + x1 + 1][m] = int(50 + 190 * max(0, q @ L))
            col += 420
    from PIL import Image
    Image.fromarray(img).save(path)


bpy.ops.wm.read_factory_settings(use_empty=True)
out, parts = b'', []
for name, f, lo, hi in (('king', king, (-2.3, -.15, -2), (2.3, 6.55, 2.6)), ('admiral', admiral, (-1.7, -.15, -1.5), (1.7, 6.7, 1.6))):
    ax, P = grid(lo, hi)
    D = f(P)
    D[P[..., 1] < 0] = 1  # (cut level at the foot)
    v, t = small(*nets(D, ax), name)
    parts.append((v, t))
    out += np.array([len(v), t.size], '<u4').tobytes() + np.round(v * SC).astype('<i2').tobytes() + t.astype('<u2').tobytes()
open(sys.argv[1], 'wb').write(out)
print(len(out), 'bytes')
if len(sys.argv) > 2:
    preview(parts, sys.argv[2])
