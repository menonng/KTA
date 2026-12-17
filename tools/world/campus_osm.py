"""University campuses for web/src/render/campus.ts and the core (crates/kta-core/src/campus.rs).

The fictional 무악대학교 (毋岳大學校) has four campuses on the sites of four real universities
(docs/brand-bible.md 3.10): 연희캠, 이화캠, 서강캠 and 조양캠. The other colleges inside the map
keep their grounds and get a name stone with their fictional names. Nothing of the real
institutions' names, marks or signs is written out.

Reads (raw, never committed; docs/implementation-plan.md (58)):
  <osm dir>/*.osm   OpenStreetMap API extracts round each campus (/api/0.6/map): the campus
                    outlines (ways and multipolygon relations), the landmark sites (way ids
                    below), the paths
  <dump dir>/*.json what the game's own tiles hold round each campus
                    (crates/kta-core/examples/site_dump.rs: buildings, roads), so that the
                    landmarks stand on the tiles' own footprints and nothing is put on a lane

Writes web/public/data/<region>.campus.json:
  flat    for the core (`campus::parse_flat`): the campus outlines with their facade looks, and
          a point inside each generated building a landmark replaces
  sites   one per campus: name, centre, reach, landmark specs (in game metres: x east, z south of
          the map origin, the projection of tools/world/river_geo.py), name stones, hedges, trees,
          and the collision boxes the client adds (x, z, yaw, half width, half depth, height:
          local +x is (cos yaw, -sin yaw), local +z is (sin yaw, cos yaw), World::add_obstacles)
and, with --obs <file>, the same boxes one per line for the lane checks (PARKOBS=<file>).

Usage: python3 -I tools/world/campus_osm.py <osm dir[,dir..]> <dump dir> <web/public/data> [--obs f]
"""
import glob
import json
import math
import os
import sys
import xml.etree.ElementTree as ET

ORIGIN = (37.5572933, 126.9254895)
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574

LOOK = {'yeonhui': 0, 'ihwa': 1, 'seogang': 2, 'joyang': 3, 'plain': 4}


def loc(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


# ---------------------------------------------------------------- OSM
class Osm:
    def __init__(self, paths):
        self.nodes, self.ways, self.rels = {}, {}, {}
        for p in paths:
            root = ET.parse(p).getroot()
            for n in root.iter('node'):
                if n.get('lat'):
                    self.nodes[n.get('id')] = loc(float(n.get('lat')), float(n.get('lon')))
            for w in root.iter('way'):
                self.ways[w.get('id')] = ([nd.get('ref') for nd in w.iter('nd')], {t.get('k'): t.get('v') for t in w.iter('tag')})
            for r in root.iter('relation'):
                mem = [(m.get('type'), m.get('ref'), m.get('role')) for m in r.iter('member')]
                self.rels[r.get('id')] = (mem, {t.get('k'): t.get('v') for t in r.iter('tag')})

    def way(self, wid):
        refs, _ = self.ways[wid]
        return [self.nodes[r] for r in refs if r in self.nodes]

    def rings(self, key):
        """Outer rings of a way ('w123') or a multipolygon relation ('r123')."""
        if key[0] == 'w':
            p = self.way(key[1:])
            return [p[:-1] if p and p[0] == p[-1] else p]
        mem, _ = self.rels[key[1:]]
        segs = [self.ways[ref][0][:] for t, ref, role in mem if t == 'way' and role in ('outer', '') and ref in self.ways]
        out = []
        while segs:
            ring = segs.pop(0)
            grown = True
            while grown and ring[0] != ring[-1]:
                grown = False
                for i, s in enumerate(segs):
                    if s[0] == ring[-1]:
                        ring += s[1:]
                    elif s[-1] == ring[-1]:
                        ring += s[::-1][1:]
                    elif s[-1] == ring[0]:
                        ring = s[:-1] + ring
                    elif s[0] == ring[0]:
                        ring = s[::-1][:-1] + ring
                    else:
                        continue
                    segs.pop(i)
                    grown = True
                    break
            pts = [self.nodes[r] for r in ring if r in self.nodes]
            if len(pts) > 3:
                out.append(pts[:-1] if pts[0] == pts[-1] else pts)
        return out


# ---------------------------------------------------------------- geometry
def inpoly(x, z, p):
    c = False
    j = len(p) - 1
    for i in range(len(p)):
        xi, zi = p[i]
        xj, zj = p[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi:
            c = not c
        j = i
    return c


def seg_dist(px, pz, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dz * dz or 1e-9
    t = max(0.0, min(1.0, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2))
    return math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t)


def poly_dist(px, pz, p):
    return min(seg_dist(px, pz, p[i], p[(i + 1) % len(p)]) for i in range(len(p)))


def centroid(p):
    return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))


