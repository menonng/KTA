# Landmarks of 중구, built in Blender (bpy) and written as GLB (web/public/models/lm_*.glb):
#   sungnyemun    숭례문: dressed-granite base with the arched passage, two-storey timber
#                 pavilion, hipped tile roofs with raised corners, plaster ridges
#   cityhall_old  the 1926 city hall (now the library): rendered walls on a granite ground
#                 floor, centre pavilion with porch, clock tower with a copper cap
#   cityhall_new  the glass city hall behind it. A recent building is a protected work of
#                 architecture, so this is a plain glass slab that only leans forward at the
#                 top: it stands where the real one does, it does not copy its form
#   station_old   the 1925 station (문화역서울284): red brick banded with granite, centre hall
#                 with a great arched window, corner turrets and a dome, long wings
#   bok           the 1912 bank building (화폐박물관): granite, end pavilions, round corner
#                 turrets with copper domes, carriage porch
#   cathedral     명동성당 (1898): brick Gothic, bell tower with a spire, nave, aisles, apse
#   gwanghwamun   광화문 (1865, rebuilt 2010; terrace 2023): pale granite base with three arched
#                 passages, two-storey pavilion of 3 x 2 bays, the terrace (월대) with its stone
#                 railings, the pair of 해치 (sizes and their sources: at the function)
#
# Every model stands on its real footprint: the origin is the footprint centroid, the front
# faces -Y and +X is to the right of someone looking at the front. Sizes come from the OSM
# outlines; heights from the published figures. No photographs were traced.
#
# Materials are exported by name and bound to shared CC0 photo textures by the game
# (web/src/render/landmarks.ts); ambient occlusion is baked into vertex colours. A sidecar
# lm_<name>.json lists the collision boxes [x, y, yaw, half x, half y, height] in model metres.
#
# Run: <bpy python> tools/asset-pipeline/blender/landmarks.py <font.otf> <out_dir> [name ...]
import sys, os, math, json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ONLY = sys.argv[3:]
sys.argv = sys.argv[:3]
import bpy, bmesh
from mathutils import Vector, Matrix, Euler
import facilities as K
from facilities import finish_mesh, reset, mat, anchor, text

K.PREFIX = 'lm_'
OUT = K.OUT
PI = math.pi
COLLIDERS = []
SURFACES = []  # levels to stand on (`stand`)


# ---------------------------------------------------------------- primitives (no bpy.ops: fast)
def _ob(bm, m, chamfer=0.0, wound=False):
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    return finish_mesh(ob, m, chamfer, wound)


def box(size, loc, m, chamfer=0.03, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return _ob(bm, m, chamfer)


def cyl(r, h, loc, m, verts=16, rot=(0, 0, 0), r2=None, chamfer=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(), verts=bm.verts)
    return _ob(bm, m, chamfer)


def dome(r, loc, m, squash=1.0, segs=20, rings=7):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings * 2, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((1, 1, squash, 1)), verts=bm.verts)
    return _ob(bm, m, 0)


def poly_mesh(verts, faces, m, chamfer=0.0, uvs=None):
    me = bpy.data.meshes.new('m')
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    if uvs is None:
        return finish_mesh(ob, m, chamfer)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    uvl = me.uv_layers.new(name='UVMap')
    fn = uvs if callable(uvs) else None
    for l in me.loops:
        co = me.vertices[l.vertex_index].co
        uvl.data[l.index].uv = fn(co) if fn else uvs[l.vertex_index]
    me.materials.append(mat(m))
    return ob


def prism(profile, y0, y1, m, chamfer=0.0):
    """A polygon drawn in the XZ plane (list of (x, z)) pushed from y0 to y1."""
    n = len(profile)
    verts = [(x, y0, z) for x, z in profile] + [(x, y1, z) for x, z in profile]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return poly_mesh(verts, faces, m, chamfer)


def slab(poly, z0, z1, m, chamfer=0.0):
    """A polygon drawn on the ground (list of (x, y)) pushed from z0 to z1."""
    n = len(poly)
    verts = [(x, y, z0) for x, y in poly] + [(x, y, z1) for x, y in poly]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return poly_mesh(verts, faces, m, chamfer)


def yz_prism(profile, x0, x1, m, chamfer=0.0):
    """A polygon drawn in the YZ plane (list of (y, z)) pushed from x0 to x1."""
    n = len(profile)
    verts = [(x0, y, z) for y, z in profile] + [(x1, y, z) for y, z in profile]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return poly_mesh(verts, faces, m, chamfer)


def column(r, h, x, y, z, m='granite_tile', n=14):
    """A tapered round column with a square base and cap."""
    cyl(r, h - 0.7, (x, y, z + h / 2), m, n, r2=r * 0.86)
    box((2.5 * r, 2.5 * r, 0.35), (x, y, z + 0.175), m, 0.03)
    box((2.4 * r, 2.4 * r, 0.35), (x, y, z + h - 0.175), m, 0.04)


def clock(x, y, z, r):
    """A clock face on a wall facing -Y."""
    cyl(r + 0.14, 0.1, (x, y + 0.02, z), 'paint_dark', 24, rot=(PI / 2, 0, 0))
    cyl(r, 0.12, (x, y - 0.03, z), 'paint_white', 24, rot=(PI / 2, 0, 0))
    box((0.08, 0.05, r * 0.8), (x, y - 0.11, z + r * 0.36), 'paint_dark', 0)
    box((r * 0.55, 0.05, 0.1), (x + r * 0.24, y - 0.11, z), 'paint_dark', 0)


def collide_poly(poly, h, t=1.5):
    """Collision for an outline: one box of half-thickness t along the inside of every edge."""
    n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % n]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 0.5:
            continue
        dx, dy = (x1 - x0) / L, (y1 - y0) / L
        collider((x0 + x1) / 2 - dy * t, (y0 + y1) / 2 + dx * t, L / 2, t, h, math.atan2(dy, dx))


def arc(cx, cz, r, a0, a1, n=12):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def arch_ring(cx, cz, r_in, r_out, y0, y1, m, n=14, a0=0.0, a1=PI):
    return prism(arc(cx, cz, r_out, a0, a1, n) + arc(cx, cz, r_in, a1, a0, n), y0, y1, m, 0.02)


def arch_fill(cx, z_spring, r, top, y0, y1, m, pointed=0.0, half_w=None):
    """The wall above an arched opening: a rectangle up to `top` less the arch. Round, or a
    Gothic point when `pointed` > 0 (the apex stands r * (1 + pointed) above the springing:
    two arcs struck from beyond the opposite jamb)."""
    hw = half_w if half_w is not None else r
    H = r * (1 + pointed)
    if pointed > 0:
        c = (H * H - r * r) / (2 * r)
        R = r + c
        tm = math.acos(c / R)
        half = [(-c + R * math.cos(tm * i / 8), R * math.sin(tm * i / 8)) for i in range(9)]
    else:
        half = [(r * math.cos(PI / 2 * i / 8), r * math.sin(PI / 2 * i / 8)) for i in range(9)]
    for sgn in (-1, 1):
        prof = [(cx + sgn * dx, z_spring + dz) for dx, dz in half]
        if top > z_spring + H + 1e-3:
            prof.append((cx, top))
        prof.append((cx + sgn * hw, top))
        if hw > r + 1e-3:
            prof.append((cx + sgn * hw, z_spring))
        prism(prof, y0, y1, m, 0)


