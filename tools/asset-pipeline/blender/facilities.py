# Public-facility and campus models, built in Blender (bpy) and written as GLB:
#   gate       the university's main gate: a brick wall with a round arch (홍예), granite trim
#   fence      3 m of perimeter fence: brick base, granite coping, steel pickets, one pier
#   schoolgate granite posts, a sliding steel gate, a guard booth
#   podium     the roofed platform at the edge of a school yard (구령대) with flag poles
#   goal       a school-yard football goal
#   police     station front: canopy, sign band, glass doors, beacon, stone cladding
#   fire       fire-station front: three sectional doors in a concrete frame, "119" parapet
#   hospital   emergency entrance: canopy on columns, glass doors, cross pylon
#   sculpture  campus plaza piece: a weathering-steel ribbon on a granite plinth
#
# Geometry only (metre-scale box-projected UVs, chamfered edges, sharp/smooth edges) plus
# ambient occlusion baked into vertex colours with Cycles. Materials are exported by name;
# the game binds the shared CC0 photo textures (web/public/textures/bm) to them, so the GLBs
# stay small. Empties named "sign:<id>" mark where the game hangs its name boards
# (scale x, z = board width, height in metres).
#
# Run: <bpy python> tools/asset-pipeline/blender/facilities.py <font.otf> <out_dir>
import sys, math
import bpy, bmesh
from mathutils import Vector, Matrix

FONT, OUT = sys.argv[-2], sys.argv[-1]
# File name prefix of the exported GLBs (landmarks.py sets its own).
PREFIX = 'fac_'

# Metres covered by one repeat of each material's texture.
TILE = {
    'brick_wall_001': 2.0, 'granite_tile': 1.6, 'painted_metal_shutter': 2.0, 'blue_metal_plate': 2.0,
    'brushed_concrete': 2.5, 'green_metal_rust': 2.0, 'paint_white': 2.0, 'paint_dark': 2.0, 'paint_red': 2.0,
    'paint_blue': 2.0,
    'stone_block_wall': 2.6, 'granite_wall': 2.4, 'slate': 2.0, 'plaster': 3.0, 'wood_red': 1.6, 'wood_green': 1.6,
    'wood_dark': 1.6, 'copper': 2.0, 'brick_dark': 2.0, 'dancheong': 1.0, 'curtain': 7.8, 'giwa': 2.0,
    'gwh_stone': 2.4, 'gwh_old': 2.4, 'gwh_sand': 3.0, 'gwh_floor': 2.4, 'wood_coral': 1.6,
}
MATS = {}


def mat(name):
    if name not in MATS:
        m = bpy.data.materials.new(name)
        MATS[name] = m
    return MATS[name]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


def finish_mesh(ob, m, chamfer=0.03, wound=False):
    """Apply transforms, chamfer the hard edges, box-project UVs in metres, set the material.
    `wound`: the faces already look the right way (open sheets, which a guess could turn)."""
    me = ob.data
    me.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    bm = bmesh.new()
    bm.from_mesh(me)
    if chamfer > 0:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(50)]
        if edges:
            bmesh.ops.bevel(bm, geom=edges, offset=chamfer, segments=1, affect='EDGES', profile=0.5)
    if wound:
        bm.normal_update()
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv = bm.loops.layers.uv.verify()
    t = TILE.get(m, 1.0)
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            l[uv].uv = ((c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y))
            l[uv].uv = (l[uv].uv[0] / t, l[uv].uv[1] / t)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(mat(m))
    return ob


