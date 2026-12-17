#!/usr/bin/env python3
"""Station layouts from the 서울교통공사 official station drawings (역사 도면, 2D plans and 3D floor
models of Lines 1-5, 7, 8). Usage (run with python3 -I; the drawings are reference only and are
never committed):

    flrpln_layout.py <flrpln dir> <station_dump.json> <out.rs> <report.json> [code ...]

Inputs
  <flrpln dir>/inventory.json         code -> name, floors, plan centre
  <flrpln dir>/raw/2D/<code>/*.shp    per-floor plan polygons, EPSG:4326 (georeferenced)
  <flrpln dir>/raw/3D/<code>/*.glb    per-floor models in their own frame and units (no geo-
                                      reference), node name prefixes: flr floor, cel ceiling,
                                      str / stl stairs and escalators, psd platform screen doors
  station_dump.json                   the game's current stations (examples/station_dump.rs): which
                                      stations the game builds, and the before figures

What it does, per station that the game builds (same line and name, within 400 m):
  1. Fits the station's 3D floor models onto its 2D plan: one similarity transform (scale,
     rotation, optional mirror, translation) for all floors, minimising a symmetric chamfer
     distance between the models' floor/ceiling vertices and the plan's edges. The models are
     drawn at about 1:2.7-1:3.1 (fitted per station); the plan is in metres.
  2. Platform: the screen-door panels (psd) of the platform floor's model. Their principal axis
     is the track axis; their spread along it the platform length; the station-wide frame is
     centred on them. Island or side: whether the platform stairs (stl) stand between the two
     screen-door lines or outside them.
  3. Platform stairs: each stl / str run of the platform floor with a length along the axis
     (lifts, which have none, are left out): its middle along the axis, across it, its length,
     and which way is up (the end whose vertices stand higher). Runs side by side (a stair and
     its escalator) are one well.
  4. Concourse: the floor above the platform (the gate level of most stations), rasterised from
     its model's floor triangles at the floor's height: along the axis, the longest stretch over
     the platform band where at least 6 m of floor stands, starting from the wells.

Output: a Rust table (crates/kta-core/src/station_plan.rs) the core reads where it builds a
station box, and a JSON report with the fit residual, the figures and the game's before figures.
Everything is in the game's local metres (x east, z south from the map origin); yaw is the game's
(local z = (sin yaw, cos yaw)), folded so sin(yaw) >= 0 like the core folds track axes.
"""
import csv, glob, json, math, os, struct, sys

import numpy as np
from scipy.optimize import minimize
from scipy.spatial import cKDTree

import shapefile  # pyshp

LAT0, LON0 = 37.5572933, 126.9254895
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
CAP = 15.0


# ---------------------------------------------------------------- reading


def plan_rings(shp):
    r = shapefile.Reader(shp[:-4])
    out = []
    for s in r.shapes():
        pts = np.array([((x - LON0) * KX, -(y - LAT0) * KZ) for x, y in s.points])
        parts = list(s.parts) + [len(s.points)]
        for a, b in zip(parts[:-1], parts[1:]):
            if b - a >= 3:
                out.append(pts[a:b])
    return out


def _glb(path):
    b = open(path, 'rb').read()
    magic, _, ln = struct.unpack_from('<III', b, 0)
    assert magic == 0x46546C67, path
    off, js, bn = 12, None, None
    while off < ln:
        cl, ct = struct.unpack_from('<II', b, off)
        chunk = b[off + 8: off + 8 + cl]
        if ct == 0x4E4F534A:
            js = json.loads(chunk)
        elif ct == 0x004E4942:
            bn = chunk
        off += 8 + cl
    return js, bn


def _acc(js, bn, i):
    a = js['accessors'][i]
    bv = js['bufferViews'][a['bufferView']]
    comp = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    size = np.dtype(comp).itemsize * n
    if stride and stride != size:
        raw = np.frombuffer(bn, dtype=np.uint8, count=stride * a['count'], offset=start).reshape(a['count'], stride)
        return raw[:, :size].copy().view(comp).reshape(a['count'], n)
    return np.frombuffer(bn, dtype=comp, count=a['count'] * n, offset=start).reshape(a['count'], n)