def beam(p0, p1, w, h, m, chamfer=0.02):
    """A bar of section w x h from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    q = d.to_track_quat('X', 'Z')
    M = Matrix.Translation((p0 + p1) / 2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((d.length, w, h, 1))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    return _ob(bm, m, chamfer)


class Group:
    """Everything made inside the block, to be turned and moved together afterwards."""

    def __enter__(self):
        self.before = set(bpy.context.scene.objects)
        return self

    def __exit__(self, *a):
        self.obs = [o for o in bpy.context.scene.objects if o not in self.before]

    def move(self, rz=0.0, t=(0, 0, 0)):
        M = Matrix.Translation(t) @ Matrix.Rotation(rz, 4, 'Z')
        for o in self.obs:
            if o.type == 'MESH':
                o.data.transform(M)
            else:
                o.matrix_world = M @ o.matrix_world
        return self


def collider(x, y, hx, hy, h, yaw=0.0):
    COLLIDERS.append([round(v, 2) for v in (x, y, yaw, hx, hy, h)])


def export(name, split=2.2, **kw):
    K.export(name, split=split, ground=400, samples=32, cull=0.012, **kw)
    side = {'colliders': COLLIDERS}
    if SURFACES:
        side['surfaces'] = SURFACES
    json.dump(side, open(f'{OUT}/lm_{name}.json', 'w'))
    COLLIDERS.clear()
    SURFACES.clear()


# ---------------------------------------------------------------- walls with real window depth
def facade(L, z0, floors, bay, m, depth=0.3, frame='paint_dark', sill='granite_tile', ends=True, trim='granite_tile', quoin=None):
    """A wall face along +X from 0 to L, facing -Y, standing `depth` proud of y = 0 (where the
    building's body ends): piers and spandrels in front, glass behind them, so the windows are
    real recesses that take shade. floors: dicts with h (storey height), s (sill height),
    w (window height), ww (window width), optional m (material), arch (round head), lancet.

    Every window is built out: a stone surround standing proud of the wall with a keystone (or
    the ring of an arch), a sill on two brackets, and in the recess a timber frame with its
    glazing bars and a meeting rail. Stone storeys are laid in courses of blocks; brick walls
    get stone quoins at the ends."""
    n = max(1, round(L / bay))
    bw = L / n
    z = z0
    R = _rng(int(L * 13 + z0 * 7) + 3)
    fr, tr = Bat(frame), Bat(trim or 'granite_tile', 0.02)
    qn = Bat(quoin or 'granite_tile', 0.025)
    for f in floors:
        fm = f.get('m', m)
        h, s, wh, ww = f['h'], f['s'], f['w'], min(f['ww'], bw - 0.5)
        stone = fm in ('granite_wall', 'stone_block_wall')
        cb = Bat(fm, 0.022) if stone else None

        def mass(w_, h_, cx_, cz_):
            """A piece of wall: one box, or for stone, courses of blocks."""
            if not stone or h_ < 0.3 or w_ < 0.3:
                box((w_, depth, h_), (cx_, -depth / 2, cz_), fm, 0)
                return
            box((w_, depth - 0.05, h_), (cx_, -depth / 2 + 0.025, cz_), fm, 0)
            nc = max(1, round(h_ / 0.46))
            ch = h_ / nc
            for c in range(nc):
                x = cx_ - w_ / 2 - (0.45 if c % 2 else 0)
                while x < cx_ + w_ / 2 - 1e-3:
                    l_ = 0.9 + 0.5 * R()
                    a, b = max(x, cx_ - w_ / 2), min(x + l_, cx_ + w_ / 2)
                    if cx_ + w_ / 2 - b < 0.3:
                        b = cx_ + w_ / 2
                    x = b if b >= cx_ + w_ / 2 else x + l_
                    if b - a < 0.08:
                        continue
                    cb.box((b - a - 0.018, 0.08, ch - 0.018), ((a + b) / 2, -depth - 0.012 * R(), cz_ - h_ / 2 + (c + 0.5) * ch), tint=-0.04 - 0.2 * R())

        if f.get('blank'):
            mass(L, h, L / 2, z + h / 2)
            if cb:
                cb.done()
            z += h
            continue
        if s > 0:
            mass(L, s, L / 2, z + s / 2)
        top = h - s - wh
        if top > 0:
            mass(L, top, L / 2, z + h - top / 2)
        box((L, 0.04, wh), (L / 2, -0.02, z + s + wh / 2), 'glass', 0)
        pw = bw - ww
        for i in range(n + 1):
            x = i * bw
            w = pw if 0 < i < n else pw / 2
            cx = x if 0 < i < n else (w / 2 if i == 0 else L - w / 2)
            mass(w, wh, cx, z + s + wh / 2)
        zs, zt_ = z + s, z + s + wh
        arch, lancet = f.get('arch'), f.get('lancet')
        for i in range(n):
            cx = (i + 0.5) * bw
            r = ww / 2
            spring = zt_ - (r if arch else ww * 0.9 if lancet else 0)
            if arch:
                arch_fill(cx, spring, r, zt_, -depth, 0, fm)
            if lancet:
                arch_fill(cx, spring, r, zt_, -depth, 0, fm, pointed=0.8)
            # the frame in the recess: jambs, head, sill rail, glazing bars, meeting rail
            yf = -0.09
            for e in (-1, 1):
                fr.box((0.07, 0.07, spring - zs), (cx + e * (r - 0.035), yf, (zs + spring) / 2))
            fr.box((ww, 0.07, 0.08), (cx, yf, zs + 0.04))
            cols = 2 if ww < 1.3 else 3 if ww < 2.2 else 4
            for c in range(1, cols):
                fr.box((0.035, 0.04, spring - zs), (cx - r + ww * c / cols, yf, (zs + spring) / 2))
            rows = max(1, round((spring - zs) / 0.62))
            for q in range(1, rows):
                thick = 0.07 if q == rows // 2 and rows > 2 else 0.035
                fr.box((ww, 0.05, thick), (cx, yf, zs + (spring - zs) * q / rows))
            if arch or lancet:
                fr.box((ww, 0.07, 0.07), (cx, yf, spring))
                if arch:
                    for q in range(1, 4):
                        a_ = PI * q / 4
                        fr.beam((cx, yf, spring), (cx + (r - 0.04) * math.cos(a_), yf, spring + (r - 0.04) * math.sin(a_)), 0.035, 0.04)
                    pts = arc(cx, spring, r - 0.035, 0, PI, 10)
                    for q in range(10):
                        fr.beam((pts[q][0], yf, pts[q][1]), (pts[q + 1][0], yf, pts[q + 1][1]), 0.07, 0.07)
                else:
                    fr.beam((cx, yf, spring), (cx, yf, spring + ww * 0.85), 0.035, 0.04)
            else:
                fr.box((ww, 0.07, 0.07), (cx, yf, zt_ - 0.035))
            if not trim:
                continue
            # the surround, standing 6 cm proud of the wall
            yo, tw_ = -depth - 0.03, 0.17
            if lancet:
                pass
            elif arch:
                nv = 9
                for q in range(nv):
                    a0, a1 = PI * q / nv + 0.01, PI * (q + 1) / nv - 0.01
                    o = 0.05 if q == nv // 2 else 0.0
                    pts = arc(cx, spring, r + tw_ + o, a0, a1, 2) + arc(cx, spring, r, a1, a0, 2)
                    nn = len(pts)
                    vs = [(p_[0], yo - 0.045 - o, p_[1]) for p_ in pts] + [(p_[0], yo + 0.06, p_[1]) for p_ in pts]
                    tr.faces(vs, [tuple(range(nn)), tuple(range(2 * nn - 1, nn - 1, -1))] + [(k, (k + 1) % nn, nn + (k + 1) % nn, nn + k) for k in range(nn)], -0.05 * (q % 2))
                for e in (-1, 1):
                    tr.box((tw_, 0.1, spring - zs), (cx + e * (r + tw_ / 2), yo, (zs + spring) / 2))
                    tr.box((tw_ + 0.06, 0.14, 0.14), (cx + e * (r + tw_ / 2), yo - 0.01, spring), tint=-0.05)
            else:
                for e in (-1, 1):
                    tr.box((tw_, 0.1, wh), (cx + e * (r + tw_ / 2), yo, zs + wh / 2))
                tr.box((ww + 2 * tw_ + 0.12, 0.14, 0.2), (cx, yo - 0.02, zt_ + 0.1))
                tr.box((0.26, 0.2, 0.3), (cx, yo - 0.03, zt_ + 0.13), tint=-0.06)
                tr.box((ww + 2 * tw_ + 0.26, 0.2, 0.07), (cx, yo - 0.04, zt_ + 0.235))
            if sill and s > 0.3:
                tr.box((ww + 2 * tw_ + 0.2, depth + 0.2, 0.13), (cx, -depth / 2 - 0.1, zs - 0.03))
                for e in (-1, 1):
                    tr.box((0.14, 0.14, 0.2), (cx + e * (r + 0.02), -depth - 0.05, zs - 0.19), tint=-0.08)
        # quoins: long and short stones up the ends of a brick wall
        if ends and (quoin or fm.startswith('brick')):
            k = 0
            zz = z
            while zz < z + h - 0.05:
                hh = min(0.36, z + h - zz)
                wq = 0.62 if k % 2 == 0 else 0.4
                for x in (wq / 2, L - wq / 2):
                    qn.box((wq, 0.08, hh - 0.02), (x, -depth - 0.02, zz + hh / 2), tint=-0.03 - 0.12 * R())
                zz += hh
                k += 1
        if cb:
            cb.done()
        z += h
    fr.done()
    tr.done()
    qn.done()
    return z


def walls(poly, z0, floors, bay, m, body=None, skip=(), **kw):
    """A building body on a ground outline (counter-clockwise, metres) with a facade on every
    edge. Returns the top height."""
    top = z0 + sum(f['h'] for f in floors)
    slab(poly, z0, top, body or m, 0)
    n = len(poly)
    for i in range(n):
        if i in skip:
            continue
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % n]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 1.2:
            continue
        d = kw.get('depth', 0.3)
        with Group() as g:
            facade(L + 2 * d, z0, floors, bay, m, **kw)
        g.move(math.atan2(y1 - y0, x1 - x0), (x0 - d * (x1 - x0) / L, y0 - d * (y1 - y0) / L, 0))
    return top


def band(poly, z, h, out, m, chamfer=0.03):
    """A string course or cornice running round an outline, standing `out` proud."""
    n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % n]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 0.3:
            continue
        a = math.atan2(y1 - y0, x1 - x0)
        with Group() as g:
            if h >= 0.4 and out >= 0.5:
                # a cornice: a bed moulding, a row of dentils, the corona, a cap
                box((L + 2 * out * 0.45, out * 0.45, h * 0.3), (L / 2, -out * 0.225, z + h * 0.15), m, 0.02)
                dt = Bat(m, 0.0)
                nd = max(2, int((L + out) / 0.34))
                for k in range(nd):
                    dt.box((0.17, 0.16, h * 0.26), (-out * 0.3 + (k + 0.5) * (L + out * 0.6) / nd, -out * 0.45 - 0.08, z + h * 0.43))
                dt.done()
                box((L + 2 * out, out, h * 0.3), (L / 2, -out / 2, z + h * 0.71), m, chamfer)
                box((L + 2 * out + 0.12, out + 0.06, h * 0.14), (L / 2, -out / 2 - 0.03, z + h * 0.93), m, 0.02)
            else:
                box((L + 2 * out, out, h), (L / 2, -out / 2, z + h / 2), m, chamfer)
        g.move(a, (x0, y0, 0))


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def gable_roof(x0, x1, y0, y1, z, rise, m, along='x', over=0.4, hip=0.0):
    """A pitched roof over a rectangle; the ridge runs along `along`. hip > 0 slopes the ends in."""
    if along == 'x':
        ym = (y0 + y1) / 2
        v = [(x0 - over, y0 - over, z), (x1 + over, y0 - over, z), (x1 + over, y1 + over, z), (x0 - over, y1 + over, z), (x0 - over + hip, ym, z + rise), (x1 + over - hip, ym, z + rise)]
    else:
        xm = (x0 + x1) / 2
        v = [(x0 - over, y0 - over, z), (x1 + over, y0 - over, z), (x1 + over, y1 + over, z), (x0 - over, y1 + over, z), (xm, y0 - over + hip, z + rise), (xm, y1 + over - hip, z + rise)]
        return poly_mesh(v, [(0, 1, 2, 3), (0, 4, 1), (1, 4, 5, 2), (2, 5, 3), (3, 5, 4, 0)], m, 0)
    return poly_mesh(v, [(0, 1, 2, 3), (0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], m, 0)


# ---------------------------------------------------------------- many small parts in one mesh
class Bat:
    """Boxes, rods and loose faces gathered into one mesh of one material. Each part can carry a
    tint (0: as the texture is; below 0: darker and a little warmer), which the export multiplies
    into the vertex colours after the ambient occlusion: the stones of a wall are not one colour."""

    def __init__(self, m, chamfer=0.0, wound=False):
        self.bm = bmesh.new()
        self.m, self.ch, self.wound = m, chamfer, wound
        self.t = self.bm.faces.layers.float.new('tint')

    def _tint(self, verts, tint):
        if tint:
            for f in {f for v in verts for f in v.link_faces}:
                f[self.t] = tint

    def box(self, size, loc, rot=(0, 0, 0), tint=0.0):
        vs = bmesh.ops.create_cube(self.bm, size=1)['verts']
        M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1))
        bmesh.ops.transform(self.bm, matrix=M, verts=vs)
        self._tint(vs, tint)

    def beam(self, p0, p1, w, h, tint=0.0):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        vs = bmesh.ops.create_cube(self.bm, size=1)['verts']
        M = Matrix.Translation((p0 + p1) / 2) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4() @ Matrix.Diagonal((d.length, w, h, 1))
        bmesh.ops.transform(self.bm, matrix=M, verts=vs)
        self._tint(vs, tint)

    def rod(self, p0, p1, r, n=6, tint=0.0, r2=None):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        vs = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length)['verts']
        M = Matrix.Translation((p0 + p1) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(self.bm, matrix=M, verts=vs)
        self._tint(vs, tint)

    def ball(self, r, loc, tint=0.0, squash=(1, 1, 1), n=8):
        vs = bmesh.ops.create_uvsphere(self.bm, u_segments=n, v_segments=max(4, n // 2 + 1), radius=r)['verts']
        bmesh.ops.transform(self.bm, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((squash[0], squash[1], squash[2], 1)), verts=vs)
        self._tint(vs, tint)

    def faces(self, verts, faces, tint=0.0):
        vs = [self.bm.verts.new(v) for v in verts]
        for f in faces:
            try:
                nf = self.bm.faces.new([vs[k] for k in f])
                nf[self.t] = tint
            except ValueError:
                pass

    def done(self):
        if not self.bm.verts:
            self.bm.free()
            return None
        return _ob(self.bm, self.m, self.ch, self.wound)


def _rng(seed):
    st = [seed * 2654435761 % 4294967296 or 1]

    def r():
        st[0] ^= (st[0] << 13) & 0xFFFFFFFF
        st[0] ^= st[0] >> 17
        st[0] ^= (st[0] << 5) & 0xFFFFFFFF
        return st[0] / 4294967296
    return r


def ashlar(bat, p0, p1, z0, z1, seed=1, first=0.82, last=0.5, lmin=0.85, lmax=2.1, thick=0.5, skip=None, slope=None):
    """One face of dressed-stone masonry from p0 to p1 (seen from outside, p0 is on the left):
    courses of blocks of uneven length, big at the foot and smaller above, each its own box
    standing a little proud of its neighbours and of its own tone. `slope` (s -> top height)
    cuts the courses off under a falling line."""
    R = _rng(seed)
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    tx, ty = (x1 - x0) / L, (y1 - y0) / L
    nx, ny = ty, -tx  # outward
    yaw = math.atan2(ty, tx)
    z, k = z0, 0
    n = max(1, round((z1 - z0) / ((first + last) / 2)))
    hs = [first + (last - first) * (i / max(1, n - 1)) for i in range(n)]
    sc = (z1 - z0) / sum(hs)
    for h in hs:
        h *= sc
        s = -R() * 0.8
        while s < L - 1e-3:
            l = lmin + (lmax - lmin) * R() ** 1.4
            a, b = max(s, 0.0), min(s + l, L)
            if L - b < 0.45:
                b = L
            s = b if b == L else s + l
            if b - a < 0.2:
                continue
            top = z + h
            if slope:
                lim = min(slope(a), slope(b))
                if z >= lim - 0.12:
                    continue
                top = min(top, lim)
            if skip and skip(a, b, z, top):
                continue
            pro = 0.045 * R() ** 2
            # the old stones are browner and darker; the ones put in at the last repair pale
            u = R()
            tint = -0.03 - 0.08 * R() if u < 0.28 else -0.2 - 0.22 * R() if u < 0.84 else -0.46 - 0.14 * R()
            c = (a + b) / 2
            d = thick + pro
            bat.box((b - a - 0.014, d, top - z - 0.014), (x0 + tx * c + nx * (pro - d / 2), y0 + ty * c + ny * (pro - d / 2), (z + top) / 2), (0, 0, yaw), tint)
        z += h
        k += 1


# ---------------------------------------------------------------- Korean hipped tile roof
class KRoof:
    """우진각 지붕 centred on the origin: eave half-sizes a (x) and b (y), ridge half-length r,
    rise H from z0. The slope is concave (steep at the ridge, shallow at the eaves) and the
    eaves rise towards the corners. tmax < 1 stops short of the ridge (a skirt roof round an
    upper storey). tg < 1 makes it a hip-and-gable roof (팔작지붕): the ends slope up to tg only,
    over them the front and back go on straight between gables that stand r from the middle.
    bow: how much of the rise is even (1: a flat slope)."""

    def __init__(self, a, b, r, H, z0, lift=0.75, tmax=1.0, tg=1.0, bow=0.42):
        self.a, self.b, self.r, self.H, self.z0, self.lift, self.tmax, self.tg, self.bow = a, b, r, H, z0, lift, tmax, tg, bow

    def zt(self, t):
        return self.H * (self.bow * t + (1 - self.bow) * t ** 2.3)

    def ax(self, t):
        return self.a + (self.r - self.a) * min(1.0, t / self.tg)

    def by(self, t):
        return self.b * (1 - t)

    def lf(self, t, xi):
        return self.lift * (1 - t) ** 2 * abs(xi) ** 3

    def P(self, face, xi, t):
        z = self.z0 + self.zt(t) + self.lf(t, xi)
        if face == 0:
            return (xi * self.ax(t), -self.by(t), z)
        if face == 2:
            return (-xi * self.ax(t), self.by(t), z)
        if face == 1:
            return (self.ax(t), xi * self.by(t), z)
        return (-self.ax(t), -xi * self.by(t), z)

    def z_at(self, x, y):
        """Height of the roof surface over a point of the plan."""
        ty = 1 - abs(y) / self.b
        tx = (self.a - abs(x)) / (self.a - self.r) * self.tg if self.a > self.r else 1.0
        if self.tg < 1 and abs(x) <= self.r:
            tx = 1.0
        t = max(0.0, min(ty, tx, self.tmax))
        xi = x / max(self.ax(t), 1e-3) if ty <= tx else y / max(self.by(t), 1e-3)
        return self.z0 + self.zt(t) + self.lf(t, max(-1, min(1, xi)))

    def build(self, rows=0.31, m='giwa', ridge=True, figures=7):
        a, b, r, H, z0, tmax = self.a, self.b, self.r, self.H, self.z0, self.tmax
        P, zt, ax, by, lf = self.P, self.zt, self.ax, self.by, self.lf
        NC, NT = 30, 12
        verts, faces = [], []
        for face in range(4):
            base = len(verts)
            for j in range(NT + 1):
                t = (tmax if face % 2 == 0 else min(tmax, self.tg)) * j / NT
                for i in range(NC + 1):
                    verts.append(P(face, -1 + 2 * i / NC, t))
            for j in range(NT):
                for i in range(NC):
                    p = base + j * (NC + 1) + i
                    faces.append((p, p + 1, p + NC + 2, p + NC + 1))
            # The edge of the tiles (암막새) and the board they lie on (연함), 16 cm deep.
            eb = len(verts)
            for i in range(NC + 1):
                x, y, z = P(face, -1 + 2 * i / NC, 0)
                verts.append((x, y, z - 0.16))
                verts.append((x * (1 - 0.22 / a), y * (1 - 0.22 / b), z - 0.16))
            for i in range(NC):
                faces.append((base + i, base + i + 1, eb + 2 * (i + 1), eb + 2 * i))
                faces.append((eb + 2 * i, eb + 2 * (i + 1), eb + 2 * (i + 1) + 1, eb + 2 * i + 1))
        # Round tiles (수키와): half-round ribs down the slope, closed at the eave by a disc (막새).
        rr = 0.075
        prof = [(-rr, 0.0), (-rr * 0.72, rr * 0.72), (0.0, rr), (rr * 0.72, rr * 0.72), (rr, 0.0)]

        def rib(pts, side):
            base = len(verts)
            for (x, y, z) in pts:
                for (u, w) in prof:
                    verts.append((x + u, y, z + w) if side == 'x' else (x, y + u, z + w))
            for k in range(len(pts) - 1):
                p = base + 5 * k
                for q in range(4):
                    faces.append((p + q, p + q + 1, p + q + 6, p + q + 5))
            faces.append((base, base + 1, base + 2, base + 3, base + 4))

        NS = 10
        nx = int((2 * a - 0.4) / rows)
        for i in range(nx + 1):
            x0 = -a + 0.2 + i * (2 * a - 0.4) / nx
            tm = min(tmax, 1.0 if abs(x0) <= r else (a - abs(x0)) / (a - r) * self.tg)
            if tm < 0.03:
                continue
            for sgn in (-1, 1):
                pts = []
                for j in range(NS + 1):
                    t = -0.012 + (tm + 0.012) * j / NS
                    tt = max(t, 0.0)
                    pts.append((x0, sgn * b * (1 - t), z0 + zt(tt) + lf(tt, x0 / max(ax(tt), 1e-3)) + 0.004))
                rib(pts if sgn < 0 else pts, 'x')
        ny = int((2 * b - 0.4) / rows)
        for i in range(ny + 1):
            y0 = -b + 0.2 + i * (2 * b - 0.4) / ny
            tm = min(tmax, self.tg, 1 - abs(y0) / b)
            if tm < 0.03:
                continue
            for sgn in (-1, 1):
                pts = []
                for j in range(NS + 1):
                    t = -0.012 + (tm + 0.012) * j / NS
                    tt = max(t, 0.0)
                    pts.append((sgn * (a + (r - a) * t / self.tg), y0, z0 + zt(tt) + lf(tt, y0 / max(by(tt), 1e-3)) + 0.004))
                rib(pts, 'y')
        # UVs: along the eave and up the slope, in tile repeats of 2 m.
        poly_mesh(verts, faces, m, 0, uvs=lambda c: ((c.x + c.y) / 2.0, (c.z * 1.4 + abs(c.y) * 0.5 + abs(c.x) * 0.5) / 2.0))
        if not ridge:
            return z0 + zt(tmax)
        # Ridges: lime-plastered (양성바름) with a course of tiles along the top.
        white, dark = Bat('paint_white', 0.03), Bat('giwa', 0.012)
        for sx in (-1, 1):
            for sy in (-1, 1):
                ts = [min(tmax, self.tg) * k / 10 for k in range(11)]
                pts = [(sx * ax(t), sy * by(t), z0 + zt(t) + lf(t, 1)) for t in ts]
                for k in range(10):
                    p0, p1 = Vector(pts[k]), Vector(pts[k + 1])
                    up = Vector((0, 0, 0.2))
                    white.beam(p0 + up, p1 + up, 0.36, 0.44)
                    dark.beam(p0 + Vector((0, 0, 0.46)), p1 + Vector((0, 0, 0.46)), 0.26, 0.1)
                # The foot of the ridge: a dragon-head tile (용두) looking out, and the row of
                # small figures (잡상) behind it.
                d = (Vector(pts[1]) - Vector(pts[0])).normalized()
                foot = Vector(pts[0])
                white.box((0.46, 0.46, 0.5), foot + Vector((0, 0, 0.22)), (0, 0, math.atan2(d.y, d.x)))
                dark.beam(foot + Vector((0, 0, 0.5)) - d * 0.1, foot + Vector((0, 0, 0.78)) - d * 0.42, 0.2, 0.2)
                dark.beam(foot + Vector((0, 0, 0.74)) - d * 0.4, foot + Vector((0, 0, 0.98)) - d * 0.2, 0.12, 0.1)
                if figures:
                    for k in range(figures):
                        t = tmax * (0.07 + 0.034 * k)
                        c = Vector((sx * ax(t), sy * by(t), z0 + zt(t) + lf(t, 1) + 0.5))
                        hgt = 0.3 + (0.12 if k == 0 else 0.0)
                        dark.rod(c, c + Vector((0, 0, hgt)), 0.075, 6, r2=0.05)
                        dark.ball(0.07, c + Vector((0, 0, hgt + 0.05)) - d * 0.02)
                        dark.box((0.2, 0.2, 0.05), c)
                if tmax >= 1 or True:
                    # the big dragon head where the ridge breaks, two thirds up
                    t = tmax * 0.5
                    c = Vector((sx * ax(t), sy * by(t), z0 + zt(t) + lf(t, 1) + 0.5))
                    dark.beam(c, c + Vector((0, 0, 0.42)) - d * 0.3, 0.24, 0.22)
                    dark.beam(c + Vector((0, 0, 0.4)) - d * 0.3, c + Vector((0, 0, 0.62)) - d * 0.05, 0.14, 0.12)
        if self.tg < 1:
            # The gables: boards set back under the ends of the main slopes, the barge boards along
            # them, and the ridges (내림마루) that come down their edges.
            red, grn = Bat('wood_red', 0.01), Bat('wood_green')
            for sx in (-1, 1):
                yb_ = by(self.tg)
                pts = [(yb_ * (1 - k / 8), z0 + zt(self.tg + (1 - self.tg) * k / 8)) for k in range(9)]
                xg = sx * (r - 0.55)
                n = max(6, int(2 * yb_ / 0.42))
                for k in range(n):  # upright boards
                    y_ = -yb_ + (k + 0.5) * 2 * yb_ / n
                    zz_ = self.z_at(0, y_)
                    red.box((0.08, 2 * yb_ / n - 0.03, max(0.05, zz_ - pts[0][1])), (xg - sx * 0.03 * (k % 2), y_, (zz_ + pts[0][1]) / 2 - 0.1), tint=-0.08 * (k % 2))
                dark.box((0.62, 2 * yb_ + 0.3, 0.1), (sx * (r - 0.28), 0, pts[0][1] + 0.02))
                white.box((0.3, 2 * yb_ + 0.2, 0.3), (sx * (r - 0.1), 0, pts[0][1] + 0.12))
                for sy in (-1, 1):
                    for (y0_, z0_), (y1_, z1_) in zip(pts, pts[1:]):
                        grn.beam((sx * (r + 0.02), sy * y0_, z0_ - 0.2), (sx * (r + 0.02), sy * y1_, z1_ - 0.2), 0.1, 0.42)
                        white.beam((sx * (r - 0.12), sy * y0_, z0_ + 0.2), (sx * (r - 0.12), sy * y1_, z1_ + 0.2), 0.4, 0.46)
                        dark.beam((sx * (r - 0.12), sy * y0_, z0_ + 0.47), (sx * (r - 0.12), sy * y1_, z1_ + 0.47), 0.28, 0.1)
                    q = Vector((sx * (r - 0.12), sy * pts[0][0], pts[0][1] + 0.3))
                    dark.beam(q, q + Vector((0, sy * 0.4, 0.55)), 0.26, 0.26)
            red.done()
            grn.done()
        if tmax >= 1 and r < 0.2:  # 절병통: the pots on the point of a pyramid roof
            for zz_, h_, r_, r2_ in ((-0.1, 0.4, 0.42, 0.34), (0.3, 0.16, 0.2, 0.4), (0.46, 0.22, 0.42, 0.26), (0.68, 0.14, 0.18, 0.3), (0.82, 0.18, 0.3, 0.14), (1.0, 0.55, 0.1, 0.02)):
                dark.rod((0, 0, z0 + H + zz_), (0, 0, z0 + H + zz_ + h_), r_, 12, r2=r2_)
        elif tmax >= 1:
            top = z0 + H
            white.box((2 * r + 0.3, 0.46, 0.86), (0, 0, top + 0.38))
            dark.box((2 * r + 0.36, 0.36, 0.1), (0, 0, top + 0.86))
            dark.box((2 * r + 0.4, 0.56, 0.08), (0, 0, top - 0.02))
            for sx in (-1, 1):
                # 취두: the tall finial at each end of the top ridge, curling inward
                e = sx * (r + 0.12)
                prof2 = [(-0.34, 0), (0.34, 0), (0.4, 0.55), (0.3, 1.0), (0.05, 1.32), (-0.2, 1.38), (-0.36, 1.2), (-0.22, 1.02), (-0.28, 0.6)]
                yz = [(0, 0)]
                ob = prism([(e + sx * px, top + pz - 0.02) for px, pz in prof2], -0.26, 0.26, 'giwa', 0.03)
                dark.rod((e - sx * 0.1, 0, top + 1.3), (e - sx * 0.1, 0, top + 1.62), 0.035, 5)
        else:
            # where the skirt roof meets the upper storey: a plastered band all round
            zb = z0 + zt(tmax)
            ex, ey = ax(tmax), by(tmax)
            for sy in (-1, 1):
                white.box((2 * ex + 0.3, 0.3, 0.36), (0, sy * ey, zb + 0.16))
                dark.box((2 * ex + 0.34, 0.22, 0.08), (0, sy * ey, zb + 0.38))
            for sx in (-1, 1):
                white.box((0.3, 2 * ey + 0.3, 0.36), (sx * ex, 0, zb + 0.16))
                dark.box((0.22, 2 * ey + 0.34, 0.08), (sx * ex, 0, zb + 0.38))
        white.done()
        dark.done()
        return z0 + zt(tmax)


def k_roof(a, b, r, H, z0, lift=0.75, tmax=1.0, rows=0.31, m='giwa', ridge=True):
    return KRoof(a, b, r, H, z0, lift, tmax).build(rows, m, ridge)


def eaves(roof, hx, hy, out, spacing=0.3, tip='paint_white'):
    """The double eave under a roof: round rafters (서까래) from the outer purlin, which lies
    `out` beyond the wall line (hx, hy), down to a batten, and square flying rafters (부연) from
    there to the edge. At the corners they fan out from the corner, under a hip rafter (추녀).
    The boards over them close the underside."""
    green, red, white = Bat('wood_green'), Bat('wood_red'), Bat(tip)
    px, py = hx + out, hy + out
    for face in range(4):
        n = int(2 * (roof.a if face % 2 == 0 else roof.b) / spacing)
        prev = None
        for i in range(n + 1):
            xi = -1 + 2 * i / n
            ex, ey, ez = roof.P(face, xi, 0)
            ix, iy = max(-px, min(px, ex)), max(-py, min(py, ey))
            iz = roof.z_at(ix, iy) - 0.2
            E, I = Vector((ex, ey, ez - 0.2)), Vector((ix, iy, iz))
            # The roof hangs between ridge and eave, the rafters are straight: they start low
            # enough for their boards to stay under the tiles all the way.
            low = 0.0
            for q in range(1, 8):
                f = q / 8
                c = I.lerp(E, f)
                low = max(low, (c.z + 0.21 - roof.z_at(c.x, c.y)) / (1 - f))
            I.z -= low
            d = E - I
            ln = d.length
            if ln < 0.3:
                continue
            u = d / ln
            if 0 < i < n:
                mid = I + u * (ln - 0.62)
                mid.z = I.z + (E.z - I.z) * (1 - 0.62 / ln) - 0.06
                green.rod(I - u * 0.3, mid + u * 0.1, 0.072, 6)
                white.rod(mid + u * 0.1, mid + u * 0.115, 0.074, 6)
                a0 = mid - u * 0.3 + Vector((0, 0, 0.13))
                green.beam(a0, E - u * 0.04 + Vector((0, 0, 0.05)), 0.085, 0.1)
                white.beam(E - u * 0.04 + Vector((0, 0, 0.05)), E - u * 0.025 + Vector((0, 0, 0.05)), 0.087, 0.102)
            # boards over the rafters
            if prev:
                E0, I0 = prev[0], prev[1]
                up = Vector((0, 0, 0.115))
                t2 = Vector((0, 0, 0.05))
                red.faces([E0 + up, E + up, I + up, I0 + up, E0 + up + t2, E + up + t2, I + up + t2, I0 + up + t2],
                          [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], -0.25)
            # and on inward to the wall, so nobody looks up through the roof from below
            wx_, wy_ = max(-hx + 0.3, min(hx - 0.3, ex)), max(-hy + 0.3, min(hy - 0.3, ey))
            Wp = Vector((wx_, wy_, roof.z_at(wx_, wy_) - 0.12 - low))
            if prev and len(prev) > 2:
                u2, t3 = Vector((0, 0, 0.115)), Vector((0, 0, 0.05))
                q = [prev[1] + u2, I + u2, Wp, prev[2]]
                red.faces(q + [v + t3 for v in q], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], -0.4)
            prev = (E, I, Wp)
        # the batten the flying rafters start from, and the board under the tile edge
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = Vector((sx * roof.a, sy * roof.b, roof.z0 + roof.lift - 0.32))
            w = Vector((sx * px, sy * py, roof.z_at(sx * px, sy * py) - 0.34))
            u = (c - w).normalized()
            green.beam(w - u * 0.5, c - u * 0.9, 0.26, 0.3)
            green.beam(c - u * 1.3 + Vector((0, 0, 0.16)), c - u * 0.12 + Vector((0, 0, 0.2)), 0.2, 0.22)
            white.beam(c - u * 0.12 + Vector((0, 0, 0.2)), c - u * 0.09 + Vector((0, 0, 0.2)), 0.21, 0.23)
    green.done()
    red.done()
    white.done()


def dapo(roof, zz, hx, hy, tiers=3, step=0.3, spacing=0.92, trim='wood_red', painted=False):
    """The bracket zone (다포) between the column heads at zz and the roof: head beam (창방), flat
    plate (평방), then bracket sets standing on the plate between and over the columns, each of
    `tiers` arms stepping out under the eave with their cross arms and bearing blocks, and the
    outer purlin on top. Returns how far out the purlin lies. `trim`: the material of the blocks
    and tips; `painted`: the head beam and the wall between the sets are left to the caller."""
    green, red, blue = Bat('wood_green'), Bat(trim), Bat('dancheong')
    out = tiers * step
    zp = zz + 0.52

    def side(L, wall, dirn):
        """dirn: 0 front(-y), 1 right(+x), 2 back(+y), 3 left(-x)."""
        ox, oy = [(0, -1), (1, 0), (0, 1), (-1, 0)][dirn]
        tx, ty = -oy, ox
        at = lambda s, o, z: (tx * s + ox * (wall + o), ty * s + oy * (wall + o), z)
        ztop = roof.z_at(*at(0, out, 0)[:2]) - 0.5
        dz = (ztop - (zp + 0.2)) / tiers
        yaw = math.atan2(ty, tx)
        # head beam and plate, painted
        if not painted:
            blue.box((2 * L + 0.5, 0.3, 0.36), at(0, 0, zz + 0.18), (0, 0, yaw))
        red.box((2 * L + 0.9, 0.5, 0.16), at(0, 0, zz + 0.44), (0, 0, yaw), -0.1)
        # the wall between the sets (포벽), painted, and the purlin with its tie
        if painted:
            quad([at(-L, 0.02, zp), at(L, 0.02, zp), at(L, 0.02, ztop), at(-L, 0.02, ztop)], 'gwh_wall', (2 * L / spacing, 1))
        else:
            blue.box((2 * L, 0.06, ztop - zp), at(0, -0.02, (zp + ztop) / 2), (0, 0, yaw))
        red.box((2 * (L + out) + 0.2, 0.1, 0.22), at(0, out, ztop + 0.03), (0, 0, yaw), -0.12)
        green.rod(at(-(L + out) - 0.5, out, ztop + 0.28), at(L + out + 0.5, out, ztop + 0.28), 0.14, 8)
        n = max(2, round(2 * L / spacing))
        for i in range(n + 1):
            s = -L + 2 * L * i / n
            corner = i in (0, n)
            red.box((0.36, 0.36, 0.2), at(s, 0, zp + 0.1), (0, 0, yaw), -0.05)
            for k in range(tiers):
                z = zp + 0.2 + dz * k
                reach = step * (k + 1)
                # the arm that steps out (살미), its tip cut to a beak turned up
                green.beam(at(s, -0.3, z + 0.1), at(s, reach + 0.1, z + 0.1), 0.11, 0.2)
                if k < tiers - 1:
                    green.beam(at(s, reach + 0.08, z + 0.05), at(s, reach + 0.36, z + 0.2), 0.1, 0.1)
                    red.beam(at(s, reach + 0.34, z + 0.19), at(s, reach + 0.37, z + 0.2), 0.105, 0.105)
                else:
                    green.beam(at(s, reach + 0.08, z + 0.14), at(s, reach + 0.34, z - 0.02), 0.1, 0.11)
                # cross arms (첨차), long over short, with their three bearing blocks (소로)
                for j in range(k + 1):
                    o = step * j
                    ln = 0.92 if (k - j) % 2 else 0.6
                    if j == k and k == tiers - 1:
                        continue
                    green.beam(at(s - ln / 2, o, z + 0.1), at(s + ln / 2, o, z + 0.1), 0.1, 0.18)
                    for e in (-1, 0, 1):
                        red.box((0.14, 0.15, 0.1), at(s + e * (ln / 2 - 0.09), o, z + 0.25), (0, 0, yaw), -0.08)
            if corner:
                # the corner set also throws arms out along the diagonal
                sgn = -1 if i == 0 else 1
                for k in range(tiers):
                    z = zp + 0.2 + dz * k
                    rch = step * (k + 1) * 1.3
                    p0 = Vector(at(s, 0, z + 0.1))
                    dd = Vector((tx * sgn + ox, ty * sgn + oy, 0)).normalized()
                    green.beam(p0, p0 + dd * (rch + 0.2), 0.11, 0.2)
        return ztop

    side(hx, hy, 0)
    side(hx, hy, 2)
    side(hy, hx, 1)
    side(hy, hx, 3)
    green.done()
    red.done()
    blue.done()
    return out


def shutters(x0, x1, y, zz, hh, axis='x', leaves=4, swirl=False):
    """A bay closed with plank shutters (판문): framed leaves in red, iron straps, and under the
    head beam a strip left open. With `swirl`, each leaf carries the white disc with the dark
    comma seen on the upper storey."""
    red, dark, white = Bat('wood_red', 0.008), Bat('paint_dark'), Bat('paint_white')
    L = abs(x1 - x0) - 0.62
    c = (x0 + x1) / 2
    P = (lambda u, v, z: (c + u, y + v, z)) if axis == 'x' else (lambda u, v, z: (y + v, c + u, z))
    S = (lambda su, sv, sz: (su, sv, sz)) if axis == 'x' else (lambda su, sv, sz: (sv, su, sz))
    lw = L / leaves
    red.box(S(L + 0.3, 0.14, 0.16), P(0, 0, zz + 0.08), tint=-0.2)
    red.box(S(L + 0.3, 0.14, 0.14), P(0, 0, zz + hh - 0.07), tint=-0.2)
    for k in range(leaves):
        u = -L / 2 + (k + 0.5) * lw
        red.box(S(lw - 0.03, 0.06, hh - 0.3), P(u, 0, zz + hh / 2), tint=-0.06 * (k % 2))
        for e in (-1, 1):
            red.box(S(0.07, 0.1, hh - 0.3), P(u + e * (lw / 2 - 0.05), 0, zz + hh / 2), tint=-0.14)
        for zf in (0.24, 0.76):
            red.box(S(lw - 0.03, 0.1, 0.07), P(u, 0, zz + 0.15 + (hh - 0.3) * zf), tint=-0.14)
            for sv in (-1, 1):
                dark.box(S(0.2, 0.02, 0.05), P(u - lw / 2 + 0.13, sv * 0.06, zz + 0.15 + (hh - 0.3) * zf))
        if swirl:
            for sv in (-1, 1):
                zc = zz + hh * 0.5
                rot = (PI / 2, 0, 0) if axis == 'x' else (0, PI / 2, 0)
                r = min(lw * 0.36, hh * 0.3)
                for (rad, dx, dz_, bat, off) in ((r, 0, 0, white, 0.036), (r * 0.56, r * 0.3, r * 0.12, dark, 0.042), (r * 0.3, r * 0.52, -r * 0.3, white, 0.048)):
                    p0 = Vector(P(u + dx, sv * off, zc + dz_))
                    p1 = Vector(P(u + dx, sv * (off + 0.006), zc + dz_))
                    bat.rod(p0, p1, rad, 14)
    red.done()
    dark.done()
    white.done()


# ---------------------------------------------------------------- 숭례문
def sungnyemun():
    reset()
    W, D, H = 32.0, 13.0, 6.4
    pw, sp, pr = 5.0, 2.9, 2.5  # passage width, springing, radius
    ring = 0.74  # depth of the arch stones
    side = (W - pw) / 2
    R = _rng(77)
    with Group() as g:
        # The body of the base behind the facing stones, and the lining of the passage.
        for sx in (-1, 1):
            box((side - 0.5, D - 0.7, H - 0.02), (sx * (pw / 2 + side / 2 + 0.25), 0, H / 2), 'stone_block_wall', 0)
            box((0.5, D - 0.1, sp), (sx * (pw / 2 + 0.25), 0, sp / 2), 'stone_block_wall', 0.02)
        arch_fill(0, sp, pr, H - 0.02, -D / 2 + 0.35, D / 2 - 0.35, 'stone_block_wall')
        # Facing: every stone its own block. The front and the back are cut round the arch.
        for sy in (-1, 1):
            b = Bat('stone_block_wall', 0.028)
            p0, p1 = ((-W / 2, sy * D / 2), (W / 2, sy * D / 2)) if sy < 0 else ((W / 2, sy * D / 2), (-W / 2, sy * D / 2))
            ashlar(b, p0, p1, 0, H, seed=11 + sy)
            ob = b.done()
            cutter = prism([(-pr - ring, -1)] + [(x, z) for x, z in reversed(arc(0, sp, pr + ring, 0, PI, 20))] + [(pr + ring, -1)], sy * D / 2 - 1.2, sy * D / 2 + 1.2, 'stone_block_wall', 0)
            K.cut(ob, cutter)
        for sx in (-1, 1):
            b = Bat('stone_block_wall', 0.028)
            p0, p1 = ((sx * W / 2, -D / 2), (sx * W / 2, D / 2)) if sx > 0 else ((sx * W / 2, D / 2), (sx * W / 2, -D / 2))
            ashlar(b, p0, p1, 0, H, seed=21 + sx)
            b.done()
        # The arch (홍예): big wedge stones round the mouth, upright jamb stones under them.
        for sy in (-1, 1):
            ya, yb = sorted((sy * (D / 2 + 0.07), sy * (D / 2 - 0.7)))
            n = 15
            for k in range(n):
                a0, a1 = PI * k / n + 0.006, PI * (k + 1) / n - 0.006
                prism(arc(0, sp, pr + ring, a0, a1, 3) + arc(0, sp, pr, a1, a0, 3), ya - (0.03 if k == n // 2 else 0), yb, 'granite_wall' if k % 2 else 'granite_tile', 0.045)
            for sx in (-1, 1):
                zs = [0, 1.02, 1.98, sp]
                for k in range(3):
                    box((ring - 0.012, 0.77, zs[k + 1] - zs[k] - 0.012), (sx * (pr + ring / 2), sy * (D / 2 - 0.315), (zs[k] + zs[k + 1]) / 2), 'granite_wall', 0.03)
        # The city wall either side, coming down in steps (as rebuilt in 2013).
        for sx in (-1, 1):
            steps = [(0.0, 5.0, 5.4), (5.0, 9.0, 4.6), (9.0, 12.5, 3.6), (12.5, 15.0, 2.5)]
            for (u0, u1, hh) in steps:
                xa, xb = sx * (W / 2 + u0), sx * (W / 2 + u1)
                cx = (xa + xb) / 2
                box((abs(xb - xa), 3.6, hh - 0.02), (cx, 1.0, hh / 2), 'stone_block_wall', 0)
                for sy in (-1, 1):
                    b = Bat('stone_block_wall', 0.026)
                    yy = 1.0 + sy * 2.2
                    lo, hi = min(xa, xb), max(xa, xb)
                    pp = ((lo, yy), (hi, yy)) if sy < 0 else ((hi, yy), (lo, yy))
                    ashlar(b, pp[0], pp[1], 0, hh, seed=int(40 + u0 * 3 + sx + sy * 7), first=0.7, last=0.46, lmin=0.6, lmax=1.5, thick=0.42)
                    b.done()
                b = Bat('stone_block_wall', 0.026)
                pe = ((xb, -1.2), (xb, 3.2)) if sx > 0 else ((xb, 3.2), (xb, -1.2))
                ashlar(b, pe[0], pe[1], 0, hh, seed=int(60 + u0 + sx), first=0.7, last=0.46, lmin=0.6, lmax=1.5, thick=0.42)
                b.done()
                # battlement on the outer side: merlons of stone with a slot between
                b = Bat('stone_block_wall', 0.03)
                nm = max(1, round(abs(xb - xa) / 2.4))
                for k in range(nm):
                    c = lo + (k + 0.5) * (hi - lo) / nm
                    wm = (hi - lo) / nm - 0.2
                    b.box((wm, 0.6, 0.42), (c, -0.9, hh + 0.21), tint=-0.12 - 0.2 * R())
                    b.box((wm, 0.6, 0.42), (c, -0.9, hh + 0.64), tint=-0.1 - 0.25 * R())
                    b.box((wm + 0.1, 0.72, 0.2), (c, -0.9, hh + 0.95), tint=-0.05 - 0.1 * R())
                b.done()
                box((abs(xb - xa), 3.0, 0.14), (cx, 1.4, hh + 0.05), 'granite_tile', 0.02)
    # Batter: the base leans in as it rises.
    for o in g.obs:
        for v in o.data.vertices:
            k = 1 - 0.035 * min(v.co.z / H, 1)
            v.co.x *= k
            v.co.y *= k
    # Doors: two leaves of heavy planks plated with iron, standing open inside the passage.
    dark = Bat('paint_dark')
    for sx in (-1, 1):
        box((0.16, 2.5, 4.5), (sx * (pw / 2 - 0.1), -D / 2 + 3.4, 2.25), 'wood_red', 0.02)
        for k in range(9):
            dark.box((0.2, 2.5, 0.05), (sx * (pw / 2 - 0.1), -D / 2 + 3.4, 0.3 + k * 0.5))
            for q in range(6):
                dark.ball(0.035, (sx * (pw / 2 - 0.2), -D / 2 + 2.35 + q * 0.42, 0.3 + k * 0.5), n=6)
        dark.rod((sx * (pw / 2 - 0.22), -D / 2 + 4.3, 1.5), (sx * (pw / 2 - 0.22), -D / 2 + 4.3, 1.75), 0.09, 8)
    dark.done()
    # The coping course of the base (미석), then the parapet of grey brick (여장) with its gun
    # holes, a rounded stone coping on top, and stone spouts through the foot.
    kb = 1 - 0.035
    tw, td = W * kb, D * kb
    b = Bat('granite_wall', 0.03)
    for sy in (-1, 1):
        n = 22
        for i in range(n):
            b.box((tw / n - 0.012, 0.6, 0.2), (-tw / 2 + (i + 0.5) * tw / n, sy * (td / 2 - 0.2), H + 0.1), tint=-0.05 - 0.2 * R())
    for sx in (-1, 1):
        n = 9
        for i in range(n):
            b.box((0.6, (td - 1.2) / n - 0.012, 0.2), (sx * (tw / 2 - 0.2), -td / 2 + 0.6 + (i + 0.5) * (td - 1.2) / n, H + 0.1), tint=-0.05 - 0.2 * R())
    b.done()
    brick, cope = Bat('brick_dark', 0.012), Bat('granite_wall', 0.0)
    ph_, hole = 1.5, 0.24
    for sy in (-1, 1):
        yy = sy * (td / 2 - 0.42)
        n = 16
        seg = tw / n
        brick.box((tw - 0.5, 0.5, 0.5), (0, yy, H + 0.45))
        brick.box((tw - 0.5, 0.5, ph_ - 0.5 - hole), (0, yy, H + 0.2 + 0.5 + hole + (ph_ - 0.5 - hole) / 2))
        for i in range(n):
            brick.box((seg - hole, 0.5, hole), (-tw / 2 + 0.25 + (i + 0.5) * (tw - 0.5) / n, yy, H + 0.7 + hole / 2))
        # coping: a half-round of stone in lengths
        m = 14
        for i in range(m):
            x0c, x1c = -tw / 2 + 0.2 + i * (tw - 0.4) / m + 0.006, -tw / 2 + 0.2 + (i + 1) * (tw - 0.4) / m - 0.006
            pts = [(yy - 0.34, H + 0.2 + ph_), (yy + 0.34, H + 0.2 + ph_)] + [(yy + 0.34 * math.cos(PI * q / 6), H + 0.2 + ph_ + 0.08 + 0.2 * math.sin(PI * q / 6)) for q in range(7)]
            vs = [(x0c, p[0], p[1]) for p in pts] + [(x1c, p[0], p[1]) for p in pts]
            nn = len(pts)
            cope.faces(vs, [tuple(range(nn)), tuple(range(2 * nn - 1, nn - 1, -1))] + [(q, (q + 1) % nn, nn + (q + 1) % nn, nn + q) for q in range(nn)], -0.05 - 0.15 * R())
    for sx in (-1, 1):
        xx = sx * (tw / 2 - 0.42)
        ln = td - 1.34
        # a small door in each end wall, where the wall walk comes in
        for (ya, yb) in ((-ln / 2, -0.6), (0.6, ln / 2)):
            brick.box((0.5, yb - ya, ph_), (xx, (ya + yb) / 2, H + 0.2 + ph_ / 2))
            pts = [(-0.34, 0), (0.34, 0)] + [(0.34 * math.cos(PI * q / 6), 0.08 + 0.2 * math.sin(PI * q / 6)) for q in range(7)]
            vs = [(xx + p[0], ya, H + 0.2 + ph_ + p[1]) for p in pts] + [(xx + p[0], yb, H + 0.2 + ph_ + p[1]) for p in pts]
            nn = len(pts)
            cope.faces(vs, [tuple(range(nn)), tuple(range(2 * nn - 1, nn - 1, -1))] + [(q, (q + 1) % nn, nn + (q + 1) % nn, nn + q) for q in range(nn)], -0.1)
        brick.box((0.5, 1.2, 0.3), (xx, 0, H + 0.2 + ph_ - 0.15))
        box((0.12, 1.1, 1.15), (xx, 0, H + 0.2 + 0.58), 'wood_red', 0.01)
    brick.done()
    cope.done()
    b = Bat('granite_wall', 0.02)
    for sy in (-1, 1):
        for x in (-11.5, -6.0, 6.0, 11.5):
            b.box((0.3, 0.9, 0.22), (x, sy * (td / 2 + 0.2), H - 0.05), tint=-0.15)
    b.done()
    box((tw - 1.4, td - 1.4, 0.3), (0, 0, H + 0.02), 'granite_tile', 0.02)
    # Pavilion, lower storey: 5 x 2 bays of round posts on stone bases, shuttered all round.
    z = H + 0.17
    bx, by_ = 4.5, 3.9
    xs = [(-2.5 + i) * bx for i in range(6)]
    ys = [-by_, 0, by_]
    ph = 3.3
    for x in xs:
        for y in ys:
            if abs(y) > 0.1 or abs(x) > 11:
                cyl(0.3, ph, (x, y, z + ph / 2), 'wood_red', 18, r2=0.27)
                cyl(0.44, 0.1, (x, y, z + 0.05), 'granite_wall', 18)
                cyl(0.38, 0.14, (x, y, z + 0.17), 'granite_wall', 18, r2=0.33)
    for i in range(5):
        for sy in (-1, 1):
            shutters(xs[i], xs[i + 1], sy * by_, z, ph - 0.36, leaves=2 if i == 2 else 4)
    for sx in (-1, 1):
        for j in range(2):
            shutters(ys[j], ys[j + 1], sx * xs[-1], z, ph - 0.36, 'y')
    hx, hy = xs[-1], by_
    # Lower roof: a skirt round the upper storey, on its brackets and rafters.
    ux, uy = 10.4, 3.2
    a1, b1 = hx + 2.9, hy + 2.9
    t1 = 1 - uy / b1
    r1 = a1 - (a1 - ux) / t1
    rise1 = 2.3
    H1 = rise1 / (0.42 * t1 + 0.58 * t1 ** 2.3)
    zr1 = z + ph + 1.25
    roof1 = KRoof(a1, b1, r1, H1, zr1, lift=0.8, tmax=t1)
    roof1.build(figures=7)
    out1 = dapo(roof1, z + ph, hx, hy, tiers=2, step=0.33)
    eaves(roof1, hx, hy, out1)
    # Upper storey: low shutters painted with the swirl, the bay above them open.
    z2 = zr1 + rise1 - 0.15
    ph2 = 2.5
    xs2 = [(-2.5 + i) * (2 * ux / 5) for i in range(6)]
    for x in xs2:
        for sy in (-1, 1):
            cyl(0.27, ph2, (x, sy * uy, z2 + ph2 / 2), 'wood_red', 18, r2=0.25)
    for i in range(5):
        for sy in (-1, 1):
            shutters(xs2[i], xs2[i + 1], sy * uy, z2 + 0.35, 1.25, leaves=4, swirl=True)
    for sx in (-1, 1):
        shutters(-uy, uy, sx * ux, z2 + 0.35, 1.25, 'y', leaves=6, swirl=True)
    box((2 * ux - 0.5, 2 * uy - 0.5, ph2), (0, 0, z2 + ph2 / 2), 'wood_dark', 0)
    zr2 = z2 + ph2 + 1.25
    roof2 = KRoof(ux + 3.0, uy + 3.1, 6.6, 4.4, zr2, lift=0.95)
    roof2.build(figures=9)
    out2 = dapo(roof2, z2 + ph2, ux, uy, tiers=3, step=0.3)
    eaves(roof2, ux, uy, out2)
    # The name tablet hangs upright under the upper eave (the game writes it), in a painted frame.
    rot = (math.radians(-8), 0, 0)
    box((1.7, 0.16, 3.3), (0, -uy - 1.5, z2 + 1.75), 'wood_dark', 0.03, rot=rot)
    for sx in (-1, 1):
        box((0.14, 0.24, 3.5), (sx * 0.92, -uy - 1.52, z2 + 1.75), 'dancheong', 0.02, rot=rot)
    for sz in (-1, 1):
        box((1.98, 0.24, 0.14), (0, -uy - 1.52 + sz * 0.23, z2 + 1.75 + sz * 1.7), 'dancheong', 0.02, rot=rot)
    anchor('plaque', (0, -uy - 1.62, z2 + 1.75), 1.4, 3.0, rot=rot)
    # Inside of the lower storey: dark, so the gaps do not show the sky.
    box((2 * hx - 0.5, 2 * hy - 0.5, ph), (0, 0, z + ph / 2), 'wood_dark', 0)
    for sx in (-1, 1):
        collider(sx * (pw / 2 + side / 2), 0, side / 2, D / 2, 20)
        collider(sx * (W / 2 + 7.5), 1.0, 7.5, 2.3, 5)
    export('sungnyemun', split=1.6)


# ---------------------------------------------------------------- 대한문
def daehanmun():
    reset()
    R = _rng(5)
    # Stone platform in blocks, and steps.
    box((20.6, 12.6, 0.48), (0, 0, 0.24), 'granite_tile', 0)
    b = Bat('granite_wall', 0.025)
    for (p0, p1) in (((-10.5, -6.5), (10.5, -6.5)), ((10.5, -6.5), (10.5, 6.5)), ((10.5, 6.5), (-10.5, 6.5)), ((-10.5, 6.5), (-10.5, -6.5))):
        ashlar(b, p0, p1, 0, 0.5, seed=int(p0[0] * 3 + p0[1]), first=0.5, last=0.5, lmin=1.0, lmax=1.9, thick=0.5)
    for i in range(14):
        for j in range(9):
            b.box((1.488, 1.432, 0.08), (-9.75 + i * 1.5, -5.78 + j * 1.444, 0.5), tint=-0.04 - 0.16 * R())
    for k in range(2):
        for i in range(8):
            b.box((1.74, 0.5, 0.25 - 0.125 * k), (-6.125 + i * 1.75, -6.8 - 0.5 * k, (0.25 - 0.125 * k) / 2 + 0.0), tint=-0.05 - 0.15 * R())
    b.done()
    z, ph = 0.54, 4.3
    xs, ys = [-7.2, -2.5, 2.5, 7.2], [-4.2, 0, 4.2]
    for x in xs:
        for y in ys:
            cyl(0.3, ph, (x, y, z + ph / 2), 'wood_red', 18, r2=0.27)
            cyl(0.46, 0.12, (x, y, z + 0.06), 'granite_wall', 18)
            cyl(0.4, 0.16, (x, y, z + 0.2), 'granite_wall', 18, r2=0.34)
    # Three doorways on the middle row: red leaves, studded, shut.
    dark = Bat('paint_dark')
    for i in range(3):
        c = (xs[i] + xs[i + 1]) / 2
        w = xs[i + 1] - xs[i] - 0.6
        for sx in (-1, 1):
            box((w / 2 - 0.04, 0.14, 3.5), (c + sx * w / 4, 0, z + 1.75), 'wood_red', 0.02)
            for k in range(7):
                for sv in (-1, 1):
                    for q in range(5):
                        dark.ball(0.04, (c + sx * w / 4 - (w / 2 - 0.5) / 2 + q * (w / 2 - 0.5) / 4, sv * 0.08, z + 0.35 + k * 0.48), n=6)
            for sv in (-1, 1):
                dark.rod((c + sx * 0.2, sv * 0.08, z + 1.55), (c + sx * 0.2, sv * 0.12, z + 1.55), 0.1, 10)
        box((w, 0.14, 0.2), (c, 0, z + 3.6), 'wood_red', 0.01)
        # a grille of upright bars over the leaves (홍살)
        for q in range(int(w / 0.16)):
            dark.box((0.035, 0.035, ph - 3.75), (c - w / 2 + 0.1 + q * 0.16, 0, z + 3.7 + (ph - 3.75) / 2))
    dark.done()
    for sx in (-1, 1):
        shutters(ys[0], ys[1], sx * xs[-1], z, ph - 0.36, 'y')
        shutters(ys[1], ys[2], sx * xs[-1], z, ph - 0.36, 'y')
    roof = KRoof(xs[-1] + 2.9, ys[-1] + 2.9, 6.0, 4.3, z + ph + 1.25, lift=0.9)
    roof.build(figures=7)
    out = dapo(roof, z + ph, xs[-1], ys[-1], tiers=2, step=0.33)
    eaves(roof, xs[-1], ys[-1], out)
    # Name board under the eave (the game writes it).
    rot = (math.radians(-10), 0, 0)
    box((3.9, 0.16, 1.6), (0, -ys[-1] - 1.5, z + ph + 0.5), 'wood_dark', 0.03, rot=rot)
    for sz in (-1, 1):
        box((4.2, 0.24, 0.14), (0, -ys[-1] - 1.52 + sz * 0.14, z + ph + 0.5 + sz * 0.85), 'dancheong', 0.02, rot=rot)
    for sx in (-1, 1):
        box((0.14, 0.24, 1.8), (sx * 2.03, -ys[-1] - 1.52, z + ph + 0.5), 'dancheong', 0.02, rot=rot)
    anchor('plaque', (0, -ys[-1] - 1.62, z + ph + 0.5), 3.5, 1.3, rot=rot)
    # The palace wall either side: courses of stone, a tiled coping with its own ribs on top.
    for sx in (-1, 1):
        cx = sx * (10.5 + 14)
        box((28, 0.5, 2.58), (cx, 0, 1.29), 'stone_block_wall', 0)
        b = Bat('stone_block_wall', 0.022)
        ashlar(b, (cx - 14, -0.45), (cx + 14, -0.45), 0, 2.6, seed=31 + sx, first=0.5, last=0.34, lmin=0.4, lmax=0.9, thick=0.3)
        ashlar(b, (cx + 14, 0.45), (cx - 14, 0.45), 0, 2.6, seed=37 + sx, first=0.5, last=0.34, lmin=0.4, lmax=0.9, thick=0.3)
        b.done()
        prism([(cx - 14, 2.6), (cx + 14, 2.6), (cx + 14, 2.75), (cx - 14, 2.75)], -0.75, 0.75, 'giwa')
        yz_prism([(-0.75, 2.75), (0.75, 2.75), (0, 3.3)], cx - 14, cx + 14, 'giwa')
        t = Bat('giwa')
        for q in range(int(28 / 0.3)):
            x = cx - 14 + 0.15 + q * 0.3
            for sy in (-1, 1):
                t.rod((x, sy * 0.78, 2.79), (x, sy * 0.05, 3.32), 0.06, 6)
        t.done()
        box((28, 0.24, 0.2), (cx, 0, 3.36), 'paint_white', 0.04)
        collider(cx, 0, 14, 0.5, 3.3)
    collider(0, 0, 7.6, 0.4, 6)
    for x in xs:
        for y in (ys[0], ys[2]):
            collider(x, y, 0.35, 0.35, 5)
    export('daehanmun', split=1.6)


# ---------------------------------------------------------------- 옛 서울시청 (1926)
def cityhall_old():
    reset()
    P = [(-34.9, 23.8), (-34.9, -4.0), (-23.5, -17.3), (32.2, -17.3), (45.7, -2.1), (33.6, 7.8), (26.8, 0.0), (18.8, 0.0),
         (18.8, 5.8), (-6.7, 5.8), (-6.7, 0.0), (-14.0, 0.0), (-18.9, 4.0), (-18.9, 23.8)]
    G = dict(h=4.8, s=1.1, w=2.7, ww=1.5, m='granite_wall', arch=True)
    U = dict(h=4.0, s=1.0, w=2.3, ww=1.4)
    A = dict(h=3.4, s=0.9, w=1.7, ww=1.4)
    top = walls(P, 0, [G, U, U, A], 3.6, 'plaster', body='brushed_concrete')
    band(P, 4.8, 0.35, 0.5, 'granite_tile')
    band(P, top - 3.4, 0.28, 0.45, 'granite_tile')
    band(P, top, 0.5, 0.8, 'granite_tile')
    band(P, top + 0.5, 0.9, 0.35, 'plaster')
    # Centre pavilion: taller, with three great arched windows, standing forward of the front.
    cx, fy = 4.35, -17.3
    pv = rect(cx - 8, fy - 1.6, cx + 8, fy + 2)
    ptop = walls(pv, 0, [G, dict(h=8.0, s=1.0, w=6.2, ww=2.0, arch=True), dict(h=5.6, s=1.3, w=2.4, ww=2.0)], 16 / 3, 'plaster', body='brushed_concrete', skip=(2,))
    band(pv, 4.8, 0.35, 0.5, 'granite_tile')
    band(pv, 12.8, 0.3, 0.45, 'granite_tile')
    band(pv, ptop, 0.55, 0.85, 'granite_tile')
    band(pv, ptop + 0.55, 0.8, 0.35, 'plaster')
    # Carriage porch.
    py = fy - 1.6 - 4.4
    for x in (cx - 5.6, cx - 1.9, cx + 1.9, cx + 5.6):
        box((1.15, 1.15, 4.3), (x, py + 0.6, 2.15), 'granite_wall', 0.06)
    box((13.4, 4.9, 0.7), (cx, py + 2.4, 4.65), 'granite_tile', 0.06)
    for x in (cx - 6.5, cx + 6.5):
        box((0.3, 4.6, 0.9), (x, py + 2.4, 5.45), 'granite_tile', 0.04)
    box((13.3, 0.3, 0.9), (cx, py + 0.2, 5.45), 'granite_tile', 0.04)
    for k in range(3):
        box((14.5 - k * 0.6, 0.4, 0.17), (cx, py - 0.9 + k * 0.4, 0.085 + k * 0.17), 'granite_tile', 0.03)
    for dx in (-3.75, 0, 3.75):
        box((2.0, 0.1, 3.1), (cx + dx, fy - 1.95, 1.75), 'wood_dark', 0.02)
    anchor('name', (cx, py + 0.04, 4.65), 8.0, 0.6)
    # Tower: clock stage, open belfry, copper dome.
    tw = rect(cx - 3.7, fy - 0.3, cx + 3.7, fy + 7.1)
    tt = walls(tw, top, [dict(h=2.4, s=0, w=0, ww=1, blank=True), dict(h=3.4, s=0, w=0, ww=1, blank=True), dict(h=3.8, s=0.7, w=2.6, ww=1.1, arch=True)], 2.4, 'plaster', body='brushed_concrete')
    band(tw, top + 5.8, 0.3, 0.5, 'granite_tile')
    band(tw, tt, 0.5, 0.75, 'granite_tile')
    clock(cx, fy - 0.3 - 0.32, top + 2.4 + 1.75, 1.2)
    cyl(3.3, 1.1, (cx, fy + 3.4, tt + 0.5 + 0.55), 'plaster', 24)
    dome(3.3, (cx, fy + 3.4, tt + 1.6), 'copper', 1.0)
    cyl(0.5, 1.2, (cx, fy + 3.4, tt + 5.3), 'copper', 10)
    cyl(0.07, 2.6, (cx, fy + 3.4, tt + 7.0), 'paint_dark', 6)
    collide_poly(P, 20)
    collide_poly(pv, 20)
    export('cityhall_old')


# ---------------------------------------------------------------- 신청사: a plain glass slab
def cityhall_new():
    reset()
    X0, X1, YB, H = -34.0, 72.0, 31.0, 51.0
    prof = [(-8.0, 0), (-8.0, 15.6), (-12.0, 31.2), (-18.0, H), (YB, H), (YB, 0)]
    yz_prism(prof, X0, X1, 'curtain')
    # Sun shades at every floor, following the lean of the front.
    def front_y(z):
        for (y0, z0), (y1, z1) in zip(prof, prof[1:4]):
            if z0 <= z <= z1:
                return y0 + (y1 - y0) * (z - z0) / (z1 - z0)
        return prof[3][0]
    for k in range(1, 13):
        z = k * 3.9
        box((X1 - X0 + 0.3, 0.55, 0.12), ((X0 + X1) / 2, front_y(z) - 0.25, z), 'paint_white', 0.02)
    for k in range(27):
        x = X0 + (X1 - X0) * k / 26
        yz_prism([(y - 0.36, z) for y, z in prof[:4]] + [(y - 0.06, z) for y, z in prof[3::-1]], x - 0.09, x + 0.09, 'paint_white')
    # Concrete end walls and roof plant.
    for x in (X0 - 0.25, X1 + 0.25):
        yz_prism([(y - 0.4 if i < 4 else y + 0.2, z + (0.9 if z > 1 else 0)) for i, (y, z) in enumerate(prof)], x - 0.25, x + 0.25, 'brushed_concrete')
    box((X1 - X0 - 3, YB + 16, 0.3), ((X0 + X1) / 2, (YB - 18) / 2 + 1, H + 0.15), 'brushed_concrete', 0.03)
    box((X1 - X0 + 0.6, 0.4, 1.1), ((X0 + X1) / 2, -18.2, H + 0.5), 'paint_white', 0.04)
    box((X1 - X0 + 0.6, 0.4, 1.1), ((X0 + X1) / 2, YB + 0.2, H + 0.5), 'paint_white', 0.04)
    box((34, 12, 3.4), (20, 10, H + 1.9), 'brushed_concrete', 0.08)
    box((12, 8, 2.4), (-14, 12, H + 1.4), 'brushed_concrete', 0.08)
    # Entrance: canopy on steel posts, lit lobby strip, doors.
    ex = 19.0
    box((22, 6.5, 0.45), (ex, -11.2, 4.4), 'paint_white', 0.06)
    for dx in (-9.5, -3.2, 3.2, 9.5):
        cyl(0.2, 4.2, (ex + dx, -13.6, 2.1), 'paint_dark', 12)
    box((20, 0.12, 3.6), (ex, -8.12, 1.9), 'glass', 0)
    box((20, 0.1, 0.35), (ex, -8.2, 3.95), 'emit_warm', 0)
    for dx in (-6, -2, 2, 6):
        box((0.1, 0.16, 3.7), (ex + dx, -8.16, 1.85), 'paint_dark', 0)
    anchor('name', (ex, -14.47, 4.4), 9.0, 0.36)
    box((X1 - X0, 0.5, 0.5), ((X0 + X1) / 2, -8.15, 0.25), 'granite_tile', 0.04)
    collide_poly(rect(X0, -8, X1, YB), 51, 3.0)
    export('cityhall_new', split=3.2)


# ---------------------------------------------------------------- 옛 서울역사 (1925)
def station_old():
    reset()
    B = dict(h=5.2, s=1.2, w=3.0, ww=1.7, m='granite_wall', arch=True)
    U = dict(h=4.8, s=1.0, w=2.8, ww=1.5)
    cx, D = -4.3, 16.4

    def stripes(r_, z0=5.2):
        band(r_, z0, 0.35, 0.42, 'granite_tile')
        band(r_, z0 + 1.0, 0.22, 0.36, 'granite_tile')
        band(r_, z0 + 3.8, 0.22, 0.36, 'granite_tile')
        band(r_, z0 + 4.8, 0.5, 0.7, 'granite_tile')

    for r_ in (rect(6.7, 0, 46, D), rect(-60.7, 0, -15.3, D)):
        t = walls(r_, 0, [B, U], 4.2, 'brick_wall_001', body='brushed_concrete')
        stripes(r_)
        gable_roof(r_[0][0], r_[1][0], 0, D, t + 0.5, 4.4, 'slate', hip=6.0, over=0.5)
        collide_poly(r_, 12)
    ax = rect(46, 2, 77, 14.4)
    t = walls(ax, 0, [dict(h=5.2, s=1.2, w=3.0, ww=1.7, arch=True)], 4.4, 'brick_wall_001', body='brushed_concrete', skip=(3,))
    band(ax, 1.2, 0.22, 0.36, 'granite_tile')
    band(ax, t, 0.45, 0.6, 'granite_tile')
    gable_roof(46, 77, 2, 14.4, t + 0.45, 2.8, 'slate', hip=4.0, over=0.4)
    collide_poly(ax, 7)
    # Gabled bays standing forward of the wings.
    for x0, x1, y in ((21.9, 32.8, -5.8), (-40.0, -30.8, -3.8), (-55.3, -48.5, -6.5)):
        r_ = rect(x0, y, x1, 0.6)
        t = walls(r_, 0, [B, U], (x1 - x0) / 2, 'brick_wall_001', body='brushed_concrete', skip=(2,))
        stripes(r_)
        xm = (x0 + x1) / 2
        prism([(x0 - 0.3, t + 0.5), (x1 + 0.3, t + 0.5), (xm, t + 0.5 + 3.6)], y - 0.3, y + 0.25, 'brick_wall_001')
        box((1.2, 0.2, 1.2), (xm, y - 0.36, t + 1.6), 'granite_tile', 0.03)
        gable_roof(x0, x1, y, 4, t + 0.5, 3.7, 'slate', along='y', over=0.45)
        collide_poly(r_, 12)
    # Centre hall.
    hw, fy, HT = 11.0, -11.9, 15.6
    hall = rect(cx - hw, fy, cx + hw, D)
    walls(hall, 0, [B, U, dict(h=HT - 10.0, s=1.2, w=2.6, ww=1.5, arch=True)], 4.4, 'brick_wall_001', body='brushed_concrete', skip=(0,))
    for z in (5.2, 10.0):
        band(hall, z, 0.3, 0.42, 'granite_tile')
    band(hall, HT, 0.6, 0.8, 'granite_tile')
    band(hall, HT + 0.6, 0.9, 0.35, 'brick_wall_001')
    # Front of the hall: corner towers, three doors, the great arched window with its clock.
    # It stands half a metre forward of the hall's body.
    fy -= 0.5
    for sx in (-1, 1):
        tx = cx + sx * (hw - 2.0)
        tr = rect(tx - 2.0, fy - 0.6, tx + 2.0, fy + 3.5)
        walls(tr, 0, [dict(h=5.2, s=1.4, w=2.6, ww=1.0, m='granite_wall', arch=True), dict(h=5.2, s=1.2, w=2.6, ww=1.0), dict(h=HT - 10.4 + 2.2, s=1.4, w=2.4, ww=1.0, arch=True)], 4.0, 'brick_wall_001', body='brushed_concrete')
        for zz in (5.2, 10.4, HT + 2.2):
            band(tr, zz, 0.3 if zz < HT else 0.5, 0.45 if zz < HT else 0.7, 'granite_tile')
        cyl(1.9, 0.9, (tx, fy + 1.5, HT + 3.15), 'granite_tile', 16)
        dome(1.9, (tx, fy + 1.5, HT + 3.6), 'copper', 1.05)
        cyl(0.12, 1.5, (tx, fy + 1.5, HT + 6.2), 'paint_dark', 6)
    cw = hw - 4.0 - 0.32  # half-width of the bay between the towers
    with Group() as g:
        facade(2 * cw, 0, [dict(h=5.2, s=0.0, w=4.0, ww=2.9, m='granite_wall', arch=True)], 2 * cw / 3, 'granite_wall', depth=0.5, sill=None)
    g.move(0, (cx - cw, fy + 0.5, 0))
    box((2 * cw, 0.5, 1.4), (cx, fy + 0.25, 5.9), 'granite_wall', 0)
    R = 5.4
    arch_fill(cx, 6.6, R, HT, fy, fy + 0.5, 'brick_wall_001', half_w=cw)
    arch_ring(cx, 6.6, R - 0.05, R + 0.6, fy - 0.12, fy + 0.3, 'granite_tile', n=18)
    box((2 * R, 0.06, R), (cx, fy + 0.42, 6.6 + R / 2), 'glass', 0)
    for k in range(1, 6):
        a_ = PI * k / 6
        beam((cx + 1.5 * math.cos(a_), fy + 0.36, 6.6 + 1.5 * math.sin(a_)), (cx + R * math.cos(a_), fy + 0.36, 6.6 + R * math.sin(a_)), 0.1, 0.1, 'paint_dark', 0)
    prism(arc(cx, 6.6, 3.4, 0, PI, 14) + arc(cx, 6.6, 3.3, PI, 0, 14), fy + 0.31, fy + 0.41, 'paint_dark')
    box((2 * R, 0.14, 0.14), (cx, fy + 0.36, 6.67), 'paint_dark', 0)
    clock(cx, fy + 0.28, 8.2, 1.25)
    box((2 * cw, 0.5, 1.2), (cx, fy + 0.25, HT + 0.6), 'brick_wall_001', 0)
    prism([(cx - cw, HT + 1.2), (cx + cw, HT + 1.2), (cx, HT + 3.4)], fy, fy + 0.5, 'brick_wall_001')
    band([(cx - cw, fy), (cx + cw, fy)], HT, 0.5, 0.6, 'granite_tile')
    for dx in (-2 * cw / 3, 0, 2 * cw / 3):
        box((2.5, 0.1, 3.1), (cx + dx, fy + 0.3, 1.55), 'wood_dark', 0.02)
    anchor('name', (cx, fy - 0.04, 5.9), 6.0, 0.8)
    for k in range(3):
        box((2 * cw + 2 - k * 0.6, 0.4, 0.16), (cx, fy - 1.4 + k * 0.4, 0.08 + k * 0.16), 'granite_tile', 0.03)
    # Dome over the hall: square base, drum with round lights, slate dome, lantern.
    dy = 2.6
    box((13.0, 13.0, 2.4), (cx, dy, HT + 1.2), 'brick_wall_001', 0.05)
    band(rect(cx - 6.5, dy - 6.5, cx + 6.5, dy + 6.5), HT + 2.4, 0.4, 0.5, 'granite_tile')
    cyl(5.9, 2.2, (cx, dy, HT + 3.9), 'granite_tile', 24)
    for k in range(12):
        a_ = 2 * PI * k / 12
        cyl(0.55, 0.3, (cx + 5.85 * math.cos(a_), dy + 5.85 * math.sin(a_), HT + 4.0), 'glass', 12, rot=(PI / 2, 0, a_ + PI / 2))
    dome(6.1, (cx, dy, HT + 5.0), 'slate', 0.82, segs=24, rings=8)
    cyl(1.1, 1.8, (cx, dy, HT + 10.6), 'granite_tile', 12)
    dome(1.15, (cx, dy, HT + 11.5), 'copper', 1.1)
    cyl(0.07, 2.0, (cx, dy, HT + 13.4), 'paint_dark', 6)
    collide_poly(hall, 18)
    export('station_old')


# ---------------------------------------------------------------- 한국은행 옛 본관 (1912)
def bok():
    reset()
    R_ = rect(-24, -18, 30, 30)  # (the mapped outline, 54 m along the street: OSM way 348489095)
    # seoul.landmarks.json sets it 9.5 m south-west of its mapped place, along the front: the map's
    # 24 m wide 소공로 would otherwise run through the east end.
    Bs = dict(h=2.4, s=0.8, w=1.0, ww=1.3, m='stone_block_wall')
    F1 = dict(h=5.6, s=1.1, w=3.5, ww=1.6, arch=True)
    F2 = dict(h=5.0, s=1.0, w=2.9, ww=1.6)
    top = walls(R_, 0, [Bs, F1, F2], 3.75, 'granite_wall', body='brushed_concrete')

    def courses(r_):
        band(r_, 2.4, 0.3, 0.45, 'granite_tile')
        band(r_, 8.0, 0.32, 0.42, 'granite_tile')
        band(r_, top, 0.6, 0.85, 'granite_tile')

    courses(R_)
    # Balustrade on the cornice and the copper roof behind it.
    band(R_, top + 0.6, 0.18, 0.3, 'granite_tile')
    band(R_, top + 1.45, 0.2, 0.34, 'granite_tile')
    for (x0, y0), (x1, y1) in zip(R_, R_[1:] + R_[:1]):
        n = int(math.hypot(x1 - x0, y1 - y0) / 0.9)
        for k in range(n + 1):
            box((0.2, 0.2, 0.7), (x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, top + 1.1), 'granite_tile', 0)
    gable_roof(-24, 30, -18, 30, top + 0.3, 5.2, 'copper', hip=16.0, over=-1.6)
    # End pavilions and the centre bay stand forward and carry pediments.
    cx = 3.0
    for x0, x1, out in ((-24.0, -14.0, 1.2), (20.0, 30.0, 1.2), (cx - 7.5, cx + 7.5, 1.8)):
        r_ = rect(x0, -18 - out, x1, -17)
        walls(r_, 0, [Bs, F1, F2], (x1 - x0) / 3, 'granite_wall', body='brushed_concrete', skip=(2,))
        courses(r_)
        xm = (x0 + x1) / 2
        rise = 2.6 if out < 1.5 else 3.4
        prism([(x0 - 0.5, top + 0.6), (x1 + 0.5, top + 0.6), (xm, top + 0.6 + rise)], -18 - out - 0.45, -18 - out + 0.3, 'granite_wall')
        prism([(x0 + 1.4, top + 0.95), (x1 - 1.4, top + 0.95), (xm, top + 0.25 + rise)], -18 - out - 0.52, -18 - out - 0.4, 'granite_tile')
        gable_roof(x0, x1, -18 - out, -8, top + 0.6, rise, 'copper', along='y', over=0.3)
    # Round corner turrets with copper domes.
    for tx in (-26.2, 32.2):  # (behind the front, round the ends of the side walls)
        ty = -11.2
        cyl(3.9, top, (tx, ty, top / 2), 'granite_wall', 28)
        for zz, hh, oo in ((2.4, 0.3, 0.2), (8.0, 0.32, 0.2), (top, 0.6, 0.45)):
            cyl(3.9 + oo, hh, (tx, ty, zz + hh / 2), 'granite_tile', 28)
        for k in range(8):
            a_ = 2 * PI * (k + 0.5) / 8
            for zz, hh in ((3.6, 3.3), (9.2, 2.8)):
                with Group() as g:
                    box((1.1, 0.12, hh), (0, -3.9, zz + hh / 2), 'glass', 0)
                    box((1.4, 0.3, 0.16), (0, -3.95, zz - 0.06), 'granite_tile', 0.02)
                    box((0.07, 0.07, hh), (0, -3.98, zz + hh / 2), 'paint_dark', 0)
                g.move(a_, (tx, ty, 0))
        cyl(3.6, 1.2, (tx, ty, top + 1.2), 'granite_wall', 28)
        dome(3.9, (tx, ty, top + 1.8), 'copper', 0.95, segs=24, rings=8)
        cyl(0.7, 1.3, (tx, ty, top + 5.9), 'copper', 10)
        dome(0.75, (tx, ty, top + 6.5), 'copper', 1.2)
        cyl(0.06, 1.6, (tx, ty, top + 8.0), 'paint_dark', 6)
        collider(tx, ty, 3.5, 3.5, 16)
    # Carriage porch: columns, entablature, balcony.
    py = -19.8 - 5.2
    for x in (cx - 4.6, cx - 1.6, cx + 1.6, cx + 4.6):
        column(0.46, 5.4, x, py + 0.7, 0.3)
        column(0.46, 5.4, x, py + 4.4, 0.3) if abs(x - cx) > 3 else None
    box((11.2, 5.6, 0.3), (cx, py + 2.6, 0.15), 'granite_tile', 0.04)
    box((11.0, 5.4, 0.9), (cx, py + 2.6, 6.15), 'granite_wall', 0.05)
    box((11.5, 5.9, 0.3), (cx, py + 2.6, 6.75), 'granite_tile', 0.05)
    for k in range(13):
        box((0.2, 0.2, 0.7), (cx - 5.4 + k * 0.9, py - 0.05, 7.25), 'granite_tile', 0)
    box((11.3, 0.26, 0.2), (cx, py - 0.05, 7.7), 'granite_tile', 0.03)
    box((2.6, 0.12, 3.6), (cx, -19.95, 2.1), 'wood_dark', 0.02)
    anchor('name', (cx, py - 0.14, 6.15), 7.0, 0.56)
    for k in range(3):
        box((12.6 - k * 0.5, 0.4, 0.1), (cx, py - 1.0 + k * 0.4, 0.05 + k * 0.1), 'granite_tile', 0.03)
    collide_poly(R_, 16)
    export('bok')


# ---------------------------------------------------------------- 명동성당 (1898)
def cathedral():
    reset()
    cx, BR, DK = -1.0, 'brick_wall_001', 'brick_dark'
    y0, yT0, yT1, yE = -31.0, -6.0, 2.0, 9.0  # west front, transept, choir end
    AH, NH, RISE = 8.2, 18.0, 5.6
    aisle = dict(h=AH, s=2.4, w=4.4, ww=1.3, lancet=True)
    clear = [dict(h=11.4, s=0, w=0, ww=1, blank=True), dict(h=NH - 11.4, s=1.0, w=4.6, ww=1.2, lancet=True)]
    # Nave and choir (the middle vessel), aisles with lean-to roofs.
    nave = rect(cx - 5, y0, cx + 5, yE)
    walls(nave, 0, clear, 4.2, BR, body='brushed_concrete', skip=(2,), sill=None)
    band(nave, 11.4, 0.3, 0.4, DK)
    band(nave, NH, 0.45, 0.6, DK)
    gable_roof(cx - 5, cx + 5, y0, yE + 0.5, NH + 0.45, RISE, 'slate', along='y', over=0.5)
    prism([(cx - 5.3, NH + 0.45), (cx + 5.3, NH + 0.45), (cx, NH + 0.45 + RISE + 0.3)], y0 - 0.3, y0 + 0.3, BR)
    for sx in (-1, 1):
        xa, xb = sorted((cx + sx * 5, cx + sx * 10.5))
        r_ = rect(xa, y0, xb, yT0)
        walls(r_, 0, [aisle], 4.2, BR, body='brushed_concrete', skip=(1,) if sx < 0 else (3,), sill='brick_dark')
        band(r_, AH, 0.35, 0.5, DK)
        band(r_, 2.2, 0.2, 0.36, DK)
        prism([(cx + sx * 10.9, AH + 0.35), (cx + sx * 5, 11.2), (cx + sx * 5, AH + 0.35)], y0 - 0.2, yT0, 'slate')
        # Buttresses with weathered caps, a pinnacle on each.
        for k in range(7):
            yb = y0 + k * (yT0 - y0) / 6
            xo = cx + sx * (10.5 + 0.3 + 0.7)
            box((1.4, 0.95, AH - 1.2), (xo, yb, (AH - 1.2) / 2), BR, 0.03)
            prism([(xo - 0.7, AH - 1.2), (xo + 0.7, AH - 1.2), (xo - sx * 0.7, AH + 0.6)], yb - 0.47, yb + 0.47, DK)
            box((0.6, 0.6, 1.6), (cx + sx * 10.7, yb, AH + 1.1), BR, 0.02)
            cyl(0.5, 1.6, (cx + sx * 10.7, yb, AH + 2.7), DK, 4, r2=0.03, rot=(0, 0, PI / 4))
    # Transept.
    tr = rect(cx - 15.3, yT0, cx + 15.3, yT1)
    tf = [dict(h=9.0, s=2.4, w=5.2, ww=1.4, lancet=True), dict(h=NH - 9.0, s=1.0, w=6.4, ww=1.6, lancet=True)]
    walls(tr, 0, tf, 4.0, BR, body='brushed_concrete', sill='brick_dark')
    band(tr, 9.0, 0.3, 0.4, DK)
    band(tr, NH, 0.45, 0.6, DK)
    gable_roof(cx - 15.3, cx + 15.3, yT0, yT1, NH + 0.45, RISE - 1.2, 'slate', along='x', over=0.5)
    for sx in (-1, 1):
        xg = cx + sx * 15.3
        yz_prism([(yT0 - 0.3, NH + 0.45), (yT1 + 0.3, NH + 0.45), ((yT0 + yT1) / 2, NH + 0.45 + RISE - 0.9)], xg - 0.3, xg + 0.3, BR)
        for yb in (yT0, yT1):
            box((1.1, 1.1, NH + 1.5), (xg + sx * 0.25, yb, (NH + 1.5) / 2), BR, 0.04)
            cyl(0.75, 2.6, (xg + sx * 0.25, yb, NH + 2.8), DK, 4, r2=0.03, rot=(0, 0, PI / 4))
    # Choir aisles and the polygonal apse.
    ap = [(cx + 5 * math.cos(a_), yE + 5 * math.sin(a_)) for a_ in [PI * k / 5 for k in range(6)]]
    walls(ap, 0, [dict(h=9.0, s=2.4, w=5.0, ww=1.1, lancet=True), dict(h=NH - 9.0, s=1.2, w=5.6, ww=1.1, lancet=True)], 3.2, BR, body='brushed_concrete', skip=(5,), sill='brick_dark')
    band(ap[:6], 9.0, 0.3, 0.4, DK)
    band(ap[:6], NH, 0.45, 0.6, DK)
    cyl(5.75, RISE, (cx, yE, NH + 0.45 + RISE / 2), 'slate', 10, r2=0.05, rot=(0, 0, PI / 10))
    for a_ in [PI * k / 5 for k in range(6)]:
        with Group() as g:
            box((1.5, 0.9, 12.5), (5.9, 0, 6.25), BR, 0.03)
            prism([(5.15, 12.5), (6.65, 12.5), (5.15, 14.6)], -0.45, 0.45, DK)
        g.move(a_, (cx, yE, 0))
    # Bell tower on the west front.
    T0, T1 = y0 - 9.0, y0 + 0.4
    tw = rect(cx - 4.5, T0, cx + 4.5, T1)
    stages = [dict(h=9.0, s=0.0, w=6.6, ww=3.0, lancet=True), dict(h=9.0, s=1.2, w=5.0, ww=2.0, lancet=True), dict(h=9.0, s=1.4, w=6.4, ww=2.0, lancet=True)]
    walls(tw, 0, stages, 9.0, BR, body='brushed_concrete', depth=0.4, sill=None)
    for zz in (9.0, 18.0):
        band(tw, zz, 0.35, 0.55, DK)
    band(tw, 27.0, 0.6, 0.8, DK)
    clock(cx, T0 - 0.42, 16.55, 0.95)
    box((2.6, 0.12, 5.0), (cx, T0 - 0.05, 2.5), 'wood_dark', 0.02)
    for sx in (-1, 1):
        for yb in (T0, T1):
            with Group() as g:
                box((1.5, 1.5, 27.0), (0, 0, 13.5), BR, 0.04)
                box((1.0, 1.0, 2.2), (0, 0, 28.1), BR, 0.03)
                cyl(0.85, 3.4, (0, 0, 30.9), DK, 4, r2=0.03, rot=(0, 0, PI / 4))
            g.move(PI / 4, (cx + sx * 4.75, yb + (-0.25 if yb == T0 else 0.25), 0))
    # Stair turrets in the angles between tower and aisles.
    for sx in (-1, 1):
        cyl(1.7, 15.0, (cx + sx * 5.6, y0 - 1.6, 7.5), BR, 8, rot=(0, 0, PI / 8))
        cyl(1.85, 0.3, (cx + sx * 5.6, y0 - 1.6, 15.15), DK, 8, rot=(0, 0, PI / 8))
        cyl(1.9, 4.2, (cx + sx * 5.6, y0 - 1.6, 17.4), 'slate', 8, r2=0.03, rot=(0, 0, PI / 8))
    # Octagonal belfry and spire, a cross on top.
    ty = (T0 + T1) / 2
    cyl(4.3, 6.2, (cx, ty, 27.6 + 3.1), BR, 8, rot=(0, 0, PI / 8))
    for k in range(8):
        with Group() as g:
            box((1.3, 0.14, 3.6), (0, -3.98, 27.6 + 2.6), 'paint_dark', 0)
            arch_fill(0, 27.6 + 2.6 + 1.8 - 1.17, 0.65, 27.6 + 2.6 + 1.8, -4.1, -3.9, BR, pointed=0.8)
        g.move(2 * PI * k / 8, (cx, ty, 0))
    cyl(4.55, 0.5, (cx, ty, 33.8 + 0.25), DK, 8, rot=(0, 0, PI / 8))
    cyl(4.4, 11.6, (cx, ty, 34.3 + 5.8), 'slate', 8, r2=0.06, rot=(0, 0, PI / 8))
    box((0.14, 0.14, 2.2), (cx, ty, 46.9), 'letters', 0)
    box((1.1, 0.14, 0.14), (cx, ty, 47.3), 'letters', 0)
    # Colliders.
    collide_poly(rect(cx - 10.5, y0, cx + 10.5, yT0), 12)
    collide_poly(tr, 20)
    collide_poly(rect(cx - 5.9, yT1, cx + 5.9, yE + 5.9), 20)
    collide_poly(tw, 30)
    export('cathedral')


# ---------------------------------------------------------------- 광화문
def quad(p, m, rep=(1, 1)):
    """One flat panel (corners: lower left, lower right, upper right, upper left as seen from its
    front) with its picture's own UVs, `rep` repeats across and up."""
    me = bpy.data.meshes.new('m')
    me.from_pydata(p, [], [(0, 1, 2, 3)])
    uvl = me.uv_layers.new(name='UVMap')
    for l, uv in zip(me.loops, ((0, 0), (rep[0], 0), rep, (0, rep[1]))):
        uvl.data[l.index].uv = uv
    me.materials.append(mat(m))
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def carve(parts, m, voxel=0.05, keep=0.35, M=None):
    """A carved stone figure: ellipsoids (x, y, z, rx, ry, rz[, tilt about x]) melted into one
    skin (voxel remesh), thinned to `keep` of its faces."""
    bm = bmesh.new()
    for q in parts:
        x, y, z, rx, ry, rz = q[:6]
        vs = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)['verts']
        rot = Euler((q[6] if len(q) > 6 else 0, 0, 0)).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ rot @ Matrix.Diagonal((rx, ry, rz, 1)), verts=vs)
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    r = ob.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size = 'VOXEL', voxel
    sm = ob.modifiers.new('s', 'SMOOTH')
    sm.factor, sm.iterations = 0.5, 2
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio = keep
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    ob.data = done
    if M is not None:
        done.transform(M)
    return finish_mesh(ob, m, 0)


