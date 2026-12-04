import bpy, bmesh, math, random, sys
from mathutils import Vector
# Website hero layers. LAYER 'glass': the empty glass, turned. LAYER 'liquid': stout and head alone, one view.
W, OUT, samples, frames, LAYER = sys.argv[sys.argv.index('--') + 1:]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=W + '/hq.glb')
objs = {o.name.split('.')[0]: o for o in sc.objects if o.type == 'MESH'}

side = [(-1.75,.54),(-1.71,.574),(-1.4,.595),(-.8,.635),(.1,.695),(.4,.715),(.65,.74),(.8,.785),(.95,.835),(1.08,.855),(1.17,.86),(1.28,.853),(1.4,.835),(1.52,.826),(1.62,.825)]
def r(h):
    for (a, x), (b, y) in zip(side, side[1:]):
        if a <= h <= b: return x + (y - x) * (h - a) / (b - a)
    return side[-1][1]

def srgb(h): return tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m, m.node_tree, b
def assign(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(40))

def bump(nt, b, scale, strength, distance):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale
    n = nt.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = distance
    nt.links.new(tc.outputs['Object'], v.inputs['Vector'])
    nt.links.new(v.outputs['Distance'], n.inputs['Height'])
    nt.links.new(n.outputs['Normal'], b.inputs['Normal'])

glass, _, _ = mat('glass', Base_Color=(1, 1, 1, 1), Roughness=0.012, IOR=1.5, Transmission_Weight=1.0)
assign(objs['glass'], glass)

# stout: almost black, with ruby light where the glass thins towards the silhouette and at the foot
stout, nt, b = mat('stout', Base_Color=srgb('120503'), Roughness=0.22, IOR=1.34)
lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
ramp = nt.nodes.new('ShaderNodeValToRGB')
e = ramp.color_ramp.elements
e[0].position, e[0].color = 0.08, (0, 0, 0, 1)
e[1].position, e[1].color = 0.9, srgb('a8300c')
nt.links.new(lw.outputs['Facing'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], b.inputs['Emission Color'])
b.inputs['Emission Strength'].default_value = 0.9
assign(objs['stout'], stout)