def _mat(node):
    if 'matrix' in node:
        return np.array(node['matrix']).reshape(4, 4).T
    m = np.eye(4)
    t = node.get('translation', [0, 0, 0])
    x, y, z, w = node.get('rotation', [0, 0, 0, 1])
    s = node.get('scale', [1, 1, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m[:3, :3] = R * np.array(s)
    m[:3, 3] = t
    return m


def model_meshes(path):
    """(top-level node name, vertices Nx3 in the model frame, triangles Mx3) per primitive."""
    js, bn = _glb(path)
    nodes = js['nodes']
    out = []

    def walk(i, parent, top):
        n = nodes[i]
        m = parent @ _mat(n)
        name = top or n.get('name', '')
        if 'mesh' in n:
            for p in js['meshes'][n['mesh']]['primitives']:
                v = _acc(js, bn, p['attributes']['POSITION']).astype(np.float64)
                v = (m[:3, :3] @ v.T).T + m[:3, 3]
                t = _acc(js, bn, p['indices']).reshape(-1, 3).astype(np.int64) if 'indices' in p else np.arange(len(v) - len(v) % 3).reshape(-1, 3)
                out.append((n.get('name', '') if not top else top, v, t))
        for c in n.get('children', []):
            walk(c, m, name if kind(name) != 'etc' else None)

    for i in js['scenes'][js.get('scene', 0)]['nodes']:
        walk(i, np.eye(4), None)
    return out


def kind(name):
    """What a node is, from its name's prefix (the lines' models name them differently: Lines 1-4
    flr / cel / str / stl / psd, Line 7 FLR / CEI / STA / ESC / PSD; Line 5 names only floors and
    ceilings)."""
    k = name[:3].lower()
    if k in ('stl', 'str', 'sta', 'esc'):
        return 'stair'
    if k == 'cei':
        return 'cel'
    if k in ('flr', 'cel', 'psd'):
        return k
    return 'etc'


# ---------------------------------------------------------------- fitting


def edge_samples(rings, step=0.5):
    pts = []
    for p in rings:
        for a, b in zip(p, np.roll(p, -1, axis=0)):
            n = max(1, int(np.linalg.norm(b - a) / step))
            t = np.linspace(0, 1, n, endpoint=False)[:, None]
            pts.append(a + (b - a) * t)
    return np.concatenate(pts)


def pca(p):
    c = p.mean(0)
    w, e = np.linalg.eigh(np.cov((p - c).T))
    a = e[:, np.argmax(w)]
    return c, math.atan2(a[1], a[0])


def xf(p, s, th, mir, tx, tz):
    q = p.copy()
    if mir:
        q[:, 1] = -q[:, 1]
    c, sn = math.cos(th), math.sin(th)
    return np.stack([s * (c * q[:, 0] - sn * q[:, 1]) + tx, s * (sn * q[:, 0] + c * q[:, 1]) + tz], 1)


def sub(p, n, seed):
    return p if len(p) <= n else p[np.random.default_rng(seed).choice(len(p), n, replace=False)]


def cost(floors, x, mir):
    if not (0.2 < x[0] < 1.2):
        return 1e3
    tot = 0.0
    for src, tree, dsub in floors:
        q = xf(src, x[0], x[1], mir, x[2], x[3])
        d, _ = tree.query(q, distance_upper_bound=CAP)
        d2, _ = cKDTree(q).query(dsub, distance_upper_bound=CAP)
        tot += 0.5 * (np.mean(np.minimum(d, CAP)) + np.mean(np.minimum(d2, CAP)))
    return tot / len(floors)


def fit(floors):
    allsrc = np.concatenate([f[0] for f in floors])
    alldst = np.concatenate([f[2] for f in floors])
    cs, a_s = pca(allsrc)
    cd, a_d = pca(alldst)
    cands = []
    for mir in (False, True):
        for flip in (0, math.pi):
            for s0 in (0.30, 1 / 3, 0.365, 0.40, 0.55, 0.7, 0.85, 1.0):
                th0 = a_d - (-a_s if mir else a_s) + flip
                t0 = cd - xf(allsrc, s0, th0, mir, 0, 0).mean(0)
                x0 = np.array([s0, th0, t0[0], t0[1]])
                cands.append((cost(floors, x0, mir), x0, mir))
    cands.sort(key=lambda c: c[0])
    best = None
    for _, x0, mir in cands[:5]:
        simplex = x0 + np.vstack([np.zeros(4), np.diag([x0[0] * 0.03, 0.03, 6, 6])])
        r = minimize(lambda x: cost(floors, x, mir), x0, method='Nelder-Mead', options={'xatol': 1e-4, 'fatol': 1e-4, 'maxiter': 2500, 'initial_simplex': simplex})
        if best is None or r.fun < best[0]:
            best = (r.fun, (r.x[0], r.x[1], mir, r.x[2], r.x[3]))
    return best


# ---------------------------------------------------------------- per station


def floor_files(root, code):
    out = []
    for shp in sorted(glob.glob(os.path.join(root, 'raw/2D', code, '*.shp'))):
        fl = os.path.basename(shp)[:-4].split('_')[-1]
        g = [p for p in glob.glob(os.path.join(root, 'raw/3D', code, '*.glb')) if p.lower().endswith('_' + fl.lower() + '.glb')]
        out.append((fl, shp, g[0] if g else None))
    return out


def basement(fl):
    """B2F -> 2, 1F -> -1 (above ground), else 0."""
    f = fl.upper()
    if f.startswith('B') and f[1:-1].isdigit():
        return int(f[1:-1])
    if f[:-1].isdigit():
        return -int(f[:-1])
    return 0


def fold(yaw):
    if math.sin(yaw) < 0:
        return yaw + math.pi
    return yaw % (2 * math.pi)


def to_local(p, c, yaw):
    """World xz -> the frame's (x across, z along), as Space::local."""
    s, co = math.sin(yaw), math.cos(yaw)
    d = p - c
    return np.stack([d[:, 0] * co - d[:, 1] * s, d[:, 0] * s + d[:, 1] * co], 1)


def to_world(l, c, yaw):
    s, co = math.sin(yaw), math.cos(yaw)
    return np.stack([c[0] + co * l[:, 0] + s * l[:, 1], c[1] - s * l[:, 0] + co * l[:, 1]], 1)


def station(root, code):
    files = [f for f in floor_files(root, code) if f[2]]
    if not files:
        return None
    floors, models = [], {}
    for fl, shp, glb in files:
        ms = model_meshes(glb)
        models[fl] = ms
        v = [m[1] for m in ms if kind(m[0]) in ('flr', 'cel')] or [m[1] for m in ms]
        src = sub(np.concatenate(v)[:, [0, 2]], 1500, 0)
        dst = edge_samples(plan_rings(shp))
        floors.append((src, cKDTree(dst), sub(dst, 1500, 1)))
    res, (s, th, mir, tx, tz) = fit(floors)
    W = lambda v: xf(v[:, [0, 2]], s, th, mir, tx, tz)

    # platform floor: the one with the most screen-door panels, else the deepest
    npsd = {f: sum(1 for m in models[f] if kind(m[0]) == 'psd') for f in models}
    pf = max(models, key=lambda f: (npsd[f], basement(f)))
    psd = {}
    for name, v, _ in models[pf]:
        if kind(name) == 'psd':
            psd.setdefault(name, []).append(v)
    source = 'psd'
    if len(psd) >= 8:
        pc = np.array([W(np.concatenate(vs)).mean(0) for vs in psd.values()])
    else:
        # no screen doors named (Line 5's models name only floors and ceilings): the floors alone
        # did not place the platform reliably (공덕: 7.8 m residual, a 458 m 'platform'), so the
        # game keeps its own layout there
        return {'code': code, 'residual': res, 'scale': s, 'skip': 'no screen doors in the model'}
    c, a = pca(pc)
    # pca's angle is atan2(dz, dx) of the axis; the game's yaw is atan2(dx, dz)
    yaw = fold(math.atan2(math.cos(a), math.sin(a)))
    l = to_local(pc, c, yaw)
    z0, z1 = np.percentile(l[:, 1], 1), np.percentile(l[:, 1], 99)
    gap_w, xm = 0.0, float(np.median(l[:, 0]))
    if source == 'psd':
        # centred between the two lines of doors across the axis
        xs = np.sort(l[:, 0])
        gap = np.argmax(np.diff(xs))
        xa, xb = xs[:gap + 1], xs[gap + 1:]
        xm = 0.5 * (np.median(xa) + np.median(xb))
        gap_w = float(np.median(xb) - np.median(xa))
    c = to_world(np.array([[xm, 0.5 * (z0 + z1)]]), c, yaw)[0]
    half_len = 0.5 * (z1 - z0)

    # platform flights: the stair / escalator geometry of the platform floor, split into pieces
    # that touch, pieces within 0.8 m of each other one run
    runs = stair_runs(models[pf], W, c, yaw)
    wells = []
    for q, y in runs:
        zlo, zhi = np.percentile(q[:, 1], 2), np.percentile(q[:, 1], 98)
        xlo, xhi = np.percentile(q[:, 0], 2), np.percentile(q[:, 0], 98)
        if zhi - zlo < 4.0 or (xhi - xlo) > (zhi - zlo) or np.ptp(y) < 1e-3:
            continue  # a lift, a run across the axis, or flat
        if zlo < -half_len - 3.0 or zhi > half_len + 3.0 or abs(0.5 * (xlo + xhi)) > gap_w * 0.5 + 12.0:
            continue  # off the platform: a transfer passage's escalators, another line's stair
        k = np.polyfit(q[:, 1], y, 1)[0]
        wells.append({'z': float(0.5 * (zlo + zhi)), 'x': float(0.5 * (xlo + xhi)), 'len': float(zhi - zlo), 'w': float(xhi - xlo), 'up': 1 if k > 0 else -1})
    wells.sort(key=lambda w: w['z'])
    island = None
    if source == 'psd' and wells:
        inside = sum(1 for w in wells if abs(w['x']) < gap_w * 0.5)
        island = inside * 2 >= len(wells)

    # concourse: the floor above the platform floor
    hall = None
    above = sorted([f for f in models if basement(f) < basement(pf)], key=lambda f: -basement(f))
    if above:
        hf = above[0]
        grid = floor_cells(models[hf], W, c, yaw)
        if grid:
            band = 14
            zs = {}
            for (gx, gz) in grid:
                if -band <= gx < band:
                    zs[gz] = zs.get(gz, 0) + 1
            if zs:
                mid = int(round(np.mean([w['z'] for w in wells]))) if wells else 0
                best = None
                z, zmax = min(zs), max(zs)
                while z <= zmax:
                    if zs.get(z, 0) >= 6:
                        e = z
                        while e + 1 <= zmax and zs.get(e + 1, 0) >= 6:
                            e += 1
                        score = (z <= mid <= e, e - z)
                        if best is None or score > best[0]:
                            best = (score, z, e)
                        z = e + 1
                    else:
                        z += 1
                if best:
                    xs_in = [gx for (gx, gz) in grid if best[1] <= gz <= best[2] and -band <= gx < band]
                    hall = {'floor': hf, 'z0': float(best[1]), 'z1': float(best[2] + 1), 'x0': float(np.percentile(xs_in, 5)), 'x1': float(np.percentile(xs_in, 95) + 1), 'area': len(grid)}
    return {
        'code': code, 'residual': float(res), 'scale': float(s), 'rot': math.degrees(th) % 360, 'mirror': bool(mir),
        'platform_floor': pf, 'source': source, 'c': [float(c[0]), float(c[1])], 'yaw': float(yaw), 'half_len': float(half_len),
        'gap': gap_w, 'island': island, 'wells': [{k: w[k] for k in ('z', 'x', 'len', 'up', 'w')} for w in wells],
        'hall': hall,
    }


def floor_cells(ms, W, c, yaw):
    """1 m cells covered by a floor model's floor triangles at the floor's own height (the most
    common vertex height), in world coordinates (c None) or the frame (c, yaw)."""
    tris = [(v, t) for n, v, t in ms if kind(n) == 'flr' and len(t)]
    if not tris:
        return set()
    ally = np.concatenate([v[:, 1] for v, _ in tris])
    hist, edges = np.histogram(ally, bins=200)
    yf = edges[np.argmax(hist)]
    tol = (edges[1] - edges[0]) * 2 + 0.3
    grid = set()
    for v, t in tris:
        tv = v[t]
        ok = np.all(np.abs(tv[:, :, 1] - yf) < tol, axis=1)
        for tri in tv[ok]:
            q = W(tri)
            if c is not None:
                q = to_local(q, c, yaw)
            lo, hi = np.floor(q.min(0)).astype(int), np.ceil(q.max(0)).astype(int)
            if hi[1] - lo[1] > 600 or hi[0] - lo[0] > 600:
                continue
            xsx, zsz = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5)
            P = np.stack([xsx.ravel(), zsz.ravel()], 1)
            inn = _in_tri(P, q)
            for px, pz in P[inn]:
                grid.add((int(math.floor(px)), int(math.floor(pz))))
    return grid


def stair_runs(ms, W, c, yaw):
    """The stair / escalator geometry of a floor model as runs: connected pieces (shared vertex
    indices), then pieces whose boxes in the frame come within 0.8 m merged. Each run: its
    vertices in the frame (x, z) and their model heights."""
    pieces = []
    for n, v, t in ms:
        if kind(n) != 'stair' or len(t) == 0:
            continue
        par = np.arange(len(v))

        def find(i):
            while par[i] != i:
                par[i] = par[par[i]]
                i = par[i]
            return i
        for a, b, cc in t:
            ra, rb, rc = find(a), find(b), find(cc)
            par[rb] = ra
            par[rc] = ra
        roots = np.array([find(i) for i in range(len(v))])
        q = to_local(W(v), c, yaw)
        for r in np.unique(roots):
            m = roots == r
            if m.sum() >= 3:
                pieces.append([q[m], v[m, 1]])
    # merge by boxes
    boxes = [np.array([p[0][:, 0].min(), p[0][:, 0].max(), p[0][:, 1].min(), p[0][:, 1].max()]) for p in pieces]
    alive = [True] * len(pieces)
    changed = True
    while changed:
        changed = False
        for i in range(len(pieces)):
            if not alive[i]:
                continue
            for j in range(i + 1, len(pieces)):
                if not alive[j]:
                    continue
                a, b = boxes[i], boxes[j]
                if a[0] - 0.8 <= b[1] and b[0] - 0.8 <= a[1] and a[2] - 0.8 <= b[3] and b[2] - 0.8 <= a[3]:
                    pieces[i] = [np.concatenate([pieces[i][0], pieces[j][0]]), np.concatenate([pieces[i][1], pieces[j][1]])]
                    boxes[i] = np.array([min(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3])])
                    alive[j] = False
                    changed = True
    return [tuple(p) for p, ok in zip(pieces, alive) if ok]