def haetae():
    """해치, sitting on its haunches and looking ahead (-y); about 1.75 m long and 1.6 m high."""
    p = [
        (0, 0.42, 0.55, 0.50, 0.62, 0.52, 0.25), (0, -0.1, 0.78, 0.46, 0.52, 0.56, 0.55), (0, -0.36, 0.95, 0.42, 0.34, 0.46),  # rump, back, chest
        (0, -0.52, 1.34, 0.40, 0.40, 0.36), (0, -0.82, 1.26, 0.30, 0.26, 0.21), (0, -0.86, 1.09, 0.27, 0.2, 0.1), (0, -1.03, 1.36, 0.13, 0.09, 0.09),  # head, muzzle, jaw, nose
        (0, -0.42, 1.66, 0.17, 0.2, 0.1),  # the boss on its crown
    ]
    for s in (-1, 1):
        p += [(s * 0.32, 0.3, 0.42, 0.24, 0.46, 0.4), (s * 0.36, -0.12, 0.13, 0.17, 0.34, 0.14), (s * 0.3, -0.5, 0.5, 0.16, 0.18, 0.52), (s * 0.3, -0.62, 0.1, 0.19, 0.27, 0.12)]
        p += [(s * 0.17, -0.84, 1.47, 0.1, 0.09, 0.09), (s * 0.39, -0.42, 1.36, 0.09, 0.2, 0.15), (s * 0.24, -0.95, 1.27, 0.1, 0.12, 0.09)]
        for k in range(4):  # curls of the mane
            p.append((s * (0.4 - 0.05 * k), -0.2 - 0.02 * k, 1.12 + 0.13 * k, 0.12, 0.13, 0.1))
        for k in range(3):
            p.append((s * 0.12, -0.68 - 0.02 * k, 0.6 + 0.16 * k, 0.12, 0.1, 0.07))
    p += [(0, 0.95, 0.62, 0.15, 0.16, 0.36, -0.3), (0, 0.98, 0.95, 0.11, 0.12, 0.16)]
    return p