foam, nt, b = mat('foam', Base_Color=srgb('fbeac4'), Roughness=0.5, Emission_Color=srgb('e8cf9c'), Emission_Strength=0.07, Subsurface_Weight=0.5, Subsurface_Scale=0.08)
bump(nt, b, 55, 0.55, 0.035)
assign(objs['head'], foam)
# uneven, settled foam surface: rebuild the dome as a dense mesh and roughen it
hm = objs['head']
bm = bmesh.new(); bm.from_mesh(hm.data); bmesh.ops.triangulate(bm, faces=bm.faces)
for _ in range(3):
    long = [e for e in bm.edges if e.calc_length() > 0.05]
    if not long: break
    bmesh.ops.subdivide_edges(bm, edges=long, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
bm.to_mesh(hm.data); bm.free()
tex = bpy.data.textures.new('f', 'CLOUDS'); tex.noise_scale = 0.16
md = hm.modifiers.new('d', 'DISPLACE'); md.texture = tex; md.strength = 0.022; md.mid_level = 0.5
vg = hm.vertex_groups.new(name='top')
top = [v.index for v in hm.data.vertices if (hm.matrix_world @ v.co).z > 1.625]
vg.add(top, 1.0, 'REPLACE'); md.vertex_group = 'top'

# condensation: many small flattened drops, denser and smaller than a few big ones
water, _, _ = mat('water', Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.33, Transmission_Weight=1.0)
def ball(name, m, sub):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return me
drop = ball('drop', water, 3)
def place(me, h, a, size, flat, offset, stretch=1.0):
    o = bpy.data.objects.new('d', me); sc.collection.objects.link(o)
    n = Vector((math.sin(a), -math.cos(a), 0))
    o.location = n * (r(h) + offset) + Vector((0, 0, h))
    o.rotation_euler = n.to_track_quat('Y', 'Z').to_euler()
    o.scale = (size, size * flat, size * stretch)
n = 0
while n < 2600:
    h = random.uniform(-1.6, 0.98); a = random.uniform(-math.pi, math.pi)
    if -0.72 < h < 0.42 and abs(a) < 0.72: continue   # keep the house mark readable
    s = 0.0035 + random.random() ** 5 * 0.022
    place(drop, h, a, s, 0.45, s * 0.12, 1 + random.random() * 0.35); n += 1
tiny, _, _ = mat('bubble', Base_Color=srgb('f3dfb4'), Roughness=0.4)
bub = ball('bubble', tiny, 1)
for i in range(900):   # fine bubbles gathered where foam meets stout
    place(bub, 1.085 + random.gauss(0, 0.012), random.uniform(-math.pi, math.pi), random.uniform(0.004, 0.011), 0.6, 0.0)

# gold house mark wrapped round the glass
gold, _, _ = mat('gold', Base_Color=srgb('f0c466'), Roughness=0.34, Metallic=0.55, Emission_Color=srgb('d9a441'), Emission_Strength=0.22)
def wrap(me, z0):
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(5):
        long = [e for e in bm.edges if e.calc_length() > 0.03]
        if not long: break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
    for v in bm.verts:
        h = v.co.y + z0; rad = r(h) + 0.0035; a = v.co.x / rad
        v.co = (math.sin(a) * rad, -math.cos(a) * rad, h)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('mark', me); sc.collection.objects.link(o); me.materials.clear(); me.materials.append(gold)
font = bpy.data.fonts.load(W + '/fell.ttf')
cu = bpy.data.curves.new('t', 'FONT'); cu.body = 'Chauve'; cu.font = font; cu.size = 0.35; cu.align_x = 'CENTER'; cu.resolution_u = 24
t = bpy.data.objects.new('t', cu); sc.collection.objects.link(t)
me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bpy.data.objects.remove(t); wrap(me, -0.52)
def bez(p, n=24):
    p0, p1, p2, p3 = p
    return [tuple((1-t)**3*p0[k] + 3*(1-t)**2*t*p1[k] + 3*(1-t)*t*t*p2[k] + t**3*p3[k] for k in (0, 1)) for t in [i / n for i in range(n)]]
def poly(pts, z0):
    me = bpy.data.meshes.new('s'); me.from_pydata([(x, y, 0) for x, y in pts], [], [list(range(len(pts)))]); wrap(me, z0)
S = 0.0016
leaf = [(x*S, y*S) for x, y in bez(((0,0),(-130,62),(-82,192),(0,126))) + bez(((0,126),(82,192),(130,62),(0,0)))][1:]
for k in range(3):
    c, s = math.cos(k * 2 * math.pi / 3), math.sin(k * 2 * math.pi / 3)
    poly([(x*c - y*s, x*s + y*c) for x, y in leaf], 0.08)
poly([(0.03*math.cos(i*math.pi/16), 0.03*math.sin(i*math.pi/16)) for i in range(32)], 0.08)   # joins the leaves
stem = bez(((0,0),(8,-110),(70,-160),(70,-160)), 16)
poly([((x-9)*S, y*S) for x, y in stem] + [((x+9)*S, y*S) for x, y in reversed(stem)], 0.08)

# bar counter, wall and out-of-focus pub lamps
wood, nt, b = mat('wood', Roughness=0.2)
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.5, 9, 9)
no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 11; no.inputs['Distortion'].default_value = 1.2
rp = nt.nodes.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements
e[0].position, e[0].color = 0.35, srgb('140a05'); e[1].position, e[1].color = 0.7, srgb('4a2914')
nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], no.inputs['Vector'])
nt.links.new(no.outputs['Fac'], rp.inputs['Fac']); nt.links.new(rp.outputs['Color'], b.inputs['Base Color'])
def plane(m, size, loc, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=rot); bpy.context.object.data.materials.append(m)
plane(wood, 40, (0, 0, -1.752))
wall, _, _ = mat('wall', Base_Color=srgb('0f4034'), Roughness=0.8)
plane(wall, 60, (0, 11, 0), (math.radians(90), 0, 0))
for i in range(46):
    c = random.choice(['ffb347', 'ffcf7a', 'ff9a2e'])
    lm, _, _ = mat('lamp', Base_Color=(0, 0, 0, 1), Emission_Color=srgb(c), Emission_Strength=random.uniform(2, 9))
    x = random.choice([-1, 1]) * random.uniform(0.9, 5.5)
    o = bpy.data.objects.new('l', ball('l%d' % i, lm, 2)); sc.collection.objects.link(o)
    o.location = (x, random.uniform(4.5, 10.5), random.uniform(-0.6, 3.6)); o.scale = (random.uniform(0.022, 0.07),) * 3

