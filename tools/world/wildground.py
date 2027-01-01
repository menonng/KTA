#!/usr/bin/env python3
"""What grows on the open ground of the whole map, coarse (12 m cells), for the ground shader to paint where the parks
and open areas are not built yet, or nobody mapped anything (web/src/render/wildground.ts).
From data/<region>.parks.json and plains.json (their fine rasters, halved down), and what is far from every house and
street of the map (examples/mapdump) and by a wood: grass, scrub and trees, not paving.
Usage: python tools/world/wildground.py <map.jsonl> web/public/data/seoul   (numpy, scipy, pillow)
Writes <base>.wild.binz: gzip of int32 x0, z0, w, h, cell, then w*h classes.
Classes: 0 paved, 1 grass, 2 soil, 3 woods, 4 planting, 5 turf, 7 gravel, 8 building site, 9 water, 10 wild."""
import base64, gzip, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
CELL = 12


def runs(s, n):
    b = base64.b64decode(s + '=' * (-len(s) % 4)); out = np.zeros(n, np.uint8); o = v = sh = 0
    for c in b:
        v |= (c & 127) << sh; sh += 7
        if c < 128:
            out[o:o + (v >> 4)] = v & 15; o += v >> 4; v = sh = 0
    return out


def main(dump, base):
    B, R = [], []
    for l in open(dump):
        r = json.loads(l)
        if r['t'] == 'b': B.append(r['p'])
        elif r['t'] == 'r': R.append((r['p'], r['w'], r['k'] & 127))
    P = np.array([p for b in B for p in b] + [p for r in R for p in r[0]])
    x0, z0 = (int(v // CELL) * CELL - 20 * CELL for v in P.min(0)); w, h = (int(v) for v in (P.max(0) - [x0, z0]) // CELL + 20)
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); q = lambda p: ((p[0] - x0) / CELL, (p[1] - z0) / CELL)
    for b in B:
        if len(b) > 2: d.polygon([q(p) for p in b], fill=1, outline=1)
    house = np.array(im) > 0
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    for p, wd, k in R:
        if k not in (6, 7): d.line([q(a) for a in p], fill=1, width=max(1, round(wd / CELL)))
    street = np.array(im) > 0
    cls = np.zeros((h, w), np.uint8)
    for name, n, size, M in (('plains', 126, 2, {1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 8: 7, 9: 8, 12: 9}), ('parks', 250, 1, {1: 1, 2: 2, 3: 3, 4: 4})):
        for b in json.load(open(f'{base}.{name}.json'))['blocks']:
            g = runs(b['g'], n * n).reshape(n, n); m = np.zeros(16, np.uint8)
            for a, c in M.items(): m[a] = c
            g = m[g]; X, Z = b['b'][0] * 250, b['b'][1] * 250
            # each of its own cells' most frequent class in ours
            zz, xx = np.nonzero(g); cx = ((X + (xx + .5) * size - x0) // CELL).astype(int); cz = ((Z + (zz + .5) * size - z0) // CELL).astype(int)
            k, c = np.unique(np.stack([cz, cx, g[zz, xx]]), axis=1, return_counts=True)
            for (a, e, v), t in sorted(zip(k.T.tolist(), c.tolist()), key=lambda t: t[1]):
                if t * size * size > CELL * CELL * .4 and 0 <= a < h and 0 <= e < w: cls[a, e] = v
    far = (nd.distance_transform_edt(~house) * CELL > 46) & (nd.distance_transform_edt(~street) * CELL > 30) & (cls == 0)
    # (only by a wood or a big field: past the map's own districts the plain is somebody else's city)
    lab, n = nd.label((cls == 1) | (cls == 3)); wood = (nd.sum(cls > 0, lab, range(n + 1)) * CELL * CELL > 60000)[lab] & (lab > 0)
    far &= nd.distance_transform_edt(~wood) * CELL < 260
    lab, n = nd.label(far); big = nd.sum(far, lab, range(n + 1)) * CELL * CELL > 6000
    cls[big[lab] & far] = 10
    # (the strip between what is wild and the wood or field beside it is the same ground)
    grow = nd.binary_dilation(cls == 10, iterations=2) & nd.binary_dilation((cls > 0) & (cls < 4), iterations=2) & (cls == 0) & ~nd.binary_dilation(house, iterations=2) & ~nd.binary_dilation(street)
    cls[grow] = 10
    open(f'{base}.wild.binz', 'wb').write(gzip.compress(struct.pack('<5i', x0, z0, w, h, CELL) + cls.tobytes(), 9, mtime=0))
    print(w, h, {int(k): int(v) for k, v in zip(*np.unique(cls, return_counts=True))})
    pal = np.array([[170, 170, 175], [150, 190, 90], [190, 150, 100], [40, 100, 50], [120, 150, 80], [60, 170, 80], [0, 0, 0], [130, 120, 110], [220, 170, 90], [70, 110, 170], [200, 200, 60]], np.uint8)
    if len(sys.argv) > 3: a = pal[cls]; a[house] = 90; a[street] = 30; Image.fromarray(a).save(sys.argv[3])


main(*sys.argv[1:3])