def _in_tri(P, t):
    a, b, c = t
    def cr(p, q, r):
        return (q[0] - p[0]) * (r[:, 1] - p[1]) - (q[1] - p[1]) * (r[:, 0] - p[0])
    d1, d2, d3 = cr(a, b, P), cr(b, c, P), cr(c, a, P)
    neg = (d1 < 0) | (d2 < 0) | (d3 < 0)
    pos = (d1 > 0) | (d2 > 0) | (d3 > 0)
    return ~(neg & pos)


# ---------------------------------------------------------------- game matching and output


def line_of(root, code):
    for m in glob.glob(os.path.join(root, 'raw/3D', code, '*.csv')) + glob.glob(os.path.join(root, 'raw/2D', code, '*.csv')):
        with open(m, encoding='utf-8-sig') as f:
            return int(next(csv.DictReader(f))['LINE_NO'])
    return None


def key(n):
    n = n.split('(')[0].strip()
    if len(n) > 2 and n.endswith('역'):
        n = n[:-1]
    return {'을지로3가': '을지3가', '을지로4가': '을지4가'}.get(n, n)


def main():
    root, dump, out_rs, out_json = sys.argv[1:5]
    only = set(sys.argv[5:])
    inv = json.load(open(os.path.join(root, 'inventory.json')))
    game = json.load(open(dump))
    boxes = []
    for st in game['stations']:
        for ln in st['lines']:
            boxes.append({'name': st['name'], 'line': ln['line'], 'x': st['x'] + ln['x'], 'z': st['z'] + ln['z'], 'yaw': ln['yaw'], 'real': ln.get('real'),
                          'spaces': [sp for sp in st['spaces']], 'sx': st['x'], 'sz': st['z']})
    rows = []
    for code, v in sorted(inv.items()):
        if only and code not in only:
            continue
        if not v.get('c'):
            continue
        line = line_of(root, code)
        cands = [b for b in boxes if b['line'] == line and key(b['name']) == key(v['name']) and math.hypot(b['x'] - v['c'][0], b['z'] - v['c'][1]) < 400]
        if not cands:
            continue
        b = cands[0]
        if b['real'] is not None and b['real'] < 4.0:
            print(code, v['name'], 'elevated or at grade: skipped', flush=True)
            continue
        r = station(root, code)
        if r is None or 'skip' in r:
            print(code, v['name'], 'skipped', r and r.get('skip'), flush=True)
            continue
        r['name'], r['line'] = v['name'], line
        # before: the game's platform space of this line (kind 3 nearest the box centre)
        plats = [sp for sp in b['spaces'] if sp[8] == 3]
        if plats:
            bp = min(plats, key=lambda sp: math.hypot(b['sx'] + sp[0] - b['x'], b['sz'] + sp[1] - b['z']))
            gx, gz = b['sx'] + bp[0], b['sz'] + bp[1]
            gy = fold(bp[2])
            dyaw = math.degrees(abs((gy - r['yaw'] + math.pi / 2) % math.pi - math.pi / 2))
            r['before'] = {'x': gx, 'z': gz, 'yaw': gy, 'half_len': bp[4], 'offset': math.hypot(gx - r['c'][0], gz - r['c'][1]), 'dyaw': dyaw}
        rows.append(r)
        print(f"{code} {v['name']} L{line}: residual {r['residual']:.2f} m, platform {2 * r['half_len']:.0f} m { {True: 'island', False: 'side', None: '?'}[r['island']]} ({r['source']}) gap {r['gap']:.1f}, wells {len(r['wells'])}, hall {r['hall'] and (round(r['hall']['z0']), round(r['hall']['z1']))}, before offset {r.get('before', {}).get('offset', -1):.0f} m dyaw {r.get('before', {}).get('dyaw', -1):.1f}", flush=True)
    json.dump(rows, open(out_json, 'w'), ensure_ascii=False, indent=1)
    write_rs(rows, out_rs)