def beast():
    """서수: the crouching beast at the head of the royal steps, its chin on its paws."""
    p = [(0, 0.55, 0.3, 0.27, 0.75, 0.3), (0, -0.1, 0.46, 0.3, 0.42, 0.34), (0, -0.52, 0.5, 0.26, 0.4, 0.2), (0, -0.86, 0.52, 0.16, 0.13, 0.13), (0, -0.55, 0.3, 0.23, 0.36, 0.1)]
    for s in (-1, 1):
        p += [(s * 0.2, -0.4, 0.68, 0.09, 0.13, 0.08), (s * 0.27, -0.02, 0.62, 0.08, 0.2, 0.12), (s * 0.2, -0.62, 0.1, 0.13, 0.36, 0.11), (s * 0.28, 0.1, 0.36, 0.08, 0.3, 0.2)]
    return p


# (shared by the gates and halls of 경복궁)
def gate_face(p0, p1, z1, seed, arches=(), ST='gwh_stone', ring=0.74, dark=0.0):
    """Dressed granite: three tall courses to the springing of the arches, then thin ones."""
    b = Bat(ST, 0.012)
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    tx, ty = (x1 - x0) / L, (y1 - y0) / L
    nx, ny, yaw = ty, -tx, math.atan2(ty, tx)
    r = _rng(seed)
    z = -0.5
    hs = [1.36, 0.9, 0.86]
    n = round((z1 - 2.62) / 0.43)
    hs += [(z1 - 2.62) / n] * n
    for k, h in enumerate(hs):
        s = -r() * 1.1
        while s < L - 1e-3:
            l = (1.0 + 0.9 * r()) if k < 3 else (1.3 + 1.3 * r())
            a, e = max(s, 0.0), min(s + l, L)
            if L - e < 0.5:
                e = L
            s = e if e == L else s + l
            if e - a < 0.12:
                continue
            c, pro = (a + e) / 2, 0.012 * r()
            # new stone, a few of the old ones among the big blocks at the foot
            tint = -0.03 - 0.07 * r() if k > 2 or r() < 0.6 else -0.12 - 0.12 * r()
            tint -= dark * r() if dark else 0
            b.box((e - a - 0.008, 0.4 + pro, h - 0.008), (x0 + tx * c + nx * (pro - 0.2), y0 + ty * c + ny * (pro - 0.2), z + h / 2), (0, 0, yaw), tint)
        z += h
    ob = b.done()
    for cx, rr, top in arches:
        sp = top - rr
        o = rr + ring
        K.cut(ob, prism([(cx - o, -1)] + [(x, zz) for x, zz in reversed(arc(cx, sp, o, 0, PI, 24))] + [(cx + o, -1)], y0 - 1, y0 + 1, ST, 0))


def head_beams(xs_, y, zz, h, axis='x'):
    """The painted head beam (창방), one length to a bay: the picture runs from post to post."""
    for sgn in (-1, 1):
        for a, b_ in zip(xs_, xs_[1:]):
            if axis == 'x':
                p0, p1 = ((a, sgn * (y + 0.17)), (b_, sgn * (y + 0.17))) if sgn < 0 else ((b_, sgn * (y + 0.17)), (a, sgn * (y + 0.17)))
            else:
                p0, p1 = ((sgn * (y + 0.17), a), (sgn * (y + 0.17), b_)) if sgn > 0 else ((sgn * (y + 0.17), b_), (sgn * (y + 0.17), a))
            quad([(*p0, zz), (*p1, zz), (*p1, zz + h), (*p0, zz + h)], 'gwh_beam')
        c = (0, sgn * y, zz + h / 2) if axis == 'x' else (sgn * y, 0, zz + h / 2)
        L = xs_[-1] - xs_[0]
        box((L + 0.6, 0.32, h) if axis == 'x' else (0.32, L + 0.6, h), c, 'wood_green', 0.02)


def stone_rail(st, ol, R, p0, p1, z=0.0, shared=(False, False)):
    """Posts with lotus-bud heads, an eight-sided rail on small balusters, standing at height z;
    shared: that end's post belongs to another run (a corner)."""
    P0, P1 = Vector((*p0, z)), Vector((*p1, z))
    n = max(1, round((P1 - P0).length / 2.3))
    u = (P1 - P0).normalized()
    yaw = math.atan2(u.y, u.x)
    for k in range(n + 1):
        c = P0 + (P1 - P0) * k / n
        q = ol if R() < 0.3 else st
        tt = -0.03 - 0.12 * R()
        if not (k == 0 and shared[0] or k == n and shared[1]):
            q.box((0.34, 0.34, 1.0), c + Vector((0, 0, 0.48)), (0, 0, yaw), tt)
            q.rod(c + Vector((0, 0, 0.98)), c + Vector((0, 0, 1.08)), 0.22, 8, tt, r2=0.15)
            q.ball(0.17, c + Vector((0, 0, 1.2)), tt, (1, 1, 0.95), 8)
            q.rod(c + Vector((0, 0, 1.3)), c + Vector((0, 0, 1.5)), 0.13, 8, tt, r2=0.02)
        if k < n:
            e = P0 + (P1 - P0) * (k + 1) / n
            q = ol if R() < 0.3 else st
            tt = -0.03 - 0.12 * R()
            a_, z_ = u * 0.165, Vector((0, 0, 1))  # (not into the posts: buried ends are culled, and the bar with them)
            q.rod(c + a_ + z_ * 0.78, e - a_ + z_ * 0.78, 0.12, 8, tt)
            q.beam(c + a_ - z_ * 0.04, e - a_ - z_ * 0.04, 0.32, 0.5, tt)
            m_ = (c + e) / 2
            for w_, z0_, z1_ in ((0.78, 0.2, 0.36), (0.6, 0.36, 0.56), (0.74, 0.56, 0.68)):  # the vase-shaped slab
                q.box((w_, 0.2, z1_ - z0_), m_ + Vector((0, 0, (z0_ + z1_) / 2)), (0, 0, yaw), tt)
    c, h = (P0 + P1) / 2, (P1 - P0).length / 2
    collider(c.x, c.y, h, 0.17, z + 1.2, yaw)


def under_boards(rf, ux, uy):
    """The boards over the rafters of roof rf, but not over the inside of the walls (ux, uy): the
    roof's own surface a hand lower, out to the board under the edge of the tiles, so neither sky
    nor sun comes through between the fans at the corners."""
    nu, nv = 30, 12
    vs, fs = [], []
    for face in range(4):
        base, tm = len(vs), rf.tmax if face % 2 == 0 else min(rf.tmax, rf.tg)
        for j in range(nv + 1):
            for i in range(nu + 1):
                x, y, z = rf.P(face, i / nu * 2 - 1, tm * j / nv)
                vs.append((x, y, z - 0.07))
        for j in range(nv):
            for i in range(nu):
                q = base + j * (nu + 1) + i
                r = (q, q + nu + 1, q + nu + 2, q + 1)
                if not all(abs(vs[k][0]) < ux and abs(vs[k][1]) < uy for k in r):
                    fs.append(r)
    ob = poly_mesh(vs, fs, 'wood_green')
    at = ob.data.attributes.new('shown', 'INT', 'FACE')  # (seen as slivers only: no corner of a board is lit)
    at.data.foreach_set('value', [1] * len(ob.data.polygons))


def gwanghwamun():
    """Sizes: bays 27 and 25 + 25 cheok across, 10 + 10 deep (encykorea; 0.294 m a cheok by the
    1968 survey paper), 7 m of base and 13 m of pavilion (press, 2008), roof 30.9 x 12.9 m (OSM),
    terrace 48.7 x 29.7 m (press, 2023). The rest is measured on the city's photographs against
    those (about 51 px/m at the wall): arches, courses, parapet, storeys, name board. The depth of
    the base, the plan of the upper storey and the height of the rails are estimates."""
    reset()
    H, W, D = 6.9, 27.6, 10.6
    SW, SH = 1.35, 0.62  # the shoulders at the ends: width, how much lower
    ST = 'gwh_stone'
    # Arches: centre, half width, height of the crown.
    AR = [(0.0, 2.1, 4.95), (-7.5, 1.7, 4.3), (7.5, 1.7, 4.3)]
    ring, wall = 0.74, 1.0
    R = _rng(131)

    face = gate_face

    with Group() as g:
        hw = W / 2 - SW
        for sy in (-1, 1):
            y = sy * D / 2
            p = ((-hw, y), (hw, y)) if sy < 0 else ((hw, y), (-hw, y))
            face(*p, H, 11 + sy, AR)
            for sx in (-1, 1):
                q = sorted((sx * hw, sx * W / 2))
                face((q[0], y), (q[1], y), H - SH, 17 + sx + 3 * sy) if sy < 0 else face((q[1], y), (q[0], y), H - SH, 17 + sx + 3 * sy)
        # beyond the shoulders, set back, the ends of the palace wall: stone, grey brick, a tiled top
        for sx in (-1, 1):
            q = sorted((sx * W / 2, sx * (W / 2 + 2.0)))
            face((q[0], -0.85), (q[1], -0.85), 5.95, 41 + sx)
            face((q[1], 0.85), (q[0], 0.85), 5.95, 43 + sx)
            xc = sx * (W / 2 + 0.9)
            box((2.1, 1.5, 6.3), (xc, 0, 2.7), ST, 0)
            box((2.1, 1.3, 0.62), (xc, 0, 6.2), 'brick_dark', 0.01)
            for sy in (-1, 1):
                prism([(-0.02, 0), (0.95, 0), (0.95, 0.09), (0.12, 0.7), (-0.02, 0.7)], 0, 2.2, 'giwa', 0)
                o = bpy.context.scene.collection.objects[-1]
                o.data.transform(Matrix.Translation((xc + (1.1 if sy > 0 else -1.1), 0, 6.5)) @ Matrix.Rotation(sy * PI / 2, 4, 'Z'))
                for k in range(8):
                    beam_ = Bat('giwa')
                    x_ = xc - 0.98 + k * 0.28
                    beam_.beam((x_, sy * 0.98, 6.62), (x_, sy * 0.12, 7.24), 0.13, 0.1)
                    beam_.done()
            box((2.24, 0.26, 0.24), (xc, 0, 7.26), 'paint_white', 0.02)
            box((2.3, 0.34, 0.07), (xc, 0, 7.41), 'giwa', 0.02)
        for sx in (-1, 1):
            x = sx * W / 2
            face(*(((x, -D / 2), (x, D / 2)) if sx > 0 else ((x, D / 2), (x, -D / 2))), H - SH, 29 + sx)
            box((SW + 0.1, D - 0.1, 0.5), (sx * (W / 2 - SW / 2 - 0.02), 0, H - SH - 0.24), ST, 0.02)
            box((0.3, D - 0.2, SH), (sx * (hw - 0.15), 0, H - SH / 2), ST, 0)
        # The body behind the facing: solid piers between the passages, and the arched walls at
        # the two mouths of each (between them the passage is a straight room under its ceiling).
        edges = [-W / 2 + 0.3, -7.5 - 2.05, -7.5 + 2.05, -2.45, 2.45, 7.5 - 2.05, 7.5 + 2.05, W / 2 - 0.3]
        for k in range(0, 8, 2):
            a, b_ = edges[k], edges[k + 1]
            box((b_ - a, D - 0.7, H - 0.62 + 0.5), ((a + b_) / 2, 0, (H - 0.62 - 0.5) / 2), ST, 0)
        box((2 * hw - 0.2, D - 0.7, 0.62), (0, 0, H - 0.32), ST, 0)
        for cx, rr, top in AR:
            sp, o = top - rr, rr + 0.35
            for sy in (-1, 1):
                ya, yb = sorted((sy * (D / 2 - 0.36), sy * (D / 2 - wall)))
                arch_fill(cx, sp, rr, H - 0.3, ya, yb, ST, half_w=o)
                for sx in (-1, 1):
                    box((0.35, yb - ya, sp + 0.5), (cx + sx * (rr + 0.175), (ya + yb) / 2, (sp - 0.5) / 2), ST, 0.01)
                # the ring of wedge stones, its carved keystone, the jambs
                y0, y1 = sorted((sy * (D / 2 + 0.03), sy * (D / 2 - 0.6)))
                n = 17
                w = Bat(ST, 0.012)
                for k in range(n):
                    a0, a1 = PI * k / n + 0.005, PI * (k + 1) / n - 0.005
                    pts = arc(cx, sp, rr + ring, a0, a1, 3) + arc(cx, sp, rr, a1, a0, 3)
                    nn = len(pts)
                    w.faces([(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts], [tuple(range(nn)), tuple(range(2 * nn - 1, nn - 1, -1))] + [(q, (q + 1) % nn, nn + (q + 1) % nn, nn + q) for q in range(nn)], -0.03 - 0.07 * R())
                for sx in (-1, 1):
                    zs = [-0.5, 0.86, 1.76, sp] if sp > 2.2 else [-0.5, 1.2, sp]
                    for k in range(len(zs) - 1):
                        w.box((ring - 0.008, 0.63, zs[k + 1] - zs[k] - 0.008), (cx + sx * (rr + ring / 2), (y0 + y1) / 2, (zs[k] + zs[k + 1]) / 2), tint=-0.05 - 0.1 * R())
                w.done()
                for k in range(1, n):  # the joints, drawn: too fine to be seen as gaps
                    a = PI * k / n
                    c_, s_ = math.cos(a), math.sin(a)
                    yf = sy * (D / 2 + 0.034)
                    e_ = 0.009
                    q = [(cx + c_ * rr + s_ * e_, sp + s_ * rr - c_ * e_), (cx + c_ * (rr + ring) + s_ * e_, sp + s_ * (rr + ring) - c_ * e_), (cx + c_ * (rr + ring) - s_ * e_, sp + s_ * (rr + ring) + c_ * e_), (cx + c_ * rr - s_ * e_, sp + s_ * rr + c_ * e_)]
                    if sy > 0:
                        q.reverse()
                    quad([(x, yf, z) for x, z in q], 'paint_dark')
                zk, yk = top + ring * 0.52, sy * (D / 2 + 0.05)
                carve([(0, 0, 0, 0.24, 0.07, 0.26), (0, -0.05, -0.04, 0.09, 0.09, 0.08), (0, -0.04, -0.17, 0.14, 0.06, 0.05)] + [(s * 0.1, -0.06, 0.07, 0.06, 0.06, 0.05) for s in (-1, 1)] + [(s * 0.17, -0.03, 0.2, 0.06, 0.05, 0.07) for s in (-1, 1)],
                      'gwh_old', 0.022, 0.5, Matrix.Translation((cx, yk, zk)) @ Matrix.Rotation(0 if sy < 0 else PI, 4, 'Z'))
            # floor, ceiling boards painted with the gate's beasts, and the beam they hang from
            # (no ledge across the way: the paving of the terrace runs through)
            box((2 * o, D + 0.2, 0.5), (cx, 0, -0.245), 'gwh_floor', 0.0)
            zc = top + 0.42
            quad([(cx + o, -D / 2 + wall, zc), (cx - o, -D / 2 + wall, zc), (cx - o, D / 2 - wall, zc), (cx + o, D / 2 - wall, zc)], 'gwh_ceil_' + ('c' if cx == 0 else 'w' if cx < 0 else 'e'))
            box((2 * o, 0.2, 0.26), (cx, -D / 2 + wall + 0.1, zc - 0.1), 'wood_red', 0.02)
    for ob in g.obs:  # batter: the base leans in a little as it rises
        for v in ob.data.vertices:
            k = 0.022 * max(0.0, min(v.co.z / H, 1))
            v.co.y *= 1 - k
            if abs(v.co.x) > 10:
                v.co.x *= 1 - k * 0.55
    # The doors: red planks with rows of iron studs, standing open against the passage walls.
    red, iron = Bat('wood_red', 0.01), Bat('paint_dark')
    for cx, rr, top in AR:
        lw, lh = rr + 0.2, top + 0.2
        for sx in (-1, 1):
            x, y = cx + sx * (rr + 0.23), -D / 2 + wall + 0.12 + lw / 2
            np = 6
            for k in range(np):
                red.box((0.12, lw / np - 0.01, lh), (x, y - lw / 2 + (k + 0.5) * lw / np, lh / 2 + 0.04), tint=-0.05 * (k % 2) - 0.03)
            for z in [0.35 + k * (lh - 0.6) / 7 for k in range(8)]:
                iron.box((0.15, lw, 0.05), (x, y, z))
                for q in range(9):
                    iron.ball(0.032, (x - sx * 0.075, y - lw / 2 + (q + 0.5) * lw / 9, z), n=6)
    red.done()
    iron.done()
    # Stone spouts (석누조) under the parapet, three either side, front and back.
    b = Bat('gwh_old', 0.03)
    for sy in (-1, 1):
        yy = sy * D / 2 * (1 - 0.02)
        for x in (-9.5, -5.45, -2.5, 2.5, 5.45, 9.5):
            b.box((0.3, 0.62, 0.34), (x, yy + sy * 0.26, H - 0.5), tint=-0.1)
            b.box((0.38, 0.14, 0.42), (x, yy + sy * 0.55, H - 0.49), tint=-0.05)
            b.rod((x, yy + sy * 0.6, H - 0.53), (x, yy + sy * 0.64, H - 0.53), 0.1, 10, tint=-0.75)
    b.done()
    # The parapet: dark brick with thirteen panels in front, flowers in red key-fret and lattices.
    px, py, ph0 = 12.42, D / 2 * 0.978 - 0.1, 1.0
    order = 'fflffflffflff'
    for sy in (-1, 1):
        box((2 * px, 0.34, ph0), (0, sy * (py - 0.17), H + ph0 / 2), 'brick_dark', 0.01)
        box((2 * px + 0.16, 0.5, 0.1), (0, sy * (py - 0.17), H + ph0 + 0.05), 'gwh_old', 0.02)
        for i, c in enumerate(order):
            x, y = -sy * (-11.15 + i * 22.3 / 12), sy * (py + 0.025)
            m = 'gwh_flower' if c == 'f' else 'gwh_lattice'
            quad([(x + sy * 0.46, y, H + 0.07), (x - sy * 0.46, y, H + 0.07), (x - sy * 0.46, y, H + 0.95), (x + sy * 0.46, y, H + 0.95)], m)
            box((0.98, 0.03, 0.94), (x, sy * (py + 0.005), H + 0.5), 'gwh_old', 0)
    for sx in (-1, 1):
        for y0, y1 in ((-py, -0.7), (0.7, py)):
            box((0.34, y1 - y0, ph0), (sx * (px - 0.17), (y0 + y1) / 2, H + ph0 / 2), 'brick_dark', 0.01)
            box((0.5, y1 - y0, 0.1), (sx * (px - 0.17), (y0 + y1) / 2, H + ph0 + 0.05), 'gwh_old', 0.02)
        # the lion on each shoulder, looking out over the street
        carve(haetae(), 'gwh_old', 0.06, 0.35, Matrix.Translation((sx * (W / 2 - 0.72), -D / 2 + 1.0, H - SH)) @ Matrix.Scale(0.52, 4))
    box((2 * px - 0.4, 2 * py - 0.4, 0.12), (0, 0, H + 0.04), 'granite_tile', 0)

    # The pavilion.
    ch = 0.294
    xs = [-38.5 * ch, -13.5 * ch, 13.5 * ch, 38.5 * ch]
    ys = [-10 * ch, 0, 10 * ch]
    z, ph = H - 0.1, 1.75

    beams = head_beams

    for x in xs:
        for y in ys:
            if y == 0 and abs(x) < 5:
                continue
            cyl(0.27, ph, (x, y, z + ph / 2), 'wood_red', 16, r2=0.24)
            cyl(0.4, 0.2, (x, y, z + 0.1), 'gwh_old', 16, r2=0.33)
    hx, hy = xs[-1], ys[-1]
    ux, uy = 10.15, 1.95
    a1, b1 = 15.45, 6.45
    t1 = 1 - uy / b1
    r1 = a1 - (a1 - ux) / t1
    rise1 = 1.9
    H1 = rise1 / (0.42 * t1 + 0.58 * t1 ** 2.3)
    zr1 = 10.0
    roof1 = KRoof(a1, b1, r1, H1, zr1, lift=1.1, tmax=t1)
    roof1.build(figures=7)
    out1 = dapo(roof1, z + ph, hx, hy, tiers=2, step=0.42, spacing=1.32, trim='wood_coral', painted=True)
    beams(xs, hy, z + ph - 0.36, 0.72)
    beams(ys, hx, z + ph - 0.36, 0.72, 'y')
    eaves(roof1, hx, hy, out1, tip='wood_coral')
    # inside: a boarded ceiling over the lower storey, dark timber
    box((2 * hx - 0.4, 2 * hy - 0.4, 0.1), (0, 0, z + ph + 0.3), 'wood_green', 0)
    # (dark timber behind the bracket sets, so that no sky shows between them)
    box((2 * hx - 0.5, 2 * hy - 0.5, zr1 + 0.8 - (z + ph + 0.3)), (0, 0, (zr1 + 0.8 + z + ph + 0.3) / 2), 'wood_dark', 0)
    # Upper storey: a low band of red framed shutters with green panels, all round.
    z2, ph2 = zr1 + rise1 - 0.05, 1.12
    xs2 = [-ux, -13.4 * ch, 13.4 * ch, ux]
    rd = Bat('wood_red', 0.012)
    for x in xs2:
        for sy in (-1, 1):
            rd.rod((x, sy * uy, z2 - 0.3), (x, sy * uy, z2 + ph2), 0.2, 14)
    rd.box((2 * ux + 0.4, 2 * uy + 0.4, 0.2), (0, 0, z2 + 0.18), tint=-0.05)
    grn = Bat('wood_green', 0.01)

    def row(a, b_, y, n, axis):
        """n shutters between two posts."""
        L = (b_ - a - 0.4) / n
        for sgn in (-1, 1):
            for k in range(n):
                c = a + 0.2 + (k + 0.5) * L
                P = (lambda u, v, zz: (u, sgn * (y + v), zz)) if axis == 'x' else (lambda u, v, zz: (sgn * (y + v), u, zz))
                S = (lambda u, v, zz: (u, v, zz)) if axis == 'x' else (lambda u, v, zz: (v, u, zz))
                rd.box(S(L - 0.02, 0.08, 0.5), P(c, 0, z2 + 0.5))
                grn.box(S(L - 0.3, 0.1, 0.34), P(c, 0.015, z2 + 0.5), tint=-0.12)
    for k, n in enumerate((4, 5, 4)):
        row(xs2[k], xs2[k + 1], uy, n, 'x')
    row(-uy, uy, ux, 3, 'y')
    rd.done()
    grn.done()
    box((2 * ux - 0.3, 2 * uy - 0.3, ph2 + 0.3), (0, 0, z2 + ph2 / 2), 'wood_dark', 0)
    zr2 = 14.1
    box((2 * ux - 0.4, 2 * uy - 0.4, zr2 + 0.9 - z2 - ph2), (0, 0, (zr2 + 0.9 + z2 + ph2) / 2), 'wood_dark', 0)
    roof2 = KRoof(14.35, 5.35, 7.6, 3.95, zr2, lift=1.4)
    with Group() as g2:
        roof2.build(figures=7)
    for o in g2.obs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        long = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 3]
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=11, use_grid_fill=True)
        bm.to_mesh(o.data)
        bm.free()
    for o in g2.obs:  # the ridge sags: its ends stand half a metre over its middle
        for v in o.data.vertices:
            k = max(0.0, min(1.0, (v.co.z - zr2) / 3.95))
            v.co.z += 0.5 * k * min(1.0, abs(v.co.x) / 7.6) ** 2
    out2 = dapo(roof2, z2 + ph2, ux, uy, tiers=2, step=0.42, spacing=1.27, trim='wood_coral', painted=True)
    beams(xs2, uy, z2 + ph2 - 0.42, 0.72)
    beams([-uy, uy], ux, z2 + ph2 - 0.42, 0.72, 'y')
    eaves(roof2, ux, uy, out2, tip='wood_coral')
    # The flared plaster ends of the hip ridges, over each corner.
    wh = Bat('paint_white', 0.03)
    for rf, zz in ((roof1, zr1), (roof2, zr2)):
        for sx in (-1, 1):
            for sy in (-1, 1):
                q = [Vector((sx * rf.ax(t), sy * rf.by(t), zz + rf.zt(t) + rf.lf(t, 1))) for t in (0.0, 0.08, 0.2)]
                wh.beam(q[0] + Vector((0, 0, 0.42)), q[1] + Vector((0, 0, 0.36)), 0.38, 0.82)
                wh.beam(q[1] + Vector((0, 0, 0.36)), q[2] + Vector((0, 0, 0.3)), 0.37, 0.62)
    wh.done()
    # The boards over the rafters, seen from below: no sky between the fans at the corners.
    for rf in (roof1, roof2):
        under_boards(rf, ux, uy)
    # The name board: gold on black in a painted frame, leaning out under the upper eave.
    rot = (math.radians(-12), 0, 0)
    yb, zb = -uy - 1.45, z2 + ph2 + 0.32
    box((4.3, 0.12, 1.32), (0, yb, zb), 'wood_dark', 0.02, rot=rot)
    for sz in (-1, 1):
        box((4.5, 0.2, 0.12), (0, yb - 0.03 - sz * 0.13, zb + sz * 0.68), 'wood_coral', 0.02, rot=rot)
    for sx in (-1, 1):
        box((0.12, 0.2, 1.46), (sx * 2.2, yb - 0.03, zb), 'wood_coral', 0.02, rot=rot)
    anchor('plaque', (0, yb - 0.075, zb - 0.015), 4.2, 1.24, rot=rot)

    # The terrace (월대), level with the sill of the gate: two wings of hard sand in granite kerbs,
    # the royal way (어도) a step higher between them, steps at the south end.
    y0, y1, hw2, rw = -D / 2 - 0.02, -D / 2 - 46.9, 14.85, 3.5
    ym, L = (y0 + y1) / 2, y0 - y1
    for sx in (-1, 1):
        box((hw2 - rw - 0.6, L - 0.4, 0.6), (sx * (hw2 + rw) / 2, ym, -0.302), 'gwh_sand', 0)
        for x in (hw2 - 0.22, rw + 0.12):
            top = 0.0 if x > 5 else 0.15
            b = Bat(ST, 0.012)
            n = 24
            for k in range(n):
                b.box((0.44 if x > 5 else 0.3, L / n - 0.008, 0.9 + top), (sx * x, y0 - (k + 0.5) * L / n, top - (0.9 + top) / 2), tint=-0.04 - 0.1 * R())
            b.done()
    box((2 * rw - 0.1, L - 0.2, 0.7), (0, ym, 0.148 - 0.35), 'gwh_sand', 0)
    b = Bat(ST, 0.015)
    # a strip of paving slabs along the foot of the gate
    for k in range(20):
        w_ = (2 * hw2 - 0.9) / 20
        b.box((w_ - 0.01, 1.7, 0.5), (-hw2 + 0.45 + (k + 0.5) * w_, y0 - 0.9, -0.25 + (0.152 if abs(-hw2 + 0.45 + (k + 0.5) * w_) < rw else 0.004)), tint=-0.12 - 0.12 * R())
    for sx in (-1, 1):
        for k in range(3):  # side steps
            for q in range(5):
                w_ = (hw2 - rw - 0.75) / 5
                b.box((w_ - 0.008, 0.42, 0.9), (sx * (rw + 0.75 + (q + 0.5) * w_), y1 - 0.2 - 0.4 * k, -0.002 - 0.16 * k - 0.45), tint=-0.03 - 0.09 * R())
        # the sloping cheek beside the royal steps, and the beast that lies at its foot
        b.faces([(sx * (rw + d), yy, zz) for d in (0.12, 0.66) for yy, zz in ((y1 + 0.3, 0.34), (y1 - 1.5, 0.16), (y1 - 2.1, -0.1), (y1 - 2.1, -0.9), (y1 + 0.3, -0.9))],
                [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(q, q + 5, (q + 1) % 5 + 5, (q + 1) % 5) for q in range(5)], -0.05)
        b.box((0.8, 1.9, 0.5), (sx * (rw + 0.39), y1 - 2.9, -0.62), tint=-0.1)
        carve(beast(), 'gwh_old', 0.045, 0.4, Matrix.Translation((sx * (rw + 0.39), y1 - 2.75, -0.4)))
    for k in range(5):  # royal steps
        for q in range(4):
            w_ = (2 * rw + 0.2) / 4
            b.box((w_ - 0.008, 0.44, 0.95), (-rw - 0.1 + (q + 0.5) * w_, y1 - 0.2 - 0.42 * k, 0.148 - 0.128 * k - 0.475), tint=-0.03 - 0.09 * R())
    b.done()

    # The railings: posts with lotus-bud heads, an eight-sided rail on small balusters.
    st, ol = Bat(ST, 0.012), Bat('gwh_old', 0.012)

    def rail(p0, p1):
        stone_rail(st, ol, R, p0, p1)

    for sx in (-1, 1):
        xr = sx * (hw2 - 0.24)
        rail((xr, y0 - 1.9), (xr, y1 + 0.25))
        rail((xr + sx * 0.5, y0 - 1.9), (xr + sx * 4.0, y0 - 1.9))
    st.done()
    ol.done()
    # The pair of 해치 before the terrace, on their stone pedestals (places: OSM).
    for sx in (-1, 1):
        x, y = sx * 20.1, y1 - 3.5
        b = Bat('gwh_old', 0.03)
        for (w_, l_, za, zb_, t) in ((2.3, 3.0, -0.9, -0.12, -0.15), (1.95, 2.6, -0.12, 0.2, -0.22), (1.75, 2.35, 0.2, 0.66, -0.12), (1.75, 2.35, 0.66, 1.06, -0.2), (2.0, 2.6, 1.06, 1.3, -0.08)):
            for q in (-1, 1):
                b.box((w_, l_ / 2 - 0.01, zb_ - za - 0.01), (x, y + q * l_ / 4, (za + zb_) / 2), tint=t - 0.06 * R())
        b.done()
        carve(haetae(), 'gwh_old', 0.04, 0.5, Matrix.Translation((x, y + 0.05, 1.28)) @ Matrix.Scale(1.15, 4))
        collider(x, y, 1.1, 1.45, 2.8)
        # the piers either side of the passages (the arches are open: one walks through)
        collider(sx * (2.1 + 5.8) / 2, 0, (5.8 - 2.1) / 2, D / 2, 20)
        collider(sx * (9.2 + W / 2) / 2, 0, (W / 2 - 9.2) / 2, D / 2, 20)
        collider(sx * (W / 2 + 1), 0, 1.05, 0.85, 7)
    # (under the eaves the paintings are read by the light off the ground: not black)
    least = {'giwa': 0.72, 'gwh_sand': 0.8, 'gwh_green': 0.6, 'wood_coral': 0.7, 'gwh_red': 0.5, 'gwh_beam': 0.8, 'gwh_wall': 0.75, 'gwh_flower': 0.85, 'gwh_lattice': 0.85, 'brick_dark': 0.7, 'gwh_ceil_c': 0.55, 'gwh_ceil_e': 0.55, 'gwh_ceil_w': 0.55, 'gwh_old': 0.35, 'gwh_floor': 0.3}

    def floor(f, m):
        if m == ST and abs(f.normal.y) > 0.9 and abs(f.center.y) > D / 2 - 0.35:
            return 0.85
        if m == ST:
            return 0.4
        return least.get(m)
    for m in ('wood_green', 'wood_red'):  # painted timber of its own: fresher than the older gates'
        bpy.data.materials[m].name = m.replace('wood', 'gwh')
    export('gwanghwamun', split=1.8, level=-0.45, floor=floor, keep=('brick_dark', 'gwh_beam', 'gwh_wall', 'gwh_flower', 'gwh_lattice', 'wood_dark'))  # (the dark timber: sky showed between the shutters without it)


# ---------------------------------------------------------------- 경복궁, behind 광화문
def stand(x0, x1, y0, y1, top, open_=False):
    """A level one walks on (model metres), into the sidecar with the colliders; `open_`: a deck
    one also passes under."""
    SURFACES.append([round(v, 3) for v in (x0, x1, y0, y1, top)] + ([1] if open_ else []))


PAL_LEAST = {'giwa': 0.72, 'gwh_green': 0.6, 'wood_coral': 0.7, 'gwh_red': 0.5, 'gwh_beam': 0.8, 'gwh_wall': 0.75, 'gwh_door': 0.8, 'gwh_sash': 0.8, 'brick_dark': 0.75, 'gwh_floor': 0.35, 'gwh_stone': 0.45, 'gwh_old': 0.4}


def pal_export(name, **kw):
    for m in ('wood_green', 'wood_red'):
        if m in bpy.data.materials:
            bpy.data.materials[m].name = m.replace('wood', 'gwh')
    export(name, split=2.0, floor=lambda f, m: PAL_LEAST.get(m), keep=('brick_dark', 'gwh_beam', 'gwh_wall', 'gwh_door', 'gwh_sash', 'wood_dark', 'paint_dark'), **kw)


def sagged(roof, amount, figures=7, rows=0.31):
    """Build a roof whose top ridge sags: its ends stand `amount` over its middle."""
    with Group() as g:
        roof.build(rows, figures=figures)
    for o in g.obs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        long = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 3]
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=11, use_grid_fill=True)
        bm.to_mesh(o.data)
        bm.free()
        for v in o.data.vertices:
            k = max(0.0, min(1.0, (v.co.z - roof.z0) / roof.H))
            v.co.z += amount * k * min(1.0, abs(v.co.x) / roof.r) ** 2


def hip_ends(*roofs):
    """The flared plaster ends of the hip ridges, over each corner."""
    wh = Bat('paint_white', 0.03)
    for rf in roofs:
        for sx in (-1, 1):
            for sy in (-1, 1):
                q = [Vector((sx * rf.ax(t), sy * rf.by(t), rf.z0 + rf.zt(t) + rf.lf(t, 1))) for t in (0.0, 0.08 * rf.tg, 0.2 * rf.tg)]
                wh.beam(q[0] + Vector((0, 0, 0.42)), q[1] + Vector((0, 0, 0.36)), 0.38, 0.82)
                wh.beam(q[1] + Vector((0, 0, 0.36)), q[2] + Vector((0, 0, 0.3)), 0.37, 0.62)
    wh.done()


