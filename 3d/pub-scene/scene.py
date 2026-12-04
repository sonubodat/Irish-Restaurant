# Detailed pub scene. Renders a still per camera stop, bakes the lighting into textures and exports a web GLB.
#   blender --background --factory-startup --python scene.py -- <project root> [stills|web|all] [quick]
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise

args = sys.argv[sys.argv.index('--') + 1:]
ROOT, MODE = args[0], args[1] if len(args) > 1 else 'all'
QUICK = 'quick' in args
HERE = ROOT + '/3d/pub-scene'
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def lin(h): return tuple((int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)

def plain(name, color, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m

def textured(name, tex, scale, tint=None, metal=0.0, rough=None, bump=1.0):
    """A TextureCraft set, box projected from world position so it needs no UVs."""
    m = plain(name, 'ffffff', metal=metal)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale if isinstance(scale, tuple) else (scale,) * 3
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    def img(kind, data):
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load('%s/textures/out/%s_%s.png' % (HERE, tex, kind), check_existing=True)
        if data: n.image.colorspace_settings.name = 'Non-Color'
        n.projection = 'BOX'; n.projection_blend = 0.25
        nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
        return n
    col = img('baseColor', False).outputs['Color']
    if tint:
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        nt.links.new(col, mix.inputs['A']); mix.inputs['B'].default_value = lin(tint); col = mix.outputs['Result']
    nt.links.new(col, b.inputs['Base Color'])
    if rough is None: nt.links.new(img('roughness', True).outputs['Color'], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rough
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.02
    nt.links.new(img('height', True).outputs['Color'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

walnut = textured('walnut', 'wood_walnut', (0.14, 1.6, 1.6), rough=0.26, bump=0.25)
walnut_up = textured('walnut_up', 'wood_walnut', (1.6, 1.6, 0.14), tint='fff0e0', rough=0.38, bump=0.25)
oak = textured('oak', 'wood_oak', (1.4, 1.4, 0.16), tint='f0d8b8', rough=0.35, bump=0.25)
brass = textured('brass', 'brass', 1.2, metal=1.0, rough=0.24, bump=0.4)
leather = textured('leather', 'leather', 1.6, tint='a04436')
cream = textured('cream', 'ceramic', 0.9, tint='efe3c6', rough=0.16, bump=0.3)
glaze = textured('glaze', 'ceramic', 0.9, tint='1d5a3c', rough=0.12, bump=0.3)
wall = textured('wall', 'plaster', 0.45, tint='1c5442', rough=0.8)
slate = textured('slate', 'slate', 0.4, tint='6a5a4a')
black = plain('black', '17100c', 0.35)
gravy = textured('gravy', 'gravy', 1.1, rough=0.09, bump=0.35)
meat = textured('meat', 'meat', 2.4, bump=0.9)
carrot = textured('carrot', 'carrot', 2.4, bump=0.5)
potato = textured('potato', 'potato', 2.4, bump=0.7)
pea = plain('pea', '4f7a1e', 0.28)
herb = plain('herb', '3f6b1f', 0.5)
paper = plain('paper', 'e8dcc0', 0.8)
gold = plain('gold', 'e0b04a', 0.3, 1.0)

def crust(name, dark, light):
    m = plain(name, light, 0.62)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 9
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].position, e[0].color = 0.38, lin(dark); e[1].position, e[1].color = 0.66, lin(light)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    nt.links.new(geo.outputs['Position'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.7; bp.inputs['Distance'].default_value = 0.03
    fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 28
    nt.links.new(geo.outputs['Position'], fine.inputs['Vector'])
    nt.links.new(fine.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
bread = crust('bread', '6e3a10', 'c8904a')
def scored(m, colour):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'cut'
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    old = b.inputs['Base Color'].links[0].from_socket
    nt.links.new(at.outputs['Fac'], mix.inputs['Factor']); nt.links.new(old, mix.inputs['A']); mix.inputs['B'].default_value = lin(colour)
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m
loafskin = scored(crust('loaf', '6e3a10', 'c8904a'), 'e9cf9a')
crumb = crust('crumb', 'c9a46a', 'ecd6a4')

GROUPS = {}
def put(o, group, m, bevel=0.0, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(42))
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    GROUPS.setdefault(group, []).append(o)
    return o

def obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

def box(group, m, size, loc, bevel=0.02, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = obj('box', bm); o.location = loc; o.rotation_euler = rot
    return put(o, group, m, bevel)

def lathe(group, m, profile, loc, steps=48, rot=(0, 0, 0), bevel=0.0):
    """Turn a (radius, height) outline round the upright axis."""
    bm = bmesh.new()
    rings = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in [i / steps * math.tau for i in range(steps)]] for r, z in profile]
    for lo, hi in zip(rings, rings[1:]):
        for i in range(steps):
            bm.faces.new((lo[i], lo[(i + 1) % steps], hi[(i + 1) % steps], hi[i]))
    for ring, flip in ((rings[0], True), (rings[-1], False)):
        bm.faces.new(ring[::-1] if flip else ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('lathe', bm); o.location = loc; o.rotation_euler = rot
    return put(o, group, m, bevel)

def lump(group, m, loc, scale, rough=0.12, seed=0, sub=4):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        v.co *= 1 + noise.noise(v.co * 1.7 + Vector((seed, 0, 0))) * rough * 2
        v.co.x *= scale[0]; v.co.y *= scale[1]; v.co.z *= scale[2]
    o = obj('lump', bm); o.location = loc
    return put(o, group, m)

def chunk(group, m, loc, size, rot, seed, rough=0.2):
    """A cut piece: a cube with softened, uneven faces."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=6, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co.lerp(v.co.normalized() * 1.3, 0.32)
        v.co *= 1 + noise.noise(v.co * 1.3 + Vector((seed, 0, 0))) * rough + noise.noise(v.co * 4 + Vector((0, seed, 0))) * rough * .3
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    o = obj('chunk', bm); o.location = loc; o.rotation_euler = rot
    return put(o, group, m)

def torus(group, m, R, r, loc, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=16, location=loc, rotation=rot)
    return put(bpy.context.object, group, m)

# ---- room
box('room', slate, (16, 10, .2), (0, 0, -3.6))
box('room', wall, (16, .2, 8), (0, 2.6, .4))
box('room', walnut_up, (16, .1, 2.2), (0, 2.47, -2.4))            # wainscot behind the counter
box('room', walnut, (16, .18, .12), (0, 2.45, -1.28))
# ---- counter: top, nosing, panelled front, brass foot rail
box('counter', walnut, (9, 2.2, .18), (0, 0, -.09), .05)
box('counter', walnut, (9.05, .2, .16), (0, -1.12, -.14), .08)
box('counter', walnut_up, (8.8, .16, 3.25), (0, -.82, -1.82))
for i in range(-4, 5):
    x = i * .97
    box('counter', walnut_up, (.84, .08, 2.45), (x, -.93, -1.78), .03)
    box('counter', oak, (.62, .06, 2.05), (x, -.97, -1.78), .05)
    box('counter', walnut_up, (.46, .05, 1.88), (x, -1.0, -1.78), .02)
box('counter', walnut, (8.9, .24, .16), (0, -.92, -.3), .04)
box('counter', walnut, (8.9, .22, .22), (0, -.92, -3.38), .03)
lathe('counter', brass, [(.055, -4.4), (.055, 4.4)], (0, -1.4, -2.95), 24, (0, math.radians(90), 0))
for x in (-3.4, -1.7, 0, 1.7, 3.4):
    box('counter', brass, (.07, .42, .07), (x, -1.2, -2.95), .02)
# ---- back bar: shelves, brackets, bottles, a mirror frame and a sign board
for z in (.9, 2.0):
    box('room', walnut, (6.6, .5, .09), (0, 2.3, z), .02)
    for x in (-3.1, -1.05, 1.05, 3.1):
        box('room', walnut, (.09, .4, .28), (x, 2.34, z - .17), .03)
for x in (-3.38, 3.38):
    box('room', walnut_up, (.18, .5, 2.9), (x, 2.3, 1.55), .04)
box('room', walnut, (7.1, .56, .2), (0, 2.3, 3.05), .06)

glass_tints = ['1f4a24', '3a1c06', 'a86a12', '23403a', '5a2a08']
bottle_mats = [plain('bottle%d' % i, c, 0.06, 0.0, Coat_Weight=1.0, Specular_IOR_Level=0.8) for i, c in enumerate(glass_tints)]
def bottle(x, z, kind, tint):
    h, r = [(.5, .11), (.62, .095), (.42, .14), (.56, .105)][kind]
    body = [(r * .92, 0), (r, .025), (r, h * .66), (r * .82, h * .76), (r * .34, h * .86), (r * .3, h * 1.08), (r * .38, h * 1.09)]
    lathe('bottles', bottle_mats[tint], body, (x, 2.28 + random.uniform(-.05, .05), z), 24)
    y = 2.28
    lathe('bottles', random.choice([black, gold, paper]), [(r * .4, 0), (r * .4, .07), (r * .2, .085)], (x, y, z + h * 1.09), 16)
    lathe('bottles', paper, [(r * 1.015, h * .2), (r * 1.015, h * .52)], (x, y, z), 24)
    lathe('bottles', gold, [(r * 1.025, h * .33), (r * 1.025, h * .39)], (x, y, z), 24)
for row, z in enumerate((.945, 2.045)):
    x = -2.9
    while x < 2.95:
        bottle(x, z, random.randrange(4), random.randrange(5)); x += random.uniform(.31, .4)
# ---- lamps: cord, brass shade, glowing bulb
bulb = plain('bulb', 'ffd9a0', 0.4, Emission_Color=lin('ffca7a'), Emission_Strength=9.0)
for x in (-1.9, 1.9):
    lathe('room', black, [(.012, 0), (.012, 1.7)], (x, .6, 3.15), 10)
    lathe('room', brass, [(.5, 0), (.47, .05), (.3, .22), (.12, .32), (.07, .42)], (x, .6, 2.78), 48)
    lump('lamps', bulb, (x, .6, 2.8), (.12, .12, .1), 0, 0, 3)
# ---- stew on a plate, with a spoon
lathe('food', cream, [(.5, 0), (.62, .012), (.74, .07), (.76, .085), (.73, .082), (.6, .04), (.0001, .035)], (-2.42, -.15, .0), 72)
lathe('food', glaze, [(.24, 0), (.3, .03), (.47, .2), (.56, .36), (.575, .385), (.545, .385), (.5, .33), (.0001, .3)], (-2.5, -.1, .04), 72)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=48, y_segments=48, size=.52)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.xy.length > .515], context='VERTS')
for v in bm.verts: v.co.z = noise.noise(v.co * 9) * .012 + max(0, .045 * (1 - (v.co.xy.length / .5) ** 2))
o = obj('gravy', bm); o.location = (-2.5, -.1, .372); put(o, 'food', gravy)
placed = []
def spot(gap):
    """Somewhere in the bowl not already taken."""
    for _ in range(200):
        a, d = random.uniform(0, math.tau), math.sqrt(random.random()) * .43
        x, y = d * math.cos(a), d * math.sin(a)
        if all((x - u) ** 2 + (y - v) ** 2 > gap ** 2 for u, v in placed): break
    placed.append((x, y))
    return -2.5 + x, -.1 + y, .372 + .045 * (1 - (d / .5) ** 2)
def tilt(t=.45): return (random.uniform(-t, t), random.uniform(-t, t), random.uniform(0, math.tau))
for i in range(11):                                   # beef, mostly sunk in the gravy
    x, y, z = spot(.14); k = random.uniform(.052, .07)
    chunk('food', meat, (x, y, z), (k, k * random.uniform(.75, 1.1), k * .68), tilt(), i * 3.7, .26)
for i in range(7):                                    # potato
    x, y, z = spot(.13); k = random.uniform(.05, .066)
    chunk('food', potato, (x, y, z + .004), (k, k * .85, k * .7), tilt(), i * 5.1 + 40, .12)
for i in range(9):                                    # carrot rounds
    x, y, z = spot(.11); r = random.uniform(.042, .054)
    lathe('food', carrot, [(r * .86, -.022), (r, -.014), (r * .97, .014), (r * .84, .022), (r * .3, .018), (.0001, .02)], (x, y, z + .008), 28, tilt())
for i in range(16):                                   # peas
    x, y, z = spot(.06); lump('food', pea, (x, y, z + .004), (.02, .02, .018), .02, i, 2)
for i in range(120):                                  # chopped parsley, scattered flat
    a, d = random.uniform(0, math.tau), math.sqrt(random.random()) * .36
    chunk('food', herb, (-2.5 + d * math.cos(a), -.1 + d * math.sin(a), .455 - d * .08 + random.uniform(-.012, .016)), (.011, .007, .0018), tilt(.6), i, .5)
lathe('food', brass, [(.022, 0), (.03, .3), (.018, .75), (.024, .8)], (-2.98, -.62, .1), 16, (0, math.radians(90), math.radians(20)))
lump('food', brass, (-2.18, -.33, .095), (.12, .08, .022), 0, 0, 3)
# ---- soda bread: a round loaf with the cross cut, and a slice
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=7, radius=1)
layer = bm.verts.layers.float.new('cut')
for v in bm.verts:
    c = v.co.copy()
    v.co *= 1 + noise.noise(c * 2.3) * .09 + noise.noise(c * 7) * .03
    if c.z > 0:
        wob = noise.noise(c * 6) * .025
        cut = max(math.exp(-((c.x + wob) / .075) ** 2), math.exp(-((c.y + wob) / .075) ** 2))
        v.co.z -= cut * .3 * c.z ** .5
        v[layer] = min(1, max(0, (cut - .45) * 2.6)) * min(1, c.z * 2.5)
    v.co.x *= .4; v.co.y *= .4; v.co.z *= .27 if c.z > 0 else .12
o = obj('loaf', bm); o.location = (-1.52, -.28, .12); o.rotation_euler.z = .4; put(o, 'food', loafskin)
box('food', oak, (1.25, .8, .06), (-1.5, -.3, .0), .02, (0, 0, .1))
lathe('food', bread, [(.19, 0), (.2, .02), (.2, .055), (.19, .072)], (-1.22, -.62, .035), 40)
lathe('food', crumb, [(.165, 0), (.165, .004)], (-1.22, -.62, .108), 40)
# ---- taps: tower with curved spouts, badges and handles, over a drip tray
box('taps', brass, (1.75, .5, .06), (2.35, .3, .03), .02)
for i in range(12): box('taps', black, (.05, .4, .02), (1.62 + i * .133, .3, .07), .005)
for i, x in enumerate((1.85, 2.35, 2.85)):
    lathe('taps', brass, [(.14, 0), (.14, .05), (.085, .1), (.072, .85), (.1, .9), (.1, 1.08), (.07, 1.14)], (x, .42, .06), 32)
    lathe('taps', brass, [(.038, 0), (.038, .24)], (x, .38, 1.06), 20, (math.radians(100), 0, 0))
    lathe('taps', brass, [(.04, 0), (.032, -.14), (.046, -.15)], (x, .15, 1.04), 20)
    lathe('taps', (black, glaze, cream)[i], [(.035, 0), (.05, .08), (.095, .5), (.1, .56), (.06, .61)], (x, .42, 1.2), 32)
    lathe('taps', cream, [(.11, 0), (.11, .02)], (x, .32, .72), 40, (math.radians(90), 0, 0))
    torus('taps', gold, .11, .012, (x, .31, .72), (math.radians(90), 0, 0))
    for deg in (0, 112, -112):                          # shamrock on the badge: three hearts, tips together
        t = math.radians(deg); bm = bmesh.new(); pts = []
        for k in range(40):
            q = k / 40 * math.tau
            u = 16 * math.sin(q) ** 3 * .0023
            v = (13 * math.cos(q) - 5 * math.cos(2 * q) - 2 * math.cos(3 * q) - math.cos(4 * q) + 17) * .0023
            pts.append(bm.verts.new((u * math.cos(t) - v * math.sin(t), 0, u * math.sin(t) + v * math.cos(t))))
        bm.faces.new(pts)
        top = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
        bmesh.ops.translate(bm, vec=(0, -.014 - (deg % 7) * .0004, 0), verts=[g for g in top['geom'] if isinstance(g, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = obj('leaf', bm); o.location = (x, .312, .728); put(o, 'taps', glaze, smooth=False)
    box('taps', glaze, (.011, .008, .05), (x + .012, .303, .676), .002, (0, math.radians(-25), 0))
# ---- stool with a padded leather seat
SX, SY = -1.1, -2.1
lathe('stool', leather, [(.52, 0), (.6, .03), (.63, .1), (.58, .19), (.4, .235), (.0001, .245)], (SX, SY, -1.45), 64)
torus('stool', brass, .605, .02, (SX, SY, -1.43))
lathe('stool', walnut_up, [(.55, 0), (.55, .1)], (SX, SY, -1.55), 48, bevel=.02)
for i in range(4):
    a = math.radians(45 + 90 * i)
    lathe('stool', walnut_up, [(.05, 0), (.062, .5), (.085, 1.0), (.06, 1.5), (.08, 2.02)], (SX + .43 * math.cos(a), SY + .43 * math.sin(a), -3.5), 20)
torus('stool', brass, .455, .032, (SX, SY, -2.9))
# ---- the house pint, from the hero model
before = set(sc.objects)
bpy.ops.import_scene.gltf(filepath=ROOT + '/3d/pint/photo/hq.glb')
parts = {o.name.split('.')[0]: o for o in set(sc.objects) - before if o.type == 'MESH'}
stout = plain('stout', '160602', 0.12, Emission_Color=lin('5a1604'), Emission_Strength=0.12)
foam = crust('foam', 'e6d2a6', 'f6e8c6')
clear = plain('clear', 'ffffff', 0.02, IOR=1.45, Transmission_Weight=1.0)
S, BASE = 0.39, 1.75 * 0.39
for key, group, m in (('stout', 'pint', stout), ('head', 'pint', foam), ('glass', 'glass', clear)):
    o = parts[key]
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    o.data.transform(o.matrix_world); o.matrix_world.identity()
    o.data.transform(__import__('mathutils').Matrix.Scale(S, 4)); o.location = (0, -.2, BASE)
    put(o, group, m)
for e in [o for o in set(sc.objects) - before if o.type == 'EMPTY']: bpy.data.objects.remove(e)
# the house name, wrapped round the glass
cu = bpy.data.curves.new('name', 'FONT'); cu.body = 'Chauve'; cu.size = 0.14; cu.align_x = 'CENTER'; cu.resolution_u = 8
cu.font = bpy.data.fonts.load(ROOT + '/3d/pint/photo/fell.ttf')
t = bpy.data.objects.new('t', cu); sc.collection.objects.link(t)
bm = bmesh.new(); bm.from_mesh(bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))); bpy.data.objects.remove(t)
bmesh.ops.triangulate(bm, faces=bm.faces)
for _ in range(3):
    long = [e for e in bm.edges if e.calc_length() > 0.02]
    if not long: break
    bmesh.ops.subdivide_edges(bm, edges=long, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
for v in bm.verts:
    z = BASE + v.co.y - 0.1; rad = 0.695 * S + 0.004; a = v.co.x / rad
    v.co = (math.sin(a) * rad, -0.2 - math.cos(a) * rad, z)
put(obj('name', bm), 'name', plain('name', 'e8bc58', 0.35, 0.4, Emission_Color=lin('c99a3a'), Emission_Strength=0.35), smooth=False)
lathe('coaster', paper, [(.34, 0), (.34, .014)], (0, -.2, 0), 64)
torus('coaster', gold, .3, .004, (0, -.2, .016))

# ---- light
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = lin('7a5a3a'); bg.inputs['Strength'].default_value = 0.9
def area(loc, watts, color, size, aim):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = watts; l.color = lin(color)[:3]
    o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
for x in (-1.9, 1.9):
    area((x, .6, 2.7), 55, 'ffbe6a', .45, (x, .4, 0))
area((-4.5, -4, 2.5), 170, 'fff0d8', 2.2, (-1, 0, 0))     # window side
area((4.5, -2.5, 1.5), 90, 'ffb060', 1.2, (1.5, 0, .3))   # warm side
area((0, -5, .5), 40, 'ffe8c8', 3.0, (0, 0, -1))
area((0, 1.7, 2.9), 25, 'ffb050', 1.5, (0, 2.6, 1.2))     # glow on the back bar
area((-.5, -3.6, -.6), 18, 'ffd090', 1.0, (-1.1, -2.1, -2))

sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences
try:
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as ex: print('CPU', ex)
sc.view_settings.view_transform = 'Standard'
sc.render.use_persistent_data = True

stops = [('1_hero', (0, -.2, .55), (0, -8.6, 2.0), 55, -.2), ('2_kitchen', (-2.1, -.2, .3), (-1.7, -5.0, 2.3), 74, .2),
         ('3_taps', (2.35, .3, .85), (1.2, -5.2, 1.7), 62, -.2), ('4_stool', (-1.1, -1.6, -1.2), (1.4, -8.0, .9), 55, .2)]

if MODE in ('stills', 'all'):
    sc.cycles.samples = 24 if QUICK else 160; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = (640, 400) if QUICK else (1600, 1000)
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 82
    for name, look, pos, lens, shift in stops:
        cam = bpy.data.cameras.new(name); cam.lens = lens; cam.shift_x = shift
        c = bpy.data.objects.new(name, cam); sc.collection.objects.link(c); c.location = pos
        c.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(look) - Vector(pos)).length; cam.dof.aperture_fstop = 0.5
        sc.camera = c
        sc.render.filepath = (HERE + '/quick_%s.webp' if QUICK else ROOT + '/public/images/pub/%s.webp') % name
        bpy.ops.render.render(write_still=True); print('STILL', name, flush=True)

if MODE in ('web', 'all'):
    # Bake what the light does to each group into one texture, so the browser draws it with no lights.
    for o in GROUPS.pop('glass'): o.hide_render = True; o.hide_set(True)
    sizes = {'room': 2048, 'counter': 2048, 'food': 2048, 'taps': 1024, 'stool': 1024, 'bottles': 2048, 'pint': 512, 'coaster': 256, 'lamps': 64, 'name': 256}
    sc.cycles.samples = 32 if QUICK else 192
    joined = {}
    for group, objs in GROUPS.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.convert(target='MESH')          # applies bevels
        if len(objs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = group; joined[group] = o
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='bake')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.003, area_weight=0.0)
        bpy.ops.object.mode_set(mode='OBJECT')
    baked = {}
    for group, o in sorted(joined.items(), key=lambda item: item[0] == 'room'):
        size = sizes[group] // (4 if QUICK else 1)
        img = bpy.data.images.new(group, size, size, alpha=False)
        for m in o.data.materials:
            n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'target'; n.image = img
            m.node_tree.nodes.active = n
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='COMBINED', margin=6)
        img.pack(); baked[group] = img
        for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['target'])
        px = img.pixels[:]
        print('BAKED', group, size, 'mean %.4f' % (sum(px[0::4]) / (len(px) / 4)), flush=True)
    for group, o in joined.items():
        m = bpy.data.materials.new('baked_' + group); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = baked[group]
        e = nt.nodes.new('ShaderNodeEmission'); out = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(t.outputs['Color'], e.inputs['Color']); nt.links.new(e.outputs['Emission'], out.inputs['Surface'])
        o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.material_index = 0
    for o in sc.objects:
        o.select_set(o.type == 'MESH' and not o.hide_get())
    glass = parts['glass']; glass.hide_set(False); glass.hide_render = False; glass.name = 'glass'; glass.select_set(True)
    bpy.ops.export_scene.gltf(filepath=ROOT + ('/3d/pub-scene/quick.glb' if QUICK else '/public/models/pub.glb'), use_selection=True,
                              export_apply=True, export_image_format='WEBP', export_image_quality=82, export_yup=True)
print('DONE')
