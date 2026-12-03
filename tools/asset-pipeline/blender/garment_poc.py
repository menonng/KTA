# Proof of concept: tank top as its own garment mesh (thickness, hem, drape) vs painted on.
# Run: bpyenv/bin/python garment_poc.py <avatar_dir> <out_prefix>
import sys, math, colorsys
import bpy, bmesh
import numpy as np
from mathutils import Vector

avatar, out = sys.argv[-2], sys.argv[-1]
name = avatar.rstrip('/').split('/')[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f'{avatar}/Export/{name}.fbx')
body = next(o for o in bpy.data.objects if o.type == 'MESH')
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')

tex = {}
for k in ('body_color', 'head_color', 'body_normal', 'head_normal'):
    import glob
    f = glob.glob(f'{avatar}/Textures/*_{k}.tga')[0]
    tex[k] = bpy.data.images.load(f)

def mat_for(mname, col, nrm):
    m = bpy.data.materials.new(mname)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = col
    nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = nrm; n.image.colorspace_settings.name = 'Non-Color'
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.6
    return m

mb = mat_for('body', tex['body_color'], tex['body_normal'])
mh = mat_for('head', tex['head_color'], tex['head_normal'])
for i, m in enumerate(body.data.materials):
    body.data.materials[i] = mh if 'head' in m.name else mb

# Shirt faces: the body texture's blue fabric (hue 190-250 deg), sampled at face UV centroids.
img = tex['body_color']
W, H = img.size
px = np.empty(W * H * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)
me = body.data
uv = me.uv_layers.active.data
shirt = []
for p in me.polygons:
    if 'head' in me.materials[p.material_index].name:
        continue
    u = sum(uv[l].uv[0] for l in p.loop_indices) / p.loop_total
    v = sum(uv[l].uv[1] for l in p.loop_indices) / p.loop_total
    c = px[min(H - 1, max(0, int(v * H))), min(W - 1, max(0, int(u * W)))]
    h, s, val = colorsys.rgb_to_hsv(*c[:3])
    if 190 / 360 <= h <= 250 / 360 and s >= 0.2:
        shirt.append(p.index)
print('shirt faces', len(shirt), 'of', len(me.polygons))

# Before: painted (recolour the blue to white in a copy of the texture for a fair comparison).
white = px.copy()
hsv = np.array([colorsys.rgb_to_hsv(*c) for c in white[..., :3].reshape(-1, 3)]).reshape(H, W, 3)
blue = (hsv[..., 0] >= 190 / 360) & (hsv[..., 0] <= 250 / 360) & (hsv[..., 1] >= 0.2)
lum = hsv[..., 2]
for ch in range(3):
    white[..., ch] = np.where(blue, 0.55 + 0.38 * lum / max(1e-3, lum[blue].max() if blue.any() else 1), white[..., ch])
img2 = bpy.data.images.new('body_white', W, H); img2.pixels.foreach_set(white.ravel()); img2.update()
mb.node_tree.nodes['Image Texture'].image = img2

# Scene: camera, light, Cycles.
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
sc.render.resolution_x, sc.render.resolution_y = 720, 900
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(30))); bpy.context.object.data.energy = 3.5
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
bb = [body.matrix_world @ Vector(c) for c in body.bound_box]
top = max(c.z for c in bb)
bpy.ops.object.camera_add(location=(0.9, -2.2, top - 0.35))
cam = bpy.context.object; sc.camera = cam
cam.data.lens = 70
d = Vector((0, 0, top - 0.45)) - cam.location
cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = f'{out}_painted.png'
if not __import__('os').path.exists(sc.render.filepath): bpy.ops.render.render(write_still=True)

# After: separate the shirt, give it thickness, a hem and some drape.
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for i in shirt: me.polygons[i].select = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.duplicate(); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
garm = [o for o in bpy.context.selected_objects if o != body][0]
garm.name = 'tank'
gm = bpy.data.materials.new('fabric'); gm.use_nodes = True
nt = gm.node_tree; bsdf = nt.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.86, 0.85, 0.82, 1); bsdf.inputs['Roughness'].default_value = 0.85
bsdf.inputs['Sheen Weight'].default_value = 0.4
# Rib knit: fine vertical waves in the bump.
wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'; wave.inputs['Scale'].default_value = 260
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
nt.links.new(wave.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
garm.data.materials.clear(); garm.data.materials.append(gm)
# Off the skin: a few millimetres at the chest, looser towards the hem.
gme = garm.data
zs = [v.co.z for v in gme.vertices]
z0, z1 = min(zs), max(zs)
for v in gme.vertices:
    t = (z1 - v.co.z) / max(1e-6, z1 - z0)
    v.co += v.normal * (0.004 + 0.012 * t * t)
# Hem fold: the bottom boundary loop turned slightly outwards and down.
bm = bmesh.new(); bm.from_mesh(gme)
bnd = [e for e in bm.edges if e.is_boundary]
low = [v for e in bnd for v in e.verts if v.co.z < z0 + 0.03]
for v in set(low):
    v.co.z -= 0.006
bm.to_mesh(gme); bm.free()
# Drape: cloth simulation on the (static) body, pinned across the shoulders and chest.
pin = garm.vertex_groups.new(name='pin')
pin.add([v.index for v in gme.vertices if v.co.z > z1 - 0.16], 1.0, 'REPLACE')
col = body.modifiers.new('col', 'COLLISION'); body.collision.thickness_outer = 0.004
cl = garm.modifiers.new('cloth', 'CLOTH')
cs = cl.settings
cs.vertex_group_mass = 'pin'; cs.quality = 8; cs.mass = 0.15
cs.tension_stiffness = 12; cs.compression_stiffness = 12; cs.shear_stiffness = 6; cs.bending_stiffness = 0.08
cl.collision_settings.distance_min = 0.003; cl.collision_settings.use_self_collision = False
sc.frame_start, sc.frame_end = 1, 40
cl.point_cache.frame_start, cl.point_cache.frame_end = 1, 40
for f in range(1, 41):
    sc.frame_set(f)
bpy.context.view_layer.objects.active = garm
bpy.ops.object.modifier_apply(modifier='cloth')
sol = garm.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = 0.003; sol.offset = 1.0; sol.use_rim = True; sol.use_even_offset = True
sub = garm.modifiers.new('smooth', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
# Skin under the shirt: hide it (no z-fight, and the garment now has a real inside).
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for i in shirt: me.polygons[i].select = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
# Restore the skin colour where the old painted shirt showed through edges.
body.modifiers.remove(col)
sc.render.filepath = f'{out}_garment.png'
bpy.ops.render.render(write_still=True)
print('done')