def obb(p):
    """Smallest box over the edge directions: centre, unit u (long), length, depth."""
    best = None
    n = len(p)
    for i in range(n):
        ax, az = p[i]
        bx, bz = p[(i + 1) % n]
        ux, uz = bx - ax, bz - az
        l = math.hypot(ux, uz)
        if l < 2:
            continue
        ux, uz = ux / l, uz / l
        us = [q[0] * ux + q[1] * uz for q in p]
        vs = [-q[0] * uz + q[1] * ux for q in p]
        a = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or a < best[0]:
            best = (a, ux, uz, min(us), max(us), min(vs), max(vs))
    _, ux, uz, u0, u1, v0, v1 = best
    if v1 - v0 > u1 - u0:
        ux, uz = -uz, ux
        us = [q[0] * ux + q[1] * uz for q in p]
        vs = [-q[0] * uz + q[1] * ux for q in p]
        u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
    return (cu * ux - cv * uz, cu * uz + cv * ux), (ux, uz), u1 - u0, v1 - v0


def r1(v):
    return round(v, 2)


# ---------------------------------------------------------------- the tiles' own map
class Tiles:
    def __init__(self, ddir):
        self.blds, self.roads = {}, []
        seen = set()
        for f in sorted(glob.glob(os.path.join(ddir, '*.json'))):
            d = json.load(open(f))
            for b in d['buildings']:
                self.blds[b['i']] = b
            for r in d['roads']:
                key = (r['k'], tuple(tuple(q) for q in r['pts']))
                if key not in seen:
                    seen.add(key)
                    self.roads.append(r)

    def building_at(self, x, z):
        for b in self.blds.values():
            if inpoly(x, z, b['pts']):
                return b
        return None

    def clear(self, x, z, r, foot=False):
        """True when a circle of radius r stands off the buildings and the carriageways (and,
        with foot, the footways' centre lines by r)."""
        for b in self.blds.values():
            p = b['pts']
            if abs(p[0][0] - x) > 300 or abs(p[0][1] - z) > 300:
                continue
            if inpoly(x, z, p) or poly_dist(x, z, p) < r:
                return False
        for rd in self.roads:
            k = rd['k'] & 0x7f
            walk = k in (6, 7)
            if walk and not foot:
                continue
            half = 0.0 if walk else rd['w'] / 2
            p = rd['pts']
            for i in range(len(p) - 1):
                if seg_dist(x, z, p[i], p[i + 1]) < half + r:
                    return False
        return True

    def footways_in(self, test):
        out = []
        for rd in self.roads:
            if rd['k'] & 0x7f in (6, 7) and any(test(q[0], q[1]) for q in rd['pts']):
                out.append(rd['pts'])
        return out


# ---------------------------------------------------------------- the sites
class Site:
    def __init__(self, sid, name, campus, look):
        self.d = {'id': sid, 'name': name, 'campus': campus, 'look': LOOK[look], 'halls': [], 'stones': [], 'hedges': [], 'trees': [], 'obs': [], 'lawns': [], 'paths': []}
        self.outlines = []
        self.hide = []

    def box(self, x, z, yaw, hw, hd, h):
        self.d['obs'] += [r1(x), r1(z), round(yaw, 4), r1(hw), r1(hd), r1(h)]


def frame_of(c, u):
    """Local (a, b) on axes u and v = (-uz, ux) to map (x, z)."""
    ux, uz = u
    return lambda a, b: (c[0] + a * ux - b * uz, c[1] + a * uz + b * ux)


def yaw_of(nx, nz):
    """The yaw whose local +z is (nx, nz)."""
    return math.atan2(nx, nz)


