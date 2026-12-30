"""Bark of the street trees, a column a species, painted from noise (no photographs).

Eight columns of 256 x 1024 pixels, in the order of the leaf cards (render/streetkit.ts `cell`):
0 은행나무, 1 양버즘나무, 2 느티나무, 3 이팝나무, 4 벚나무, 5 소나무, 6 단풍나무, 7 회화나무 and others.
A column goes once round the trunk and repeats every 1.6 m up it (seamless both ways).

  python3 tools/asset-pipeline/bark.py web/public/textures     (numpy, pillow)
writes tree_bark.jpg and tree_bark_nrm.jpg (half size).
"""
import sys
import numpy as np
from PIL import Image

W, H = 256, 1024
V, U = np.meshgrid((np.arange(H) + 0.5) / H, (np.arange(W) + 0.5) / W, indexing='ij')


def noise(nu, nv, seed, du=0.0, dv=0.0):
    """Smooth value noise, nu x nv cells over the tile, 0..1."""
    g = np.random.default_rng(seed).random((nv, nu))
    x, y = (U + du) * nu, (V + dv) * nv
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    a, b = x - i, y - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    at = lambda p, q: g[q % nv, p % nu]
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b


def fbm(nu, nv, seed, n=4, du=0.0, dv=0.0):
    s = sum(noise(nu << k, nv << k, seed + k, du, dv) / 2 ** k for k in range(n))
    return s / sum(1 / 2 ** k for k in range(n))


