# Alley props, step 2: paints the sheet of the things made here (ducts, pipes, steel doors, wall
# stains, patches, tiles, notices, ground litter). No photograph goes in: noise, shapes and lettering.
#
#   python3 paint.py <folder with the fontsource packages> <work folder>
#
# Writes sheet_a.png (colour + coverage), sheet_h.png (height, for the normals), sheet_r.png
# (g roughness, b metal) and sheet.json (name -> x y w h).
import glob, json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONTS, OUT = sys.argv[1], sys.argv[2]
N = 2048
A = np.zeros((N, N, 4), np.float32)
H = np.full((N, N), 0.5, np.float32)
R = np.zeros((N, N, 3), np.float32)
R[..., 0] = 1
R[..., 1] = 0.85
REG = {}
rng = np.random.default_rng(7)
rnd = random.Random(5)


def font(name, px):
    return ImageFont.truetype(sorted(glob.glob(f'{FONTS}/*/package/files/{name}-normal.woff'))[0], px)


HAND, DISP, BODY = 'nanum-pen-script-korean-400', 'do-hyeon-korean-400', 'nanum-gothic-korean-700'


def noise(w, h, beta=2.0, sx=1.0, sy=1.0):
    """Tileable fractal noise, 0..1 (mean 0.5). sx, sy stretch it."""
    fx = np.fft.fftfreq(w)[None, :] * w * sx
    fy = np.fft.fftfreq(h)[:, None] * h * sy
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    s = np.fft.fft2(rng.standard_normal((h, w))) / f ** (beta / 2 + 0.0)
    s[0, 0] = 0
    a = np.real(np.fft.ifft2(s))
    a = (a - a.mean()) / (a.std() + 1e-9)
    return np.clip(0.5 + a * 0.2, 0, 1).astype(np.float32)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return (x + 0.5) / w, (y + 0.5) / h


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def flat(w, h, c):
    return np.ones((h, w, 3), np.float32) * (rgb(c) if isinstance(c, str) else np.array(c, np.float32))