def write_rs(rows, path):
    o = ['// Generated by tools/world/flrpln_layout.py from the 서울교통공사 official station drawings (역사 도면,',
         '// 2D plans and 3D floor models; licence of the drawings unconfirmed, see docs/licenses.md). Do not',
         '// edit by hand. In the game\'s local metres; the frame is centred on the platform\'s screen doors,',
         '// yaw as Space::yaw (local z = (sin, cos)), folded so sin(yaw) >= 0.',
         '// (line, station, centre x, z, yaw, platform half length, platform form (0 side platforms, 1 island,',
         '//  2 not in the drawing: the depth table\'s), screen-door gap (0 where the drawing has no doors),',
         '//  concourse along the axis z0, z1 and across it x0, x1 (0, 0, 0, 0 where the drawing has none),',
         '//  platform stair wells (middle along the axis, across it, length, +1 where up is towards +z),',
         '//  fit residual m)',
         'pub type PlanWell = (f32, f32, f32, i8);',
         'pub type PlanRow = (u8, &\'static str, f32, f32, f32, f32, u8, f32, [f32; 4], &\'static [PlanWell], f32);',
         'pub const STATION_PLAN: &[PlanRow] = &[']
    for r in rows:
        h = r['hall']
        hv = f"[{h['z0']:.1f}, {h['z1']:.1f}, {h['x0']:.1f}, {h['x1']:.1f}]" if h else '[0.0, 0.0, 0.0, 0.0]'
        ws = ', '.join(f"({w['z']:.1f}, {w['x']:.1f}, {w['len']:.1f}, {w['up']})" for w in r['wells'])
        o.append(f"    ({r['line']}, \"{key(r['name'])}\", {r['c'][0]:.1f}, {r['c'][1]:.1f}, {r['yaw']:.4f}, {r['half_len']:.1f}, { {True: 1, False: 0, None: 2}[r['island']]}, {r['gap']:.1f}, {hv}, &[{ws}], {r['residual']:.2f}),")
    o.append('];')
    open(path, 'w').write('\n'.join(o) + '\n')


if __name__ == '__main__':
    main()
