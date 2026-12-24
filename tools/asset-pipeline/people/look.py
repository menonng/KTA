"""Contact sheet of people dumped by build_people.mjs (DUMP=<dir>): whole body, then the head from
the front, three quarters and the side. A look before anything is encoded.

Usage: python3 look.py <dump dir> <out.jpg> name [name ...]
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw


def view(P, N, UV, T, tex, yaw, box, w, h):
    c, s = np.cos(yaw), np.sin(yaw)
    R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    p, n = P @ R.T, N @ R.T
    cx, cy, half = box
    k = h / (2 * half)
    X = np.stack([w / 2 + (p[:, 0] - cx) * k, h / 2 - (p[:, 1] - cy) * k, p[:, 2]], 1)
    zb = np.full((h, w), -9.0)
    img = np.full((h, w, 3), 0.62)
    H, W = tex.shape[:2]
    L = np.array([0.35, 0.5, 0.8]); L /= np.linalg.norm(L)
    for t in T:
        a, b, d = X[t]
        x0, x1 = max(int(min(a[0], b[0], d[0])), 0), min(int(max(a[0], b[0], d[0])) + 1, w - 1)
        y0, y1 = max(int(min(a[1], b[1], d[1])), 0), min(int(max(a[1], b[1], d[1])) + 1, h - 1)
        if x0 > x1 or y0 > y1:
            continue
        den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1])
        if abs(den) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        u = ((b[1] - d[1]) * (gx - d[0]) + (d[0] - b[0]) * (gy - d[1])) / den
        v = ((d[1] - a[1]) * (gx - d[0]) + (a[0] - d[0]) * (gy - d[1])) / den
        q = 1 - u - v
        m = (u >= 0) & (v >= 0) & (q >= 0)
        z = u * a[2] + v * b[2] + q * d[2]
        sub = zb[y0:y1 + 1, x0:x1 + 1]
        m &= z > sub
        if not m.any():
            continue
        B = np.stack([u[m], v[m], q[m]], 1)
        uv = B @ UV[t]
        c4 = tex[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
        ok = c4[:, 3] > 0.5
        nn = B @ n[t]
        nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        lam = 0.45 + 0.65 * np.clip(np.abs(nn @ L), 0, 1)
        ys, xs = np.where(m)
        ys, xs = ys[ok], xs[ok]
        sub[ys, xs] = z[m][ok]
        img[y0 + ys, x0 + xs] = np.clip(c4[ok, :3] * lam[ok, None], 0, 1)
    return img


d, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
rows = []
for name in names:
    j = json.load(open(f'{d}/{name}.json'))
    tex = np.fromfile(f'{d}/{name}.rgba', np.uint8).reshape(j['H'], j['W'], 4) / 255
    P, N, UV, T = np.array(j['p']), np.array(j['n']), np.array(j['uv']), np.array(j['tris']).reshape(-1, 3)
    top = P[:, 1].max()
    head = (P[:, 1] > top - 0.3)
    hx = P[head & (np.abs(P[:, 0]) < 0.2), 0].mean()
    h = 380
    cells = [view(P, N, UV, T, tex, 0.4, (0, top / 2, top / 2 + 0.04), 200, h)]
    keep = T[(P[T][:, :, 1] > top - 0.45).any(1)]
    for yaw in (0, 0.75, 1.5, 3.14):
        cells.append(view(P, N, UV, keep, tex, yaw, (hx if yaw == 0 else 0, top - 0.17, 0.21), 330, h))
    im = Image.fromarray((np.concatenate(cells, 1) * 255).astype(np.uint8))
    ImageDraw.Draw(im).text((4, 4), name, fill=(0, 0, 0))
    rows.append(np.asarray(im))
Image.fromarray(np.concatenate(rows, 0)).save(out, quality=90)
