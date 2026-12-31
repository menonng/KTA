# Alley props, step 1: takes the chosen parts of a downloaded GLB, puts them in the game's frame
# (y up, metres, front to +z, standing on y = 0; wall-hung things have their back at z = 0) and
# writes one mesh with one set of maps per prop for pack.mjs.
#
#   python3 bake.py <folder of uid8.glb> <work folder> [prop ...]
#
# `keep` props keep their own unwrap (one material, uv inside 0..1); the others get a new unwrap
# and are baked with Cycles. Needs bpy (pip) and numpy.
import json, math, os, re, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

SRC, OUT = sys.argv[1], sys.argv[2]
ONLY = set(sys.argv[3:])
CFG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'alley.json')))


def image_pixels(im, size):
    c = im.copy()
    c.scale(size, size)
    a = np.empty(size * size * 4, np.float32)
    c.pixels.foreach_get(a)
    bpy.data.images.remove(c)
    return a.reshape(size, size, 4)[::-1]  # top row first


def follow(sock):
    """The image and channel feeding a socket (None when it is a plain value)."""
    ch = None
    while sock.is_linked:
        l = sock.links[0]
        n = l.from_node
        if n.type == 'TEX_IMAGE':
            return n.image, (3 if l.from_socket.name == 'Alpha' else ch)
        if n.type in ('SEPARATE_COLOR', 'SEPRGB'):
            ch = {'Red': 0, 'Green': 1, 'Blue': 2}[l.from_socket.name]
            sock = n.inputs[0]
        elif n.type == 'NORMAL_MAP':
            sock = n.inputs['Color']
        elif n.type == 'MIX':
            s = [i for i in n.inputs if i.is_linked]
            if not s:
                return None
            sock = s[0]
        else:
            s = [i for i in n.inputs if i.is_linked]
            if not s:
                return None
            sock = s[0]
    return None


def bsdf(m):
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None


def lin2s(a):
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - 0.055)


def keep_maps(m, size):
    b = bsdf(m)
    f = follow(b.inputs['Base Color'])
    alb = np.ones((size, size, 4), np.float32)
    if f:
        alb[..., :3] = image_pixels(f[0], size)[..., :3]
    else:
        alb[..., :3] = lin2s(np.array(b.inputs['Base Color'].default_value[:3]))
    fa = follow(b.inputs['Alpha'])
    if fa:
        alb[..., 3] = image_pixels(fa[0], size)[..., fa[1] if fa[1] is not None else 3]
    orm = np.ones((size, size, 4), np.float32)
    for name, c in (('Roughness', 1), ('Metallic', 2)):
        g = follow(b.inputs[name])
        orm[..., c] = image_pixels(g[0], size)[..., g[1] if g[1] is not None else c] if g else b.inputs[name].default_value
    nrm = np.zeros((size, size, 4), np.float32) + np.array([0.5, 0.5, 1, 1], np.float32)
    g = follow(b.inputs['Normal'])
    if g:
        nrm = image_pixels(g[0], size)
    return alb, nrm, orm


def save(a, path):
    h, w = a.shape[:2]
    im = bpy.data.images.new('o', w, h, alpha=True)
    im.colorspace_settings.name = 'Non-Color'
    im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(np.clip(a[::-1], 0, 1).astype(np.float32).ravel())
    im.filepath_raw = path
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)


def bake_maps(ob, size, ao_only_mat):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.render.bake.margin = 6
    res = {}
    mats = [s.material for s in ob.material_slots]
    # emission passes: base colour, roughness and metal go out through an emission shader
    def run(kind, samples):
        im = bpy.data.images.new(kind, size, size, float_buffer=True)
        im.colorspace_settings.name = 'Non-Color'
        undo = []
        for m in set(mats):
            nt = m.node_tree
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = im
            nt.nodes.active = t
            undo.append((nt, [t], None))
            if kind in ('color', 'alpha', 'rough', 'metal'):
                b = bsdf(m)
                e = nt.nodes.new('ShaderNodeEmission')
                out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
                s = b.inputs[{'color': 'Base Color', 'alpha': 'Alpha', 'rough': 'Roughness', 'metal': 'Metallic'}[kind]]
                if s.is_linked:
                    nt.links.new(s.links[0].from_socket, e.inputs['Color'])
                else:
                    v = s.default_value
                    e.inputs['Color'].default_value = tuple(v) if kind == 'color' else (v, v, v, 1)
                old = out.inputs['Surface'].links[0].from_socket
                nt.links.new(e.outputs[0], out.inputs['Surface'])
                undo[-1] = (nt, [t, e], (old, out.inputs['Surface']))
        sc.cycles.samples = samples
        bpy.ops.object.bake(type={'normal': 'NORMAL', 'ao': 'AO'}.get(kind, 'EMIT'))
        for nt, ns, old in undo:
            if old:
                nt.links.new(*old)
            for n in ns:
                nt.nodes.remove(n)
        a = np.empty(size * size * 4, np.float32)
        im.pixels.foreach_get(a)
        bpy.data.images.remove(im)
        return a.reshape(size, size, 4)[::-1].copy()
    c = run('color', 1)
    alb = np.ones((size, size, 4), np.float32)
    alb[..., :3] = lin2s(c[..., :3])
    if any(bsdf(m).inputs['Alpha'].is_linked for m in mats):
        alb[..., 3] = run('alpha', 1)[..., 0]
    orm = np.ones((size, size, 4), np.float32)
    orm[..., 0] = run('ao', 24)[..., 0]
    orm[..., 1] = run('rough', 1)[..., 0]
    orm[..., 2] = run('metal', 1)[..., 0]
    return alb, run('normal', 1), orm


