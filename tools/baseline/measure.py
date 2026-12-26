#!/usr/bin/env python3
"""Figures of a street picture: light and fullness.

  python3 -I tools/baseline/measure.py <picture...>            one line each
  python3 -I tools/baseline/measure.py --pair <before dir> <after dir>

mean     mean value on the screen (0..255), black: share of pixels under 8, white: over 250
contrast mean local RMS contrast (window of 1/30 of the width), of luminance in linear light. It followed what people
         called complex in street photographs best of the simple figures (day r = 0.79, docs (density)).
blank    share of the picture under the skyline that is plain: cells of 1/40 of the width whose
         detail (standard deviation of the value) is under 9. A bare wall, an empty road.
colours  how many of 512 colour bins hold over 0.05 % of the picture
"""
import sys, os
import numpy as np
from PIL import Image


def box(a, r):
    """Mean over a (2r+1) square, edges repeated."""
    p = np.pad(a, r + 1, mode='edge').cumsum(0).cumsum(1)
    n = 2 * r + 1
    return (p[n:-1, n:-1] - p[:-n - 1, n:-1] - p[n:-1, :-n - 1] + p[:-n - 1, :-n - 1])[: a.shape[0], : a.shape[1]] / (n * n)


def measure(path):
    im = Image.open(path).convert('RGB')
    im = im.resize((960, round(im.height * 960 / im.width)), Image.BOX)
    s = np.asarray(im, np.float64)
    v = s @ [0.2126, 0.7152, 0.0722]
    c = s / 255
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722]
    m = box(lin, 16)
    rms = np.sqrt(np.maximum(box(lin * lin, 16) - m * m, 0)) / np.maximum(m, 0.01)
    # sky: bright, plain, bluish or white cells joined to the top edge, column by column
    k = 24
    H, W = v.shape[0] // k, 960 // k
    cell = lambda a: a[: H * k, : W * k].reshape(H, k, W, k)
    sd = cell(v).std(axis=(1, 3))
    val = cell(v).mean(axis=(1, 3))
    b = cell(s[..., 2]).mean(axis=(1, 3)) - cell(s[..., 0]).mean(axis=(1, 3))
    sky = np.zeros((H, W), bool)
    for x in range(W):
        for y in range(H):
            if val[y, x] > 110 and sd[y, x] < 9 and (b[y, x] > 4 or val[y, x] > 215):
                sky[y, x] = True
            else:
                break
    solid = ~sky
    q = (s // 32).astype(int)
    hist = np.bincount((q[..., 0] * 64 + q[..., 1] * 8 + q[..., 2]).ravel(), minlength=512) / v.size
    keep = np.repeat(np.repeat(solid, k, 0), k, 1)
    r = rms[: H * k, : W * k][keep]
    return dict(mean=v.mean(), black=(v < 8).mean() * 100, white=(v > 250).mean() * 100, contrast=r.mean() if r.size else 0,
                blank=(sd[solid] < 9).mean() * 100 if solid.any() else 0, colours=int((hist > 0.0005).sum()))


def line(name, d):
    return f"{name:32s} mean {d['mean']:5.1f}  black {d['black']:4.1f}%  white {d['white']:4.1f}%  contrast {d['contrast']:.3f}  blank {d['blank']:4.1f}%  colours {d['colours']:3d}"


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--pair':
        A, B = a[1:3]
        for n in sorted(set(os.listdir(A)) & set(os.listdir(B))):
            if not n.endswith('.jpg'):
                continue
            p, q = measure(f'{A}/{n}'), measure(f'{B}/{n}')
            print(line(n + ' before', p))
            print(line(n + ' after', q) + f"   mean {100 * (q['mean'] / p['mean'] - 1):+.0f}%")
    else:
        for f in a:
            print(line(os.path.basename(f), measure(f)))