def cells(nu, nv, seed, du=0.0, dv=0.0):
    """Plates: distance to the border between the two nearest seeds (0 on it), and the plate's own number."""
    r = np.random.default_rng(seed)
    px, py, pid = r.random((nv, nu)), r.random((nv, nu)), r.random((nv, nu))
    x, y = (U + du) * nu, (V + dv) * nv
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    d1 = np.full(U.shape, 9.0)
    d2 = np.full(U.shape, 9.0)
    who = np.zeros(U.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = (i + a) % nu, (j + b) % nv
            d = np.hypot(i + a + px[q, p] - x, j + b + py[q, p] - y)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            who = np.where(near, pid[q, p], who)
            d1 = np.where(near, d, d1)
    return d2 - d1, who


step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rgb = lambda *c: np.array(c, float)
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
flat = lambda c: np.broadcast_to(rgb(*c), U.shape + (3,)).copy()


def furrows(nu, nv, seed, wob):
    """Long ridges running up the trunk that part and meet again: 1 on a ridge, 0 in the furrow."""
    w = (fbm(3, 8, seed, 3) - 0.5) * wob + (fbm(14, 40, seed + 5, 3) - 0.5) * 0.09
    e, who = cells(nu, nv, seed + 9, du=w, dv=(fbm(12, 30, seed + 6, 3) - 0.5) * 0.08)
    # (some furrows are all but closed)
    e = e + 0.22 * step(0.45, 0.75, fbm(8, 22, seed + 7, 3))
    return e, who


def ginkgo():
    e, who = furrows(13, 6, 11, 0.16)
    f, g = fbm(16, 64, 13), noise(64, 200, 15)
    h = step(0.02, 0.3, e) * (0.75 + 0.25 * f)
    c = mix(flat((66, 60, 54)), flat((158, 150, 138)), h) * (0.78 + 0.26 * f + 0.14 * g)[..., None]
    return mix(c, flat((122, 128, 106)), step(0.62, 0.8, fbm(4, 10, 17)) * h * 0.35), h


def plane():
    # thin scales fall and leave the younger bark: cream, then olive, then grey-brown
    a, b = fbm(4, 12, 21, 5), fbm(6, 16, 31, 5)
    c, h = flat((202, 196, 172)), np.full(U.shape, 0.3)
    e, who = cells(9, 26, 24, du=(a - 0.5) * 0.2, dv=(b - 0.5) * 0.06)
    for lo, col, lift in ((0.44, (162, 158, 132), 0.45), (0.53, (124, 112, 90), 0.62), (0.61, (98, 88, 74), 0.8)):
        k = step(lo, lo + 0.012, 0.62 * b + 0.38 * who * 0.9 + 0.02)
        c, h = mix(c, flat(col), k), h * (1 - k) + lift * k
    g = noise(80, 240, 33)
    return c * (0.9 + 0.16 * g + 0.12 * (a - 0.5))[..., None], h * 0.6 + 0.06 * g


def zelkova():
    a, g = fbm(5, 14, 41, 5), noise(70, 220, 43)
    c = mix(flat((112, 104, 96)), flat((146, 138, 128)), a)
    len_ = step(0.72, 0.8, noise(18, 230, 45)) * step(0.35, 0.6, noise(9, 40, 46))
    c = mix(c, flat((170, 158, 140)), len_ * 0.7)
    k = step(0.6, 0.615, fbm(5, 13, 47, 5))
    c = mix(c, flat((168, 122, 86)), k * 0.4)
    return c * (0.88 + 0.2 * g)[..., None], 0.55 + 0.12 * a + 0.12 * len_ - 0.28 * k + 0.05 * g


def fringe():
    e, who = cells(12, 34, 51, du=(fbm(14, 40, 52) - 0.5) * 0.14, dv=(fbm(14, 40, 55) - 0.5) * 0.05)
    e = e + 0.2 * step(0.4, 0.7, fbm(8, 22, 57, 3))
    g, a = noise(60, 200, 53), fbm(6, 18, 54)
    h = step(0.01, 0.16, e) * (0.5 + 0.5 * who)
    return mix(flat((92, 82, 70)), flat((168, 156, 138)), h * 0.8 + 0.2 * a) * (0.86 + 0.24 * g)[..., None], h * 0.7


def cherry():
    a, g = fbm(4, 30, 61), noise(40, 256, 63)
    c = mix(flat((70, 52, 48)), flat((104, 82, 74)), a)
    k = step(0.7, 0.78, noise(8, 110, 65)) * step(0.4, 0.55, noise(5, 24, 66))
    c = mix(c, flat((152, 126, 104)), k * 0.85)
    peel = step(0.66, 0.68, fbm(5, 9, 67, 5))
    c = mix(c, flat((58, 52, 50)), peel * 0.7)
    return c * (0.85 + 0.24 * g)[..., None], 0.45 + 0.35 * k + 0.2 * peel * g + 0.06 * a


def pine():
    e, who = cells(8, 17, 71, du=(fbm(12, 34, 72) - 0.5) * 0.2, dv=(fbm(12, 34, 73) - 0.5) * 0.07)
    e = e + 0.16 * step(0.45, 0.75, fbm(7, 18, 78, 3))
    f, g = fbm(12, 40, 74), noise(60, 200, 75)
    flake = np.floor(fbm(9, 26, 76, 4) * 7) / 7
    h = step(0.03, 0.2, e) * (0.6 + 0.4 * flake)
    c = mix(flat((150, 98, 72)), flat((112, 90, 77)), step(0.3, 0.7, who * 0.6 + f * 0.4))
    c = mix(flat((58, 43, 36)), c, step(0.0, 0.2, e)) * (0.7 + 0.42 * flake + 0.16 * g)[..., None]
    return c, h


def maple():
    a, g = fbm(9, 6, 81, 5), noise(90, 120, 83)
    lines = step(0.62, 0.74, noise(38, 9, 85))
    c = mix(flat((128, 116, 100)), flat((156, 146, 128)), a)
    c = mix(c, flat((96, 86, 74)), lines * 0.5)
    return c * (0.9 + 0.16 * g)[..., None], 0.55 - 0.25 * lines + 0.1 * a


def pagoda():
    e, who = furrows(10, 8, 91, 0.22)
    f, g = fbm(12, 40, 93), noise(64, 200, 95)
    h = step(0.03, 0.34, e) * (0.7 + 0.3 * f)
    return mix(flat((48, 42, 37)), flat((124, 112, 98)), h) * (0.76 + 0.3 * f + 0.14 * g)[..., None], h


def main(out):
    cs, ns = [], []
    for fn in (ginkgo, plane, zelkova, fringe, cherry, pine, maple, pagoda):
        c, h = fn()
        cs.append(c)
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2
        dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.2
        l = np.sqrt(dx * dx + dy * dy + 1)
        ns.append(np.dstack([-dx / l, dy / l, 1 / l]) * 127.5 + 127.5)
        # (the furrows lie in their own shade)
        cs[-1] *= (0.72 + 0.28 * step(0.0, 0.5, h))[..., None]
    pic = lambda a: Image.fromarray(np.clip(np.hstack(a), 0, 255).astype(np.uint8))
    pic(cs).save(f'{out}/tree_bark.jpg', quality=86, optimize=True)
    pic(ns).resize((W * 4, H // 2), Image.BOX).save(f'{out}/tree_bark_nrm.jpg', quality=88, optimize=True)


main(sys.argv[1])