def hall_from_tile(site, tiles, at, kind, name, **kw):
    """A hall on the tile footprint round point `at`: the footprint, its box frame, and the
    generated building hidden in its favour."""
    b = tiles.building_at(*at)
    if not b:
        raise SystemExit(f'{site.d["id"]} {name}: no tile building at {at}')
    p = b['pts']
    c, u, L, D = obb(p)
    h = {'kind': kind, 'name': name, 'pts': [r1(v) for q in p for v in q], 'c': [r1(c[0]), r1(c[1])], 'u': [round(u[0], 4), round(u[1], 4)], 'L': r1(L), 'D': r1(D), 'th': b['h']}
    h.update(kw)
    site.d['halls'].append(h)
    site.hide.append(centroid(p))
    print(f'  {site.d["id"]} {name}: tile building {b["i"]} h={b["h"]} {L:.1f} x {D:.1f}', file=sys.stderr)
    return h, c, u


def stone(site, tiles, x, z, nx, nz, text, sub):
    """A name stone at (x, z) facing (nx, nz), if it stands clear."""
    if not tiles.clear(x, z, 2.2, foot=True):
        return False
    yaw = yaw_of(nx, nz)
    site.d['stones'].append({'x': r1(x), 'z': r1(z), 'yaw': round(yaw, 4), 't': text, 's': sub})
    site.box(x, z, yaw, 1.5, 0.6, 1.7)
    return True


def stone_near(site, tiles, x, z, text, sub, face=None, reach=24):
    """The clear spot nearest (x, z), facing `face` (else the nearest carriageway)."""
    best = None
    for rr in range(0, reach, 2):
        for k in range(max(1, rr * 2)):
            a = k / max(1, rr * 2) * math.tau
            px, pz = x + math.cos(a) * rr, z + math.sin(a) * rr
            if tiles.clear(px, pz, 2.2, foot=True):
                best = (px, pz)
                break
        if best:
            break
    if not best:
        print(f'  {site.d["id"]}: no clear spot for the name stone near ({x:.0f}, {z:.0f})', file=sys.stderr)
        return
    px, pz = best
    if face is None:
        # towards the nearest carriageway
        bd, bp = 1e9, None
        for rd in tiles.roads:
            if rd['k'] & 0x7f in (6, 7):
                continue
            p = rd['pts']
            for i in range(len(p) - 1):
                d = seg_dist(px, pz, p[i], p[i + 1])
                if d < bd:
                    a, b = p[i], p[i + 1]
                    dx, dz = b[0] - a[0], b[1] - a[1]
                    l2 = dx * dx + dz * dz or 1e-9
                    t = max(0.0, min(1.0, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2))
                    bd, bp = d, (a[0] + dx * t, a[1] + dz * t)
        face = (bp[0] - px, bp[1] - pz) if bp else (0, 1)
    l = math.hypot(*face) or 1
    stone(site, tiles, px, pz, face[0] / l, face[1] / l, text, sub)
    print(f'  {site.d["id"]}: name stone at ({px:.0f}, {pz:.0f})', file=sys.stderr)