def posts(xs, ys, z, h, r=0.27, foot=0.4, ring=True):
    """Red posts on round stone feet; ring: only along the outline."""
    for i, x in enumerate(xs):
        for j, y in enumerate(ys):
            if ring and 0 < i < len(xs) - 1 and 0 < j < len(ys) - 1:
                continue
            cyl(r, h, (x, y, z + h / 2), 'wood_red', 16, r2=r * 0.9)
            cyl(foot, 0.2, (x, y, z + 0.06), 'gwh_old', 16, r2=foot * 0.85)


def panels(xs, y, z0, z1, m, n, axis='x', frame=0.14):
    """Between the posts at xs on both long walls: n leaves of picture m a bay in red frames."""
    red = Bat('wood_red', 0.012)
    P = (lambda u, v, z: (u, v, z)) if axis == 'x' else (lambda u, v, z: (v, u, z))
    S = (lambda a, b, c: (a, b, c)) if axis == 'x' else (lambda a, b, c: (b, a, c))
    for sgn in (-1, 1):
        for a, b in zip(xs, xs[1:]):
            a_, b_ = a + 0.3, b - 0.3
            k = n(b - a) if callable(n) else n
            for zz in (z0 - frame / 2, z1 + frame / 2):
                red.box(S(b_ - a_, 0.2, frame), P((a_ + b_) / 2, sgn * y, zz), tint=-0.05)
            for q in range(k + 1):
                red.box(S(0.09, 0.16, z1 - z0), P(a_ + (b_ - a_) * q / k, sgn * y, (z0 + z1) / 2), tint=-0.08)
            c = [(a_, z0), (b_, z0), (b_, z1), (a_, z1)]
            if (sgn < 0) != (axis == 'x'):
                c = [c[1], c[0], c[3], c[2]]
            quad([P(u, sgn * (y + 0.03), z) for u, z in c], m, (k, 1))
    red.done()


def name_board(text_w, h, y, z, tilt=-12):
    rot = (math.radians(tilt), 0, 0)
    box((text_w + 0.1, 0.12, h + 0.08), (0, y, z), 'wood_dark', 0.02, rot=rot)
    for sz in (-1, 1):
        box((text_w + 0.3, 0.2, 0.12), (0, y - 0.03 - sz * 0.13 * h / 1.24, z + sz * (h / 2 + 0.06)), 'wood_coral', 0.02, rot=rot)
    for sx in (-1, 1):
        box((0.12, 0.2, h + 0.22), (sx * (text_w / 2 + 0.1), y - 0.03, z), 'wood_coral', 0.02, rot=rot)
    anchor('plaque', (0, y - 0.075, z - 0.015), text_w, h, rot=rot)


def flight(b, R, x0, x1, y_top, z0, z1, out, n, depth=0.34, slab=None, tread=None):
    """Stone steps down from z1 at y_top (model y) to z0, going out (-1: to the front, +1: back).
    `tread`: a batch of its own for the treads, whose material gives them the tone of the risers where they
    are thinner than a pixel (landmarks.ts `floodlit`); the steps are then sheets without joints."""
    rise = (z1 - z0) / n
    for k in range(n - 1):
        top, ya, yb = z1 - rise * (k + 1), y_top + out * depth * k, y_top + out * depth * (k + 1)
        m = max(1, round((x1 - x0) / 1.6))
        for q in range(m):
            w = (x1 - x0) / m
            t = -0.05 - 0.12 * R()
            if tread is None:
                b.box((w - 0.008, depth + 0.03, top - z0 + 0.4), (x0 + (q + 0.5) * w, (ya + yb) / 2, (top + z0 - 0.4) / 2), tint=t)
                continue
            xa, xb, u, v = x0 + q * w, x0 + (q + 1) * w, min(ya, yb), max(ya, yb)
            tread.faces([(xa, u, top), (xb, u, top), (xb, v, top), (xa, v, top)], [(0, 1, 2, 3)], t)
            lo = top - rise - (0.4 if k == n - 2 else 0.0)
            for y_, z_ in ((yb, top),) + (((ya, z1),) if k == 0 else ()):
                f = [(xa, y_, lo if y_ == yb else top), (xb, y_, lo if y_ == yb else top), (xb, y_, z_), (xa, y_, z_)]
                b.faces(f, [(0, 1, 2, 3) if out < 0 else (3, 2, 1, 0)], t)
        stand(x0, x1, min(ya, yb), max(ya, yb), top)
    ye = y_top + out * depth * (n - 1)
    for x in (x0 - 0.2, x1 + 0.2):  # the cheeks
        q = [(x - 0.2, yy, zz) for yy, zz in ((y_top, z1 + 0.06), (ye + out * 0.25, z0 + 0.16), (ye + out * 0.25, z0 - 0.4), (y_top, z0 - 0.4))]
        q += [(x_ + 0.4, yy, zz) for x_, yy, zz in q]
        f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (3, 7, 4, 0)]
        b.faces(q, f if out < 0 else [t[::-1] for t in f], -0.08)


def geunjeongjeon():
    """근정전 (1867). Plan 30 x 21 m, five bays by five, 22.5 m over its terraces of 2.72 m
    (encykorea, press); eaves 38 x 28.5 m and the terraces' edges from OpenStreetMap; heights,
    bays, gable and eave curve measured on the city's photograph of the side (2004308) against the
    21 m of plan; the middle bays of the front and the depth of the storeys' details are estimates."""
    reset()
    stand(-5.0, 5.0, -41.0, -39.3, 0.02)  # (the first sets the height of the whole: the court before its steps)
    R = _rng(211)
    ST = 'gwh_stone'
    T1, T2 = 1.36, 2.72
    F = T2 + 0.28
    # The two terraces (하월대, 상월대): x half-width, front, back; stairs: side, centre, half-width.
    tiers = [(27.2, -36.8, 19.3, 0.0, T1), (23.2, -31.0, 15.3, T1, T2)]
    st, ol = Bat(ST, 0.012), Bat('gwh_old', 0.014)
    side_y = (-14.6, 1.0)  # (OSM: two flights on each long side)
    for hx, yf, yb, z0, z1 in tiers:
        box((2 * hx - 0.9, yb - yf - 0.9, z1 - z0 + (0.6 if z0 == 0 else 0)), (0, (yf + yb) / 2, (z0 + z1 - (0.6 if z0 == 0 else 0)) / 2 - 0.02), 'gwh_floor', 0)
        stand(-hx, hx, yf, yb, z1)
        for (ax, ay), (bx, by_) in (((-hx, yf), (hx, yf)), ((hx, yf), (hx, yb)), ((hx, yb), (-hx, yb)), ((-hx, yb), (-hx, yf))):
            L = math.hypot(bx - ax, by_ - ay)
            tx, ty = (bx - ax) / L, (by_ - ay) / L
            nx, ny, yaw = ty, -tx, math.atan2(ty, tx)
            for zc, hh, dep, ln in ((z0 + 0.12 - (0.2 if z0 == 0 else 0), 0.24 + (0.4 if z0 == 0 else 0), 0.62, 1.9), (z0 + 0.5, 0.5, 0.5, 1.5), (z0 + 0.95, 0.38, 0.5, 1.7), (z1 - 0.11, 0.24, 0.7, 2.1)):
                n = round(L / ln)
                for k in range(n):
                    s = (k + 0.5) * L / n
                    ol.box((L / n - 0.01, dep, hh - 0.01), (ax + tx * s - nx * (0.4 - (dep - 0.5) / 2), ay + ty * s - ny * (0.4 - (dep - 0.5) / 2), zc), (0, 0, yaw), 0.08 - 0.16 * R())
        gaps = [('f', 0, 5.4), ('b', 0, 2.3), ('l', side_y[0], 2.0), ('l', side_y[1], 2.0), ('r', side_y[0], 2.0), ('r', side_y[1], 2.0)]
        for side, c, w in gaps:
            if side in 'fb':
                flight(ol, R, c - w + 0.4, c + w - 0.4, yf if side == 'f' else yb, z0, z1, -1 if side == 'f' else 1, 8)
            else:
                # (built facing the front, then turned: the flights on the long sides)
                sg = 1 if side == 'r' else -1
                n0 = len(SURFACES)
                q = Bat('gwh_old', 0.014)
                flight(q, R, -w + 0.4, w - 0.4, 0, z0, z1, -1, 8)
                o = q.done()
                o.data.transform(Matrix.Translation((sg * hx, c, 0)) @ Matrix.Rotation(sg * PI / 2, 4, 'Z'))
                for k in range(n0, len(SURFACES)):
                    a0, a1, b0, b1, top = SURFACES[k]
                    SURFACES[k] = [*sorted((round(sg * (hx - b1), 3), round(sg * (hx - b0), 3))), round(c + a0, 3), round(c + a1, 3), top]
        e = 0.3
        for x0, x1 in ((-hx + e, -5.4), (5.4, hx - e)):
            stone_rail(st, ol, R, (x0, yf + e), (x1, yf + e), z1)
        for x0, x1 in ((-hx + e, -2.3), (2.3, hx - e)):
            stone_rail(st, ol, R, (x0, yb - e), (x1, yb - e), z1)
        cuts = [yf + e, side_y[0] - 2.0, side_y[0] + 2.0, side_y[1] - 2.0, side_y[1] + 2.0, yb - e]
        for sx in (-1, 1):
            for k in (0, 2, 4):
                stone_rail(st, ol, R, (sx * (hx - e), cuts[k]), (sx * (hx - e), cuts[k + 1]), z1, (k == 0, k == 4))
    # the carved slab (답도) between the lanes of the royal stair: a plain slab here
    for (hx, yf, yb, z0, z1) in tiers:
        ol.faces([(x, y, z) for x in (-1.1, 1.1) for y, z in ((yf + 0.2, z1 + 0.1), (yf - 2.5, z0 + 0.24), (yf - 2.5, z0 - 0.3), (yf + 0.2, z0 - 0.3))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (3, 7, 4, 0)], -0.1)
    st.done()
    ol.done()

    xs = [-15.05, -9.6, -3.35, 3.35, 9.6, 15.05]
    ys = [-10.55, -5.25, -1.75, 1.75, 5.25, 10.55]
    hx, hy = xs[-1], ys[-1]
    b = Bat('gwh_old', 0.02)
    for (x, y, w, d) in ((0, -hy - 0.55, 2 * hx + 2.3, 1.2), (0, hy + 0.55, 2 * hx + 2.3, 1.2), (-hx - 0.55, 0, 1.2, 2 * hy), (hx + 0.55, 0, 1.2, 2 * hy)):
        n = round(max(w, d) / 2)
        for k in range(n):
            u = -max(w, d) / 2 + (k + 0.5) * max(w, d) / n
            b.box((w / n - 0.01, d, 0.56) if w > d else (w, d / n - 0.01, 0.56), (x + (u if w > d else 0), y + (0 if w > d else u), F - 0.28), tint=-0.1 * R())
    b.done()
    stand(-hx - 1.15, hx + 1.15, -hy - 1.15, hy + 1.15, F)
    ph = 4.75
    posts(xs, ys, F, ph + 0.1, 0.34, 0.52)
    nl = lambda w: 4 if w > 5.5 else 3 if w > 4 else 2
    for lo, hi, m in ((0.32, 3.05, 'gwh_door'), (3.24, 4.2, 'gwh_sash')):
        panels(xs, hy, F + lo, F + hi, m, nl)
        panels(ys, hx, F + lo, F + hi, m, nl, 'y')
    box((2 * hx - 0.5, 2 * hy - 0.5, 9.4), (0, 0, F + 4.7), 'wood_dark', 0)
    # the lower roof runs up to the wall of the upper storey
    ux, uy = 13.65, 9.13
    a1, b1 = 19.0, 14.25
    t1 = 1 - uy / b1
    roof1 = KRoof(a1, b1, a1 - (a1 - ux) / t1, 1, F + 6.0, lift=1.6, tmax=t1, bow=0.85)
    roof1.H = 3.9 / roof1.zt(t1)
    roof1.build(0.36, figures=7)
    o1 = dapo(roof1, F + ph, hx, hy, tiers=3, step=0.45, spacing=1.7, trim='wood_coral', painted=True)
    head_beams(xs, hy, F + ph - 0.36, 0.72)
    head_beams(ys, hx, F + ph - 0.36, 0.72, 'y')
    eaves(roof1, hx, hy, o1, spacing=0.38, tip='wood_coral')
    under_boards(roof1, ux, uy)
    z2, ph2 = F + 9.85, 1.45
    xs2, ys2 = [-ux, *xs[1:-1], ux], [-uy, *ys[1:-1], uy]
    posts(xs2, ys2, z2 - 0.4, ph2 + 0.4, 0.27, 0.27)
    nu = lambda w: 3 if w > 5.5 else 2
    panels(xs2, uy, z2 + 0.24, z2 + 1.02, 'gwh_sash', nu)
    panels(ys2, ux, z2 + 0.24, z2 + 1.02, 'gwh_sash', nu, 'y')
    box((2 * ux - 0.5, 2 * uy - 0.5, 5.2), (0, 0, z2 + 2.2), 'wood_dark', 0)
    roof2 = KRoof(17.4, 12.9, 12.2, 8.15, F + 12.35, lift=2.0, tg=0.49, bow=0.86)
    sagged(roof2, 0.55, 7, 0.36)
    o2 = dapo(roof2, z2 + ph2, ux, uy, tiers=3, step=0.45, spacing=1.7, trim='wood_coral', painted=True)
    head_beams(xs2, uy, z2 + ph2 - 0.4, 0.72)
    head_beams(ys2, ux, z2 + ph2 - 0.4, 0.72, 'y')
    eaves(roof2, ux, uy, o2, spacing=0.38, tip='wood_coral')
    under_boards(roof2, ux, uy)
    hip_ends(roof1, roof2)
    name_board(4.0, 1.5, -uy - 1.9, z2 + ph2 + 0.75)
    collider(0, 0, hx + 0.35, hy + 0.35, 24)
    # incense burners (정) at the front corners of the upper terrace
    for sx in (-1, 1):
        cyl(0.42, 0.55, (sx * 17.5, -13.2, F + 0.95), 'copper', 18, r2=0.56)
        cyl(0.6, 0.08, (sx * 17.5, -13.2, F + 1.24), 'copper', 18)
        for k in range(3):
            a = k * 2 * PI / 3
            cyl(0.08, 0.72, (sx * 17.5 + 0.36 * math.cos(a), -13.2 + 0.36 * math.sin(a), F + 0.36), 'copper', 8)
        box((1.3, 1.3, 0.3), (sx * 17.5, -13.2, T2 + 0.15), 'gwh_old', 0.03)
        collider(sx * 17.5, -13.2, 0.6, 0.6, 4.3)
    pal_export('geunjeongjeon')


def geunjeongmun():
    """근정문, and 흥례문 after the same form: three bays by two on a low stone base, two tiled
    storeys (encykorea). Eaves 21.4 x 14 m (OpenStreetMap, both gates within half a metre); the
    bays and heights measured on the city's photograph of the front (2004308) against that width;
    the depth of the bays and the upper storey's plan are estimates."""
    reset()
    R = _rng(223)
    F = 0.95
    bx, by_ = 9.0, 5.4
    xs, ys = [-7.3, -2.7, 2.7, 7.3], [-3.7, 0, 3.7]
    hx, hy = xs[-1], ys[-1]
    b = Bat('gwh_old', 0.016)
    for sy in (-1, 1):
        for z0, z1 in ((-0.4, 0.3), (0.3, 0.68), (0.68, F)):
            n = 10
            for k in range(n):
                b.box((2 * bx / n - 0.01, 0.6, z1 - z0 - 0.01), (-bx + (k + 0.5) * 2 * bx / n, sy * (by_ - 0.3 + (0.05 if z1 == F else 0)), (z0 + z1) / 2), tint=-0.14 * R())
        for x0, x1 in ((-6.9, -3.1), (-2.3, 2.3), (3.1, 6.9)):  # three flights (encykorea)
            flight(b, R, x0, x1, sy * by_, 0, F, sy, 6)
    for sx in (-1, 1):
        for k in range(5):
            b.box((0.6, 2 * by_ / 5 - 0.01, F + 0.4), (sx * (bx - 0.3), -by_ + (k + 0.5) * 2 * by_ / 5, F / 2 - 0.2), tint=-0.14 * R())
    b.done()
    box((2 * bx - 1, 2 * by_ - 1, F + 0.3), (0, 0, F / 2 - 0.16), 'gwh_floor', 0)
    stand(-bx, bx, -by_, by_, F)
    ph = 4.55
    posts(xs, ys, F, ph + 0.1, 0.3, 0.46, ring=False)
    red = Bat('wood_red', 0.012)
    for sx in (-1, 1):  # the ends: boarded walls in frames
        for a, c in zip(ys, ys[1:]):
            red.box((0.1, c - a - 0.5, 4.1), (sx * hx, (a + c) / 2, F + 2.05), tint=-0.05)
            for z in (0.12, 1.4, 2.8, 4.1):
                red.box((0.22, c - a - 0.5, 0.18), (sx * hx, (a + c) / 2, F + z), tint=-0.14)
        collider(sx * hx, 0, 0.3, hy + 0.3, 6.5)
        for y in ys:
            collider(sx * 2.7, y, 0.32, 0.32, 6.5)
    iron = Bat('paint_dark')
    for a, c in zip(xs, xs[1:]):  # the doors on the middle posts, open; the arrow rail over them
        red.box((c - a - 0.5, 0.24, 0.24), ((a + c) / 2, 0, F + 3.5), tint=-0.1)
        red.box((c - a - 0.5, 0.2, 0.18), ((a + c) / 2, 0, F + 4.35), tint=-0.1)
        n = int((c - a) / 0.26)
        for k in range(n):
            red.rod((a + 0.35 + (c - a - 0.7) * k / (n - 1), 0, F + 3.5), (a + 0.35 + (c - a - 0.7) * k / (n - 1), 0, F + 4.4), 0.03, 6)
        lw = (c - a - 0.6) / 2
        for sx, x in ((-1, a + 0.36), (1, c - 0.36)):
            red.box((0.09, lw, 3.3), (x, lw / 2 + 0.12, F + 1.72), tint=-0.04)
            for z in (0.25, 1.2, 2.2, 3.15):
                red.box((0.14, lw, 0.14), (x, lw / 2 + 0.12, F + z), tint=-0.14)
            for z in (0.7, 1.7, 2.7):
                for q in range(6):
                    iron.ball(0.035, (x + (0.05 if sx < 0 else -0.05), 0.12 + (q + 0.5) * lw / 6, F + z), n=6)
    red.done()
    iron.done()
    ux, uy = 6.45, 2.85
    t1 = 1 - uy / 7.0
    roof1 = KRoof(10.7, 7.0, 10.7 - (10.7 - ux) / t1, 1, F + 5.9, lift=1.2, tmax=t1, bow=0.8)
    roof1.H = 2.4 / roof1.zt(t1)
    roof1.build(0.34, figures=5)
    o1 = dapo(roof1, F + ph, hx, hy, tiers=3, step=0.36, spacing=1.17, trim='wood_coral', painted=True)
    head_beams(xs, hy, F + ph - 0.36, 0.72)
    head_beams(ys, hx, F + ph - 0.36, 0.72, 'y')
    eaves(roof1, hx, hy, o1, spacing=0.36, tip='wood_coral')
    under_boards(roof1, ux, uy)
    # the boarded ceiling, painted, and dark timber over it
    box((2 * hx - 0.4, 2 * hy - 0.4, 0.1), (0, 0, F + ph + 0.42), 'wood_green', 0)
    box((2 * hx - 0.5, 2 * hy - 0.5, 2.4), (0, 0, F + ph + 1.7), 'wood_dark', 0)
    z2, ph2 = F + 8.25, 0.98
    xs2 = [-ux, -2.6, 2.6, ux]
    posts(xs2, [-uy, uy], z2 - 0.4, ph2 + 0.4, 0.22, 0.22, ring=False)
    panels(xs2, uy, z2 + 0.12, z2 + 0.6, 'gwh_sash', lambda w: 4 if w > 4.5 else 3)
    panels([-uy, 0, uy], ux, z2 + 0.12, z2 + 0.6, 'gwh_sash', 2, 'y')
    box((2 * ux - 0.4, 2 * uy - 0.4, 3.0), (0, 0, z2 + 1.3), 'wood_dark', 0)
    roof2 = KRoof(10.3, 6.2, 4.1, 4.0, F + 10.2, lift=1.35, bow=0.66)
    sagged(roof2, 0.4, 5, 0.34)
    o2 = dapo(roof2, z2 + ph2, ux, uy, tiers=3, step=0.36, spacing=1.35, trim='wood_coral', painted=True)
    head_beams(xs2, uy, z2 + ph2 - 0.36, 0.66)
    head_beams([-uy, uy], ux, z2 + ph2 - 0.36, 0.66, 'y')
    eaves(roof2, ux, uy, o2, spacing=0.36, tip='wood_coral')
    under_boards(roof2, ux, uy)
    hip_ends(roof1, roof2)
    name_board(2.9, 0.95, -uy - 1.55, z2 + ph2 + 0.62)
    pal_export('geunjeongmun')


