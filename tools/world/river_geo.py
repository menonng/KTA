"""The Han's banks for the 3D world, from the river outline the maps use.

Reads web/public/data/<region>.river.json (tools/world/river.py, OpenStreetMap relation 152336)
and, optionally, OSM XML files of the riverside parks (한강공원, leisure=park); writes

  <out>.riverbank.json
    box      [x0, z0, x1, z1] of the distance raster below (metres, x east, z south)
    cell     its texel size (m)
    banks    the top edges of the banks: polylines [x0, z0, x1, z1, ...] with the water on their
             left (looking along them); open where the river runs out of the box, closed round
             the islands that stand high (선유도, 노들섬)
    closed   per bank, whether it is a ring
    low      the low islands (밤섬, 서래섬, sandbars): rings drawn as wooded mounds just above the
             water, no bank wall
  <out>.riversdf.png  RGB, one texel per `cell` m:
    R  signed distance to the bank's top edge, 128 + 4 * d (m), d > 0 over the river (+-32 m)
    G  0 (spare)
    B  255 inside a riverside park (the ground there is lawn)

The cut (where the street-level ground is taken away) is the river's water with the high
islands taken out, smoothed: openings narrower than 40 m (stream mouths, small basins) are
closed and land spikes thinner than 10 m are cut, so the banks, offset up to 20 m into the
water, never fold over themselves.

Usage: python3 -I tools/world/river_geo.py <river.json> <out-prefix> [park.osm ...]
"""
import json
import math
import sys
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574
C = 2.0  # working raster (m)
OUT_CELL = 4.0  # shipped raster (m)
# Islands that stand at street level (a road crosses them): lat, lon.
HIGH = {'선유도': (37.5435, 126.8995), '노들섬': (37.5176, 126.9586)}


def ll(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def inside_ring(ring, x, z):
    r = np.asarray(ring, float)
    c = False
    xi, zi = r[:, 0], r[:, 1]
    xj, zj = np.roll(xi, 1), np.roll(zi, 1)
    cond = (zi > z) != (zj > z)
    with np.errstate(divide='ignore', invalid='ignore'):
        xc = (xj - xi) * (z - zi) / (zj - zi) + xi
    return bool(np.count_nonzero(cond & (x < xc)) % 2)


def raster(rings, X0, Z0, w, h, cell):
    """Even-odd fill of the rings on a w x h grid of cell centres."""
    m = np.zeros((h, w), bool)
    edges = []
    for r in rings:
        r = np.asarray(r, float)
        edges.append(np.stack([r[:, 0], r[:, 1], np.roll(r[:, 0], 1), np.roll(r[:, 1], 1)], 1))
    if not edges:
        return m
    e = np.concatenate(edges)
    xs = X0 + (np.arange(w) + 0.5) * cell
    for j in range(h):
        z = Z0 + (j + 0.5) * cell
        cond = (e[:, 1] > z) != (e[:, 3] > z)
        if not cond.any():
            continue
        f = e[cond]
        xc = np.sort(f[:, 0] + (z - f[:, 1]) * (f[:, 2] - f[:, 0]) / (f[:, 3] - f[:, 1]))
        for a, b in zip(xc[0::2], xc[1::2]):
            i0 = int(np.ceil((a - X0) / cell - 0.5))
            i1 = int(np.floor((b - X0) / cell - 0.5))
            if i1 >= i0:
                m[j, max(0, i0):min(w, i1 + 1)] = True
    return m


def edt(feat, K):
    """Distance (cells) from every cell to the nearest True cell, exact up to K, else K + 1."""
    H, W = feat.shape
    INF = K + 1
    idx = np.arange(H, dtype=np.int64)[:, None]
    last = np.where(feat, idx, -10**6)
    last = np.maximum.accumulate(last, axis=0)
    nxt = np.where(feat, idx, 10**6)
    nxt = np.minimum.accumulate(nxt[::-1], axis=0)[::-1]
    g = np.minimum(np.minimum(idx - last, nxt - idx), INF).astype(np.float32)
    g2 = g * g
    D = g2.copy()
    for k in range(1, K + 1):
        kk = np.float32(k * k)
        np.minimum(D[:, k:], g2[:, :-k] + kk, out=D[:, k:])
        np.minimum(D[:, :-k], g2[:, k:] + kk, out=D[:, :-k])
    return np.minimum(np.sqrt(D), INF)


def contours(v):
    """Marching squares at level 0 over the grid v (cell centres): polylines in grid units
    (x = column, z = row), each with v > 0 on its left."""
    H, W = v.shape
    p = v > 0
    case = (p[:-1, :-1] * 1) | (p[:-1, 1:] * 2) | (p[1:, 1:] * 4) | (p[1:, :-1] * 8)
    js, is_ = np.nonzero((case > 0) & (case < 15))

    def cross(a, b, va, vb):
        t = va / (va - vb)
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

    seg = {}
    for j, i in zip(js.tolist(), is_.tolist()):
        c = case[j, i]
        v0, v1, v2, v3 = v[j, i], v[j, i + 1], v[j + 1, i + 1], v[j + 1, i]
        # edges: 0 top (v0-v1), 1 right (v1-v2), 2 bottom (v3-v2), 3 left (v0-v3)
        key = {0: ('h', j, i), 1: ('v', j, i + 1), 2: ('h', j + 1, i), 3: ('v', j, i)}
        pt = {
            0: lambda: cross((i, j), (i + 1, j), v0, v1),
            1: lambda: cross((i + 1, j), (i + 1, j + 1), v1, v2),
            2: lambda: cross((i, j + 1), (i + 1, j + 1), v3, v2),
            3: lambda: cross((i, j), (i, j + 1), v0, v3),
        }
        # (from edge, to edge) with the inside (v > 0) on the left of from -> to (x right, z down)
        table = {
            1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 6: [(0, 2)], 7: [(3, 2)],
            8: [(2, 3)], 9: [(2, 0)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)],
        }
        if c in (5, 10):
            mid = (v0 + v1 + v2 + v3) / 4 > 0
            if c == 5:
                pairs = [(3, 2), (1, 0)] if mid else [(3, 0), (1, 2)]
            else:
                pairs = [(0, 3), (2, 1)] if mid else [(0, 1), (2, 3)]
        else:
            pairs = table[c]
        for a, b in pairs:
            seg[key[a]] = (key[b], pt[a](), pt[b]())
    # Orientation check of the table on one segment is done by the caller; link here.
    starts = set(seg.keys())
    ends = {s[0] for s in seg.values()}
    heads = [k for k in starts if k not in ends]
    out = []
    used = set()

    def walk(k):
        line = [seg[k][1]]
        while k in seg and k not in used:
            used.add(k)
            nk, a, b = seg[k]
            line.append(b)
            k = nk
        return line, k

    for k in heads:
        line, _ = walk(k)
        out.append((line, False))
    for k in list(seg.keys()):
        if k in used:
            continue
        line, last = walk(k)
        out.append((line, last == k))
    return out