def yeonhui(osm, tiles):
    s = Site('yeonhui', '무악대학교', '연희캠퍼스', 'yeonhui')
    s.outlines = osm.rings('r18619603')
    # 무악관: the stone hall with the tower at the head of the quad (the tiles' footprint is a
    # clean 52 x 15 m box); its front looks south down the quad and the avenue.
    h, c, u = hall_from_tile(s, tiles, (1171.1, -1006.8), 'gothic', '무악관', stone='rubble', floors=3, fh=4.1, front=-1, roof='hip',
                             tower={'w': 9.6, 'out': 2.8, 'h': 24.5}, ivy=0.55)
    F = frame_of(c, u)
    # the tower's projection beyond the footprint is solid
    tx, tz = F(0, -h['D'] / 2 - 1.4)
    s.box(tx, tz, yaw_of(*u), 1.4, 4.8, 20)
    # 솔숲관 and 느릅관: the two older halls either side of the quad, facing across it
    hall_from_tile(s, tiles, (1124.1, -970.0), 'gothic', '솔숲관', stone='rubble', floors=2, fh=3.6, front=1, roof='hip', porch={'w': 6.4, 'out': 1.2}, ivy=0.35)
    hall_from_tile(s, tiles, (1194.5, -951.5), 'gothic', '느릅관', stone='rubble', floors=2, fh=4.0, front=1, roof='hip', porch={'w': 6.4, 'out': 1.2}, ivy=0.25)
    # The quad: lawn panels either side of the central walk from 무악관's door, clipped hedges
    # round them (left open where the paths run), pines clipped round at the corners.
    walk_w, cross_v = 5.0, -36.0
    v_near, v_far = -h['D'] / 2 - 6.0, -64.0
    u_half = 24.0
    lawns, hedges = [], []
    for a0, a1 in ((-u_half, -walk_w / 2), (walk_w / 2, u_half)):
        for b0, b1 in ((v_near, cross_v + 2.5), (cross_v - 2.5, v_far)):
            # (b runs negative: away from the hall)
            q = [F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)]
            lawns.append(q)
            for e in range(4):
                p0, p1 = q[e], q[(e + 1) % 4]
                hedges.append((p0, p1))
    s.d['lawns'] = [[r1(v) for p in q for v in p] for q in lawns]
    paths = [[F(-walk_w / 2, v_near + 6), F(walk_w / 2, v_near + 6), F(walk_w / 2, v_far), F(-walk_w / 2, v_far)],
             [F(-u_half, cross_v + 2.5), F(u_half, cross_v + 2.5), F(u_half, cross_v - 2.5), F(-u_half, cross_v - 2.5)]]
    s.d['paths'] = [[r1(v) for p in q for v in p] for q in paths]
    # hedges: inset 0.8 m into the panels, cut where a footway or a walk crosses
    foot = tiles.footways_in(lambda x, z: abs(x - c[0]) < 120 and abs(z - c[1]) < 120)
    for p0, p1 in hedges:
        n = max(1, int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2.0))
        run = []
        for k in range(n + 1):
            t = k / n
            x, z = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            ok = all(seg_dist(x, z, f[i], f[i + 1]) > 1.6 for f in foot for i in range(len(f) - 1)) and tiles.clear(x, z, 0.5)
            if ok:
                run.append((x, z))
            else:
                if len(run) > 1:
                    s.d['hedges'].append([r1(v) for p in (run[0], run[-1]) for v in p])
                run = []
        if len(run) > 1:
            s.d['hedges'].append([r1(v) for p in (run[0], run[-1]) for v in p])
    for hd in s.d['hedges']:
        (x0, z0, x1, z1) = hd
        l = math.hypot(x1 - x0, z1 - z0)
        s.box((x0 + x1) / 2, (z0 + z1) / 2, yaw_of((x1 - x0) / l, (z1 - z0) / l), 0.4, l / 2 + 0.3, 0.9)
    for q in lawns:
        for p in q:
            if tiles.clear(p[0], p[1], 1.0):
                s.d['trees'].append([13, r1(p[0]), r1(p[1]), 0.7])
    # 은행나무길: the avenue from the main gate up to the quad (the tiles' 8 m pedestrian road):
    # a strip of lawn down the middle, granite paving, ginkgoes in rows either side.
    av = osm.way('123432894')
    av = av[::-1]  # from the gate (south) up to the quad
    s.d['avenue'] = {'pts': [r1(v) for p in av for v in p], 'w': 16.0, 'lawn': 2.6}
    acc = 4.0
    for i in range(len(av) - 1):
        a, b = av[i], av[i + 1]
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        t = acc
        while t < l:
            for side in (-1, 1):
                x, z = a[0] + dx * t - dz * 6.2 * side, a[1] + dz * t + dx * 6.2 * side
                if tiles.clear(x, z, 1.6):
                    s.d['trees'].append([7, r1(x), r1(z), 0.86])
                    s.box(x, z, 0, 0.22, 0.22, 3.0)
            t += 9.0
        acc = t - l
    # the name stone at the gate, beside the avenue
    a, b = av[0], av[2]
    l = math.hypot(b[0] - a[0], b[1] - a[1])
    dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
    for side in (1, -1):
        x, z = a[0] + dx * 16 - dz * 10 * side, a[1] + dz * 16 + dx * 10 * side
        if stone(s, tiles, x, z, -dx, -dz, '무악대학교', '연희캠퍼스'):
            break
    else:
        stone_near(s, tiles, a[0] + dx * 16, a[1] + dz * 16, '무악대학교', '연희캠퍼스', (-dx, -dz))
    return s