def geonchunmun():
    """건춘문, and 영추문 and 신무문 after the same form: a stone base with one arch and a pavilion
    of three bays by two under one hipped roof (encykorea). Length and eaves from OpenStreetMap
    (15 m between the ends of the wall, eaves 14.3 x 10 m); heights measured on the city's
    photograph (1503917) against that length; the depth of the base is an estimate."""
    reset()
    H, hl, D, SW, SH = 6.35, 7.5, 6.8, 2.6, 0.62
    rr, top = 1.6, 4.2
    sp = top - rr
    ST = 'gwh_old'
    R = _rng(241)
    with Group() as g:
        for sy in (-1, 1):
            y = sy * D / 2
            gate_face(*(((-hl, y), (hl, y)) if sy < 0 else ((hl, y), (-hl, y))), H, 61 + sy, [(0.0, rr, top)], ST, 0.75, 0.2)
            for sx in (-1, 1):
                q = sorted((sx * hl, sx * (hl + SW)))
                gate_face(*(((q[0], y * 0.62), (q[1], y * 0.62)) if sy < 0 else ((q[1], y * 0.62), (q[0], y * 0.62))), H - SH, 67 + sx + 3 * sy, (), ST, 0.75, 0.2)
        for sx in (-1, 1):
            x = sx * hl
            gate_face(*(((x, -D / 2), (x, D / 2)) if sx > 0 else ((x, D / 2), (x, -D / 2))), H, 71 + sx, (), ST, 0.75, 0.2)
            box((hl - rr - 0.5, D - 0.7, H), (sx * (hl + rr - 0.1) / 2, 0, H / 2 - 0.3), ST, 0)
            box((SW, D * 0.62 - 0.7, H - SH), (sx * (hl + SW / 2 - 0.1), 0, (H - SH) / 2 - 0.3), ST, 0)
            box((SW + 0.1, D * 0.62, 0.3), (sx * (hl + SW / 2), 0, H - SH - 0.1), ST, 0.02)
        box((2 * hl - 0.4, D - 0.5, 0.8), (0, 0, H - 0.42), ST, 0)
        w = Bat(ST, 0.012)
        for sy in (-1, 1):
            ya, yb = sorted((sy * (D / 2 - 0.36), sy * (D / 2 - 1.0)))
            arch_fill(0, sp, rr, H - 0.6, ya, yb, ST, half_w=rr + 0.35)
            for sx in (-1, 1):
                box((0.35, yb - ya, sp + 0.5), (sx * (rr + 0.175), (ya + yb) / 2, (sp - 0.5) / 2), ST, 0.01)
            y0, y1 = sorted((sy * (D / 2 + 0.04), sy * (D / 2 - 0.6)))
            n = 15
            for k in range(n):
                a0, a1 = PI * k / n + 0.006, PI * (k + 1) / n - 0.006
                pts = arc(0, sp, rr + 0.75, a0, a1, 3) + arc(0, sp, rr, a1, a0, 3)
                nn = len(pts)
                w.faces([(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts], [tuple(range(nn)), tuple(range(2 * nn - 1, nn - 1, -1))] + [(q, (q + 1) % nn, nn + (q + 1) % nn, nn + q) for q in range(nn)], -0.05 - 0.2 * R())
            for sx in (-1, 1):
                for z0, z1 in ((-0.5, 0.9), (0.9, 1.8), (1.8, sp)):
                    w.box((0.74, 0.64, z1 - z0 - 0.01), (sx * (rr + 0.375), (y0 + y1) / 2, (z0 + z1) / 2), tint=-0.05 - 0.2 * R())
        w.done()
        box((2 * rr + 0.7, D + 0.1, 0.5), (0, 0, -0.235), 'gwh_floor', 0)
        quad([(rr + 0.4, -D / 2 + 1, top + 0.35), (-rr - 0.4, -D / 2 + 1, top + 0.35), (-rr - 0.4, D / 2 - 1, top + 0.35), (rr + 0.4, D / 2 - 1, top + 0.35)], 'gwh_ceil_c')
    for ob in g.obs:
        for v in ob.data.vertices:
            v.co.y *= 1 - 0.02 * max(0.0, min(v.co.z / H, 1))
    red, iron = Bat('wood_red', 0.01), Bat('paint_dark')
    for sx in (-1, 1):  # the leaves, open against the walls of the passage
        x, lw, lh = sx * (rr + 0.2), rr + 0.1, top + 0.15
        red.box((0.12, lw, lh), (x, -D / 2 + 1.1 + lw / 2, lh / 2), tint=-0.05)
        for z in [0.35 + k * (lh - 0.6) / 6 for k in range(7)]:
            iron.box((0.15, lw, 0.06), (x, -D / 2 + 1.1 + lw / 2, z))
    red.done()
    iron.done()
    b = Bat(ST, 0.02)
    for sx in (-1, 1):  # spouts
        b.box((0.34, 0.6, 0.34), (sx * 3.4, -D / 2 - 0.2, H - 0.95), tint=-0.1)
    b.done()
    for sy in (-1, 1):  # the brick parapet
        box((2 * hl - 0.1, 0.36, 0.86), (0, sy * (D / 2 - 0.3), H + 0.42), 'brick_dark', 0.01)
        box((2 * hl, 0.52, 0.09), (0, sy * (D / 2 - 0.3), H + 0.89), 'gwh_old', 0.02)
        box((2 * hl, 0.3, 0.1), (0, sy * (D / 2 - 0.3), H + 0.98), 'giwa', 0.03)
        for sx in (-1, 1):
            box((SW, 0.3, 0.6), (sx * (hl + SW / 2), sy * (D * 0.31 - 0.25), H - SH + 0.3), 'brick_dark', 0.01)
            box((SW + 0.05, 0.46, 0.1), (sx * (hl + SW / 2), sy * (D * 0.31 - 0.25), H - SH + 0.65), 'giwa', 0.02)
    for sx in (-1, 1):
        box((0.36, D - 0.9, 0.86), (sx * (hl - 0.2), 0, H + 0.42), 'brick_dark', 0.01)
        box((0.52, D - 0.9, 0.09), (sx * (hl - 0.2), 0, H + 0.89), 'gwh_old', 0.02)
        collider(sx * (rr + hl) / 2, 0, (hl - rr) / 2, D / 2, 14)
        collider(sx * (hl + SW / 2), 0, SW / 2, D * 0.31, 7)
    xs, ys = [-4.75, -1.65, 1.65, 4.75], [-2.35, 0, 2.35]
    hx, hy, ph = xs[-1], ys[-1], 2.05
    posts(xs, ys, H, ph + 0.1, 0.22, 0.34, ring=False)
    roof = KRoof(7.15, 5.0, 2.9, 2.9, H + 2.55, lift=0.95, bow=0.6)
    sagged(roof, 0.35, 6)
    out = dapo(roof, H + ph, hx, hy, tiers=1, step=0.5, spacing=1.55, trim='wood_coral', painted=True)
    head_beams(xs, hy, H + ph - 0.3, 0.6)
    head_beams(ys, hx, H + ph - 0.3, 0.6, 'y')
    eaves(roof, hx, hy, out, tip='wood_coral')
    under_boards(roof, 0.1, 0.1)
    hip_ends(roof)
    box((2 * hx - 0.3, 2 * hy - 0.3, 0.1), (0, 0, H + ph + 0.35), 'wood_green', 0)
    name_board(2.3, 0.86, -hy - 0.95, H + ph + 0.25)
    pal_export('geonchunmun')


def dongsipjagak():
    """동십자각: the south-eastern watch tower of the palace wall, alone among the roads since the
    wall was moved: three bays by three under a pyramid roof (encykorea). Eaves 9.8 m square
    (OpenStreetMap); the rest measured on two city photographs (1503917) against that."""
    reset()
    ST = 'gwh_old'
    R = _rng(251)
    B, H = 4.5, 4.95
    with Group() as g:
        for k, ((ax, ay), (bx, by_)) in enumerate((((-B, -B), (B, -B)), ((B, -B), (B, B)), ((B, B), (-B, B)), ((-B, B), (-B, -B)))):
            gate_face((ax, ay), (bx, by_), H - 0.55, 81 + k, (), ST, 0.75, 0.16)
        box((2 * B - 0.7, 2 * B - 0.7, H), (0, 0, H / 2 - 0.3), ST, 0)
    for ob in g.obs:
        for v in ob.data.vertices:
            k = 1 - 0.02 * max(0.0, min(v.co.z / H, 1))
            v.co.x *= k
            v.co.y *= k
    b = Bat(ST, 0.02)
    e = B * 0.98
    for z0, z1, o in ((H - 0.55, H - 0.25, 0.14), (H - 0.25, H + 0.1, 0.0)):  # the moulded course and the one over it
        for a in range(4):
            c_, s_ = [(0, -1), (1, 0), (0, 1), (-1, 0)][a]
            n = 5
            for k in range(n):
                u = -e - o + (k + 0.5) * 2 * (e + o) / n
                b.box((2 * (e + o) / n - 0.01, 0.6, z1 - z0) if a % 2 == 0 else (0.6, 2 * (e + o) / n - 0.01, z1 - z0), (c_ * (e + o - 0.3) + (u if a % 2 == 0 else 0), s_ * (e + o - 0.3) + (0 if a % 2 == 0 else u), (z0 + z1) / 2), tint=-0.12 * R())
    for a in range(4):  # parapet: pierced brick between corner posts under a stone rail
        c_, s_ = [(0, -1), (1, 0), (0, 1), (-1, 0)][a]
        d = e - 0.22
        sz = (2 * d, 0.3, 0.95) if a % 2 == 0 else (0.3, 2 * d, 0.95)
        box(sz, (c_ * d, s_ * d, H + 0.57), 'brick_dark', 0.01)
        sz = (2 * d + 0.4, 0.44, 0.14) if a % 2 == 0 else (0.44, 2 * d + 0.4, 0.14)
        box(sz, (c_ * d, s_ * d, H + 1.1), ST, 0.02)
        nx, ny = c_, s_
        for sg in (-1, 1):
            b.box((0.42, 0.42, 1.15), ((d if sg > 0 else -d), (d if a < 2 else -d), H + 0.6), tint=-0.05)
        for u in (-1.5, 1.5)[:1 if a == 3 else 2]:
            b.box((0.36, 0.36, 0.3), (c_ * (e + 0.12) + (u if a % 2 == 0 else 0), s_ * (e + 0.12) + (0 if a % 2 == 0 else u), H - 0.05), tint=-0.1)
        dk = Bat('paint_dark')  # the pierced crosses
        for k in range(12):
            for j in range(3):
                u = -d + 0.6 + (k + (j % 2) * 0.5) * (2 * d - 1.4) / 11.5
                for w_, h_ in ((0.2, 0.07), (0.07, 0.2)):
                    q = [(-w_ / 2, -h_ / 2), (w_ / 2, -h_ / 2), (w_ / 2, h_ / 2), (-w_ / 2, h_ / 2)]
                    tx, ty = -ny, nx
                    dk.faces([(nx * (d + 0.18) + tx * (u + p), ny * (d + 0.18) + ty * (u + p), H + 0.34 + 0.24 * j + z) for p, z in q], [(0, 1, 2, 3)])
        dk.done()
    # what is left of the wall that ran west, with the stair door in it
    for q in (0,):
        gate_face((-B - 2.7, 0.1), (-B + 0.2, 0.1), 4.1, 91, (), ST, 0.75, 0.16)
        gate_face((-B - 2.7, 3.5), (-B - 2.7, 0.1), 4.1, 92, (), ST, 0.75, 0.16)
        gate_face((-B + 0.2, 3.5), (-B - 2.7, 3.5), 4.1, 93, (), ST, 0.75, 0.16)
        box((2.9, 2.9, 4.0), (-B - 1.2, 1.8, 2.0), ST, 0)
    b.box((0.5, 1.7, 2.3), (-B + 0.12, 1.8, H + 0.35), tint=-0.05)
    b.done()
    box((0.1, 0.95, 1.75), (-B - 0.16, 1.8, H + 0.1), 'wood_red', 0.02)
    collider(0, 0, B, B, 12)
    collider(-B - 1.35, 1.8, 1.35, 1.75, 4.2)
    box((2 * B - 0.8, 2 * B - 0.8, 0.12), (0, 0, H + 0.08), 'granite_tile', 0)
    p3 = [-2.75, -1.35, 1.35, 2.75]
    F, ph = H + 0.1, 2.35
    posts(p3, p3, F, ph + 0.1, 0.2, 0.3)
    roof = KRoof(4.95, 4.95, 0.0, 2.25, F + 3.15, lift=0.9, bow=0.55)
    roof.build(figures=5)
    out = dapo(roof, F + ph, 2.75, 2.75, tiers=1, step=0.45, spacing=1.4, trim='wood_coral', painted=True)
    head_beams(p3, 2.75, F + ph - 0.3, 0.6)
    head_beams(p3, 2.75, F + ph - 0.3, 0.6, 'y')
    eaves(roof, 2.75, 2.75, out, tip='wood_coral')
    under_boards(roof, 0.1, 0.1)
    hip_ends(roof)
    box((5.2, 5.2, 0.1), (0, 0, F + ph + 0.35), 'wood_green', 0)
    red = Bat('wood_red', 0.01)
    for sx in (-1, 1):  # a low rail between the posts
        red.box((5.3, 0.1, 0.12), (0, sx * 2.75, F + 0.6))
        red.box((0.1, 5.3, 0.12), (sx * 2.75, 0, F + 0.6))
    red.done()
    pal_export('dongsipjagak')


# ---------------------------------------------------------------- 국회의사당 본관 (1975)
# Plan from OpenStreetMap: podium 164 x 123 m and 5 m high, block 135.4 x 94.2 m, 24 columns
# (8 along the front and the back, 4 more on each side), roof edge 155.5 x 114 m, dome springing
# 66 m across. Heights: columns 32.5 m, roof 43 m (OSM), dome shell 20 m (National Archives; the
# photographs give the same).
# Storeys, windows, screen, soffit and the drum under the dome: photographs, look only.
def assembly():
    reset()
    HX, HY, F = 67.7, 47.1, 5.0            # the block, the podium's floor
    CX, CY = 72.4, 51.2                    # column lines
    CT = F + 32.5                          # soffit at the columns
    PX, PY = 82.0, 61.5
    st, dk, gl = Bat('asm_stone', 0.0), Bat('paint_dark', 0.0), Bat('glass')
    R = _rng(75)
    # (the first level sets the height of the whole: the forecourt before the great stairs. The land
    # falls away behind and to the right, so the base goes on down there)
    DEEP = 7.0
    stand(-23.4, 23.4, -99.0, -96.5, 0.02)
    slab(rect(-PX, -PY, PX, PY), -DEEP, 0.0, 'asm_stone')
    slab(rect(-13.5, PY - 0.5, 28.5, 79.5), -DEEP, 0.0, 'asm_pave')
    stand(-13.5, 28.5, PY, 79.5, 0.0)
    # ---- podium: panels of granite with a base course, a coping, windows of the ground floor
    slab(rect(-PX, -PY, PX, PY), 0, F - 0.12, 'asm_stone')
    slab(rect(-PX, -PY, PX, PY), F - 0.12, F, 'asm_pave')
    stand(-PX, PX, -PY, PY, F)
    def side(p0, p1, gaps):
        """The podium wall from p0 to p1 (outside on the right hand side going along it): windows, coping, parapet."""
        (x0, y0), (x1, y1) = p0, p1
        L = math.hypot(x1 - x0, y1 - y0)
        tx, ty = (x1 - x0) / L, (y1 - y0) / L
        nx, ny = ty, -tx
        yaw = math.atan2(ty, tx)
        n = round(L / 2.58)
        w = L / n
        free = lambda a, b: all(b <= g0 or a >= g1 for g0, g1 in gaps)
        for i in range(n):
            a, b = i * w, (i + 1) * w
            if not free(a, b):
                continue
            c = (a + b) / 2
            at = lambda o, z, s=c: (x0 + tx * s + nx * o, y0 + ty * s + ny * o, z)
            st.box((w - 0.012, 0.16, 0.9), at(0.06, 0.45), (0, 0, yaw), -0.16)
            st.box((w - 0.012, 0.5, 0.35), at(0.1, F - 0.17), (0, 0, yaw), -0.04)
            st.box((w - 0.012, 0.3, 0.75), at(-0.35, F + 0.375), (0, 0, yaw), -0.02 - 0.05 * R())
            st.box((w - 0.012, 0.42, 0.12), at(-0.35, F + 0.81), (0, 0, yaw), -0.1)
            if 3 < i < n - 4:
                gl.box((1.7, 0.06, 2.0), at(0.03, 2.75), (0, 0, yaw))
                for e in (-1, 1):
                    st.box((0.16, 0.18, 2.3), at(0.07, 2.75, c + e * 0.93), (0, 0, yaw), -0.06)
                    dk.box((0.06, 0.09, 2.0), at(0.05, 2.75, c + e * 0.42), (0, 0, yaw))
                st.box((2.1, 0.24, 0.16), at(0.09, 1.68), (0, 0, yaw), -0.1)
                st.box((2.1, 0.2, 0.16), at(0.08, 3.83), (0, 0, yaw), -0.06)
        s = 0.0
        for a, b in sorted(gaps) + [(L, L)]:
            if a - s > 0.5:
                collider(x0 + tx * (s + a) / 2 - nx * 0.35, y0 + ty * (s + a) / 2 - ny * 0.35, (a - s) / 2, 0.2, F + 0.95, yaw)
            s = b
    side((-PX, -PY), (PX, -PY), [(PX - 81.2, PX + 81.2)])
    side((PX, -PY), (PX, PY), [(PY - 12.4, PY + 12.4)])
    side((PX, PY), (-PX, PY), [(PX - 27.0, PX + 12.4)])
    side((-PX, PY), (-PX, -PY), [(PY - 12.4, PY + 12.4)])
    # ---- the block: six storeys of windows between piers, eight to the space between columns
    slab(rect(-HX, -HY, HX, HY), F, 42.5, 'asm_stone')
    SH = (CT + 1.2 - F) / 6
    def face(L, centre=None):
        """One face along +X centred on 0, looking to -Y; `centre`: half width of the part left open."""
        n = round(L / 2.58)
        w = L / n
        for i in range(n + 1):
            x = -L / 2 + i * w
            if centre and abs(x) < centre - 0.6:
                continue
            for k in range(6):  # a pier: one stone panel a storey
                st.box((0.86, 0.55, SH - 0.015), (x, -0.275, F + (k + 0.5) * SH), tint=-0.015 - 0.05 * R())
        for i in range(n):
            x = -L / 2 + (i + 0.5) * w
            if centre and abs(x) < centre:
                continue
            for k in range(6):
                z = F + k * SH
                st.box((w - 0.86, 0.42, 1.15), (x, -0.21, z + 0.575), tint=-0.03 - 0.05 * R())
                st.box((w - 0.86, 0.42, SH - 4.15), (x, -0.21, z + (4.15 + SH) / 2), tint=-0.03 - 0.05 * R())
                st.box((w - 0.8, 0.5, 0.1), (x, -0.27, z + 1.18), tint=-0.12)
                gl.box((w - 0.86, 0.05, 3.0), (x, -0.06, z + 2.65))
                dk.box((w - 0.86, 0.08, 0.09), (x, -0.1, z + 2.05))
                dk.box((0.07, 0.08, 3.0), (x - w / 2 + 0.47, -0.1, z + 2.65))
                dk.box((0.07, 0.08, 3.0), (x + w / 2 - 0.47, -0.1, z + 2.65))
                dk.box((w - 0.86, 0.08, 0.08), (x, -0.1, z + 4.1))
        return n
    def turned(L, a, t, **kw):
        nonlocal st, dk, gl
        keep_ = st, dk, gl
        st, dk, gl = Bat('asm_stone'), Bat('paint_dark'), Bat('glass')
        with Group() as g:
            face(L, **kw)
            for b in (st, dk, gl):
                b.done()
        g.move(a, t)
        st, dk, gl = keep_
    turned(2 * HX, 0, (0, -HY, 0), centre=8.6)
    turned(2 * HX, PI, (0, HY, 0), centre=8.6)
    turned(2 * HY, PI / 2, (HX, 0, 0))
    turned(2 * HY, -PI / 2, (-HX, 0, 0))
    # the middle bay, front and back: a bronze screen over a glazed entrance
    for s in (-1, 1):
        y = s * HY
        q = [(-s * -8.6, y + s * 0.35, F + 11.6), (-s * 8.6, y + s * 0.35, F + 11.6), (-s * 8.6, y + s * 0.35, F + 30.6), (-s * -8.6, y + s * 0.35, F + 30.6)]
        quad(q, 'asm_screen', (17.2 / 4, 19 / 4))
        st.box((17.6, 0.62, 2.2), (0, y + s * 0.31, F + 10.4), tint=-0.02)
        st.box((17.6, 0.5, CT + 1.2 - F - 30.6), (0, y + s * 0.25, (F + 30.6 + CT + 1.2) / 2), tint=-0.05)
        for x in (-8.7, 8.7):
            st.box((0.5, 0.9, CT + 1.2 - F), (x, y + s * 0.45, (F + CT + 1.2) / 2), tint=-0.03)
        gl.box((17.0, 0.05, 9.2), (0, y + s * 0.12, F + 4.65))
        for k in range(6):
            dk.box((0.34 if k in (0, 5) else 0.26, 0.4, 9.3), (-8.5 + 3.4 * k, y + s * 0.25, F + 4.65))
        for z in (0.12, 3.3, 6.4, 9.2):
            dk.box((17.0, 0.3, 0.2), (0, y + s * 0.22, F + z))
        for k in (1, 2, 3):  # doors
            for e in (-0.06, 0.06):
                dk.box((0.07, 0.34, 3.2), (-8.5 + 3.4 * (k + 0.5) + e, y + s * 0.25, F + 1.65))
            box((0.5, 0.08, 0.5), (-8.5 + 3.4 * (k + 0.5) - 0.6, y + s * 0.42, F + 1.15), 'letters', 0.02)
    collider(0, 0, HX + 0.5, HY + 0.5, 43)
    # ---- 24 columns: eight-sided, tapered, in eleven drums, with a dark neck under the soffit
    fr = [CX * (-1 + 2 * k / 7) for k in range(8)]
    pos = [(x, y) for x in fr for y in (-CY, CY)] + [(x, CY * (-1 + 2 * k / 5)) for x in (-CX, CX) for k in range(1, 5)]
    N = 11
    co, r0, r1 = Bat('asm_stone'), 1.78, 1.42
    for x, y in pos:
        for k in range(N):
            za, zb = F + 32.0 * k / N, F + 32.0 * (k + 1) / N
            ra, rb = r0 + (r1 - r0) * k / N, r0 + (r1 - r0) * (k + 1) / N
            p = [(math.cos(PI / 8 + PI / 4 * j), math.sin(PI / 8 + PI / 4 * j)) for j in range(8)]
            V = []
            for z, r in ((za, ra - 0.03), (za + 0.03, ra), (zb - 0.03, rb), (zb, rb - 0.03)):
                r /= math.cos(PI / 8)
                V += [(x + r * a, y + r * b, z) for a, b in p]
            t = -0.02 - 0.09 * R()
            co.faces(V, [(8 * m + j, 8 * m + (j + 1) % 8, 8 * m + 8 + (j + 1) % 8, 8 * m + 8 + j) for m in range(3) for j in range(8)], t)
        co.faces([(x + r1 * a, y + r1 * b, F + 32.0) for a, b in p], [tuple(range(8))])
        dk.rod((x, y, F + 31.9), (x, y, CT + 0.6), 1.05, 8)
        collider(x, y, 1.6, 1.6, F + 32)
    co.done()
    def quads_uv(vs, fs, m, uv):
        me = bpy.data.meshes.new('m')
        me.from_pydata(vs, [], fs)
        l_ = me.uv_layers.new(name='UVMap')
        for lp in me.loops:
            l_.data[lp.index].uv = uv[lp.vertex_index]
        me.materials.append(mat(m))
        ob = bpy.data.objects.new('m', me)
        bpy.context.scene.collection.objects.link(ob)
        return ob
    # ---- the roof: a soffit rising outwards with its ribs, two bands of panels leaning out, a lip
    def ring(prof, m, seg=2.4):
        """Profile [(out from the column lines, z)...] swept round the roof, facing out and down;
        its picture is one panel, `seg` metres long and as high as the band."""
        V, F_, U = [], [], []
        for (ox, oy, ex, ey) in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)):
            for (o0, z0), (o1, z1) in zip(prof, prof[1:]):
                P = [(ox * (CX + o0), oy * (CY + o0), z0), (ex * (CX + o0), ey * (CY + o0), z0), (ex * (CX + o1), ey * (CY + o1), z1), (ox * (CX + o1), oy * (CY + o1), z1)]
                n = max(1, round(math.dist(P[0], P[1]) / seg))
                F_.append(tuple(range(len(V), len(V) + 4)))
                V += P
                U += [(0, 0), (n, 0), (n, 1), (0, 1)]
        quads_uv(V, F_, m, U)
    slab(rect(-CX - 0.4, -CY - 0.4, CX + 0.4, CY + 0.4), CT + 0.45, CT + 0.6, 'asm_panel')
    ring([(0.4, CT + 0.45), (4.6, CT + 1.9)], 'asm_panel')
    ring([(4.6, CT + 1.9), (4.9, CT + 1.75)], 'asm_panel')
    ring([(4.9, CT + 1.75), (5.3, CT + 3.55)], 'asm_fascia')
    ring([(5.3, CT + 3.55), (4.95, CT + 3.62), (4.95, CT + 3.8), (5.35, CT + 3.86)], 'paint_dark')
    ring([(5.35, CT + 3.86), (5.75, CT + 5.7)], 'asm_fascia')
    ring([(5.75, CT + 5.7), (6.15, CT + 5.78), (6.2, CT + 6.15), (5.6, CT + 6.2), (5.4, CT + 5.4), (4.6, CT + 5.4)], 'asm_panel')
    slab(rect(-CX - 4.8, -CY - 4.8, CX + 4.8, CY + 4.8), CT + 5.2, CT + 5.4, 'asm_roof')
    rb = Bat('asm_panel')
    for s in (-1, 1):  # ribs of the soffit, from the wall to its edge
        for x in fr + [(a + b) / 2 for a, b in zip(fr, fr[1:])]:
            rb.beam((x, s * HY, CT + 0.3), (x, s * (CY + 0.4), CT + 0.3), 0.4, 0.5, -0.06)
            rb.beam((x, s * (CY + 0.4), CT + 0.3), (x * 1.01, s * (CY + 4.6), CT + 1.75), 0.4, 0.5, -0.06)
        for k in range(11):
            y = CY * (-1 + 2 * k / 10)
            rb.beam((s * HX, y, CT + 0.3), (s * (CX + 0.4), y, CT + 0.3), 0.4, 0.5, -0.06)
            rb.beam((s * (CX + 0.4), y, CT + 0.3), (s * (CX + 4.6), y * 1.01, CT + 1.75), 0.4, 0.5, -0.06)
    rb.done()
    # ---- the drum (a white skirt with a row of openings) and the copper dome on sixteen ribs
    T = CT + 5.4
    M = 64
    def turn(prof, m, uv=None, n=M):
        vs = [(r * math.cos(2 * PI * j / n), r * math.sin(2 * PI * j / n), z) for r, z in prof for j in range(n + 1)]
        fs = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(len(prof) - 1) for j in range(n)]
        if not uv:
            return poly_mesh(vs, fs, m)
        return quads_uv(vs, fs, m, uv)
    turn([(33.2, T - 0.2), (33.0, T + 0.5), (31.9, T + 2.0), (31.6, T + 2.1)], 'asm_panel')
    turn([(31.6, T + 1.9), (31.6, T + 3.6)], 'paint_dark')
    for j in range(M):
        a = 2 * PI * (j + 0.5) / M
        st.box((1.5, 0.5, 1.6), (31.75 * math.cos(a), 31.75 * math.sin(a), T + 2.85), (0, 0, a + PI / 2), -0.04)
    turn([(31.5, T + 3.5), (32.3, T + 3.55), (32.4, T + 4.1), (31.4, T + 4.3)], 'asm_panel')
    zb, H, RD, prof, uv, arcl = T + 4.2, 20.0, 31.6, [], [], 0.0
    K = 18
    for i in range(K + 1):
        r = RD * math.cos(PI / 2 * i / K) if i < K else 0.05
        prof.append((r, zb + H * (1 - (r / RD) ** 2) ** 0.56))
    for i, (r, z) in enumerate(prof):
        arcl += math.dist(prof[i], prof[i - 1]) if i else 0
        uv += [(j * 2 * PI * RD / M / 3.1, arcl / 4.0) for j in range(M + 1)]
    turn(prof, 'asm_copper', uv)
    cb = Bat('asm_rib')
    for j in range(16):
        a = 2 * PI * (j + 0.5) / 16
        p = [((r + 0.03) * math.cos(a), (r + 0.03) * math.sin(a), z + 0.06) for r, z in prof[:-1]]
        for q0, q1 in zip(p, p[1:]):
            cb.beam(q0, q1, 0.3, 0.16)
    cb.rod((0, 0, zb + H - 0.1), (0, 0, zb + H + 0.5), 1.5, 16, r2=1.2)
    cb.rod((0, 0, zb + H + 0.4), (0, 0, zb + H + 3.0), 0.07, 6)
    cb.done()
    # ---- the front: driving ramps up both sides, the platform, the great stairs
    sb = Bat('asm_pave')
    for s in (-1, 1):
        x0, x1 = s * 81.3, s * 31.0
        q = [(x0, -61.4, 0.02), (x1, -61.4, F), (x1, -73.5, F), (x0, -73.5, 0.02)]
        f = [(0, 1, 2, 3)] if s < 0 else [(3, 2, 1, 0)]
        poly_mesh(q + [(x, y, -0.4) for x, y, z in q], f + ([(4, 7, 6, 5), (0, 3, 7, 4), (3, 2, 6, 7), (2, 1, 5, 6), (1, 0, 4, 5)]), 'asm_pave')
        n = 40
        for k in range(n):
            a, b = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n
            stand(min(a, b), max(a, b), -73.5, -61.4, F * (k + 0.5) / n)
        for h, w, t in ((0.4, 0.35, -0.05), (0.86, 0.45, -0.12)):  # the parapet and its coping
            st.beam((x0, -73.35, 0.02 + h), (x1, -73.35, F + h), w, 0.8 if h < 0.5 else 0.12, t)
        collider((x0 + x1) / 2, -73.4, abs(x0 - x1) / 2, 0.18, 3.0)
    # (the drive runs through under the platform: 9.3 m wide, 3.4 m high)
    slab(rect(-31.0, -73.55, 31.0, -61.4), 0, F, 'asm_pave')
    slab(rect(-31.0, -83.0, 31.0, -73.5), 3.4, F, 'asm_pave')
    slab(rect(-31.0, -83.4, 31.0, -82.9), 0, F, 'asm_stone')
    stand(-31.0, 31.0, -73.55, -61.4, F)
    stand(-31.0, 31.0, -83.0, -73.55, F, True)
    for k in range(7):
        box((0.5, 0.3, 0.06), (-24 + 8 * k, -78.2, 3.37), 'emit_warm', 0)
    flight(sb, R, -23.4, 23.4, -82.9, 0.0, F, -1, 30, 0.45)
    for s in (-1, 1):
        xa, xb = s * 23.7, s * 31.0
        x = (xa + xb) / 2
        st.box((abs(xb - xa), 13.4, 1.5), (x, -89.6, 0.75), tint=-0.04)      # the low blocks either side of the steps
        st.box((abs(xb - xa) + 0.3, 13.7, 0.25), (x, -89.6, 1.6), tint=-0.1)
        collider(x, -89.6, abs(xb - xa) / 2, 6.7, 1.7)
        st.box((abs(xb - xa), 0.35, 0.9), (x, -82.7, F + 0.45), tint=-0.03)
        collider(x, -82.7, abs(xb - xa) / 2, 0.2, F + 0.95)
    for x in (-7.8, 7.8):  # handrails down the steps
        dk.beam((x, -82.6, F + 0.9), (x, -95.6, 1.05), 0.06, 0.06)
        for k in range(8):
            u = k / 7
            dk.rod((x, -82.6 - 13 * u, (F - 0.1) * (1 - u)), (x, -82.6 - 13 * u, F + 0.9 - (F - 0.15) * u), 0.03, 6)
    # ---- steps at both ends, the visitors' porch at the back
    for s in (-1, 1):
        with Group() as g:
            b2 = Bat('asm_pave')
            n = 30
            for k in range(n + 26):
                zt = F - F / n * (k + 1)
                for q in range(15):
                    b2.box((24.8 / 15 - 0.01, 0.4, 0.9), (-12.4 + (q + 0.5) * 24.8 / 15, -0.38 * (k + 0.5), zt - 0.45), tint=-0.05 - 0.12 * R())
                xa = PX + 0.38 * k
                stand(min(s * xa, s * (xa + 0.38)), max(s * xa, s * (xa + 0.38)), -12.4, 12.4, zt)
            b2.done()
        g.move(s * PI / 2, (s * PX, 0, 0))
        for y in (-12.8, 12.8):
            for x0, top in ((0.0, 5.4), (5.3, 3.1), (10.6, 0.8), (15.9, -1.5)):  # the cheeks go down with them
                w = 5.3
                st.box((w - 0.01, 0.7, top + DEEP), (s * (PX + x0 + w / 2), y, (top - DEEP) / 2), tint=-0.06)
                st.box((w - 0.01, 0.84, 0.14), (s * (PX + x0 + w / 2), y, top + 0.07), tint=-0.12)
            collider(s * (PX + 10.6), y, 10.6, 0.35, 3.0)
    box((39.4, 12.4, 0.7), (7.3, 71.6, 4.55), 'asm_panel', 0.05)
    box((39.0, 0.1, 3.9), (7.3, 61.75, 2.1), 'glass', 0)
    for k in range(9):
        dk.box((0.16, 0.2, 4.1), (-12.2 + 39 * k / 8, 61.85, 2.1))
    for x in (-10.5, 1.4, 13.2, 25.1):
        cyl(0.42, 4.2, (x, 76.2, 2.1), 'asm_stone', 16)
        collider(x, 76.2, 0.45, 0.45, 4.2)
    n = 42  # the steps down from the porch
    for k in range(n):
        y0, zt = 79.5 + 0.3 * k, -0.155 * (k + 1)
        sb.box((24.0, 0.31, 0.8), (7.5, y0 + 0.15, zt - 0.4), tint=-0.05 - 0.1 * R())
        stand(-4.5, 19.5, y0, y0 + 0.3, zt)
    for x in (-4.9, 19.9):
        sb.beam((x, 79.5, -0.1), (x, 79.5 + 0.3 * n, -0.1 - 0.155 * n), 0.7, 1.0, -0.1)
        collider(x, 79.5 + 0.15 * n, 0.35, 0.15 * n, 1.0)
    for b in (st, dk, gl, sb):
        b.done()
    export('assembly', split=5.2, level=-DEEP - 0.05, floor=lambda f, m: {'asm_stone': 0.5, 'asm_panel': 0.55, 'asm_screen': 0.7, 'asm_copper': 0.75, 'asm_pave': 0.55}.get(m), keep=('asm_pave', 'asm_roof', 'asm_screen', 'asm_copper', 'asm_panel'))


# ---------------------------------------------------------------- 국회소통관 (2020)
def sotonggwan():
    """Four storeys about a court. The top one is a square; every one below swings its two long
    sides out along the south street and in at the north, so the storeys lap over each other
    there and leave terraces at the south. Model x along the south street, y northwards; 0 is
    the ground at the entrance (east side)."""
    reset()
    H, Z0, N = 4.36, 0.3, 4
    U, V = 54.0, 38.0
    top = [(17.3, 0.0), (90.9, 0.0), (90.9, 77.6), (17.3, 77.6)]
    low = [(0.0, 0.0), (107.7, 0.0), (77.0, 77.6), (25.0, 77.6)]
    mix = lambda k: [(a[0] + (b[0] - a[0]) * k / 3 - U, a[1] - V) for a, b in zip(low, top)]
    court = [(39.7 - U, 27.6 - V), (63.5 - U, 27.6 - V), (63.5 - U, 52.0 - V), (39.7 - U, 52.0 - V)]
    BAY = [3.5, 2.3, 1.25, 1.25]
    R = _rng(2020)
    be, te, gl, dk = Bat('asm_beige'), Bat('asm_terra'), Bat('glass'), Bat('paint_dark')

    inset = inset_poly

    def ring_slab(q, z0, z1, m):
        for i in range(4):
            j = (i + 1) % 4
            slab([q[i], q[j], court[j], court[i]], z0, z1, m)

    def edge(q, i, z, bay, door=None):
        """One side of a storey: sill band, windows between terracotta fins, head band."""
        (x0, y0), (x1, y1) = q[i], q[(i + 1) % 4]
        L = math.hypot(x1 - x0, y1 - y0)
        tx, ty = (x1 - x0) / L, (y1 - y0) / L
        nx, ny = ty, -tx
        yaw = math.atan2(ty, tx)
        at = lambda s, o, h: (x0 + tx * s + nx * o, y0 + ty * s + ny * o, z + h)
        n = max(1, round(L / bay))
        w = L / n
        c = L / 2
        m = max(1, round(L / 3.6))
        for k in range(m):  # (panels of 3.6 m)
            l, s = L / m, L * (k + 0.5) / m
            be.box((l - 0.015, 0.5, 0.72), at(s, -0.25, 0.36), (0, 0, yaw), -0.05 * R())
            be.box((l, 0.3, 0.14), at(s, -0.45, 0.79), (0, 0, yaw), -0.25)
            be.box((l - 0.015, 0.56, 0.6), at(s, -0.22, H - 0.36), (0, 0, yaw), -0.05 * R())
        gl.quad([at(e, -0.72, h) for e, h in ((0.6, 0.86), (L - 0.6, 0.86), (L - 0.6, H - 0.7), (0.6, H - 0.7))]) if hasattr(gl, 'quad') else gl.box((L - 1.2, 0.06, H - 1.6), at(c, -0.72, 0.86 + (H - 1.6) / 2), (0, 0, yaw))
        for k in range(n + 1):
            s = min(max(k * w, 0.13), L - 0.13)
            if door and door[0] < s < door[1]:
                continue
            h = H - 1.52
            be.box((0.26, 0.2, h), at(s, -0.12, 0.86 + h / 2), (0, 0, yaw), -0.02 - 0.05 * R())
            te.box((0.2, 0.5, h), at(s, -0.46, 0.86 + h / 2), (0, 0, yaw), -0.1 * R())
        dk.box((L - 1.2, 0.08, 0.06), at(c, -0.66, 2.0), (0, 0, yaw))

    # the base under it all, as deep as the land falls to the south and the river
    g0 = mix(0)
    slab(inset(g0, 0.25), -7.0, Z0, 'asm_stone')
    slab(inset(g0, 0.1), Z0 - 0.45, Z0, 'asm_beige')
    for k in range(N):
        q, z = mix(k), Z0 + H * k
        for i in range(4):
            edge(q, i, z, BAY[k])
        ring_slab(inset(q, 0.3), z + H - 0.35, z + H - 0.04, 'asm_pave' if k < 3 else 'asm_sedum')
        if k:
            ring_slab(inset(q, 0.12), z - 0.12, z + 0.05, 'asm_bronze')
        for i in range(4):  # the court: glass from floor to ceiling
            (x0, y0), (x1, y1) = court[(i + 1) % 4], court[i]
            L = math.hypot(x1 - x0, y1 - y0)
            yaw = math.atan2(y1 - y0, x1 - x0)
            nx, ny = (y1 - y0) / L, -(x1 - x0) / L
            gl.box((L, 0.08, H - 0.5), ((x0 + x1) / 2, (y0 + y1) / 2, z + H / 2 - 0.1), (0, 0, yaw))
            be.box((L, 0.25, 0.5), ((x0 + x1) / 2 + nx * 0.05, (y0 + y1) / 2 + ny * 0.05, z + H - 0.25), (0, 0, yaw), -0.04)
            for j in range(17):
                u = j / 16
                dk.box((0.07, 0.16, H - 0.5), (x0 + (x1 - x0) * u + nx * 0.06, y0 + (y1 - y0) * u + ny * 0.06, z + H / 2 - 0.1), (0, 0, yaw))
    slab(court, 0.1, 0.5, 'asm_sedum')
    # terraces: rails along the south ends of the lower storeys
    for k in range(N - 1):
        q, z = inset(mix(k), 0.4), Z0 + H * (k + 1)
        for i in (1, 3):
            (x0, y0), (x1, y1) = q[i], q[(i + 1) % 4]
            a, b = (0.0, 0.4) if i == 1 else (0.6, 1.0)
            p0, p1 = [(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u) for u in (a, b)]
            L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            yaw = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
            for h in (0.3, 0.65, 1.0):
                dk.beam((*p0, z + h), (*p1, z + h), 0.04, 0.04)
            for j in range(round(L / 1.5) + 1):
                u = j / round(L / 1.5)
                dk.box((0.04, 0.04, 1.0), (p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, z + 0.5))
    # ---- the roof: a coping, the plant screen round the court and its solar panels
    zt = Z0 + H * N
    q = mix(3)
    for i in range(4):
        (x0, y0), (x1, y1) = q[i], q[(i + 1) % 4]
        be.beam((x0, y0, zt + 0.12), (x1, y1, zt + 0.12), 0.7, 0.35, -0.03)
    cx, cy = 51.6 - U, 39.8 - V
    out = [(cx - 21.5, cy - 21.5), (cx + 21.5, cy - 21.5), (cx + 21.5, cy + 21.5), (cx - 21.5, cy + 21.5)]
    ring_slab([(x * 1.0 + (1.6 if x > cx else -1.6), y + (1.6 if y > cy else -1.6)) for x, y in out], zt, zt + 0.12, 'asm_pave')
    ring_slab(out, zt + 2.7, zt + 3.05, 'asm_beige')
    ring_slab(inset(out, 1.1), zt, zt + 2.7, 'paint_dark')
    for i in range(4):
        (x0, y0), (x1, y1) = out[i], out[(i + 1) % 4]
        for j in range(30):
            u = (j + 0.5) / 30
            te.box((0.2, 0.5, 2.7) if i % 2 == 0 else (0.5, 0.2, 2.7), (x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, zt + 1.35), tint=-0.1 * R())
    for s in (-1, 1):
        box((29, 6.6, 0.12), (cx, cy + s * 17.0, zt + 3.35), 'asm_pv', 0, (s * 0.07, 0, 0))
        box((6.6, 25, 0.12), (cx + s * 17.0, cy, zt + 3.35), 'asm_pv', 0, (0, -s * 0.07, 0))
    # ---- the entrance under the east side: a glazed porch in a white frame
    (x0, y0), (x1, y1) = g0[1], g0[2]
    L = math.hypot(x1 - x0, y1 - y0)
    yaw = math.atan2(y1 - y0, x1 - x0)
    P = lambda s, o, h: (x0 + (x1 - x0) * s / L + (y1 - y0) / L * o, y0 + (y1 - y0) * s / L - (x1 - x0) / L * o, h)
    wh = Bat('asm_panel')
    wh.box((13.0, 6.4, 0.55), P(40, 2.6, 3.65), (0, 0, yaw))
    for e in (-6.3, 6.3):
        wh.box((0.45, 6.0, 3.4), P(40 + e, 2.5, 1.7), (0, 0, yaw), -0.03)
    wh.box((13.0, 6.4, 0.3), P(40, 2.6, 0.0), (0, 0, yaw), -0.1)
    gl.box((12.2, 0.06, 3.2), P(40, 4.6, 1.75), (0, 0, yaw))
    for k in range(9):
        dk.box((0.08, 0.14, 3.2), P(40 - 6.1 + 12.2 * k / 8, 4.66, 1.75), (0, 0, yaw))
    dk.box((12.2, 0.14, 0.14), P(40, 4.66, 2.6), (0, 0, yaw))
    wh.done()
    for k in range(5):
        box((0.6, 0.6, 0.04), P(35 + 2.5 * k, 2.6, 3.36), 'emit_warm', 0, (0, 0, yaw))
    # ---- collision: its four sides, the porch
    stand(41.0, 52.0, -8.0, 6.0, 0.02)
    for i in range(4):
        (a0, b0), (a1, b1) = g0[i], g0[(i + 1) % 4]
        l = math.hypot(a1 - a0, b1 - b0)
        nx, ny = (b1 - b0) / l, -(a1 - a0) / l
        collider((a0 + a1) / 2 - nx * 0.5, (b0 + b1) / 2 - ny * 0.5, l / 2, 0.5, 18.5, math.atan2(b1 - b0, a1 - a0))
    c = P(40, 2.4, 0)
    collider(c[0], c[1], 6.5, 2.5, 4.0, yaw)
    for b in (be, te, gl, dk):
        b.done()
    export('sotonggwan', split=9.0, level=-7.05, floor=lambda f, m: {'asm_beige': 0.55, 'asm_terra': 0.55, 'asm_sedum': 0.7, 'asm_bronze': 0.45, 'asm_stone': 0.5, 'asm_pave': 0.55, 'asm_panel': 0.6}.get(m), keep=('asm_beige', 'asm_terra', 'asm_sedum', 'asm_bronze', 'asm_pv', 'asm_pave', 'asm_panel'))