def box(size, loc, m, chamfer=0.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.scale = size
    bpy.context.view_layer.update()
    return finish_mesh(ob, m, chamfer)


def cyl(r, h, loc, m, verts=20, rot=(0, 0, 0), chamfer=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=loc, rotation=rot)
    ob = bpy.context.active_object
    bpy.context.view_layer.update()
    return finish_mesh(ob, m, chamfer)


def text(body, size, depth, loc, m, rot=(math.radians(90), 0, 0), align='CENTER'):
    """Extruded lettering standing on the XZ plane, facing -Y."""
    bpy.ops.object.text_add(location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.data.body = body
    ob.data.font = bpy.data.fonts.load(FONT)
    ob.data.size = size
    ob.data.extrude = depth * 0.5
    ob.data.align_x = align
    ob.data.resolution_u = 3
    bpy.context.view_layer.update()
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    # Letters stand proud of the wall: move the back face onto it.
    ob.location.y -= depth * 0.5
    bpy.context.view_layer.update()
    return finish_mesh(ob, m, 0)


def cut(ob, cutter):
    md = ob.modifiers.new('cut', 'BOOLEAN')
    md.operation = 'DIFFERENCE'
    md.object = cutter
    md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(cutter)


def anchor(name, loc, w, h, rot=(0, 0, 0)):
    e = bpy.data.objects.new('sign:' + name, None)
    e.location = loc
    e.rotation_euler = rot
    e.scale = (w, 1, h)
    bpy.context.scene.collection.objects.link(e)
    return e


def glass_door(w, h, loc, leaves=2):
    """A framed glass entrance on the XZ plane at loc (centre of the sill)."""
    x, y, z = loc
    parts = [box((w + 0.16, 0.12, 0.1), (x, y, z + h + 0.05), 'paint_dark', 0.01)]
    for sx in (-1, 1):
        parts.append(box((0.08, 0.12, h), (x + sx * (w / 2 + 0.04), y, z + h / 2), 'paint_dark', 0.01))
    lw = w / leaves
    for i in range(leaves):
        cx = x - w / 2 + lw * (i + 0.5)
        parts.append(box((lw - 0.06, 0.03, h - 0.06), (cx, y, z + h / 2), 'glass', 0))
        parts.append(box((0.04, 0.07, h), (cx + lw / 2 - 0.02, y, z + h / 2), 'paint_dark', 0.005))
        parts.append(box((lw - 0.1, 0.07, 0.12), (cx, y, z + 0.06), 'paint_dark', 0.005))
        parts.append(box((0.03, 0.1, 0.5), (cx + (lw / 2 - 0.18) * (1 if i % 2 == 0 else -1), y - 0.06, z + 1.1), 'letters', 0.005))
    return parts


def export(name, extra=(), split=1.1, ground=120, samples=48, cull=0.0, level=-0.005, floor=None, keep=()):
    """Join the meshes, refine for vertex AO, bake it, export with the sign anchors. cull > 0
    drops the faces the bake found wholly covered (boxes butted against each other): nobody can
    see them, and on a large building they are a third of the mesh. level: the height of the
    ground the shade is baked on. floor(polygon, material name) -> the least shade a face may have
    (a flat wall whose corners touch a neighbour goes black in streaks), or None. keep: materials whose covered faces stay (a panel stands before
    their corners, not before their middles)."""
    sc = bpy.context.scene
    meshes = [o for o in sc.objects if o.type == 'MESH']
    for o in sc.objects:
        o.select_set(o.type == 'MESH')
    for o in meshes:  # one name for all: layers of two names are joined as two sets, half of each empty
        if o.data.uv_layers:
            o.data.uv_layers[0].name = 'UVMap'
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    ob = bpy.context.active_object
    ob.name = name
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    # Vertex AO needs vertices where the shading changes: split edges longer than 1.1 m.
    for _ in range(5):
        long = [e for e in bm.edges if e.calc_length() > split]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(32)
    bm.to_mesh(me)
    bm.free()
    # Bake AO to vertex colours (a ground plane under the model gives the contact shade).
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    me.color_attributes.active_color = col
    me.color_attributes.render_color_index = 0
    bpy.ops.mesh.primitive_plane_add(size=ground, location=(0, 0, level))
    ground_ob = bpy.context.active_object
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.render.bake.target = 'VERTEX_COLORS'
    for o in sc.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO')
    bpy.data.objects.remove(ground_ob)
    if cull > 0:
        bm = bmesh.new()
        bm.from_mesh(me)
        lay = bm.loops.layers.color.get('Col')
        # Not the glass: a pane runs behind a whole wall, so a triangle of it can have all three
        # corners behind piers and still show in the window between them.
        keep = {i for i, s in enumerate(me.materials) if s.name in ('glass', 'giwa', *keep)}  # roof: its vertices lie under the tile ribs
        shown = bm.faces.layers.int.get('shown')  # faces marked to stay whatever the bake says (the boards under an eave)
        dead = [f for f in bm.faces if f.material_index not in keep and not (shown and f[shown]) and all(max(l[lay][0], l[lay][1], l[lay][2]) <= cull for l in f.loops)]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
        bm.to_mesh(me)
        bm.free()
        me.validate()
        col = me.color_attributes['Col']
        print(f'{name}: {len(dead)} covered faces dropped')
    if floor:
        for poly in me.polygons:
            lo = floor(poly, me.materials[poly.material_index].name)
            if lo:
                for li in poly.loop_indices:
                    c = col.data[li].color
                    col.data[li].color = (max(lo, c[0]), max(lo, c[1]), max(lo, c[2]), 1)
    # Per-part tints (landmarks.Bat): multiplied into the baked shade, warmer as they darken.
    ta = me.attributes.get('tint')
    if ta is not None and ta.domain == 'FACE':
        for poly in me.polygons:
            t = ta.data[poly.index].value
            if t:
                for li in poly.loop_indices:
                    c = col.data[li].color
                    col.data[li].color = (min(1, c[0] * (1 + t * 0.62)), min(1, c[1] * (1 + t * 0.88)), min(1, c[2] * (1 + t * 1.3)), 1)
    # Glass and lamps are not darkened by their surroundings.
    names = [s.name for s in me.materials]
    for poly in me.polygons:
        if names[poly.material_index] == 'glass' or names[poly.material_index].startswith('emit'):
            for li in poly.loop_indices:
                col.data[li].color = (1, 1, 1, 1)
    for o in sc.objects:
        o.select_set(o == ob or o.name.startswith('sign:'))
    kw = dict(filepath=f'{OUT}/{PREFIX}{name}.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT', export_texcoords=True, export_normals=True)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    print(f'{name}: {len(me.polygons)} tris')


# ---------------------------------------------------------------- gate
def gate():
    reset()
    W, D, H = 30.0, 4.2, 18.5
    R = 6.5
    wall = box((W, D, H), (0, 0, H / 2), 'brick_wall_001', 0)
    c1 = box((R * 2, D + 2, R), (0, 0, R / 2), 'brick_wall_001', 0)
    cut(wall, c1)
    bpy.ops.mesh.primitive_cylinder_add(radius=R, depth=D + 2, vertices=48, location=(0, 0, R), rotation=(math.radians(90), 0, 0))
    cut(wall, bpy.context.active_object)
    finish_mesh(wall, 'brick_wall_001', 0.04)
    # Granite ring around the arch and jambs below it, standing 12 cm proud on both faces.
    bpy.ops.mesh.primitive_cylinder_add(radius=R + 0.75, depth=D + 0.24, vertices=48, location=(0, 0, R), rotation=(math.radians(90), 0, 0))
    ring = bpy.context.active_object
    bpy.ops.mesh.primitive_cylinder_add(radius=R - 0.02, depth=D + 2, vertices=48, location=(0, 0, R), rotation=(math.radians(90), 0, 0))
    cut(ring, bpy.context.active_object)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, R / 2 - 5))
    lower = bpy.context.active_object
    lower.scale = (R * 4, D + 4, R + 10)
    cut(ring, lower)
    finish_mesh(ring, 'granite_tile', 0.03)
    for sx in (-1, 1):
        box((0.77, D + 0.24, R - 1.1), (sx * (R + 0.365), 0, 1.1 + (R - 1.1) / 2), 'granite_tile')
        # Keystone-like impost blocks where the arch springs.
        box((1.1, D + 0.4, 0.5), (sx * (R + 0.4), 0, R), 'granite_tile')
        # Plinth around each pier.
        pw = W / 2 - R
        box((pw + 0.44, D + 0.4, 1.1), (sx * (R + pw / 2 + 0.2), 0, 0.55), 'granite_tile', 0.05)
        # Brick pilasters at the outer corners, with a granite cap.
        box((1.7, D + 0.5, H - 1.1), (sx * (W / 2 - 0.75), 0, 1.1 + (H - 1.1) / 2), 'brick_wall_001', 0.04)
        # Recessed panels on the pier faces (a darker shadow line under AO).
        for fy in (-1, 1):
            box((4.6, 0.12, 5.6), (sx * (R + pw / 2 - 0.5), fy * (D / 2 + 0.02), 5.2), 'brick_wall_001', 0.02)
            # Wall lanterns.
            box((0.28, 0.3, 0.6), (sx * (R + 1.9), fy * (D / 2 + 0.3), 3.6), 'paint_dark', 0.02)
            box((0.2, 0.22, 0.4), (sx * (R + 1.9), fy * (D / 2 + 0.32), 3.6), 'emit_warm', 0)
    box((1.0, D + 0.5, 1.3), (0, 0, R * 2 + 0.55), 'granite_tile', 0.04)  # keystone
    # Cornice: two courses of granite.
    box((W + 0.3, D + 0.5, 0.3), (0, 0, H - 0.75), 'granite_tile', 0.03)
    box((W + 0.9, D + 1.0, 0.6), (0, 0, H - 0.3), 'granite_tile', 0.06)
    box((W - 0.6, D - 0.4, 0.35), (0, 0, H + 0.17), 'granite_tile', 0.04)
    # Lettering on the frieze, both faces.
    text('홍예대학교', 2.3, 0.18, (0, -D / 2, 15.45), 'letters')
    text('HONGYE UNIVERSITY', 0.62, 0.1, (0, -D / 2, 14.55), 'letters')
    text('홍예대학교', 2.3, 0.18, (0, D / 2, 15.45), 'letters', rot=(math.radians(90), 0, math.radians(180)))
    # Guard booth with a glass band and a boom on the street side.
    bx, by = -(R + 4.3), -(D / 2 + 2.3)
    box((2.6, 2.6, 1.0), (bx, by, 0.5), 'brushed_concrete', 0.03)
    box((2.5, 2.5, 1.2), (bx, by, 1.6), 'glass', 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((0.12, 0.12, 1.2), (bx + sx * 1.24, by + sy * 1.24, 1.6), 'paint_dark', 0.01)
    box((3.2, 3.2, 0.22), (bx, by, 2.31), 'paint_dark', 0.03)
    for sx in (-1, 1):
        px = sx * (R - 0.5)
        box((0.35, 0.35, 1.1), (px, -D / 2 - 1.6, 0.55), 'paint_dark', 0.02)
        box((5.2, 0.1, 0.12), (px - sx * 2.6, -D / 2 - 1.6, 1.0), 'paint_red' if sx < 0 else 'paint_white', 0.01)
    anchor('banner', (0, -D / 2 - 0.2, 11.2), 9.0, 1.1)
    export('gate')


# ---------------------------------------------------------------- fence
def fence():
    reset()
    L = 3.0
    box((L, 0.36, 0.6), (L / 2, 0, 0.3), 'brick_wall_001', 0.015)
    box((L + 0.02, 0.44, 0.08), (L / 2, 0, 0.64), 'granite_tile', 0.01)
    for z in (0.82, 1.78):
        box((L - 0.5, 0.04, 0.04), (L / 2 + 0.25, 0, z), 'paint_dark', 0)
    n = 14
    for i in range(n):
        x = 0.5 + (L - 0.5) * (i + 0.5) / n
        box((0.022, 0.022, 1.28), (x, 0, 0.68 + 0.64), 'paint_dark', 0)
    box((0.5, 0.5, 2.05), (0.25, 0, 1.025), 'brick_wall_001', 0.02)
    box((0.62, 0.62, 0.12), (0.25, 0, 2.11), 'granite_tile', 0.02)
    export('fence')


# ---------------------------------------------------------------- school gate
def schoolgate():
    reset()
    for sx in (-1, 1):
        box((0.95, 0.95, 2.7), (sx * 3.9, 0, 1.35), 'granite_tile', 0.04)
        box((1.15, 1.15, 0.18), (sx * 3.9, 0, 2.79), 'granite_tile', 0.03)
        box((0.5, 0.5, 0.32), (sx * 3.9, 0, 3.04), 'emit_warm', 0.02)
        anchor('post_' + ('l' if sx < 0 else 'r'), (sx * 3.9, -0.49, 1.55), 0.56, 1.7)
    # Sliding gate drawn back to the left, on a ground rail.
    gx = -7.4
    for z in (0.25, 1.55):
        box((6.4, 0.06, 0.07), (gx, 0.25, z), 'paint_dark', 0)
    for i in range(26):
        box((0.03, 0.03, 1.3), (gx - 3.1 + i * 0.248, 0.25, 0.9), 'paint_dark', 0)
    box((14.5, 0.08, 0.03), (-3.3, 0.25, 0.015), 'paint_dark', 0)
    # Guard booth on the right.
    bx, by = 6.2, 1.8
    box((2.2, 2.2, 0.95), (bx, by, 0.475), 'brick_wall_001', 0.02)
    box((2.1, 2.1, 1.15), (bx, by, 1.525), 'glass', 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((0.1, 0.1, 1.15), (bx + sx * 1.05, by + sy * 1.05, 1.525), 'paint_dark', 0.01)
    box((2.8, 2.8, 0.2), (bx, by, 2.2), 'brushed_concrete', 0.03)
    export('schoolgate')


# ---------------------------------------------------------------- podium (구령대)
def podium():
    reset()
    box((9.0, 4.0, 1.1), (0, 0, 0.55), 'brushed_concrete', 0.03)
    for sx in (-1, 1):
        for i in range(4):
            box((0.35, 2.0, 1.1 - i * 0.275), (sx * (4.675 + i * 0.35), -0.6, (1.1 - i * 0.275) / 2), 'brushed_concrete', 0.012)
        for sy in (-1, 1):
            box((0.3, 0.3, 3.0), (sx * 4.2, sy * 1.7, 2.6), 'paint_white', 0.02)
    box((10.0, 5.0, 0.12), (0, 0, 4.16), 'brushed_concrete', 0.02)
    box((10.1, 0.1, 0.5), (0, -2.5, 4.05), 'paint_blue', 0.02)
    for sx in (-1, 1):
        box((0.1, 5.1, 0.5), (sx * 5.0, 0, 4.05), 'paint_blue', 0.02)
    box((8.4, 0.2, 1.0), (0, 1.9, 1.6), 'brick_wall_001', 0.02)
    # Lectern and the three flag poles behind.
    box((0.7, 0.5, 1.1), (0, -1.0, 1.65), 'paint_dark', 0.03)
    for i in (-1, 0, 1):
        cyl(0.045, 9.0, (i * 1.6, 2.9, 4.5), 'paint_white', 10)
        cyl(0.09, 0.09, (i * 1.6, 2.9, 9.05), 'letters', 10)
        box((0.5, 0.5, 0.3), (i * 1.6, 2.9, 0.15), 'granite_tile', 0.03)
    anchor('main', (0, -2.56, 4.05), 7.0, 0.36)
    export('podium')


# ---------------------------------------------------------------- goal
def goal():
    reset()
    w, h, d, t = 5.0, 2.0, 1.4, 0.09
    for sx in (-1, 1):
        box((t, t, h), (sx * w / 2, 0, h / 2), 'paint_white', 0.01)
        box((t * 0.6, d, t * 0.6), (sx * w / 2, d / 2, 0.03), 'paint_white', 0)
        box((t * 0.6, math.hypot(d, h), t * 0.6), (sx * w / 2, d / 2, h / 2), 'paint_white', 0, rot=(math.atan2(h, d), 0, 0))
    box((w + t, t, t), (0, 0, h), 'paint_white', 0.01)
    box((w, t * 0.6, t * 0.6), (0, d, 0.03), 'paint_white', 0)
    export('goal')


# ---------------------------------------------------------------- police
def police():
    reset()
    W = 6.6
    box((W, 0.1, 3.3), (0, -0.05, 1.65), 'granite_tile', 0.01)
    box((W + 0.2, 1.9, 0.3), (0, -0.95, 3.25), 'paint_blue', 0.03)
    box((W + 0.2, 0.14, 0.85), (0, -1.9, 3.7), 'paint_blue', 0.03)
    for sx in (-1, 1):
        box((0.14, 1.9, 0.85), (sx * (W / 2 + 0.03), -0.95, 3.7), 'paint_blue', 0.03)
        cyl(0.085, 3.1, (sx * (W / 2 - 0.25), -1.7, 1.55), 'paint_white', 16)
        box((0.36, 0.36, 0.12), (sx * (W / 2 - 0.25), -1.7, 0.06), 'granite_tile', 0.02)
    box((W - 0.6, 0.1, 0.12), (0, -1.0, 3.04), 'emit_white', 0)  # soffit light strip
    glass_door(2.2, 2.35, (-0.6, -0.12, 0.0))
    # Window with a sill to the right, notice board, lamp over the door.
    box((1.9, 0.06, 1.3), (2.05, -0.1, 1.75), 'glass', 0)
    box((2.06, 0.16, 0.08), (2.05, -0.14, 1.06), 'granite_tile', 0.01)
    for sx in (-1, 1):
        box((0.07, 0.12, 1.4), (2.05 + sx * 0.99, -0.12, 1.75), 'paint_dark', 0.01)
    box((2.06, 0.12, 0.07), (2.05, -0.12, 2.43), 'paint_dark', 0.01)
    box((1.3, 0.06, 0.95), (-2.5, -0.13, 1.6), 'paint_dark', 0.01)
    anchor('board', (-2.5, -0.17, 1.6), 1.18, 0.84)
    # Beacon on the canopy: red and blue lamps on a bar.
    box((1.1, 0.16, 0.08), (0, -1.75, 4.17), 'paint_dark', 0.01)
    cyl(0.11, 0.2, (-0.32, -1.75, 4.3), 'emit_red', 14)
    cyl(0.11, 0.2, (0.32, -1.75, 4.3), 'emit_blue', 14)
    # Step and bollards.
    box((W, 2.0, 0.14), (0, -1.0, 0.07), 'granite_tile', 0.02)
    for i in range(4):
        cyl(0.11, 0.8, (-2.4 + i * 1.6, -2.7, 0.4), 'granite_tile', 14, chamfer=0.02)
    anchor('main', (0, -1.98, 3.7), W - 0.3, 0.6)
    export('police')


# ---------------------------------------------------------------- fire station
def fire():
    reset()
    n, dw, dh, pier = 3, 4.0, 4.3, 0.6
    W = n * dw + (n + 1) * pier
    for i in range(n + 1):
        x = -W / 2 + pier / 2 + i * (dw + pier)
        box((pier, 0.7, dh + 0.2), (x, -0.25, (dh + 0.2) / 2), 'brushed_concrete', 0.03)
    box((W, 0.7, 1.1), (0, -0.25, dh + 0.55 + 0.2), 'brushed_concrete', 0.03)
    box((W + 0.3, 1.0, 0.16), (0, -0.4, dh + 1.38), 'brushed_concrete', 0.03)
    for i in range(n):
        x = -W / 2 + pier + dw / 2 + i * (dw + pier)
        box((dw, 0.1, dh), (x, -0.12, dh / 2), 'painted_metal_shutter', 0)
        # Sectional-door joints and a row of lights.
        for k in range(1, 5):
            box((dw, 0.12, 0.03), (x, -0.13, k * dh / 5), 'paint_dark', 0)
        for j in range(4):
            box((0.7, 0.13, 0.42), (x - 1.35 + j * 0.9, -0.13, dh * 0.62), 'glass', 0)
        box((dw - 0.2, 0.3, 0.05), (x, -0.5, dh + 0.12), 'emit_white', 0)
    # Parapet board with 119 in raised numerals.
    box((6.4, 0.24, 2.0), (0, -0.3, dh + 2.46), 'paint_red', 0.03)
    text('119', 1.5, 0.12, (0, -0.42, dh + 1.92), 'paint_white')
    # Apron and a siren on a pole.
    box((W + 1.0, 9.0, 0.05), (0, -5.0, 0.025), 'brushed_concrete', 0)
    cyl(0.07, 7.5, (W / 2 + 0.6, -0.4, 3.75), 'paint_white', 12)
    for a in range(3):
        box((0.5, 0.36, 0.36), (W / 2 + 0.6 + 0.3 * math.cos(a * 2.094), -0.4 + 0.3 * math.sin(a * 2.094), 7.6), 'paint_dark', 0.04, rot=(0, 0, a * 2.094))
    anchor('main', (0, -0.62, dh + 0.75), W - 1.2, 0.72)
    export('fire')


# ---------------------------------------------------------------- hospital
def hospital():
    reset()
    W, D, H = 10.0, 5.6, 3.9
    box((W, D, 0.4), (0, -D / 2, H), 'brushed_concrete', 0.04)
    box((W + 0.1, 0.12, 0.9), (0, -D - 0.02, H + 0.15), 'paint_white', 0.03)
    for sx in (-1, 1):
        box((0.12, D + 0.1, 0.9), (sx * (W / 2 + 0.02), -D / 2, H + 0.15), 'paint_white', 0.03)
        for y in (-D + 0.6, -0.5):
            box((0.46, 0.46, H - 0.2), (sx * (W / 2 - 0.55), y, (H - 0.2) / 2), 'granite_tile', 0.03)
    for i in range(4):
        box((1.6, 0.25, 0.04), (-3.3 + i * 2.2, -D / 2, H - 0.22), 'emit_white', 0)
    # Stone-clad wall with the glass entrance.
    box((W, 0.1, H - 0.2), (0, -0.05, (H - 0.2) / 2), 'granite_tile', 0.01)
    glass_door(3.2, 2.5, (0, -0.13, 0.0), leaves=4)
    for sx in (-1, 1):
        box((2.4, 0.05, 2.5), (sx * 3.2, -0.12, 1.3), 'glass', 0)
        box((2.5, 0.1, 0.08), (sx * 3.2, -0.12, 2.58), 'paint_dark', 0.01)
    box((W, D + 1.2, 0.12), (0, -D / 2 - 0.6, 0.06), 'granite_tile', 0.02)
    # Pylon with a lit cross.
    px, py = W / 2 + 1.7, -D + 0.6
    box((1.5, 0.4, 6.8), (px, py, 3.4), 'paint_white', 0.04)
    box((1.7, 0.6, 0.5), (px, py, 0.25), 'granite_tile', 0.03)
    for fy in (-1, 1):
        box((0.9, 0.06, 0.3), (px, py + fy * 0.21, 5.9), 'emit_green', 0)
        for sz in (-1, 1):
            box((0.3, 0.06, 0.3), (px, py + fy * 0.21, 5.9 + sz * 0.3), 'emit_green', 0)
    anchor('pylon', (px, py - 0.22, 3.2), 1.2, 3.6)
    anchor('main', (0, -D - 0.1, H + 0.15), W - 0.8, 0.66)
    for i in range(5):
        cyl(0.1, 0.75, (-4 + i * 2.0, -D - 1.6, 0.375), 'paint_white', 12, chamfer=0.02)
    export('hospital')


# ---------------------------------------------------------------- sculpture
def sculpture():
    reset()
    box((2.6, 2.6, 0.5), (0, 0, 0.25), 'granite_tile', 0.04)
    box((2.0, 2.0, 0.5), (0, 0, 0.75), 'granite_tile', 0.04)
    cu = bpy.data.curves.new('knot', 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('NURBS')
    n = 60
    sp.points.add(n - 1)
    for i in range(n):
        t = i / n * math.tau
        x = math.sin(t) + 2 * math.sin(2 * t)
        y = math.cos(t) - 2 * math.cos(2 * t)
        z = -math.sin(3 * t)
        sp.points[i].co = (x * 0.62, y * 0.62, z * 0.95 + 2.6, 1)
    sp.use_cyclic_u = True
    sp.order_u = 4
    cu.resolution_u = 6
    # Flat ribbon section.
    prof = bpy.data.curves.new('prof', 'CURVE')
    ps = prof.splines.new('POLY')
    ps.points.add(3)
    for i, (px, py) in enumerate(((-0.22, -0.035), (0.22, -0.035), (0.22, 0.035), (-0.22, 0.035))):
        ps.points[i].co = (px, py, 0, 1)
    ps.use_cyclic_u = True
    po = bpy.data.objects.new('prof', prof)
    bpy.context.scene.collection.objects.link(po)
    cu.bevel_mode = 'OBJECT'
    cu.bevel_object = po
    for p in sp.points:
        p.tilt = 0
    ob = bpy.data.objects.new('knot', cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects:
        o.select_set(o == ob)
    bpy.ops.object.convert(target='MESH')
    bpy.data.objects.remove(po)
    finish_mesh(bpy.context.active_object, 'green_metal_rust', 0)
    cyl(0.12, 1.2, (0, 0, 1.5), 'green_metal_rust', 12)
    anchor('plate', (0, -1.01, 0.75), 0.9, 0.3)
    export('sculpture')


if __name__ == '__main__':
    for f in (gate, fence, schoolgate, podium, goal, police, fire, hospital, sculpture):
        f()