def ihwa(osm, tiles):
    s = Site('ihwa', '무악대학교', '이화캠퍼스', 'ihwa')
    s.outlines = osm.rings('r6384813')
    # 하늘골: the glass valley cut into the slope from the main gate. The tiles keep the land flat,
    # so the valley floor is the ground and its two wings stand up either side, their roof
    # gardens rising from the gate to the grand stair at the north end (docs (58)).
    A, B = (1782.0, -330.0), (1914.0, -514.0)
    L = math.hypot(B[0] - A[0], B[1] - A[1])
    u = ((B[0] - A[0]) / L, (B[1] - A[1]) / L)
    F = frame_of(A, u)
    v = {'in': 10.5, 'west': 33.0, 'east': 34.0}
    H, ramp, stair = 9.0, 45.0, 22.0
    s.d['valley'] = {'a': [r1(A[0]), r1(A[1])], 'u': [round(u[0], 4), round(u[1], 4)], 'len': r1(L), 'vin': v['in'], 'vw': v['west'], 've': v['east'], 'h': H, 'ramp': ramp, 'stair': stair, 'land': 5.0}
    # the wings are solid, as boxes along them past the ramps (where the gardens slope down to
    # the gate the client keeps the player out of them: sloped solid surfaces, render/campus.ts)
    yaw = yaw_of(*u)
    for side, (b0, b1) in (('w', (-v['west'], -v['in'])), ('e', (v['in'], v['east']))):
        a = ramp
        while a < L + 5.0 - 0.1:
            a1 = min(L + 5.0, a + 12.0)
            hh = H
            x, z = F((a + a1) / 2, (b0 + b1) / 2)
            s.box(x, z, yaw, (b1 - b0) / 2, (a1 - a) / 2, hh)
            a = a1
    # the landing over the stair's head joins the two wings
    x, z = F(L + 2.5, (v['east'] - v['west']) / 2)
    s.box(x, z, yaw, (v['east'] + v['west']) / 2, 2.5, H)
    s.hide.append((1922.6, -487.2))  # the small block (6.6 m, 64 m2) inside the east wing
    # what else of the tiles stands in the wings (reported, for the record)
    for b in tiles.blds.values():
        cb = centroid(b['pts'])
        rel = (cb[0] - A[0], cb[1] - A[1])
        a_, b_ = rel[0] * u[0] + rel[1] * u[1], -rel[0] * u[1] + rel[1] * u[0]
        if -2 < a_ < L + 5 and (-v['west'] < b_ < -v['in'] or v['in'] < b_ < v['east']):
            print(f'  ihwa: tile building {b["i"]} ({cb[0]:.0f}, {cb[1]:.0f}) h={b["h"]} inside a wing', file=sys.stderr)
    # 정림관: the old granite hall up the hill, an H in plan (two gabled pavilions, the range
    # between), the tall gable over its door looking down to the valley.
    hall_from_tile(s, tiles, (1952.9, -580.4), 'gothic', '정림관', stone='granite', floors=3, fh=4.2, front=1, roof='gable',
                   blocks=[[-28.0, -17.0, -15.1, 15.1, 'v'], [16.5, 27.6, -15.0, 15.0, 'v'], [-17.0, 16.6, -8.7, 8.7, 'u']],
                   gable={'w': 8.5, 'out': 1.6, 'h': 21.0}, ivy=0.15)
    stone_near(s, tiles, 1771.0, -318.0, '무악대학교', '이화캠퍼스')
    return s


def seogang(osm, tiles):
    s = Site('seogang', '무악대학교', '서강캠퍼스', 'seogang')
    s.outlines = osm.rings('w224132976')
    # 돛탑: the campus's own landmark spire (ours: two sails of white concrete leaning together
    # over a round pool), where the real campus has its tower by the main gate.
    tw = osm.way('368634298')
    c = centroid(tw)
    s.d['sail'] = {'x': r1(c[0]), 'z': r1(c[1]), 'h': 26.0, 'yaw': round(yaw_of(0.97, 0.26), 4)}
    s.box(c[0], c[1], 0, 2.6, 2.6, 2.0)
    # 노고관: the 1950s main hall, concrete sun-breakers in a deep grid over its glass
    hall_from_tile(s, tiles, (1286.2, 690.8), 'modern', '노고관', floors=4, fh=4.3)
    # 강마루관: a red-brick teaching hall with white concrete floor bands
    hall_from_tile(s, tiles, (1285.9, 796.1), 'brick', '강마루관', floors=5, fh=4.2)
    stone_near(s, tiles, 1104.0, 652.0, '무악대학교', '서강캠퍼스')
    return s