world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = srgb('241a10'); bg.inputs['Strength'].default_value = 0.8
def area(loc, energy, color, sx, sy, aim=(0, 0, 0)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = sx, sy; l.energy = energy; l.color = srgb(color)[:3]
    o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((-4, -3, 2.5), 130, 'fff0d8', 0.7, 4)     # key strip: the long highlight on the glass
area((3.6, 0.8, 1.2), 160, 'ffb85c', 0.35, 4)  # warm rim
area((-2.8, 2.6, 1.0), 90, 'ffd9a0', 0.3, 3.5)  # second rim
area((0, -2.2, 4.6), 170, 'fff6e6', 3, 3, (0, 0, 1.5))            # top, lights the head
area((0, 6, 1), 120, 'c98a3a', 3, 3)
area((0, 7.5, 3), 420, 'e8c48a', 4, 4, (0, 11, 0.5))   # pool of lamp light on the wall
area((1.2, -6, 0.2), 45, 'fff2dc', 1.5, 2)      # soft front fill
for o in sc.collection.objects:
    if o.type == 'LIGHT' and o.location.y == -6: o.visible_glossy = False   # no square reflection            # glow behind

cam = bpy.data.cameras.new('c'); cam.lens = 110
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -14.2, 1.55)
co.rotation_euler = (Vector((0, 0, 0.02)) - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -0.7, 0)) - co.location).length; cam.dof.aperture_fstop = 0.35

sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences
try:
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as ex: print('CPU render', ex)
sc.cycles.samples = int(samples); sc.cycles.use_denoising = True; sc.cycles.transmission_bounces = 16; sc.cycles.max_bounces = 20
sc.render.resolution_x, sc.render.resolution_y = 540, 1012
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = 0.45
sc.render.filepath = W + '/render.png'
# Transparent background. The room stays for light and reflections but the camera does not see it.
for o in sc.collection.objects:
    if o.type == 'MESH' and o.name.split('.')[0] in ('Plane', 'l'):
        o.visible_camera = False
sc.render.film_transparent = True
sc.cycles.film_transparent_glass = True
cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 135
cam.dof.aperture_fstop = 1.4
co.rotation_euler = (Vector((0, 0, 0.0)) - co.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.quality = 80
sc.render.use_persistent_data = True
# The glass, stout and head are round, so only the mark, droplets and bubbles need to turn.
turn = bpy.data.objects.new('turn', None); sc.collection.objects.link(turn)
for o in list(sc.collection.objects):
    if o.type == 'MESH' and o.name.split('.')[0] in ('d', 'mark', 's'):
        o.parent = turn
print('TURNING', len(turn.children))
# Surface detail painted in TextureCraft (texturecraft/*.json), box-projected so no UVs are needed.
def tex_node(nt, path, scale):
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(W + '/texturecraft/' + path)
    t.image.colorspace_settings.name = 'Non-Color'; t.projection = 'BOX'; t.projection_blend = 0.3
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    return t
nt = glass.node_tree
t = tex_node(nt, 'out_glass/plane_Plane_roughness.png', 0.55)
nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Roughness'])
nt = foam.node_tree; b = nt.nodes['Principled BSDF']
t = tex_node(nt, 'out_foam/plane_Plane_height.png', 2.6)
n = nt.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = 0.8; n.inputs['Distance'].default_value = 0.09
nt.links.new(t.outputs['Color'], n.inputs['Height'])
old = b.inputs['Normal'].links[0].from_socket
nt.links.new(old, n.inputs['Normal']); nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
for o in sc.collection.objects:
    if o.type != 'MESH': continue
    liquid = o.name.split('.')[0] in ('stout', 'head') or o.data == bub
    if liquid != (LAYER == 'liquid') or (LAYER == 'liquid' and o.data == bub):
        o.hide_render = True
if LAYER == 'glass':
    # Only reflections, droplets and the mark, on black. The page lays it over the beer with a 'screen' blend.
    for o in sc.collection.objects:
        if o.name.split('.')[0] in ('Plane', 'l') or (o.type == 'LIGHT' and o.location.y > 5): o.hide_render = True
    bg.inputs['Strength'].default_value = 0.0
    sc.render.film_transparent = False
    sc.render.image_settings.color_mode = 'RGB'
n = int(frames)
for i in range(n):
    turn.rotation_euler = (0, 0, i / n * math.tau)
    sc.render.filepath = '%s/%02d.webp' % (OUT, i) if LAYER == 'glass' else OUT + '/liquid.webp'
    bpy.ops.render.render(write_still=True)
    print('FRAME', i, flush=True)
print('DONE')