def simplify(pts, tol):
    """Douglas-Peucker (iterative)."""
    if len(pts) < 3:
        return pts
    P = np.asarray(pts)
    keep = np.zeros(len(P), bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(P) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        ab = P[b] - P[a]
        L = np.hypot(*ab) or 1e-9
        d = np.abs(ab[0] * (P[a + 1:b, 1] - P[a, 1]) - ab[1] * (P[a + 1:b, 0] - P[a, 0])) / L
        k = int(np.argmax(d))
        if d[k] > tol:
            m = a + 1 + k
            keep[m] = True
            stack += [(a, m), (m, b)]
    return P[keep].tolist()


def parks(files):
    """Riverside park outlines (leisure=park named 한강공원 or 선유도) from OSM XML files: one
    group of rings per park (outer and inner rings, filled even-odd)."""
    out = []
    for f in files:
        root = ET.parse(f).getroot()
        node = {n.get('id'): ll(float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
        ways = {w.get('id'): [x.get('ref') for x in w.findall('nd')] for w in root.iter('way')}
        tags = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
        want = lambda t: t.get('leisure') == 'park'
        member_ways = {m.get('ref') for r in root.iter('relation') for m in r.findall('member')}
        for w in root.iter('way'):
            t = tags(w)
            r = ways[w.get('id')]
            if want(t) and w.get('id') not in member_ways and len(r) > 3 and r[0] == r[-1]:
                out.append([[node[i] for i in r[:-1] if i in node]])
        for rel in root.iter('relation'):
            if not want(tags(rel)):
                continue
            group = []
            for role in ('outer', 'inner'):
                parts = [list(ways[m.get('ref')]) for m in rel.findall('member') if m.get('type') == 'way' and (m.get('role') or 'outer') == role and m.get('ref') in ways]
                while parts:
                    cur = parts.pop(0)
                    grown = True
                    while cur[0] != cur[-1] and grown:
                        grown = False
                        for i, p in enumerate(parts):
                            if p[0] == cur[-1]:
                                cur += parts.pop(i)[1:]
                                grown = True
                                break
                            if p[-1] == cur[-1]:
                                cur += parts.pop(i)[::-1][1:]
                                grown = True
                                break
                    if cur[0] == cur[-1] and len(cur) > 3:
                        group.append([node[i] for i in cur[:-1] if i in node])
            if group:
                out.append(group)
    return out


def main():
    src, prefix = sys.argv[1], sys.argv[2]
    park_files = sys.argv[3:]
    river = json.load(open(src, encoding='utf8'))
    water = river['water']
    isl = river['islands']
    high, low = [], []
    for r in isl:
        if any(inside_ring(r, *ll(*p)) for p in HIGH.values()):
            high.append(r)
        else:
            low.append(r)
    xs = [p[0] for p in water]
    zs = [p[1] for p in water]
    X0, X1 = math.floor(min(xs)), math.ceil(max(xs))
    Z0, Z1 = math.floor(min(zs) / 8) * 8 - 64, math.ceil(max(zs) / 8) * 8 + 64
    W = int(round((X1 - X0) / C))
    H = int(round((Z1 - Z0) / C))
    print('raster', W, 'x', H)
    cut = raster([water], X0, Z0, W, H, C) & ~raster(high, X0, Z0, W, H, C)
    # Pad by copying the edge cells: the river runs on past the box's ends.
    P = 40
    cut = np.pad(cut, P, mode='edge')
    # opening by 20 m (closes narrow water), then closing by 5 m (cuts thin land spikes)
    R1, R2 = 10, 3
    er = edt(~cut, R1 + 1) > R1
    cut = edt(er, R1 + 1) <= R1
    di = edt(cut, R2 + 1) <= R2
    cut = ~(edt(~di, R2 + 1) <= R2)
    K = 18
    din = edt(~cut, K)  # in the water: cells to land
    dout = edt(cut, K)  # on land: cells to water
    sdf = np.where(cut, din - 0.5, -(dout - 0.5)) * C  # metres, + over the river
    sdf_c = sdf[P:-P, P:-P]
    # Banks: contours of the signed distance, in the unpadded box (open where they leave it).
    banks, closed = [], []
    for line, ring in contours(sdf_c):
        pts = [(X0 + (x + 0.5) * C, Z0 + (z + 0.5) * C) for x, z in line]
        if ring:
            pts = pts[:-1]
        L = sum(math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) for k in range(len(pts) - 1))
        if L < 30:
            continue
        if ring:
            # two halves, so the simplification has distinct ends
            n = len(pts) // 2
            pts = simplify(pts[:n + 1], 0.35)[:-1] + simplify(pts[n:] + [pts[0]], 0.35)[:-1]
        else:
            pts = simplify(pts, 0.35)
        if len(pts) < (3 if ring else 2):
            print('dropped a degenerate bank', ring, L)
            continue
        # the water on the left (x east, z south: left of the direction d is (d.z, -d.x))
        (ax, az), (bx, bz) = pts[0], pts[1]
        dx, dz = bx - ax, bz - az
        l = math.hypot(dx, dz) or 1
        mx, mz = (ax + bx) / 2 + dz / l * 3, (az + bz) / 2 - dx / l * 3
        i, j = int((mx - X0) / C), int((mz - Z0) / C)
        if 0 <= i < W and 0 <= j < H and sdf_c[j, i] < 0:
            pts = pts[::-1]
        banks.append([round(v, 1) for p in pts for v in p])
        closed.append(ring)
    # Shipped raster: 2 x 2 blocks of the 2 m one.
    h2, w2 = H // 2, W // 2
    s4 = sdf_c[:h2 * 2, :w2 * 2].reshape(h2, 2, w2, 2).mean((1, 3))
    R = np.clip(np.round(128 + s4 * 4), 0, 255).astype(np.uint8)
    G = np.zeros_like(R)
    pk = parks(park_files)
    pm = np.zeros((h2, w2), bool)
    for g in pk:
        pm |= raster(g, X0, Z0, w2, h2, OUT_CELL)
    B = (pm * 255).astype(np.uint8)
    Image.fromarray(np.stack([R, G, B], -1), 'RGB').save(prefix + '.riversdf.png', optimize=True)
    rnd = lambda r: [round(v, 1) for p in r for v in p]
    doc = {
        '_doc': 'The Han\'s banks for the 3D world (tools/world/river_geo.py), from ' + src.split('/')[-1] + ' (OpenStreetMap relation 152336) and the riverside parks (OpenStreetMap leisure=park), (c) OpenStreetMap contributors, ODbL 1.0.',
        'box': [X0, Z0, X0 + w2 * OUT_CELL, Z0 + h2 * OUT_CELL],
        'cell': OUT_CELL,
        'banks': banks,
        'closed': closed,
        'low': [rnd(r) for r in low],
    }
    json.dump(doc, open(prefix + '.riverbank.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('banks', [(len(b) // 2, c) for b, c in zip(banks, closed)], 'low islands', len(low), 'high', len(high), 'parks', len(pk))


main()