for name, p in CFG['props'].items():
    if ONLY and name not in ONLY:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, p['uid'] + '.glb'))
    want = re.compile(p.get('objects', '.'))
    drop = re.compile(p['not']) if 'not' in p else None
    obs = []
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        if want.search(o.name) and not (drop and drop.search(o.name)):
            obs.append(o)
    if 'box' in p:  # the parts whose middle lies in this box of the source
        lo, hi = p['box']
        def mid(o):
            b = [o.matrix_world @ Vector(c) for c in o.bound_box]
            return sum(b, Vector()) / 8
        obs = [o for o in obs if all(lo[k] <= mid(o)[k] <= hi[k] for k in range(3))]
    for o in obs:
        mw = o.matrix_world.copy()
        o.parent = None
        if o.data.users > 1:
            o.data = o.data.copy()
        o.data.transform(mw)
        if mw.determinant() < 0:
            o.data.flip_normals()
        o.matrix_world = Matrix()
    for o in list(bpy.context.scene.objects):
        if o not in obs:
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
        if o.data.uv_layers:
            o.data.uv_layers[0].name = 'UV'
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    me = ob.data
    # turn: Euler degrees in the source's Blender frame (front is then -Y, up +Z)
    r = p.get('turn', [0, 0, 0])
    me.transform(Matrix.Rotation(math.radians(r[2]), 4, 'Z') @ Matrix.Rotation(math.radians(r[1]), 4, 'Y') @ Matrix.Rotation(math.radians(r[0]), 4, 'X'))
    v = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)
    lo, hi = v.min(0), v.max(0)
    ax, want_len = p['size']  # ['x'|'y'|'z' in the game's frame, metres]
    k = want_len / (hi - lo)[{'x': 0, 'y': 2, 'z': 1}[ax]]
    c = (lo + hi) / 2
    back = hi[1] if p.get('wall') else c[1]
    me.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-c[0], -back, -(c[2] if p.get('wall') else lo[2]))))
    if 'decimate' in p:
        me.calc_loop_triangles()
        d = ob.modifiers.new('d', 'DECIMATE')
        d.ratio = min(1, p['decimate'] / len(me.loop_triangles))
        bpy.ops.object.modifier_apply(modifier='d')
        me = ob.data
    size = p['tile']
    if p.get('bake'):
        if not me.uv_layers:
            me.uv_layers.new(name='UV')
        n = me.uv_layers.new(name='BAKE')
        me.uv_layers.active = n
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
        bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.pack_islands(margin=0.002, rotate=True)
        bpy.ops.object.mode_set(mode='OBJECT')
        me.uv_layers['UV'].active_render = True
        maps = bake_maps(ob, size, False)
        uvl = me.uv_layers['BAKE']
    else:
        maps = keep_maps(ob.material_slots[0].material, size)
        uvl = me.uv_layers[0]
    me.calc_loop_triangles()
    nt = len(me.loop_triangles)
    li = np.empty(nt * 3, np.int32)
    me.loop_triangles.foreach_get('loops', li)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    nn = np.empty(len(me.loops) * 3, np.float32)
    me.corner_normals.foreach_get('vector', nn)
    nn = nn.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, np.float32)
    uvl.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    P, N, U = co[vi[li]], nn[li], uv[li].copy()
    U[:, 1] = 1 - U[:, 1]
    game = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    raw = np.concatenate([game(P), game(N), U], 1).astype('<f4')
    raw.tofile(os.path.join(OUT, name + '.bin'))
    for t, a in zip(('a', 'n', 'o'), maps):
        save(a, os.path.join(OUT, f'{name}_{t}.png'))
    q = game(P)
    print('##', name, 'tris', nt, 'min', q.min(0).round(2), 'max', q.max(0).round(2), 'uv', U.min(0).round(2), U.max(0).round(2), 'mats', len(ob.material_slots), flush=True)