def mix(a, b, t):
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def blur(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def put(name, x, y, col, alpha=None, height=None, rough=0.85, metal=0.0):
    h, w = col.shape[:2]
    assert x + w <= N and y + h <= N, name
    A[y:y + h, x:x + w, :3] = np.clip(col, 0, 1)
    A[y:y + h, x:x + w, 3] = 1 if alpha is None else np.clip(alpha, 0, 1)
    if height is not None:
        H[y:y + h, x:x + w] = height
    R[y:y + h, x:x + w, 1] = rough
    R[y:y + h, x:x + w, 2] = metal
    REG[name] = [x, y, w, h]


def text(w, h, items, bg=(0, 0, 0, 0)):
    """items: (string, font, px, x centre, y centre, colour, angle)"""
    im = Image.new('RGBA', (w, h), bg)
    for s, f, px, cx, cy, c, ang in items:
        t = Image.new('RGBA', (w, h), (c[0], c[1], c[2], 0))
        ImageDraw.Draw(t).text((cx, cy), s, font=font(f, px), fill=(*c, 255), anchor='mm')
        if ang:
            t = t.rotate(ang, center=(cx, cy), resample=Image.BICUBIC)
        im.alpha_composite(t)
    return np.asarray(im, np.float32) / 255


def over(col, t):
    return mix(col, t[..., :3], t[..., 3])


# ------------------------------------------------------------- opaque: metals, pipes, doors
def duct(w, h):
    # spiral duct: a lock seam every 1/4 of the tile, dull zinc with grey and brown runs
    u, v = grid(w, h)
    p = (v * 4 + u * 1.0) % 1
    seam = np.exp(-((p - 0.5) / 0.045) ** 2)
    n, m = noise(w, h, 1.6), noise(w, h, 2.4, 3, 0.5)
    c = flat(w, h, 'b3b7b9') * (0.86 + 0.28 * n[..., None])
    c = mix(c, flat(w, h, '6f6a60'), step(0.62, 0.85, m) * 0.55)
    c *= (1 - 0.32 * np.exp(-((p - 0.62) / 0.05) ** 2))[..., None]
    c += 0.12 * seam[..., None]
    return dict(col=c, height=0.45 + 0.4 * seam, rough=0.34 + 0.35 * m, metal=0.75)


def zinc(w, h):
    n, m = noise(w, h, 1.4), noise(w, h, 2.4)
    c = flat(w, h, 'a4a8a8') * (0.8 + 0.4 * n[..., None])
    c = mix(c, flat(w, h, '7a5a40'), step(0.7, 0.9, m) * 0.6)
    return dict(col=c, height=0.5 + 0.05 * n, rough=0.45 + 0.3 * m, metal=0.6)


def pvc(w, h):
    u, v = grid(w, h)
    m = noise(w, h, 2.2, 3, 0.4)
    c = flat(w, h, 'c9c6bb') * (0.9 + 0.16 * noise(w, h, 1.2)[..., None])
    c = mix(c, flat(w, h, '6d675b'), step(0.52, 0.85, m) * 0.5)
    return dict(col=c, rough=0.55 + 0.25 * m)


def paintmetal(w, h):
    # neutral paint (tinted by the vertex colour), chipped to rust at a few places
    m, n = noise(w, h, 2.0), noise(w, h, 1.2)
    c = flat(w, h, 'd6d5d0') * (0.86 + 0.2 * n[..., None])
    rust = step(0.7, 0.78, m * 0.7 + n * 0.3)
    c = mix(c, flat(w, h, '6a3b22') * (0.7 + 0.6 * n[..., None]), rust)
    return dict(col=c, height=0.5 - 0.12 * rust, rough=0.5 + 0.4 * rust)


def door(w, h):
    # a steel back door: folded edge, two pressed panels, handle, second lock, kick marks, rust foot
    u, v = grid(w, h)
    x, y = u * 0.9, v * 2.1
    n, m, st = noise(w, h, 1.3), noise(w, h, 2.3), noise(w, h, 2.0, 4, 0.35)
    c = flat(w, h, 'd2d0c8') * (0.88 + 0.18 * n[..., None])
    hh = np.full((h, w), 0.5, np.float32)
    def panel(x0, y0, x1, y1):
        d = np.minimum(np.minimum(x - x0, x1 - x), np.minimum(y - y0, y1 - y))
        return step(0, 0.02, d) - step(0.028, 0.05, d) * 0.55
    p = panel(0.13, 0.18, 0.77, 0.95) + panel(0.13, 1.12, 0.77, 1.92)
    hh += 0.32 * p
    c *= (1 - 0.16 * np.clip(p, 0, 1) * step(0.0, 1, 1 - p))[..., None]
    edge = np.minimum(np.minimum(x, 0.9 - x), np.minimum(y, 2.1 - y))
    c *= (0.55 + 0.45 * step(0.0, 0.016, edge))[..., None]
    c = mix(c, flat(w, h, '6b6456'), step(0.55, 0.85, st) * 0.35)
    foot = step(1.72, 2.1, y) * step(0.42, 0.62, m)
    c = mix(c, flat(w, h, '5d3a25') * (0.6 + 0.7 * n[..., None]), foot * 0.85)
    c *= (1 - 0.35 * step(1.75, 2.1, y))[..., None]
    met = np.zeros((h, w), np.float32)
    # rose, lever and cylinder
    for cx, cy, r in ((0.80, 1.05, 0.03), (0.80, 0.86, 0.022)):
        d = np.hypot(x - cx, y - cy)
        k = 1 - step(r - 0.003, r, d)
        c = mix(c, flat(w, h, '9a9a96'), k)
        c *= (1 - 0.6 * np.exp(-(((d - r - 0.004) / 0.006) ** 2)))[..., None]
        met = np.maximum(met, k)
        hh = np.maximum(hh, 0.9 * k)
    lev = (np.abs(y - 1.05) < 0.011) & (x > 0.68) & (x < 0.80)
    c[lev] = rgb('b6b6b0')
    c[np.roll(lev, int(0.018 * h / 2.1), 0) & ~lev] *= 0.45
    met[lev] = 1
    # a digital lock's black face on top of it
    k = (np.abs(x - 0.80) < 0.033) & (np.abs(y - 0.70) < 0.075)
    c[k] = rgb('1d1e20')
    return dict(col=c, height=hh, rough=np.where(met > 0.5, 0.35, 0.55 + 0.3 * m), metal=met * 0.7)


def boards(w, h):
    u, v = grid(w, h)
    k = np.floor(u * 4)
    g = noise(w, h, 1.8, 0.35, 5).T if w == h else noise(w, h, 1.8, 5, 0.35)
    c = flat(w, h, '9a7a54') * (0.7 + 0.6 * g[..., None]) * (0.82 + 0.1 * ((k * 7) % 4))[..., None]
    gap = np.abs(((u * 4) % 1) - 0.5) > 0.485
    c[gap] *= 0.25
    c = mix(c, flat(w, h, '77746c'), noise(w, h, 2.2) * 0.6)
    return dict(col=c, height=np.where(gap, 0.1, 0.5 + 0.2 * g), rough=0.9)


def rubber(w, h):
    u, v = grid(w, h)
    c = flat(w, h, '2b2c2c') * (0.8 + 0.5 * noise(w, h, 1.2)[..., None])
    return dict(col=c, rough=0.85)


def lens(w, h):
    return dict(col=flat(w, h, 'f2eada'), rough=0.3)


def cloth(w, h, c0, stripe=None):
    u, v = grid(w, h)
    f = noise(w, h, 2.2, 3, 0.4)
    c = flat(w, h, c0) * (0.72 + 0.5 * f[..., None])
    if stripe:
        c = mix(c, flat(w, h, stripe), ((v > 0.82) & (v < 0.92)).astype(np.float32))
    return c, f


# ------------------------------------------------------------- walls (coverage in alpha)
def streak(w, h, dark, spread=0.5, power=1.0, top=0.03):
    """Runs from the top edge down: rain, rust or grease."""
    u, v = grid(w, h)
    cols = noise(w, 1, 1.5)[0] * 0.55 + noise(w, 1, 0.6)[0] * 0.45
    length = 0.25 + 1.1 * np.clip((cols - 0.35) * 2, 0, 1)
    a = np.clip(1 - v / length[None, :], 0, 1) ** 1.3
    a *= step(0, spread, u) * step(0, spread, 1 - u) * step(0, top, v)
    a *= 0.6 + 0.8 * noise(w, h, 1.7, 3, 0.3)
    n = noise(w, h, 1.5)
    return dict(col=flat(w, h, dark) * (0.7 + 0.6 * n[..., None]), alpha=np.clip(a * power, 0, 0.92))


def grease(w, h):
    s = streak(w, h, '2a2018', 0.3, 1.5, 0.0)
    u, v = grid(w, h)
    halo = np.exp(-(((u - 0.5) / 0.3) ** 2 + ((v - 0.1) / 0.16) ** 2)) * (0.6 + 0.7 * noise(w, h, 1.8))
    s['alpha'] = np.clip(np.maximum(s['alpha'], halo * 0.85) * step(0, 0.04, v), 0, 0.9)
    s['rough'] = 0.42
    return s


def foot(w, h):
    """The dirty, mossy foot of a wall (tiles along u; the bottom row is the ground)."""
    u, v = grid(w, h)
    e = noise(w, h, 2.0, 1, 0.6)
    lim = 0.75 - 0.75 * noise(w, 1, 2.0)[0][None, :]
    a = step(lim, lim + 0.5, v + (e - 0.5) * 0.5) * (0.35 + 0.65 * v)
    c = mix(flat(w, h, '3a362e'), flat(w, h, '46503a'), step(0.5, 0.8, noise(w, h, 2.2)))
    c *= (0.75 + 0.5 * noise(w, h, 1.0))[..., None]
    return dict(col=c, alpha=np.clip(a * 0.9, 0, 0.86))


def blob(w, h, margin=0.12, rough_=0.35, beta=2.2):
    u, v = grid(w, h)
    d = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
    return step(margin * 0.5, margin * 0.5 + 0.035, d + (noise(w, h, beta) - 0.5) * rough_)


def plaster(w, h, c0, lost=False):
    a = blob(w, h, 0.2, 0.32)
    n, m = noise(w, h, 1.2), noise(w, h, 2.4)
    c = flat(w, h, c0) * (0.82 + 0.26 * n[..., None] + 0.12 * (m[..., None] - 0.5))
    e = blur(a, 5)
    rim = np.clip(a * (1 - e) * 2, 0, 1)
    if lost:  # render fallen off: rough darker base below the edge
        c = mix(c, flat(w, h, '57504a'), step(0.5, 0.75, noise(w, h, 1.6)) * 0.6)
        c *= (1 - 0.55 * rim)[..., None]
        hh = 0.5 - 0.35 * e + 0.2 * (n - 0.5)
    else:  # trowelled on: arcs
        hh = 0.35 + 0.25 * e + 0.12 * noise(w, h, 1.6, 0.6, 2.5)
        c *= (1 - 0.2 * rim)[..., None]
    return dict(col=c, alpha=a * 0.97, height=hh, rough=0.94)


def crack(w, h, branches=3):
    im = Image.new('L', (w * 2, h * 2), 0)
    d = ImageDraw.Draw(im)
    def walk(x, y, ang, n, wd):
        for i in range(n):
            ang += rnd.uniform(-0.5, 0.5)
            nx, ny = x + math.cos(ang) * 11, y + math.sin(ang) * 11
            d.line((x, y, nx, ny), fill=255, width=max(1, int(wd * rnd.uniform(0.6, 1.4))))
            x, y = nx, ny
            if wd > 1.6 and rnd.random() < 0.1:
                walk(x, y, ang + rnd.choice((-1, 1)) * rnd.uniform(0.5, 1.2), n // 3, wd * 0.6)
            if not (0 < x < w * 2 and 0 < y < h * 2):
                return
    for _ in range(branches):
        walk(rnd.uniform(0.3, 0.7) * w * 2, 4, math.pi / 2 + rnd.uniform(-0.3, 0.3), h // 5, 3.4)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    halo = blur(a, 3)
    return dict(col=flat(w, h, '1c1a18'), alpha=np.clip(a * 0.85 + halo * 0.35, 0, 0.9), height=0.5 - 0.4 * a)


def dado(w, h, c0, joint, nx, ny, seed):
    """Glazed wall tiles, some replaced, a few cracked; dirt in the joints (tiles along u)."""
    r = np.random.default_rng(seed)
    u, v = grid(w, h)
    fx, fy = (u * nx) % 1, (v * ny) % 1
    ix, iy = np.floor(u * nx).astype(int) % nx, np.floor(v * ny).astype(int) % ny
    d = np.minimum(np.minimum(fx, 1 - fx) / nx * w, np.minimum(fy, 1 - fy) / ny * h)
    t = r.uniform(0.86, 1.08, (ny, nx))
    odd = r.random((ny, nx)) < 0.05
    c = flat(w, h, c0) * t[iy, ix][..., None]
    c = mix(c, flat(w, h, 'c9c3b4'), odd[iy, ix].astype(np.float32) * 0.8)
    n = noise(w, h, 2.1)
    c = mix(c, flat(w, h, '4d4638'), step(0.55, 0.85, n + 0.25 * v) * 0.4)
    j = 1 - step(1.0, 2.6, d)
    c = mix(c, flat(w, h, joint) * (0.7 + 0.5 * noise(w, h, 1)[..., None]), j)
    return dict(col=c, height=0.3 + 0.4 * step(0.5, 3.5, d), rough=np.where(j > 0.4, 0.9, 0.24 + 0.3 * n))


def paper(w, h, items, c0='ece7d8', torn=0.05, line=None):
    """A notice pasted on a wall: creased, sun-bleached, torn at a corner."""
    a = blob(w, h, torn, torn * 1.6, 1.8)
    u, v = grid(w, h)
    m = noise(w, h, 2.0)
    c = flat(w, h, c0)
    if line:
        k = np.minimum(np.minimum(u * w, (1 - u) * w), np.minimum(v * h, (1 - v) * h))
        c[(k > 7) & (k < 12)] = rgb(line)
    c = over(c, text(w, h, items))
    c = c * (0.82 + 0.25 * m[..., None]) + 0.03
    cr = np.exp(-((v - 0.5) / 0.008) ** 2) + np.exp(-((u - 0.5) / 0.008) ** 2)
    c *= (1 - 0.12 * cr)[..., None]
    return dict(col=c, alpha=a, height=0.5 + 0.12 * (m - 0.5), rough=0.8)


def stickers(w, h, n, seed):
    """A crowd of small stickers and their scraped-off remains (made-up words only)."""
    r = random.Random(seed)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    words = ['일수', '이사', '열쇠', '누수', '청소', '하수구', '도배', '출장', '급전', '용달', '철거', '설비', '원룸', '간판', '공연', '무대', '밴드', '낮달', '골목', '새벽']
    pal = ['e9e4d6', 'd8b23a', 'a9382e', '2f5d50', '34455f', '20201f', 'd97f5d', 'c7cdd0', '6d8a4c', 'b7a7c4']
    for i in range(n):
        ww, hh = r.randint(26, 74), r.randint(20, 56)
        bg = tuple(int(x * 255) for x in rgb(r.choice(pal)))
        lum = bg[0] * 0.3 + bg[1] * 0.6 + bg[2] * 0.1
        fg = (24, 24, 26) if lum > 120 else (238, 234, 222)
        s = Image.new('RGBA', (ww, hh), (*bg, 255))
        d = ImageDraw.Draw(s)
        kind = r.random()
        if kind < 0.65:
            t = r.choice(words)
            px = int(min(hh * 0.62, ww / (len(t) * 0.95)))
            d.text((ww / 2, hh * 0.42), t, font=font(DISP, max(px, 9)), fill=(*fg, 255), anchor='mm')
            for q in range(3):
                d.rectangle((ww * 0.18 + q * ww * 0.24, hh * 0.8, ww * 0.34 + q * ww * 0.24, hh * 0.86), fill=(*fg, 190))
        elif kind < 0.85:
            d.ellipse((ww * 0.2, hh * 0.12, ww * 0.8, hh * 0.88), fill=(*fg, 255))
            d.ellipse((ww * 0.36, hh * 0.3, ww * 0.64, hh * 0.7), fill=(*bg, 255))
        else:  # scraped off
            m = Image.fromarray((step(0.48, 0.56, noise(ww, hh, 1.4)) * 200).astype(np.uint8))
            s = Image.new('RGBA', (ww, hh), (226, 222, 212, 255))
            s.putalpha(m)
        s = s.rotate(r.gauss(0, 9), expand=True, resample=Image.BICUBIC)
        im.alpha_composite(s, (r.randint(0, max(0, w - s.width)), r.randint(0, max(0, h - s.height))))
    a = np.asarray(im, np.float32) / 255
    fade = 0.78 + 0.3 * noise(w, h, 1.8)
    return dict(col=a[..., :3] * fade[..., None], alpha=a[..., 3], rough=0.6)


def plate(w, h, c0, items, radius=0.1, border=None):
    im = Image.new('L', (w * 2, h * 2), 0)
    ImageDraw.Draw(im).rounded_rectangle((4, 4, w * 2 - 5, h * 2 - 5), radius=radius * h * 2, fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    c = flat(w, h, c0)
    if border:
        u, v = grid(w, h)
        k = np.minimum(np.minimum(u * w, (1 - u) * w), np.minimum(v * h, (1 - v) * h))
        c[(k > 5) & (k < 9)] = rgb(border)
    c = over(c, text(w, h, items)) * (0.88 + 0.16 * noise(w, h, 2)[..., None])
    return dict(col=c, alpha=a, rough=0.45)


# ------------------------------------------------------------- ground
def concrete(w, h, c0='8f8c85'):
    a = blob(w, h, 0.1, 0.1, 2.0)
    n, m = noise(w, h, 0.8), noise(w, h, 2.3)
    c = flat(w, h, c0) * (0.74 + 0.3 * n[..., None] + 0.24 * (m[..., None]))
    rim = np.clip(a * (1 - blur(a, 6)) * 2, 0, 1)
    c *= (1 - 0.4 * rim)[..., None]
    c = mix(c, flat(w, h, '4a463f'), step(0.6, 0.85, m) * 0.4)
    return dict(col=c, alpha=a, height=0.5 + 0.2 * (n - 0.5) - 0.2 * rim, rough=0.92)


def trench(w, h):
    """An asphalt patch over a pipe: sawn edges, sealant (tiles along u)."""
    u, v = grid(w, h)
    n = noise(w, h, 0.5)
    c = flat(w, h, '34353a') * (0.6 + 0.85 * n[..., None])
    e = np.minimum(v, 1 - v) * h + (noise(w, h, 1.6) - 0.5) * 8
    seal = np.exp(-(((e - 9) / 4.0) ** 2))
    c = mix(c, flat(w, h, '121315'), seal * 0.9)
    return dict(col=c, alpha=step(2, 6, e), height=0.45 + 0.3 * (n - 0.5) + 0.1 * seal, rough=0.93 - 0.35 * seal)


def stain(w, h, c0, power, wet=0.85, beta=2.6):
    u, v = grid(w, h)
    d = np.hypot(u - 0.5, v - 0.5) * 2
    a = step(0.95, 0.3, d + (noise(w, h, beta) - 0.5) * 1.1) * (0.5 + 0.7 * noise(w, h, 1.8))
    return dict(col=flat(w, h, c0), alpha=np.clip(a * power, 0, 0.9), rough=wet)


def litter(w, h, n, seed):
    """Cigarette ends, receipts, a bottle top, dry leaves."""
    r = random.Random(seed)
    k = 3
    im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    for i in range(n):
        # crowd towards the bottom edge (the wall's foot, the drain)
        cx, cy = r.random() * w * k, (1 - abs(r.gauss(0, 0.38)) % 1) * h * k
        s = Image.new('RGBA', (90, 90), (0, 0, 0, 0))
        d = ImageDraw.Draw(s)
        q = r.random()
        if q < 0.62:
            d.rounded_rectangle((25, 41, 65, 49), 3, fill=(226, 221, 208, 255))
            d.rectangle((25, 41, 42, 49), fill=(186, 128, 66, 255) if r.random() < 0.7 else (232, 228, 220, 255))
            d.rectangle((60, 41, 66, 49), fill=(46, 42, 40, 255))
        elif q < 0.78:
            c = r.choice([(120, 84, 44), (146, 108, 52), (96, 70, 44)])
            d.ellipse((24, 34, 66, 56), fill=(*c, 255))
            d.line((20, 45, 68, 45), fill=(70, 50, 30, 255), width=2)
        elif q < 0.9:
            d.polygon([(22, 30), (66, 26), (70, 60), (30, 66)], fill=(230, 228, 220, 255))
            for t in range(4):
                d.line((30, 36 + t * 6, 60, 34 + t * 6), fill=(130, 130, 132, 255), width=1)
        else:
            d.ellipse((36, 36, 54, 54), fill=(150, 146, 134, 255))
            d.ellipse((39, 39, 51, 51), fill=(r.choice([120, 60, 40]), 60, 52, 255))
        s = s.rotate(r.uniform(0, 360), resample=Image.BICUBIC)
        im.alpha_composite(s, (int(np.clip(cx - 45, 0, w * k - 90)), int(np.clip(cy - 45, 0, h * k - 90))))
    im = im.resize((w, h), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    sh = blur(a[..., 3], 2.5)
    al = np.maximum(a[..., 3], sh * 0.4)
    c = np.where((a[..., 3] > 0.02)[..., None], a[..., :3], 0.03)
    return dict(col=c, alpha=al, rough=0.9)


def grate(w, h):
    u, v = grid(w, h)
    bars = np.abs(((u * 14) % 1) - 0.5) < 0.24
    fr = (np.minimum(u, 1 - u) * w < 7) | (np.minimum(v, 1 - v) * h < 7) | (np.abs(v - 0.5) * h < 5)
    on = bars | fr
    m = noise(w, h, 1.8)
    c = mix(flat(w, h, '5b5a57'), flat(w, h, '6b432c'), step(0.4, 0.75, m) * 0.8) * (0.7 + 0.6 * noise(w, h, 1)[..., None])
    c = np.where(on[..., None], c, 0.012)
    return dict(col=c, height=np.where(on, 0.8, 0.0), rough=np.where(on, 0.55, 1), metal=np.where(on, 0.5, 0))


def cover(w, h, word):
    u, v = grid(w, h)
    d = np.hypot(u - 0.5, v - 0.5) * 2
    tread = ((np.floor(u * 18) + np.floor(v * 18)) % 2) * step(0.36, 0.4, d) * step(0.86, 0.82, d)
    ring = np.exp(-(((d - 0.9) / 0.018) ** 2)) + np.exp(-(((d - 0.38) / 0.014) ** 2))
    m, n = noise(w, h, 2), noise(w, h, 1)
    c = mix(flat(w, h, '4b4a48'), flat(w, h, '5e4636'), step(0.45, 0.8, m)) * (0.7 + 0.5 * n[..., None])
    c *= (0.75 + 0.45 * tread)[..., None]
    t = text(w, h, [(word, DISP, int(h * 0.2), w / 2, h / 2, (150, 148, 142), 0)])
    c = over(c, t * np.array([1, 1, 1, 0.8], np.float32))
    c *= (1 - 0.5 * np.clip(ring, 0, 1))[..., None]
    # the cement collar it is set in
    col = flat(w, h, '86837b') * (0.75 + 0.45 * n[..., None])
    c = mix(col, c, step(0.955, 0.93, d))
    al = step(1.0, 0.97, d + 0.0)
    return dict(col=c, alpha=al, height=0.5 + 0.25 * tread + 0.25 * t[..., 3], rough=0.6, metal=0.3 * step(0.95, 0.93, d))


def weed(w, h, n, seed, dry):
    """Grass and weed blades rooted at the bottom edge (cut out)."""
    r = random.Random(seed)
    k = 3
    im = Image.new('RGBA', (w * k, h * k), (90, 100, 60, 0))
    d = ImageDraw.Draw(im)
    for i in range(n):
        x = w * k * (0.5 + r.gauss(0, 0.13))
        y = h * k
        ang = math.pi / 2 + r.gauss(0, 0.45)
        L = h * k * r.uniform(0.35, 0.95)
        g = [(98, 118, 58), (78, 104, 48), (128, 132, 70), (66, 88, 44)] if not dry or r.random() > dry else [(150, 128, 82), (128, 104, 64), (170, 150, 104)]
        c = r.choice(g)
        pts = []
        for s in range(11):
            t = s / 10
            a2 = ang + (ang - math.pi / 2) * t * 1.5
            x += math.cos(a2) * L / 10
            y -= math.sin(a2) * L / 10
            pts.append((x, y, (1 - t) * 7 + 1.4))
        for p, q in zip(pts, pts[1:]):
            f = 0.6 + 0.4 * (1 - p[1] / (h * k))
            d.line((p[0], p[1], q[0], q[1]), fill=tuple(int(v * f) for v in c) + (255,), width=int(p[2]))
        if r.random() < 0.35:  # a small leaf
            p = pts[r.randint(3, 8)]
            e = 9 + r.random() * 12
            d.ellipse((p[0] - e, p[1] - e * 0.55, p[0] + e, p[1] + e * 0.55), fill=(*c, 255))
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    c = a[..., :3].copy()
    c[a[..., 3] < 0.03] = rgb('5c6238')
    return dict(col=c, alpha=np.clip(a[..., 3] * 1.6, 0, 1), rough=0.9)


def mat(w, h):
    u, v = grid(w, h)
    g = (np.abs(((u * 22) % 1) - 0.5) < 0.3) & (np.abs(((v * 14) % 1) - 0.5) < 0.3)
    c = flat(w, h, '3b6b4d') * (0.7 + 0.5 * noise(w, h, 1.4)[..., None])
    c[g] *= 0.55
    c = mix(c, flat(w, h, '6c675a'), step(0.55, 0.8, noise(w, h, 2.2)) * 0.6)
    return dict(col=c, height=np.where(g, 0.2, 0.7), rough=0.95)


def shirt(w, h, c0):
    im = Image.new('L', (w, h), 0)
    W, HH = w, h
    ImageDraw.Draw(im).polygon([(W * .28, HH * .04), (W * .42, HH * .07), (W * .58, HH * .07), (W * .72, HH * .04), (W * .99, HH * .3), (W * .86, HH * .42), (W * .76, HH * .33), (W * .77, HH * .97), (W * .23, HH * .97), (W * .24, HH * .33), (W * .14, HH * .42), (W * .01, HH * .3)], fill=255)
    c, f = cloth(w, h, c0)
    return dict(col=c, alpha=np.asarray(im.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255, height=f, rough=0.95)


def wires(w, h, n, seed):
    """Telephone wires tacked along a wall (tiles along u), a loop and a joint here and there."""
    r = random.Random(seed)
    k = 3
    im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(n):
        y0 = h * k * r.uniform(0.25, 0.75)
        a1, a2, p1, p2 = r.uniform(4, 16) * k, r.uniform(1, 6) * k, r.uniform(0, 6.3), r.uniform(0, 6.3)
        c = r.choice([(26, 26, 28), (32, 31, 30), (200, 196, 186), (52, 52, 54)])
        pts = [(x, y0 + a1 * math.sin(x / (w * k) * 2 * math.pi + p1) + a2 * math.sin(x / (w * k) * 6 * math.pi + p2)) for x in range(0, w * k + 6, 6)]
        d.line([(x, y + 5) for x, y in pts], fill=(0, 0, 0, 90), width=8)
        d.line(pts, fill=(*c, 255), width=r.choice((5, 6, 8)))
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    return dict(col=a[..., :3], alpha=a[..., 3], rough=0.7)


K, W_, RD, BL = (28, 27, 26), (240, 238, 230), (168, 34, 30), (34, 58, 110)
# x y layout by hand: rows
put('duct', 0, 0, **duct(256, 256)); put('zinc', 256, 0, **zinc(256, 256)); put('pvc', 512, 0, **pvc(256, 256)); put('paint', 768, 0, **paintmetal(256, 256))
put('door', 1024, 0, **door(440, 1024))
put('boards', 1464, 0, **boards(256, 256)); put('rubber', 1720, 0, **rubber(128, 128)); put('lens', 1848, 0, **lens(64, 64))
for i, (c0, s) in enumerate((('d9d4c6', None), ('6f8391', 'e2dccb'), ('b98a7a', None))):
    c, f = cloth(192, 256, c0, s)
    put(f'towel{i}', 1464 + i * 194, 256, c, None, f, 0.95)
put('mat', 1720, 128, **mat(256, 126))
put('dado0', 0, 256, **dado(512, 256, 'd8d2c2', '6f695c', 8, 4, 3)); put('dado1', 512, 256, **dado(512, 256, '7c4636', '5b554b', 8, 8, 4))
put('grease0', 0, 512, **grease(256, 512)); put('grease1', 256, 512, **grease(256, 512))
put('rain0', 512, 512, **streak(256, 512, '35322b', 0.35, 0.75)); put('rust0', 768, 512, **streak(128, 512, '7a4021', 0.4, 0.9)); put('rain1', 896, 512, **streak(128, 512, '2f2d28', 0.4, 0.8))
put('foot0', 0, 1026, **foot(1024, 200))
put('plaster0', 0, 1230, **plaster(384, 256, 'a9a59b')); put('plaster1', 386, 1230, **plaster(256, 256, '8d8a84')); put('lost', 644, 1230, **plaster(378, 256, '8a7262', True))
put('crack0', 1024, 1026, **crack(256, 460, 1)); put('crack1', 1282, 1026, **crack(180, 460, 2))
put('stick0', 1464, 514, **stickers(256, 256, 26, 3)); put('stick1', 1722, 514, **stickers(256, 256, 17, 9))
put('n_trash', 1464, 772, **paper(200, 260, [('쓰레기', DISP, 52, 100, 62, RD, 0), ('무단투기금지', DISP, 33, 100, 112, K, 0), ('이곳은 버리는', BODY, 21, 100, 160, K, 0), ('곳이 아닙니다', BODY, 21, 100, 188, K, 0), ('- 주민 일동 -', BODY, 17, 100, 226, K, 0)], line='a8221e'))
put('n_smoke', 1666, 772, **paper(180, 126, [('금 연 구 역', DISP, 34, 90, 46, RD, 0), ('담배꽁초 버리지 마세요', BODY, 14, 90, 88, K, 0)]))
put('n_flyer', 1848, 772, **paper(140, 190, [('원룸', DISP, 44, 70, 36, BL, 0), ('풀옵션', DISP, 30, 70, 78, K, 0), ('즉시입주', DISP, 28, 70, 112, RD, 0), ('문의 관리실', BODY, 16, 70, 150, K, 0)], 'e6dfa9'))
put('n_hand', 1666, 900, **paper(180, 126, [('주차금지', HAND, 58, 90, 44, K, 3), ('차 빼주세요!!', HAND, 34, 88, 92, RD, -2)], 'b89a6c', 0.03))
put('n_cctv', 1848, 964, **plate(140, 60, 'e9e6dc', [('CCTV 녹화중', DISP, 24, 70, 30, BL, 0)], 0.12, '223a6e'))
put('p_no', 1464, 1034, **plate(128, 128, '24508a', [('골목길', DISP, 24, 64, 34, W_, 0), ('14', DISP, 58, 64, 82, W_, 0)], 0.16, 'f0eee6'))
put('p_ban', 1594, 1034, **plate(200, 128, 'e8e4d8', [('주차금지', DISP, 46, 100, 48, RD, 0), ('차고 앞', DISP, 28, 100, 96, K, 0)], 0.08, 'a8221e'))
put('canlabel', 1796, 1034, **{**paper(150, 128, [('주차', HAND, 66, 75, 38, K, 2), ('금지', HAND, 66, 75, 92, K, -2)], 'ece8da', 0.0)})
put('gasnote', 1948, 1034, **plate(96, 64, 'd9b23a', [('도시가스', DISP, 22, 48, 20, K, 0), ('화기엄금', DISP, 19, 48, 45, RD, 0)], 0.1))
# ground
put('conc0', 0, 1488, **concrete(384, 256)); put('conc1', 386, 1488, **concrete(256, 256, '9d978b'))
put('trench', 644, 1488, **trench(512, 160))
put('oil', 1158, 1488, **stain(192, 192, '0c0c0e', 0.85, 0.4)); put('wet', 1352, 1488, **stain(384, 256, '14130f', 0.7, 0.14, 2.4)); put('mud', 1738, 1488, **stain(300, 256, '4a4236', 0.6))
put('litter0', 0, 1746, **litter(384, 192, 34, 2)); put('litter1', 386, 1746, **litter(384, 192, 22, 8))
put('grate', 772, 1746, **grate(300, 192)); put('cover', 1074, 1746, **cover(192, 192, '오수'))
put('weed0', 1268, 1746, **weed(160, 150, 26, 1, 0.45)); put('weed1', 1430, 1746, **weed(160, 150, 16, 2, 0.75)); put('weed2', 1592, 1746, **weed(220, 110, 40, 3, 0.5))
put('shirt0', 1814, 1746, **shirt(150, 170, 'dcd8cf')); put('wires0', 0, 1940, **wires(1024, 106, 7, 4)); put('wires1', 1026, 1940, **wires(512, 106, 4, 6))
put('shirt1', 1814, 1246, **shirt(150, 170, '5c6b62'))
put('stick2', 1464, 1246, **stickers(300, 220, 12, 21))

# bleed colour under the clear texels so that the mips do not go dark at the edges
a8 = (np.clip(A, 0, 1) * 255).round().astype(np.uint8)
Image.fromarray(a8, 'RGBA').save(os.path.join(OUT, 'sheet_a.png'))
Image.fromarray((np.clip(H, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'sheet_h.png'))
Image.fromarray((np.clip(R, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'sheet_r.png'))
json.dump(REG, open(os.path.join(OUT, 'sheet.json'), 'w'))
bg = Image.new('RGBA', (N, N), (150, 120, 105, 255))
bg.alpha_composite(Image.fromarray(a8, 'RGBA'))
bg.convert('RGB').save(os.path.join(OUT, 'sheet_look.jpg'), quality=88)
print('sheet', len(REG))