# ---------------------------------------------------------------- 국회도서관 (1987)
def nalibrary():
    """Granite block with blank corners; in the middle of every side a tall opening of glass behind
    slim stone fins, like books on a shelf. Over it a wide flat roof standing clear on a dark band."""
    reset()
    HX, HY, TOP, F = 42.3, 32.2, 23.4, 2.2
    st, dk, gl = Bat('asm_stone'), Bat('paint_dark'), Bat('glass')
    R = _rng(1987)
    # (levelled to the road before its steps; the terrace it stands on)
    stand(-16.0, 16.0, -53.5, -51.0, 0.02)
    slab(rect(-HX - 7, -HY - 9.5, HX + 7, HY + 2.3), -5.0, F - 0.1, 'asm_stone')
    slab(rect(-HX - 7, -HY - 9.5, HX + 7, HY + 2.3), F - 0.1, F, 'asm_pave')
    stand(-HX - 7, HX + 7, -HY - 9.5, HY + 2.3, F)

    def face(L, n, bay, mid=False):
        """One side along +X centred on 0, looking to -Y; the opening has n bays."""
        w = n * bay / 2
        for s in (-1, 1):
            a, b = w, L / 2
            m = max(1, round((b - a) / 3.2))
            for i in range(m):
                for k in range(9):  # panels of the blank wall
                    st.box(((b - a) / m - 0.02, 0.5, TOP / 9 - 0.02), (s * (a + (b - a) * (i + 0.5) / m), -0.25, F + TOP * (k + 0.5) / 9), tint=-0.05 * R())
        st.box((2 * w, 1.6, 2.3), (0, 0.3, F + TOP - 1.15), tint=-0.02)
        for i in range(n + 1):
            x = -w + i * bay
            e = 0.45 if i in (0, n) else 0
            for k in range(4):
                z0, z1 = F + (TOP - 2.3) * k / 4, F + (TOP - 2.3) * (k + 1) / 4
                st.box((1.0 if not e else 0.5, 2.2, z1 - z0 - 0.02), (x + (0.25 if i == 0 else -0.25 if i == n else 0), 0.6, (z0 + z1) / 2), tint=-0.02 - 0.05 * R())
        gl.box((2 * w, 0.06, TOP - 2.3), (0, 1.9, F + (TOP - 2.3) / 2))
        for k in range(1, 5):  # floors behind the glass
            dk.box((2 * w, 0.3, 0.75), (0, 1.78, F + (TOP - 2.3) * k / 5 + 0.2))
        for i in range(n):
            x = -w + (i + 0.5) * bay
            for e in (-0.75, 0.75):
                dk.box((0.07, 0.14, TOP - 2.3), (x + e, 1.8, F + (TOP - 2.3) / 2))
            for k in range(10):
                dk.box((bay - 1.0, 0.1, 0.07), (x, 1.8, F + (TOP - 2.3) * (k + 0.5) / 10))
        if mid:  # doors in the three middle bays, under a thin glass awning
            for i in (-1, 0, 1):
                dk.box((2.9, 0.4, 0.3), (i * bay, 1.6, F + 3.0))
                for e in (-1.4, 0, 1.4):
                    dk.box((0.12, 0.4, 2.9), (i * bay + e, 1.6, F + 1.45))
                box((0.4, 0.08, 0.5), (i * bay - 0.3, 1.36, F + 1.15), 'letters', 0.02)

    def turned(a, t, *q, **kw):
        nonlocal st, dk, gl
        old = st, dk, gl
        st, dk, gl = Bat('asm_stone'), Bat('paint_dark'), Bat('glass')
        with Group() as g:
            face(*q, **kw)
            for b in (st, dk, gl):
                b.done()
        g.move(a, t)
        st, dk, gl = old

    turned(0, (0, -HY, 0), 2 * HX, 13, 4.05, mid=True)
    turned(PI, (0, HY, 0), 2 * HX, 13, 4.05)
    turned(PI / 2, (HX, 0, 0), 2 * HY, 9, 4.05)
    turned(-PI / 2, (-HX, 0, 0), 2 * HY, 9, 4.05)
    slab(rect(-HX + 0.6, -HY + 0.6, HX - 0.6, HY - 0.6), F + TOP - 0.3, F + TOP, 'asm_stone')
    # ---- the roof: a dark band, the slab leaning out over it in panels, a green-coated top
    Z = F + TOP
    slab(rect(-HX + 3, -HY + 3, HX - 3, HY - 3), Z, Z + 1.5, 'paint_dark')
    a, b = 1.2, 3.0
    vs = [(x * (HX + e), y * (HY + e), z) for e, z in ((-3.0, Z + 1.3), (a, Z + 1.3), (b, Z + 2.5)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    poly_mesh(vs, [(q * 4 + (i + 1) % 4, q * 4 + i, q * 4 + 4 + i, q * 4 + 4 + (i + 1) % 4) for q in (0, 1) for i in range(4)], 'asm_bronze')
    for i, (L, h) in enumerate(((HX, HY), (HY, HX), (HX, HY), (HY, HX))):
        with Group() as g:
            b2 = Bat('asm_panel')
            m = round(2 * (L + b) / 3)
            for k in range(m):
                w = 2 * (L + b) / m
                for j in (0, 1):
                    b2.box((w - 0.02, 0.4, 1.09), (-L - b + (k + 0.5) * w, 0.2, Z + 3.05 + 1.1 * j), tint=-0.04 * R())
            b2.done()
        g.move(i * PI / 2, [(0, -h - b, 0), (h + b, 0, 0), (0, h + b, 0), (-h - b, 0, 0)][i])
    slab(rect(-HX - b + 0.3, -HY - b + 0.3, HX + b - 0.3, HY + b - 0.3), Z + 2.4, Z + 4.1, 'asm_roof')
    slab(rect(-27, -15, 27, 21), Z + 4.0, Z + 7.0, 'asm_panel')
    slab(rect(-28, -16, 28, 22), Z + 6.9, Z + 7.4, 'asm_panel')
    slab(rect(-14, 4, 30, 18), Z + 7.3, Z + 10.0, 'asm_panel')
    for i in range(18):  # the row of solar panels toward the lawn
        box((2.7, 3.4, 0.1), (-25.5 + 3 * i, -18.6, Z + 5.4), 'asm_pv', 0, (0.55, 0, 0))
    for x in range(-24, 27, 6):
        dk.beam((x, -17.4, Z + 4.1), (x, -17.4, Z + 6.0), 0.1, 0.1)
    # ---- the steps between two stone cheeks
    sb = Bat('asm_pave')
    n, y0, d = 15, -HY - 9.5, 0.6
    for k in range(n):
        zt, w = F - F / n * (k + 1), 15.0 + 4.0 * k / n
        if k < n - 1:
            for q in range(12):
                sb.box((2 * w / 12 - 0.01, d + 0.02, 0.6), (-w + (q + 0.5) * w / 6, y0 - d * (k + 0.5), zt - 0.3), tint=-0.05 - 0.1 * R())
            stand(-w, w, y0 - d * (k + 1), y0 - d * k, zt)
    for s in (-1, 1):
        st.beam((s * 15.3, y0, F + 0.35), (s * 19.4, y0 - d * n, 0.75), 0.5, 1.5, -0.03)
        st.box((HX + 7 - 19.2, 0.5, 1.5), (s * (HX + 7 + 19.2) / 2, y0 - d * n, 0.4), tint=-0.03)
        slab([(s * 15.5, y0), (s * (HX + 7), y0), (s * (HX + 7), y0 - d * n), (s * 19.5, y0 - d * n)][::s], -1.0, 1.05, 'asm_sedum')
        collider(s * 17.3, y0 - d * n / 2, 0.3, d * n / 2 + 0.3, 2.9, -s * math.atan2(4.1, d * n))
        collider(s * (HX + 7 + 19.2) / 2, y0 - d * n / 2, (HX + 7 - 19.2) / 2, d * n / 2, 1.2)
        collider(s * (HX + 7 + 15.5) / 2, y0, (HX + 7 - 15.5) / 2, 0.2, F + 0.9)
        st.box((HX + 7 - 15.5, 0.35, 0.85), (s * (HX + 7 + 15.5) / 2, y0, F + 0.42), tint=-0.05)
    for x, y, hx, hy in ((HX + 7, -3.6, 0.2, HY + 5.9), (-HX - 7, -3.6, 0.2, HY + 5.9), (0, HY + 2.3, HX + 7, 0.2)):
        st.box((2 * hx + 0.15, 2 * hy + 0.15, 0.85), (x, y, F + 0.42), tint=-0.05)
        collider(x, y, hx, hy, F + 0.9)
    collider(0, 0, HX + 0.4, HY + 0.4, 30)
    for b in (st, dk, gl, sb):
        b.done()
    export('nalibrary', split=6.5, level=-5.05, floor=lambda f, m: {'asm_stone': 0.5, 'asm_panel': 0.6, 'asm_roof': 0.6, 'asm_bronze': 0.35, 'asm_pave': 0.55, 'asm_sedum': 0.6}.get(m), keep=('asm_panel', 'asm_roof', 'asm_bronze', 'asm_pv', 'asm_pave', 'asm_sedum'))


# ---------------------------------------------------------------- 국회의원회관 (1989, its new wings 2012)
def assemblymembers():
    """The members' offices: the old house on the avenue (east) in granite piers with green glass
    at its corners, two long wings of glass and white posts running west from it, a low hall
    between them; flat roofs on props stand out over all. Outlines from OpenStreetMap, each edge
    with its own kind of wall. 0 is the ground at the east door; the land falls 7 m to the west."""
    reset()
    P, N, DEEP = 3.7, 9, 8.5
    TOP = P * N
    st, wh, dk, tl = Bat('asm_stone'), Bat('asm_panel'), Bat('paint_dark'), Bat('asm_teal')
    R = _rng(1989)

    def frame_of(a, b):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        tx, ty = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        yaw = math.atan2(ty, tx)
        return L, yaw, lambda s, o, z: (a[0] + tx * s + ty * o, a[1] + ty * s - tx * o, z)

    def wall(a, b, kind, z0):
        """The wall from a to b (its outside on the right hand), from z0 up to TOP."""
        L, yaw, at = frame_of(a, b)
        r = (0, 0, yaw)
        H = TOP - z0
        rows = [z0 + (k0 * P) for k0 in range(int(round(H / P)))]
        bar = lambda bat, w, d, h, s, o, z, t=0.0: bat.box((w, d, h), at(s, o, z), r, t)
        tall = lambda bat, w, d, s, o, lo, hi, t=0.0: [bar(bat, w, d, (hi - lo) / 4 - 0.015, s, o, lo + (hi - lo) * (k + 0.5) / 4, t - 0.04 * R()) for k in range(4)]
        if kind == 'plain':
            n = max(1, round(L / 3.2))
            for i in range(n):
                for z in rows:
                    bar(st, L / n - 0.015, 0.5, P - 0.015, L * (i + 0.5) / n, -0.25, z + P / 2, -0.05 * R())
        elif kind == 'glass':
            bar(tl, L, 0.06, H, L / 2, -0.3, z0 + H / 2)
            n = max(2, round(L / 1.6))
            for i in range(n + 1):
                bar(dk, 0.07, 0.16, H, min(max(L * i / n, 0.05), L - 0.05), -0.2, z0 + H / 2)
            for z in rows:
                bar(dk, L, 0.12, 0.5, L / 2, -0.24, z + 0.25)
                bar(dk, L, 0.1, 0.06, L / 2, -0.22, z + 1.4)
        elif kind == 'pier':  # the old house: granite piers from the ground to a deep head band
            n = max(1, round((L - 3.0) / 4.1))
            w = (L - 3.0) / n
            for e in (0.75, L - 0.75):
                tall(st, 1.5, 0.7, e, -0.35, z0, TOP)
            for i in range(1, n):
                tall(st, 1.35, 0.9, 1.5 + i * w, -0.25, z0, TOP - 3.4)
            for i in range(n):
                bar(st, w - 0.015, 0.8, 3.4, 1.5 + (i + 0.5) * w, -0.3, TOP - 1.7, -0.05 * R())
                bar(wh, w - 1.5, 0.35, 0.5, 1.5 + (i + 0.5) * w, 0.05, TOP - 3.5, -0.08)
                for z in rows[:-1]:
                    c = 1.5 + (i + 0.5) * w
                    bar(tl, w - 1.35, 0.05, 2.3, c, -0.75, z + 2.45)
                    bar(st, w - 1.35, 0.25, 1.3, c, -0.62, z + 0.65, -0.12 - 0.05 * R())
                    bar(dk, 0.07, 0.1, 2.3, c, -0.7, z + 2.45)
            bar(tl, L - 3.0, 0.05, P - 3.4 + 0.1, L / 2, -0.75, TOP - 3.4 - (P - 3.4) / 2)
        elif kind == 'strips':  # the ends of the wings: granite with tall window strips under small hoods
            n = max(1, round(L / 6.5))
            w = L / n
            for i in range(n):
                c = (i + 0.5) * w
                for e in (-1, 1):
                    for z in rows:
                        bar(st, (w - 2.8) / 2 - 0.015, 0.6, P - 0.015, c + e * (1.4 + (w - 2.8) / 4), -0.3, z + P / 2, -0.05 * R())
                bar(st, 2.8, 0.6, P, c, -0.3, TOP - P / 2)
                bar(wh, 3.4, 1.0, 0.25, c, 0.3, TOP - P + 0.1, -0.05)
                for z in rows[:-1]:
                    bar(tl, 2.8, 0.05, 2.7, c, -0.45, z + 2.3)
                    bar(dk, 2.8, 0.12, 1.0, c, -0.42, z + 0.5)
                    bar(dk, 0.06, 0.12, 2.7, c, -0.4, z + 2.3)
        else:  # 'grid': white posts every 6.4 m, floors of green glass between
            n = max(1, round(L / 6.4))
            w = L / n
            bar(dk, L, 0.1, H, L / 2, -0.9, z0 + H / 2)
            for i in range(n + 1):
                tall(wh, 0.55, 0.9, min(max(i * w, 0.28), L - 0.28), -0.35, z0, TOP)
            for i in range(n):
                c = (i + 0.5) * w
                bar(wh, w - 0.55, 0.6, 0.7, c, -0.45, TOP - 0.35)
                for k, z in enumerate(rows):
                    if k == 0:  # the ground floor stands back behind its posts
                        bar(tl, w - 0.55, 0.05, P - 0.4, c, -0.82, z + P / 2)
                        continue
                    bar(tl, w - 0.55, 0.05, 2.25, c, -0.6, z + 2.4)
                    bar(tl, w - 0.55, 0.05, 0.95, c, -0.5, z + 0.75, -0.35)
                    bar(wh, w - 0.55, 0.3, 0.12, c, -0.4, z + 0.18, -0.1)
                    for e in (-1, 0, 1):
                        bar(dk, 0.07, 0.12, P - 0.3, c + e * (w - 0.55) / 3.2, -0.52, z + P / 2 + 0.1)

    def body(q, kinds, z0):
        m = len(q)
        g = [(x, y) for x, y in q]
        cx, cy = sum(x for x, _ in g) / m, sum(y for _, y in g) / m
        slab(g, TOP - 0.3, TOP, 'asm_roof')
        for i in range(m):
            a, b = q[i], q[(i + 1) % m]
            if not kinds[i]:
                continue
            wall(a, b, kinds[i], z0)
            L, yaw, at = frame_of(a, b)
            st.box((L, 0.55, z0 + DEEP), at(L / 2, -0.3, (z0 - DEEP) / 2), (0, 0, yaw), -0.08)
            c = at(L / 2, -0.4, 0)
            collider(c[0], c[1], L / 2, 0.4, TOP, yaw)

    old = [(24.8, -72.1), (72.9, -72.6), (72.9, -63.9), (78.1, -63.9), (78.0, -50.9), (80.6, -50.7), (80.8, 39.2), (78.1, 39.6), (78.1, 52.2), (73.1, 52.1), (73.1, 61.3), (24.9, 60.9), (25.3, 28.4), (50.4, 28.2), (49.9, -39.3), (24.8, -38.7)]
    body(old, ['pier', 'glass', 'plain', 'glass', 'plain', 'pier', 'plain', 'glass', 'plain', 'glass', 'pier', None, 'pier', 'pier', 'pier', None], 0.0)
    north = [(24.1, 28.8), (24.8, 61.5), (-40.1, 67.7), (-58.3, 71.8), (-59.3, 63.1), (-62.0, 63.1), (-65.0, 51.8), (-64.9, 38.5)]
    body(north, [None, 'grid', 'grid', 'strips', 'plain', 'glass', 'strips', 'grid'], -2 * P)
    south = [(6.1, -39.4), (-65.0, -47.9), (-62.1, -72.8), (-59.7, -72.7), (-58.4, -81.3), (24.7, -71.6), (24.8, -39.5)]
    body(south, ['grid', 'strips', 'plain', 'glass', 'grid', None, 'grid'], -2 * P)
    # ---- the low hall between the wings: a glass front to the west, planted roof
    hz = 4.6
    slab([(-45.0, -44.5), (49.8, -39.0), (49.8, 28.0), (-45.3, 36.0)], hz - 0.5, hz, 'asm_sedum')
    slab([(-45.2, -44.8), (49.9, -39.0), (49.9, 28.1), (-45.5, 36.2)], hz - 0.9, hz - 0.5, 'asm_panel')
    L, yaw, at = frame_of((-45.3, 35.8), (-45.0, -44.6))
    tl.box((L, 0.06, hz + DEEP - 0.9), at(L / 2, -0.4, (hz - 0.9 - DEEP) / 2), (0, 0, yaw))
    for i in range(41):
        dk.box((0.1, 0.25, hz + DEEP - 0.9), at(L * i / 40, -0.28, (hz - 0.9 - DEEP) / 2), (0, 0, yaw))
    for z in (-5.0, -2.0, 1.0):
        dk.box((L, 0.2, 0.18), at(L / 2, -0.3, z), (0, 0, yaw))
    collider(-45.0, -4.4, 0.4, 40.2, 12)
    # ---- the roofs: a set-back storey, a wide thin slab on props, plant on top
    def canopy(q, d_in, d_out, h):
        ins, out = inset_poly(q, d_in), inset_poly(q, -d_out)
        slab(ins, TOP, TOP + h, 'paint_dark')
        slab(out, TOP + h, TOP + h + 0.18, 'asm_bronze')
        slab(out, TOP + h + 0.16, TOP + h + 0.7, 'asm_panel')
        slab(inset_poly(q, -d_out + 0.5), TOP + h + 0.68, TOP + h + 0.76, 'asm_roof')
        for i in range(len(q)):
            L, yaw, at = frame_of(q[i], q[(i + 1) % len(q)])
            m = max(1, round(L / 6.4))
            for k in range(m + 1):
                c = at(min(max(L * k / m, 0.5), L - 0.5), -0.8, 0)
                wh.rod((c[0], c[1], TOP), (c[0], c[1], TOP + h), 0.16, 6)
    canopy([(50.4, -72.0), (73.0, -72.4), (80.0, -50.0), (80.0, 39.0), (73.0, 61.0), (50.4, 61.0)], 3.5, 2.6, 3.0)
    canopy([(24.8, 30.0), (24.8, 61.2), (-40.1, 67.4), (-58.3, 71.4), (-64.5, 51.8), (-64.4, 39.0)][::1], 4.0, 2.2, 2.4)
    canopy([(24.8, -71.4), (24.8, -39.8), (6.1, -39.8), (-64.6, -48.2), (-62.0, -72.6), (-58.4, -80.9)], 4.0, 2.2, 2.4)
    for x, y, w, d, h in ((66, -20, 18, 34, 3.2), (66, 30, 16, 22, 2.6), (-10, 49, 34, 12, 2.4), (-14, -60, 40, 12, 2.4)):
        z = TOP + (3.0 if x > 50 else 2.4) + 0.7
        slab(rect(x - w / 2, y - d / 2, x + w / 2, y + d / 2), z, z + h, 'asm_panel')
        slab(rect(x - w / 2 + 0.4, y - d / 2 + 0.4, x + w / 2 - 0.4, y + d / 2 - 0.4), z + h, z + h + 0.1, 'asm_sedum')
    # ---- the east porch: a broad flat canopy on two round posts, glass doors
    stand(84.0, 89.0, -12.0, 2.0, 0.02)
    box((15.5, 15.0, 0.9), (88.6, -5.0, 5.6), 'asm_panel', 0.05)
    box((15.0, 14.5, 0.06), (88.6, -5.0, 5.13), 'asm_bronze', 0)
    for y in (-10.2, 0.2):
        cyl(0.5, 5.2, (93.6, y, 2.55), 'asm_stone', 18)
        collider(93.6, y, 0.5, 0.5, 5.2)
    tl.box((0.06, 12.0, 4.6), (81.15, -5.0, 2.35))
    for k in range(9):
        dk.box((0.3, 0.12, 4.7), (81.2, -11 + 1.5 * k, 2.35))
    dk.box((0.3, 12.0, 0.18), (81.2, -5.0, 2.7))
    for y in (-8.7, -5.7, -2.7):
        box((0.08, 0.5, 0.5), (81.45, y, 1.15), 'letters', 0.02)
    for k in range(4):
        box((0.6, 0.6, 0.05), (88.6, -10.2 + 3.5 * k, 5.08), 'emit_warm', 0)
    for b in (st, wh, dk, tl):
        b.done()
    export('assemblymembers', split=9.0, level=-DEEP + 0.4, floor=lambda f, m: {'asm_stone': 0.5, 'asm_panel': 0.6, 'asm_teal': 0.6, 'asm_roof': 0.65, 'asm_sedum': 0.7, 'asm_bronze': 0.45}.get(m), keep=('asm_teal', 'asm_stone', 'asm_panel', 'asm_roof', 'asm_sedum', 'asm_bronze'))


def inset_poly(q, d):
    """A convex outline (counter-clockwise) pulled in by d (out where d < 0)."""
    n, L, out = len(q), [], []
    for i in range(n):
        (x0, y0), (x1, y1) = q[i], q[(i + 1) % n]
        l = math.hypot(x1 - x0, y1 - y0)
        nx, ny = -(y1 - y0) / l, (x1 - x0) / l
        L.append((nx, ny, nx * x0 + ny * y0 + d))
    for i in range(n):
        (a, b, c), (e, f, g) = L[i - 1], L[i]
        t = a * f - b * e
        out.append(((c * f - b * g) / t, (a * g - c * e) / t))
    return out


# ---------------------------------------------------------------- 국회박물관 (헌정기념관, 1998)
def assemblymuseum():
    """The Assembly's museum: a granite block of two tall storeys, a recessed door under a high
    thin slab, a dark folded canopy before it, and a low wing that bows out to the river side.
    Outline from OpenStreetMap; the front is +y."""
    reset()
    H, HW, DEEP = 9.6, 6.9, 3.6
    st, dk, tl = Bat('asm_stone'), Bat('paint_dark'), Bat('asm_teal')
    R = _rng(1998)

    def wall(a, b, top, kind):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        tx, ty = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        r = (0, 0, math.atan2(ty, tx))
        at = lambda s, o, z: (a[0] + tx * s + ty * o, a[1] + ty * s - tx * o, z)
        st.box((L, 0.6, DEEP + 0.5), at(L / 2, -0.28, (0.5 - DEEP) / 2), r, -0.12)
        c = at(L / 2, -0.35, 0)
        collider(c[0], c[1], L / 2, 0.35, top, r[2])
        if kind == 'glass':
            tl.box((L, 0.06, top - 0.5), at(L / 2, -0.4, (top + 0.5) / 2), r)
            m = max(1, round(L / 1.5))
            for i in range(m + 1):
                dk.box((0.08, 0.18, top - 0.5), at(min(max(L * i / m, 0.05), L - 0.05), -0.3, (top + 0.5) / 2), r)
            for z in (2.9, top - 0.2):
                dk.box((L, 0.2, 0.35), at(L / 2, -0.29, z), r)
            return
        rows = 9 if top == H else 6
        rh = (top - 0.5) / rows
        bays = max(1, round(L / 3.4))
        w = L / bays
        for i in range(bays):
            c = (i + 0.5) * w
            holes = []  # (from row, to row) open over the middle of the bay
            if kind == 'win' and L > 5:
                holes = [(0.9, 2.8), (5.2, 7.2)] if top == H else [(3.4, 5.4)]
            zs = [0.5] + [v for h in holes for v in h] + [top]
            half = 1.05
            for side in (-1, 1):  # beside the windows, coursed
                for j in range(rows):
                    z = 0.5 + rh * (j + 0.5)
                    ww = w / 2 - (half if holes else 0)
                    st.box((ww - 0.012, 0.5, rh - 0.012), at(c + side * (w / 2 - ww / 2), -0.25, z), r, -0.06 * R())
            if holes:
                for z0, z1 in zip(zs[::2], zs[1::2]):
                    st.box((half * 2, 0.48, z1 - z0), at(c, -0.25, (z0 + z1) / 2), r, -0.04 * R())
                for z0, z1 in holes:
                    tl.box((half * 2, 0.05, z1 - z0), at(c, -0.42, (z0 + z1) / 2), r)
                    dk.box((half * 2, 0.1, 0.07), at(c, -0.38, z0 + 0.55), r)
                    st.box((half * 2 + 0.2, 0.62, 0.1), at(c, -0.2, z0 - 0.04), r, -0.1)

    block = [(21.6, 24.3), (6.9, 24.4), (6.9, 20.6), (-7.7, 20.5), (-7.7, 24.3), (-13.6, 24.3), (-22.7, 7.2), (-22.4, -22.5), (-20.4, -25.1), (19.9, -25.1), (21.7, -22.7)]
    kinds = ['win', 'plain', 'glass', 'plain', 'plain', 'plain', 'win', 'plain', 'win', 'plain', 'win']
    for i, k in enumerate(kinds):
        wall(block[i], block[(i + 1) % len(block)], H, k)
    slab(block, H - 0.5, H - 0.35, 'asm_roof')
    # the wing: its curve through the points of the map
    X, Z, Y = -565.0, 2812.0, -0.909
    bow = [(-587.8, 2743.7), (-581.4, 2751.7), (-577.0, 2753.1), (-573.1, 2754.7), (-569.6, 2756.5), (-565.5, 2758.7), (-562.2, 2760.7), (-558.6, 2763.1), (-555.2, 2765.7), (-550.8, 2769.8), (-548.7, 2772.0), (-543.7, 2778.1), (-554.2, 2786.4)]
    loc = lambda q: ((q[0] - X) * math.cos(Y) - (q[1] - Z) * math.sin(Y), -((q[0] - X) * math.sin(Y) + (q[1] - Z) * math.cos(Y)))
    bow = [loc(q) for q in bow][::-1]
    wing = bow + [(-68.0, 15.8), (-75.4, 7.3), (-68.4, 5.6), (-22.7, 7.2)]
    for i in range(len(wing) - 1):
        a, b = wing[i], wing[i + 1]
        wall(a, b, HW, 'glass' if 0 < i < len(bow) - 3 and i % 3 != 2 else ('plain' if math.hypot(a[0] - b[0], a[1] - b[1]) < 5 else 'win'))
    slab(wing, HW - 0.4, HW - 0.25, 'asm_roof')
    for i in range(len(bow) - 1):  # a deep granite band over the bowed glass
        a, b = bow[i], bow[i + 1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        st.box((L + 0.12, 0.7, 1.9), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, HW - 0.95), (0, 0, math.atan2(b[1] - a[1], b[0] - a[0])), -0.05 * R())
    # ---- the third storey set back, and the high slab over the door
    up = [(-18.5, -18), (16, -18), (16, 18.5), (-12, 18.5), (-18.5, 6.5)]
    slab(up, H - 0.4, H + 2.3, 'asm_panel')
    for y0, y1, x0, x1 in ((18.52, 18.56, -11, 14),):
        slab(rect(x0, y0, x1, y1), H + 0.3, H + 2.0, 'asm_teal')
    roof = [(20.5, -20.5), (20.5, 27.8), (-13.5, 27.8), (-21.0, 14.0), (-21.0, -20.5)]
    slab(roof, H + 2.3, H + 2.5, 'asm_bronze')
    slab(roof, H + 2.48, H + 3.0, 'asm_panel')
    slab(inset_poly(roof, 0.5), H + 2.98, H + 3.08, 'asm_roof')
    for x in (5.6, -6.4):
        cyl(0.35, H + 2.3, (x, 26.0, (H + 2.3) / 2), 'asm_stone', 16)
        collider(x, 26.0, 0.35, 0.35, H)
    # ---- the dark canopy, its outer edge folded up, on two pairs of square posts
    stand(-14.0, 12.0, 25.0, 38.0, 0.02)
    box((21.0, 10.5, 0.7), (-3.5, 31.2, 4.35), 'paint_dark', 0.04)
    for k in range(20):
        dk.box((0.9, 10.3, 0.06), (-13.5 + 1.05 * k, 31.2, 3.97), (0, 0, 0), 0.15)
    dk.beam((-14.0, 36.4, 4.35), (7.0, 36.4, 4.35), 0.5, 0.7)
    for k in range(14):
        dk.beam((-14.0 + 1.6 * k, 36.3, 4.1), (-13.4 + 1.6 * k, 38.0, 5.15), 1.5, 0.12)
    for x in (-10.5, 3.5):
        for y in (28.6, 34.4):
            box((0.7, 0.7, 4.0), (x, y, 2.0), 'paint_dark', 0.03)
            collider(x, y, 0.35, 0.35, 4.0)
    for k in range(5):
        box((0.7, 0.7, 0.05), (-10.5 + 3.5 * k, 31.5, 3.92), 'emit_warm', 0)
    for b in (st, dk, tl):
        b.done()
    export('assemblymuseum', split=9.0, level=-0.05, floor=lambda f, m: {'asm_stone': 0.5, 'asm_panel': 0.6, 'asm_teal': 0.6, 'asm_roof': 0.65, 'asm_bronze': 0.45}.get(m), keep=('asm_teal', 'asm_stone', 'asm_panel', 'asm_roof', 'asm_bronze'))


def great_eaves(x0, x1, y0, y1, z, k, ribs, soffit, back=0.6):
    """세종문화회관's roof over one of its halls: a concrete beam round the top of the columns, a
    ribbed underside running out from it, a leaning fascia as deep as a storey, and a low hip.
    z: the underside of the beam; k: how far everything stands out, against the great hall's."""
    prof = [(-0.6, 0.0, 'sj_conc'), (2.5, 0.1, 'sj_conc'), (2.8, 2.1, 'sj_conc'), (2.0, 2.2, 'sj_soffit'), (7.4, 4.3, 'sj_conc'), (7.5, 4.6, 'sj_conc'), (4.4, 8.0, 'sj_roof'), (-16.0, 9.4, None)]

    def ring(o, dz):
        o = o * k if o > 0 else max(o, -(x1 - x0) * 0.42)
        b = min(o, back)
        return [(x0 - o, y0 - o, z + dz * k), (x1 + o, y0 - o, z + dz * k), (x1 + o, y1 + b, z + dz * k), (x0 - o, y1 + b, z + dz * k)]

    # (the winding is given: open sheets, whose outside nothing else tells)
    B_ = {m: Bat(m, 0, True) for m in ('sj_conc', 'sj_soffit', 'sj_roof', soffit)}
    for (o0, z0, m), (o1, z1, _) in zip(prof, prof[1:]):
        B_[m].faces(ring(o0, z0) + ring(o1, z1), [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)])
    B_['sj_roof'].faces(ring(*prof[-1][:2]), [(0, 1, 2, 3)])
    B_[soffit].faces(ring(-0.6, 0.0), [(3, 2, 1, 0)])
    for b in B_.values():
        b.done()
    # the ribs under the overhang, front and both sides
    A, B = (2.1 * k, z + 2.42 * k), (7.0 * k, z + 4.3 * k)
    n = round((x1 - x0) / 1.15)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        ribs.beam((x, y0 - A[0], A[1]), (x, y0 - B[0], B[1]), 0.34, 0.6 * k, -0.05)
    n = round((y1 - y0) / 1.15)
    for i in range(n + 1):
        y = y0 + (y1 - y0) * i / n
        for e, x in ((-1, x0), (1, x1)):
            ribs.beam((x + e * A[0], y, A[1]), (x + e * B[0], y, B[1]), 0.34, 0.6 * k, -0.05)


def sejong():
    """세종문화회관 (Um Deok-mun, 1978): the great hall with its six swelling columns between two
    blocks of granite, the smaller hall to the south, the wing on two rows of paired slits that
    joins them, and the broad stair up to the deck between. The outline is OpenStreetMap's (ways
    223158436, 223158439, 543729862); heights are proportions of the city archive's photograph of
    1978 against the mapped fronts, the stage tower the register's. The flying figures of the
    corner blocks are an artist's work and are left out."""
    reset()
    tr = Bat('sj_tread', 0, True)
    st, cc, dk, gl, sc, rb = Bat('sj_stone', 0, True), Bat('sj_conc', 0.02), Bat('paint_dark'), Bat('sj_glass'), Bat('asm_screen'), Bat('sj_conc')
    R = _rng(1978)
    TOP, DECK, BASE, DEEP = 19.0, 5.6, 1.2, 2.5

    def frame(a, b):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        tx, ty = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        # (seen from outside b lies to the right of a; o: out of the wall)
        return L, (0, 0, math.atan2(ty, tx)), lambda s, o, z: (a[0] + tx * s + ty * o, a[1] + ty * s - tx * o, z)

    def stone(a, b, z0, z1, solid=True, w=2.4, h=1.2):
        """Granite laid in large panels."""
        L, r, at = frame(a, b)
        st.box((L - 0.12, 0.4, z1 - z0), at(L / 2, -0.24, (z0 + z1) / 2), r, -0.3)
        n, m = max(1, round(L / w)), max(1, round((z1 - z0) / h))
        for j in range(m):
            for i in range(n):
                # (the face alone: the sides of a joint would catch the sun where no shadow falls)
                u0, u1, v0, v1 = i * L / n + 0.01 * (i > 0), (i + 1) * L / n - 0.01 * (i < n - 1), z0 + j * (z1 - z0) / m + 0.01, z0 + (j + 1) * (z1 - z0) / m - 0.01
                st.faces([at(u0, 0, v0), at(u1, 0, v0), at(u1, 0, v1), at(u0, 0, v1)], [(0, 1, 2, 3)], -0.06 * R())
        if solid:
            c = at(L / 2, -0.5, 0)
            collider(c[0], c[1], L / 2, 0.5, max(z1, 15.0) if z0 < 0 and z1 < 6 else z1, r[2])

    def slits(a, b, z0, z1, rows, bay=2.9):
        """Granite with pairs of tall slits, really cut."""
        L, r, at = frame(a, b)
        n = max(1, round(L / bay))
        gl.box((L, 0.05, z1 - z0), at(L / 2, -0.42, (z0 + z1) / 2), r)
        zs = [z0] + [v for q in rows for v in q] + [z1]
        for q0, q1 in zip(zs[::2], zs[1::2]):
            for i in range(n):
                st.box((L / n, 0.36, q1 - q0), at((i + 0.5) * L / n, -0.18, (q0 + q1) / 2), r, -0.05 * R())
        for q0, q1 in rows:
            for i in range(n):
                c, e = (i + 0.5) * L / n, L / n / 2
                for u0, u1 in ((-e, -0.85), (-0.3, 0.3), (0.85, e)):
                    st.box((u1 - u0, 0.36, q1 - q0), at(c + (u0 + u1) / 2, -0.18, (q0 + q1) / 2), r, -0.05 * R())

    def col(x, y, z0, z1, r):
        """A column with its swelling, and the four-armed cap under the beam."""
        n, h, N = 9, z1 - z0 - 1.7, 20
        rad = lambda t: r * (0.94 + 0.09 * math.sin(PI * min(1, t * 1.15 + 0.12)) - 0.2 * t ** 2.2)
        vs = [(x + rad(k / n) * math.cos(2 * PI * i / N), y + rad(k / n) * math.sin(2 * PI * i / N), z0 + h * k / n) for k in range(n + 1) for i in range(N)]
        poly_mesh(vs, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(n) for i in range(N)], 'sj_stone')
        cyl(rad(1) * 1.12, 0.22, (x, y, z0 + h), 'sj_stone', 20)
        for j, (w, q) in enumerate(((1.15, 0.42), (1.55, 0.42), (2.0, 0.45))):
            for a_ in (0, PI / 2):
                st.box((2 * r * w, r * 0.95, q), (x, y, z0 + h + 0.3 + 0.44 * j), (0, 0, a_), -0.05)
        st.box((r * 2.5, r * 2.5, 0.16), (x, y, z1 - 0.1), (0, 0, 0), -0.05)
        collider(x, y, r, r, z1)

    def recess(a, b, z0, z1, bays, gilt=False, door=0.0):
        """The wall behind a colonnade: doors of dark glass, brown brick laid open over them and
        bronze frames; `gilt`: the lattice screens of the side."""
        L, r, at = frame(a, b)
        zz = z0 + door
        if door:
            gl.box((L, 0.05, door), at(L / 2, -0.2, z0 + door / 2), r)
            for i in range(bays * 4 + 1):
                dk.box((0.1, 0.2, door), at(min(max(L * i / bays / 4, 0.05), L - 0.05), -0.12, z0 + door / 2), r)
            dk.box((L, 0.24, 0.5), at(L / 2, -0.1, zz), r)
        for i in range(bays):
            c, w = (i + 0.5) * L / bays, L / bays
            if gilt:
                gl.box((w, 0.05, z1 - zz), at(c, -0.3, (zz + z1) / 2), r)
                sc.box((w - 0.9, 0.06, z1 - zz - 0.6), at(c, -0.12, (zz + z1) / 2), r)
            else:
                br.box((w - 0.5, 0.34, z1 - zz - 3.4), at(c, -0.15, (zz + 3.4 + z1) / 2), r, -0.04 * R())
                gl.box((w, 0.05, z1 - zz), at(c, -0.3, (zz + z1) / 2), r)
                dk.box((w, 0.34, 0.24), at(c, -0.12, zz + 3.3), r)
                for q in (0.25, 0.5, 0.75):
                    dk.box((0.09, 0.14, 3.1), at(c - w / 2 + w * q, -0.2, zz + 1.75), r)
            dk.box((0.45, 0.4, z1 - zz), at(c - w / 2, -0.12, (zz + z1) / 2), r)
        c = at(L / 2, -0.6, 0)
        collider(c[0], c[1], L / 2, 0.6, z1, r[2])

    br = Bat('sj_brick')

    def block(x0, x1, y0, y1, faces, z1=TOP):
        """A corner block: granite, its foot cut back under a bevel. faces: 'f' front, 'b', 'l', 'r'."""
        E = {'f': ((x0, y0), (x1, y0)), 'r': ((x1, y0), (x1, y1)), 'b': ((x1, y1), (x0, y1)), 'l': ((x0, y1), (x0, y0))}
        for q in faces:
            stone(*E[q], 4.4, z1, solid=False)
        i = 1.5
        a = [(x0, y0, 4.4), (x1, y0, 4.4), (x1, y1, 4.4), (x0, y1, 4.4)]
        b = [(x0 + i, y0 + i, 2.6), (x1 - i, y0 + i, 2.6), (x1 - i, y1 - i, 2.6), (x0 + i, y1 - i, 2.6)]
        st.faces(b + a, [(n_, (n_ + 1) % 4, 4 + (n_ + 1) % 4, 4 + n_) for n_ in range(4)])
        st.box((x1 - x0 - 2 * i, y1 - y0 - 2 * i, 2.6 + DEEP), ((x0 + x1) / 2, (y0 + y1) / 2, (2.6 - DEEP) / 2), (0, 0, 0), -0.16)
        collider((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - 0.4, (y1 - y0) / 2 - 0.4, z1)

    # ---- the great hall's front: blocks, the raised floor, six columns, the doors behind
    HX = 36.5
    block(-HX, -27.6, 0, 13, 'flb')
    block(27.6, HX, 0, 13, 'frb')
    for sx in (-1, 1):  # the inner cheeks of the blocks
        stone(*(((-27.6, 0.02), (-27.6, 6.2)) if sx < 0 else ((27.6, 6.2), (27.6, 0.02))), 4.4, TOP, solid=False)
    st.box((55.2, 7.4, BASE + DEEP), (0, 3.2, (BASE - DEEP) / 2 - 0.01), (0, 0, 0), -0.2)
    stand(-27.6, 27.6, -0.5, 6.2, BASE)
    flight(st, R, -27.2, 27.2, -0.5, 0.0, BASE, -1, 7, 0.36, tread=tr)
    for i in range(6):
        col(-19.65 + 7.86 * i, 1.9, BASE, TOP, 1.12)
    recess((-27.6, 6.2), (27.6, 6.2), BASE, TOP, 7, door=3.9)
    # ---- its south side over the deck, and the north side
    for sx in (-1, 1):
        x, xi = sx * HX, sx * (HX - 5.2)
        z0 = DECK if sx < 0 else BASE
        y1 = 38.4 if sx < 0 else 33.0
        st.box((5.6, y1 - 13, z0 + DEEP), (sx * (HX - 2.5), (13 + y1) / 2, (z0 - DEEP) / 2), (0, 0, 0), -0.12)
        q = ((xi, y1), (xi, 13)) if sx < 0 else ((xi, 13), (xi, y1))
        recess(*q, z0, TOP, 4 if sx < 0 else 3, gilt=True, door=0.0 if sx < 0 else 3.4)
        for i in range(4 if sx < 0 else 3):
            col(sx * (HX - 1.6), 16.4 + 6.2 * i, z0, TOP, 1.0)
        stand(min(x, xi) - 0.1, max(x, xi) + 0.1, 13.0, y1, z0)  # (over the deck's edge: no seam to fall through)
    for k, w in enumerate((0.0, 0.25)):  # the parapet of the terrace, down to the stair
        st.box((0.35 + w, 8.6 + w, 1.0 if k == 0 else 0.16), (-HX - 0.1, 17.3, DECK + (0.5 if k == 0 else 1.05)), (0, 0, 0), -0.05)
    collider(-HX - 0.1, 17.3, 0.2, 4.3, DECK + 1.1)
    # ---- behind: the auditorium, the stage and its tower, the workshops
    side = ((HX, 33.0), (35.1, 75.8))
    stone(*side, -0.5, 5.0)
    slits(*side, 5.0, 13.0, ((6.0, 8.2), (9.6, 11.8)))
    stone(*side, 13.0, TOP, solid=False)
    back = [(35.1, 75.8), (29.2, 75.6), (28.8, 100.6), (30.4, 100.7), (30.0, 123.7), (0.5, 123.1), (0.6, 116.2), (-10.8, 116.0), (-10.9, 121.5), (-44.5, 120.8), (-43.9, 93.7), (-43.6, 72.9)]
    for a, b in zip(back, back[1:]):
        if math.hypot(a[0] - b[0], a[1] - b[1]) > 12:
            stone(a, b, -0.5, 4.6)
            slits(a, b, 4.6, 16.0, ((5.8, 7.9), (9.4, 11.5), (12.9, 14.6)))
        else:
            stone(a, b, -0.5, 16.0)
    slab(back + [(-36.4, 60), (HX - 0.4, 60)], 15.6, 15.9, 'sj_roof')
    for a, b in zip(back, back[1:]):
        L, r, at = frame(a, b)
        cc.box((L, 0.7, 1.1), at(L / 2, -0.25, 16.4), r, -0.05)
    for x0, x1, y0, y1, z0, z1 in ((-30, 33, 62.6, 74, 15.8, 25.0), (-19, 23, 74, 94, 15.8, 45.0), (-32, -19, 76, 96, 15.8, 24.0)):
        P = rect(x0, y0, x1, y1)
        for a, b in zip(P, P[1:] + P[:1]):
            stone(a, b, z0, z1, solid=False, w=3.6, h=2.2)
        slab(P, z1 - 0.6, z1 - 0.5, 'sj_roof')
    great_eaves(-HX, HX, 0.0, 62.0, TOP, 1.0, rb, 'sj_soffit')
    # ---- the wing that joins the halls, on the deck
    WX0, WX1, WY = -70.8, -36.2, 38.4
    slits((WX0, WY), (WX1, WY), 7.4, 15.2, ((8.9, 11.0), (12.2, 14.2)))
    slab(rect(WX0, WY + 0.35, WX1, 73), 7.0, 7.4, 'sj_soffit')
    slab(rect(WX0, WY + 0.35, WX1, 73), 14.9, 15.2, 'sj_roof')
    gl.box((WX1 - WX0, 0.1, 1.6), ((WX0 + WX1) / 2, 46.0, 6.3))
    for i in range(12):
        dk.box((0.14, 0.24, 1.6), (WX0 + 1.4 + i * 2.9, 45.95, 6.3))
    collider((WX0 + WX1) / 2, 46.6, (WX1 - WX0) / 2, 0.6, 15.0)
    st.box((-WX0 - 36.0, 25.6, DECK + DEEP), ((WX0 - 36.0) / 2, 33.6, (DECK - DEEP) / 2), (0, 0, 0), -0.18)
    stand(WX0, -36.5, 20.8, 46.0, DECK)
    flight(st, R, -63.6, -37.4, 20.8, 0.0, DECK, -1, 34, 0.36, tread=tr)
    # the broad cheek beside the stair, by the smaller hall
    stone((-70.4, 9.8), (-64.1, 9.8), -0.5, 7.0)
    stone((-64.1, 9.8), (-64.1, 21.0), -0.5, 7.0)
    slab(rect(-70.4, 10.2, -64.5, 29), 6.6, 6.8, 'sj_roof')
    stone((-64.1, 21.0), (-64.1, 29.0), DECK, 7.0)
    stone((-64.1, 29.0), (-70.4, 29.0), DECK, 7.0)
    # ---- the smaller hall
    X0, X1, SLAB = -100.5, -70.6, 5.0
    top = TOP - 1.4
    for i in range(4):
        x = X0 + 2.2 + (X1 - X0 - 4.4) * i / 3
        col(x, 1.8, SLAB + 1.4, top, 0.95)
        vs = [(x + sx * w, 0.4 + sy * w, z) for z, w in ((-0.5, 0.95), (SLAB, 0.65)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        poly_mesh(vs, [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], 'sj_conc')
        collider(x, 0.4, 0.9, 0.9, SLAB)
    box((X1 - X0 + 1.6, 33.0, 1.4), ((X0 + X1) / 2, 14.6, SLAB + 0.7), 'sj_conc', 0.04)
    for i in range(16):  # the seams of the cast band
        dk.box((0.03, 0.02, 1.3), (X0 + 1.0 + i * 1.95, -1.91, SLAB + 0.7))
    recess((X0, 5.0), (X1, 5.0), 0.1, SLAB, 6, door=4.4)
    st.box((X1 - X0, 8.0, DEEP + 0.1), ((X0 + X1) / 2, 2.0, (0.1 - DEEP) / 2), (0, 0, 0), -0.2)
    recess((X0 + 4.4, 5.2), (X1 - 4.4, 5.2), SLAB + 1.4, top, 3)
    for sx, x in ((-1, X0), (1, X1)):
        q = ((x, 34.0), (x, 5.2)) if sx < 0 else ((x, 5.2), (x, 34.0))
        stone(*q, 0.0, SLAB)
        w = ((x + 4.4, 34.0), (x + 4.4, 5.2)) if sx < 0 else ((x - 4.4, 5.2), (x - 4.4, 34.0))
        recess(*w, SLAB + 1.4, top, 4)
        for i in range(1, 5):
            col(x - sx * 1.7, 1.8 + 7.4 * i, SLAB + 1.4, top, 0.95)
    great_eaves(X0, X1, 0.0, 36.0, top, 0.82, rb, 'sj_soffit')
    rear = [(-70.8, 72.6), (-100.9, 72.2), (-100.5, 34.0)]
    for a, b in zip(rear, rear[1:]):
        stone(a, b, -0.5, 4.6)
        slits(a, b, 4.6, 16.0, ((5.8, 7.9), (9.4, 11.5), (12.9, 14.6)))
    stone((-43.6, 72.9), (-70.8, 72.6), -0.5, 15.2)
    P = rect(-97, 37.5, -72, 62)
    slab([(-100.9, 72.2), (-100.5, 35), (-70.8, 35), (-70.8, 72.6)], 15.7, 16.0, 'sj_roof')
    for a, b in zip(P, P[1:] + P[:1]):
        stone(a, b, 15.8, 31.0, solid=False, w=3.6, h=2.2)
    slab(P, 30.4, 30.5, 'sj_roof')
    for b in (st, tr, cc, dk, gl, sc, rb, br):
        b.done()
    F = {'sj_stone': 0.5, 'sj_tread': 0.5, 'sj_conc': 0.5, 'sj_soffit': 0.35, 'sj_brick': 0.5, 'sj_glass': 0.6, 'asm_screen': 0.5, 'sj_roof': 0.65}
    export('sejong', split=9.0, level=-0.05, floor=lambda f, m: F.get(m), keep=tuple(F))


def ccw(pts):
    return pts if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) > 0 else pts[::-1]


def on_wall(a, b):
    """Along a wall seen from outside with b to the right of a: its length, its turn, and a point
    s along it, o out of it, z up."""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    tx, ty = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    return L, (0, 0, math.atan2(ty, tx)), lambda s, o, z: (a[0] + tx * s + ty * o, a[1] + ty * s - tx * o, z)


def kyobo():
    """생명보험빌딩: the long slab at the square's corner (1980, renewed 2008): 21 even bands of tan
    tile and glass under one plain band, a fine grid of mullions over both, the ends all of glass
    between two dark slots, and a loggia of brown frames cut out of the front for its first five
    storeys. The outline is OpenStreetMap's way 141957172 with its height of 87.1 m; the plant on
    the roof reaches the register's 97.2 m. The front is the west side (-y)."""
    reset()
    H, BAND, N, DEEP = 87.1, 3.1, 21, 2.0
    fl = (H - BAND) / N
    tile, gl, dk, br = Bat('ky_tile', 0, True), Bat('ky_glass', 0, True), Bat('paint_dark'), Bat('ky_brown', 0.02)

    def quad_(b, at, s0, s1, z0, z1, o, t=0.0):
        b.faces([at(s0, o, z0), at(s1, o, z0), at(s1, o, z1), at(s0, o, z1)], [(0, 1, 2, 3)], t)

    def banded(a, b, z0=0.0, solid=True, foot=True):
        """Tile and glass in turn, every storey: the glass 0.14 m back."""
        L, r, at = on_wall(a, b)
        k0 = round(z0 / fl)
        for k in range(k0, N):
            z = k * fl
            t1 = z + fl * 0.5
            quad_(tile, at, 0, L, z, t1, 0)
            tile.faces([at(0, 0, t1), at(L, 0, t1), at(L, -0.14, t1), at(0, -0.14, t1)], [(0, 1, 2, 3)])
            quad_(gl, at, 0, L, t1, z + fl, -0.14)
            tile.faces([at(0, -0.14, z + fl), at(L, -0.14, z + fl), at(L, 0, z + fl), at(0, 0, z + fl)], [(0, 1, 2, 3)], -0.3)
        quad_(tile, at, 0, L, H - BAND, H + 0.9, 0)
        if z0 == 0:
            quad_(tile, at, 0, L, -DEEP, 0, 0, -0.1)
        n = max(1, round(L / 1.54))
        for i in range(n + 1):
            dk.box((0.055, 0.1, H + 0.9 - z0), at(min(max(L * i / n, 0.03), L - 0.03), 0.02, (H + 0.9 + z0) / 2), r)
        if solid:
            c = at(L / 2, -0.5, 0)
            collider(c[0], c[1], L / 2, 0.5, H, r[2])

    def glazed(a, b):
        """An end: glass from the ground up, two dark slots with a landing at every storey."""
        L, r, at = on_wall(a, b)
        cuts = [0.0, 0.9, L * 0.3, L * 0.3 + 2.7, L * 0.62, L * 0.62 + 2.7, L - 0.9, L]
        for i, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
            if i in (0, 6):
                quad_(tile, at, s0, s1, -DEEP, H + 0.9, 0)
            elif i in (2, 4):
                quad_(br, at, s0, s1, -DEEP, H, -1.6, -0.2)
                for s in (s0, s1):
                    br.box((0.3, 1.8, H + 0.9), at(s, -0.75, H / 2 + 0.4), r, -0.1)
                for k in range(1, N + 1):
                    br.box((s1 - s0, 1.4, 0.35), at((s0 + s1) / 2, -0.8, k * fl), r)
            else:
                quad_(gl, at, s0, s1, 0, H + 0.4, -0.06)
                quad_(tile, at, s0, s1, -DEEP, 0, 0)
                m = max(1, round((s1 - s0) / 1.54))
                for j in range(m + 1):
                    dk.box((0.055, 0.1, H + 0.4), at(s0 + (s1 - s0) * j / m, 0, H / 2 + 0.2), r)
                for k in range(N + 1):
                    dk.box((s1 - s0, 0.09, 0.1), at((s0 + s1) / 2, 0, k * fl + 0.05), r)
        c = at(L / 2, -0.9, 0)
        collider(c[0], c[1], L / 2, 0.9, H, r[2])

    X0, X1, D, W0, W1, WD = -46.4, 46.2, 33.5, -24.2, 12.3, 54.2
    LX0, LX1, LH = -36.0, 5.0, 5 * fl  # the loggia
    # ---- the front: beside the loggia, and over it
    banded((X0, 0), (LX0, 0))
    banded((LX1, 0), (X1, 0))
    banded((LX0, 0), (LX1, 0), LH, solid=False)
    # the loggia: glass far back, three storeys of galleries, brown posts down to the pavement
    L = LX1 - LX0
    BK = 7.0
    quad_(gl, lambda s, o, z: (LX0 + s, BK - o, z), 0, L, 0, LH, 0)
    for s, e in ((LX0, 1), (LX1, -1)):
        q = [(s, 0, 0), (s, BK, 0), (s, BK, LH), (s, 0, LH)]
        br.faces(q, [(0, 1, 2, 3) if e > 0 else (3, 2, 1, 0)], -0.1)
    br.faces([(LX0, BK, LH), (LX1, BK, LH), (LX1, 0, LH), (LX0, 0, LH)], [(0, 1, 2, 3)], -0.2)
    slab(rect(LX0, 0.0, LX1, BK), -DEEP, 0.02, 'granite_tile')
    n = 5
    for i in range(n + 1):
        x = min(max(LX0 + L * i / n, LX0 + 0.6), LX1 - 0.6)
        br.box((1.1, 1.1, LH + DEEP), (x, 0.62, (LH - DEEP) / 2))
        collider(x, 0.62, 0.55, 0.55, LH)
        for k in range(2, 5):
            br.beam((x, 1.1, k * fl - 0.3), (x, BK, k * fl - 0.3), 0.6, 0.7)
    for k in range(2, 5):
        br.box((L, 5.6, 0.3), ((LX0 + LX1) / 2, 4.2, k * fl))
        br.box((L, 0.3, 1.0), ((LX0 + LX1) / 2, 1.3, k * fl + 0.4))
        br.box((L, 0.5, 0.75), ((LX0 + LX1) / 2, 0.45, k * fl - 0.3))
    for i in range(27):
        dk.box((0.08, 0.14, 2 * fl), (LX0 + L * (i + 0.5) / 27, BK - 0.05, fl))
    collider((LX0 + LX1) / 2, BK + 0.6, L / 2, 0.6, LH)
    for x in (LX0 - 0.4, LX1 + 0.4):
        collider(x, BK / 2 + 0.6, 0.4, BK / 2, LH)
    # the board on it
    bx, bz, bw, bh = LX0 + L * 0.5, 3.35 * fl, 15.6, 7.0
    box((bw + 0.4, 0.3, bh + 0.4), (bx, -0.18, bz), 'paint_white', 0.02)
    K_ = [(bx - bw / 2, -0.35, bz - bh / 2), (bx + bw / 2, -0.35, bz - bh / 2), (bx + bw / 2, -0.35, bz + bh / 2), (bx - bw / 2, -0.35, bz + bh / 2)]
    poly_mesh(K_ + [(bx, -0.2, bz)], [(0, 1, 2, 3)], 'ky_board', uvs=[(0, 0), (1, 0), (1, 1), (0, 1), (0.5, 0.5)])
    # ---- the ends, the back, the wing behind
    glazed((X1, 0), (X1, D))
    glazed((X0, D), (X0, 0))
    banded((X1, D), (W1, D))
    banded((W0, D), (X0, D))
    banded((W1, D), (W1, WD))
    glazed((W1, WD), (W0, WD))
    banded((W0, WD), (W0, D))
    slab(rect(X0 + 0.1, 0.1, X1 - 0.1, D - 0.1), H, H + 0.2, 'asm_roof')
    slab(rect(W0 + 0.1, D - 0.4, W1 - 0.1, WD - 0.1), H, H + 0.2, 'asm_roof')
    for x0, y0, x1, y1, h in ((-30, 9, 28, 25, 10.1), (-18, 32, 8, 49, 6.0)):
        P = rect(x0, y0, x1, y1)
        for a, b in zip(P, P[1:] + P[:1]):
            L_, r, at = on_wall(a, b)
            quad_(tile, at, 0, L_, H, H + h, 0, -0.05)
            for k in range(int(h / 0.6)):
                dk.box((L_ - 3.0, 0.08, 0.12), at(L_ / 2, 0.02, H + 0.8 + k * 0.6), r)
        slab(P, H + h - 0.3, H + h, 'asm_roof')
    for b in (tile, gl, dk, br):
        b.done()
    F = {'ky_tile': 0.65, 'ky_glass': 0.75, 'ky_brown': 0.5, 'ky_board': 0.8, 'asm_roof': 0.65}
    export('kyobo', split=16.0, level=-0.05, floor=lambda f, m: F.get(m), keep=tuple(F))


def jongno():
    """종각타워 (Rafael Vinoly, 1999): a lens of green glass to 50 m with a canopy of white steel
    round its brow, a flat slab of offices over it to 90 m, and 30 m of open air above that the
    top storey, a ring of trusses 64 m long lifted there by jacks in 1998, on three cores alone.
    Two cores are lattices of white tube, the third is wrapped in louvres. Outlines and heights are
    OpenStreetMap's (ways 142096703, 1203368744, 1203368746, 1203371172, 1206228046), the depth of
    the top the press reports'. The model stands unturned: +x is east, -y south."""
    reset()
    X, Z = 5128.0, -1486.0
    loc = lambda pts: [(x - X, Z - z) for x, z in pts]
    LOW, SLAB, T0, T1, DEEP = 50.0, 90.0, 120.0, 130.0, 2.0
    gl, st, dk, fin = Bat('jt_glass', 0, True), Bat('jt_steel'), Bat('paint_dark'), Bat('jt_steel', 0.02)
    body = ccw(loc([(5104.3, -1503.8), (5111.8, -1510.1), (5115.3, -1513.5), (5126.0, -1512.9), (5139.3, -1507.0), (5146.3, -1499.7), (5152.2, -1488.6), (5155.2, -1475.8), (5154.2, -1469.4), (5152.5, -1465.4), (5147.6, -1460.3), (5142.7, -1456.7), (5132.4, -1460.7), (5127.1, -1463.5), (5120.7, -1467.9), (5115.8, -1472.4), (5111.0, -1477.7), (5106.6, -1484.1), (5103.3, -1491.0), (5101.6, -1496.5), (5100.7, -1503.2)]))
    top = ccw(loc([(5104.4, -1505.6), (5106.3, -1496.0), (5113.5, -1481.0), (5126.4, -1468.1), (5133.8, -1463.2), (5146.7, -1458.7), (5154.8, -1465.9), (5156.7, -1476.9), (5154.8, -1487.1), (5150.1, -1498.2), (5143.0, -1506.7), (5129.9, -1513.3), (5121.6, -1514.8), (5109.6, -1514.9)]))
    office = ccw(loc([(5107.5, -1501.0), (5140.2, -1463.2), (5153.7, -1471.7), (5116.7, -1511.9)]))
    cores = [loc([(5150.3, -1462.8)])[0], loc([(5108.0, -1509.7)])[0], loc([(5143.6, -1501.6)])[0]]

    def smooth(P, step):
        """The outline again in even steps, its corners eased."""
        d = [0.0]
        for a, b in zip(P, P[1:] + P[:1]):
            d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        n = max(3, round(d[-1] / step))
        out = []
        for i in range(n):
            s, k = d[-1] * i / n, 0
            while d[k + 1] < s:
                k += 1
            a, b = P[k], P[(k + 1) % len(P)]
            t = (s - d[k]) / (d[k + 1] - d[k])
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return [tuple((out[i - 1][k] + 2 * out[i][k] + out[(i + 1) % n][k]) / 4 for k in (0, 1)) for i in range(n)]

    def off(P, o):
        n, r = len(P), []
        for i in range(n):
            a, b = P[i - 1], P[(i + 1) % n]
            L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            r.append((P[i][0] + (b[1] - a[1]) / L * o, P[i][1] - (b[0] - a[0]) / L * o))
        return r

    def sheet(b, P, z0, Q, z1, t=0.0):
        n = len(P)
        b.faces([(x, y, z0) for x, y in P] + [(x, y, z1) for x, y in Q], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], t)

    def shelf(P, z, out, h=0.28, back=0.2):
        """A white line of steel round the glass at a floor."""
        A, B = off(P, -back), off(P, out)
        sheet(ring, B, z - h / 2, B, z + h / 2)
        sheet(ring, B, z + h / 2, A, z + h / 2)
        sheet(ring, A, z - h / 2, B, z - h / 2)

    ring = Bat('jt_steel', 0, True)
    B = smooth(body, 3.0)
    # ---- the lens
    sheet(gl, B, 0.0, B, LOW)
    sheet(ring, off(B, 0.05), -DEEP, off(B, 0.05), 0.5, -0.2)
    fl = 4.15
    zs = [9.0 + (LOW - 9.0) * k / 10 for k in range(11)]
    for z in zs:
        shelf(B, z, 0.55)
    for a, b in zip(zs, zs[1:]):  # two fine louvres in every storey
        shelf(B, a + (b - a) * 0.36, 0.26, 0.2)
        shelf(B, a + (b - a) * 0.68, 0.26, 0.2)
    shelf(B, 4.6, 0.12, 0.12)
    for p in off(B, 0.03):
        dk.box((0.09, 0.09, LOW), (p[0], p[1], LOW / 2))
    for i, p in enumerate(off(B, -1.7)):  # the round columns inside the tall ground floor
        if i % 3 == 0:
            cyl(0.55, 9.0, (p[0], p[1], 4.5), 'jt_steel', 14)
    slab(off(B, -0.1), LOW - 0.1, LOW + 0.1, 'asm_roof')
    # the brow over the street side: a tilted ring of tube on struts
    hub = lambda P, f: [i for i, p in enumerate(P) if f(p)]
    inn, mid, far = off(B, 0.3), off(B, 2.4), off(B, 4.4)
    street = hub(B, lambda p: p[0] * 0.68 + p[1] * 0.73 < 4)
    n = len(B)
    for i in street:
        j = (i + 1) % n
        st.rod((*far[i], LOW + 4.2), (*far[j], LOW + 4.2), 0.42, 8) if j in street else None
        st.rod((*mid[i], LOW + 1.6), (*mid[j], LOW + 1.6), 0.26, 6) if j in street else None
        st.rod((*inn[i], LOW + 0.2), (*far[i], LOW + 4.2), 0.24, 6)
        if j in street:
            st.rod((*mid[i], LOW + 1.6), (*far[j], LOW + 4.2), 0.16, 6)
            q = [(*off(B, 0.3)[i], LOW + 3.4), (*off(B, 0.3)[j], LOW + 3.4), (*far[j], LOW + 4.5), (*far[i], LOW + 4.5)]
            ring.faces([(x, y, z + 0.06) for x, y, z in q] + q, [(3, 2, 1, 0), (4, 5, 6, 7)])
    # ---- the slab of offices
    P = office
    for a, b in zip(P, P[1:] + P[:1]):
        L, r, at = on_wall(a, b)
        gl.faces([at(0, 0, LOW), at(L, 0, LOW), at(L, 0, SLAB), at(0, 0, SLAB)], [(0, 1, 2, 3)])
        m = round(L / 1.5)
        for i in range(m + 1):
            fin.box((0.12, 0.12, SLAB - LOW), at(L * i / m, 0.03, (SLAB + LOW) / 2), r)
        for k in range(1, 11):
            fin.box((L, 0.16, 0.34), at(L / 2, 0.04, LOW + (SLAB - LOW) * k / 10), r)
    slab(P, SLAB - 0.3, SLAB + 0.05, 'asm_roof')
    # ---- the cores: two lattices of tube
    for cx, cy in cores[:2]:
        R, N, M = 4.9, 6, 20
        cyl(2.5, 131.0, (cx, cy, 65.5), 'jt_glass', 14)
        pt = lambda i, z: (cx + R * math.cos(2 * PI * (i + 0.5) / N), cy + R * math.sin(2 * PI * (i + 0.5) / N), z)
        for i in range(N):
            st.rod(pt(i, -1.0), pt(i, 133.0), 0.42, 8)
            for k in range(M + 1):
                z = 1.0 + 131.6 * k / M
                st.rod(pt(i, z), pt(i + 1, z), 0.24, 6)
                if k < M:
                    z1 = 1.0 + 131.6 * (k + 1) / M
                    st.rod(pt(i, z), pt(i + 1, z1), 0.2, 6)
                    st.rod(pt(i + 1, z), pt(i, z1), 0.2, 6)
        collider(cx, cy, 4.6, 4.6, 133)
    # the third: a shaft in louvres
    cx, cy = cores[2]
    cyl(4.0, 131.0, (cx, cy, 65.5), 'jt_glass', 18)
    C = [(cx + 4.4 * math.cos(2 * PI * i / 18), cy + 4.4 * math.sin(2 * PI * i / 18)) for i in range(18)]
    for k in range(78):
        z = 3.0 + k * 1.5
        A, F_ = off(C, -0.35), off(C, 0.45)
        sheet(ring, A, z + 0.62, F_, z, -0.02)  # (tilted blades, seen from below and above)
        sheet(ring, F_, z, A, z + 0.5, -0.06)
    collider(cx, cy, 4.2, 4.2, 133)
    # ---- the top
    T = smooth(top, 3.6)
    n = len(T)
    if n % 2:
        T, n = smooth(top, 3.6 * n / (n + 1)), n + 1
    ctr = (sum(p[0] for p in T) / n, sum(p[1] for p in T) / n)
    hole = [(ctr[0] + (p[0] - ctr[0]) * 0.36, ctr[1] + (p[1] - ctr[1]) * 0.36) for p in T]
    under = Bat('jt_under', 0, True)
    sheet(under, hole, T0 - 1.6, T, T0 + 0.4)  # the shallow bowl of its underside
    sheet(gl, hole[::-1], T0 - 1.6, hole[::-1], T1 - 0.6)
    I = off(T, -3.2)
    sheet(gl, I, T0, I, T1 - 1.0)
    roof = Bat('jt_roof', 0, True)
    sheet(roof, T, T1, hole, T1 + 0.8)
    for i in range(n):
        j = (i + 1) % n
        for z, r in ((T0 + 0.4, 0.42), (T1, 0.5)):
            st.rod((*T[i], z), (*T[j], z), r, 8)
        st.rod((*T[i], T0 + 0.4), (*T[i], T1), 0.22, 6)
        a, b = (T0 + 0.4, T1) if i % 2 else (T1, T0 + 0.4)
        st.rod((*T[i], a), (*T[j], b), 0.26, 6)
        st.rod((*hole[i], T0 - 1.6), (*hole[j], T0 - 1.6), 0.3, 6)
        if i % 2 == 0:  # ribs under the bowl
            st.rod((*T[i], T0 + 0.35), (*hole[i], T0 - 1.7), 0.2, 6)
            m0 = tuple((T[(i + 1) % n][k] + hole[(i + 1) % n][k]) / 2 for k in (0, 1))
            st.rod((*T[i], T0 + 0.35), (*m0, T0 - 0.65), 0.14, 6)
            st.rod((*m0, T0 - 0.65), (*T[(i + 2) % n], T0 + 0.35), 0.14, 6)
    # ---- the door towards the crossing: a deep box of metal
    a, b = loc([(5108.5, -1481.3)])[0], loc([(5113.4, -1475.0)])[0]
    L, r, at = on_wall(a, b)
    st.box((L + 1.6, 4.0, 0.7), at(L / 2, 1.2, 5.0), r)
    for s in (-0.3, L + 0.3):
        st.box((0.7, 3.2, 4.8), at(s, 0.9, 2.4), r)
    dk.box((L - 0.6, 0.3, 4.4), at(L / 2, 0.2, 2.2), r)
    for i in range(5):
        st.box((0.1, 0.2, 4.2), at(0.5 + (L - 1.0) * i / 4, 0.45, 2.1), r)
    for b_ in (gl, st, dk, fin, ring, under, roof):
        b_.done()
    collide_poly(body, 50, 1.2)
    F = {'jt_glass': 0.75, 'jt_steel': 0.6, 'jt_under': 0.5, 'jt_roof': 0.7, 'asm_roof': 0.65}
    export('jongno', split=16.0, level=-0.05, floor=lambda f, m: F.get(m), keep=tuple(F))


BUILD = {'sungnyemun': sungnyemun, 'daehanmun': daehanmun, 'cityhall_old': cityhall_old, 'cityhall_new': cityhall_new, 'station_old': station_old, 'bok': bok, 'cathedral': cathedral, 'gwanghwamun': gwanghwamun, 'geunjeongjeon': geunjeongjeon, 'geunjeongmun': geunjeongmun, 'geonchunmun': geonchunmun, 'dongsipjagak': dongsipjagak, 'assembly': assembly, 'sotonggwan': sotonggwan, 'nalibrary': nalibrary, 'assemblymembers': assemblymembers, 'assemblymuseum': assemblymuseum, 'sejong': sejong, 'kyobo': kyobo, 'jongno': jongno}

if __name__ == '__main__':
    for name, f in BUILD.items():
        if not ONLY or name in ONLY:
            f()