def joyang(osm, tiles):
    s = Site('joyang', '무악대학교', '조양캠퍼스', 'joyang')
    s.outlines = osm.rings('w191231491') + osm.rings('w1176843838')
    # No photographs of this campus were found: its blocks keep the tiles' shapes (they step up
    # the slope on their pads) in the campus's plain tile and render; a name stone at the gate.
    stone_near(s, tiles, 3196.0, -842.0, '무악대학교', '조양캠퍼스')
    return s


# The other colleges inside the map: fictional names (docs/brand-bible.md 3.10), their outlines
# (for the generic campus facades) and a name stone where they meet the street.
OTHERS = [
    # id, name, outline keys (osm), stone near (x, z)
    ('naengcheon', '냉천신학대학교', ['w768481829'], (3236.0, -1050.0)),
    ('geunhwa', '근화대학교', ['w462886441'], (-246.0, -2392.0)),
    ('gyeongseong', '경성성서대학교', ['w463180987'], (-1130.0, -4790.0)),
    ('sukjeong', '숙정여자대학교', ['r20613615'], (3440.0, 1220.0)),
    ('gaeulnae', '가을내예술대학교', [], (2525.0, -598.0)),
    ('hoehyeon', '회현예술대학교', [], (5232.0, -268.0)),
    ('bogwang', '보광기술대학', [], (6262.0, 3224.0)),
]


def main():
    a = sys.argv[1:]
    obs_out = None
    if '--obs' in a:
        i = a.index('--obs')
        obs_out = a[i + 1]
        a = a[:i] + a[i + 2:]
    odir, ddir, data = a[0], a[1], a[2]
    osm = Osm(sorted(f for d in odir.split(',') for f in glob.glob(os.path.join(d, '*.osm'))))
    tiles = Tiles(ddir)
    sites = [yeonhui(osm, tiles), ihwa(osm, tiles), seogang(osm, tiles), joyang(osm, tiles)]
    places = json.load(open(os.path.join(data, 'seoul.places.json')))['places']
    for sid, name, keys, at in OTHERS:
        s = Site(sid, name, '', 'plain')
        for k in keys:
            if k[1:] in (osm.ways if k[0] == 'w' else osm.rels):
                s.outlines += osm.rings(k)
        if not keys:
            # the outline the tiles' places hold, where there is one
            for p in places:
                if p['k'] == 'university' and p['poly'] and math.hypot(p['x'] - at[0], p['z'] - at[1]) < 120:
                    q = p['poly']
                    s.outlines.append([(q[i], q[i + 1]) for i in range(0, len(q) - 2, 2)])
        stone_near(s, tiles, at[0], at[1], name, '')
        sites.append(s)
    flat, hide = [], []
    flat.append(sum(len(s.outlines) for s in sites))
    for s in sites:
        for o in s.outlines:
            flat += [s.d['look'], len(o)] + [r1(v) for p in o for v in p]
        hide += s.hide
    flat.append(len(hide))
    flat += [r1(v) for p in hide for v in p]
    out = {'v': 1, 'flat': flat, 'sites': []}
    obs = []
    for s in sites:
        pts = [p for o in s.outlines for p in o] or [(st['x'], st['z']) for st in s.d['stones']]
        if not pts:
            continue
        xs, zs = [p[0] for p in pts], [p[1] for p in pts]
        s.d['c'] = [r1((min(xs) + max(xs)) / 2), r1((min(zs) + max(zs)) / 2)]
        s.d['r'] = r1(max(math.hypot(p[0] - s.d['c'][0], p[1] - s.d['c'][1]) for p in pts) + 10)
        out['sites'].append(s.d)
        obs += [s.d['obs'][i:i + 6] for i in range(0, len(s.d['obs']), 6)]
    path = os.path.join(data, 'seoul.campus.json')
    with open(path, 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{path}: {len(out["sites"])} sites, {flat[0]} outlines, {len(hide)} buildings replaced, {len(obs)} boxes', file=sys.stderr)
    if obs_out:
        with open(obs_out, 'w') as f:
            for b in obs:
                f.write(' '.join(str(v) for v in b) + '\n')


if __name__ == '__main__':
    main()
