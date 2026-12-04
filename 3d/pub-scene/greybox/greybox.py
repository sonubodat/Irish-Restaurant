# Rough layout of the pub scene: shapes and camera stops only, no materials or detail.
import bpy, math, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, rgb):
    m = bpy.data.materials.new(name); m.diffuse_color = (*rgb, 1); return m
wood, dark, cream = mat('wood', (.22, .1, .04)), mat('dark', (.03, .015, .01)), mat('cream', (.8, .7, .48))
green, brass, grey = mat('green', (.012, .08, .045)), mat('brass', (.6, .36, .04)), mat('grey', (.35, .35, .35))

def put(name, m, bevel=0.0):
    o = bpy.context.object; o.name = name; o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3
    return o
def box(name, m, size, loc, bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = put(name, m, bevel); o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return o
def cyl(name, m, r, h, loc, r2=None, rot=(0, 0, 0), bevel=0.015):
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    return put(name, m, bevel)
def ball(name, m, loc, scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=loc); o = put(name, m); o.scale = scale; return o

# room and counter (top at z = 0)
box('floor', dark, (16, 10, .2), (0, 0, -3.6))
box('wall', green, (16, .2, 8), (0, 2.6, .4))
box('counter_top', wood, (9, 2.2, .22), (0, 0, -.11), .06)
box('counter_front', dark, (8.8, .2, 3.2), (0, -.8, -1.8))
for i in range(-4, 5): box('panel%d' % i, wood, (.75, .06, 2.4), (i * .97, -.93, -1.8), .04)
# pint
cyl('pint_stout', dark, .27, .98, (0, -.2, .49), .38)
cyl('pint_head', cream, .385, .26, (0, -.2, 1.11), .38, bevel=.06)
# stew and soda bread
cyl('plate', cream, .72, .06, (-2.35, -.15, .03))
cyl('bowl', green, .34, .34, (-2.5, -.1, .23), .55)
cyl('stew', wood, .5, .06, (-2.5, -.1, .39))
for k, (x, y) in enumerate([(-2.65, -.2), (-2.4, 0), (-2.35, -.25)]): ball('chunk%d' % k, brass, (x, y, .43), (.1, .1, .07))
ball('soda_bread', brass, (-1.55, -.35, .2), (.36, .36, .22))
box('score_a', cream, (.5, .05, .04), (-1.55, -.35, .42), 0); box('score_b', cream, (.05, .5, .04), (-1.55, -.35, .42), 0)
# taps
box('tap_base', dark, (1.7, .45, .14), (2.35, .35, .07))
for i, x in enumerate((1.85, 2.35, 2.85)):
    cyl('tap_column%d' % i, brass, .08, 1.15, (x, .35, .7))
    cyl('tap_spout%d' % i, brass, .045, .35, (x, .17, 1.12), rot=(math.radians(90), 0, 0))
    cyl('tap_handle%d' % i, (dark, green, cream)[i], .07, .55, (x, .35, 1.55), .1)
# stool in front of the counter
cyl('stool_seat', wood, .6, .18, (-1.1, -2.1, -1.35), bevel=.07)
for i in range(4):
    a = math.radians(45 + 90 * i)
    cyl('stool_leg%d' % i, dark, .07, 2.15, (-1.1 + .36 * math.cos(a), -2.1 + .36 * math.sin(a), -2.45))
bpy.ops.mesh.primitive_torus_add(major_radius=.42, minor_radius=.04, location=(-1.1, -2.1, -2.8)); put('stool_ring', brass)
# back shelves with plain bottles, and two hanging lamps
for z in (.9, 2.0):
    box('shelf%d' % int(z * 10), wood, (6.4, .45, .1), (0, 2.3, z))
    for i in range(17):
        x = -2.9 + i * .36; h = .38 + .16 * ((i * 7) % 3) / 2
        cyl('bottle%d_%d' % (int(z * 10), i), (green, dark, brass, grey)[(i * 5) % 4], .11, h, (x, 2.28, z + .05 + h / 2))
        cyl('neck%d_%d' % (int(z * 10), i), cream, .04, .16, (x, 2.28, z + .05 + h + .08))
for x in (-1.9, 1.9):
    cyl('cord%d' % int(x), dark, .02, 1.6, (x, .6, 3.9)); cyl('lamp%d' % int(x), brass, .45, .35, (x, .6, 2.95), .12)

# camera stops: empty = what to look at, camera = where from. shift moves the subject off centre for the text.
stops = [('1_hero', (0, -.2, .55), (0, -8.6, 2.0), 55, -.2),
         ('2_kitchen', (-2.1, -.2, .3), (-1.7, -5.0, 2.3), 74, .2),
         ('3_taps', (2.35, .3, .85), (1.2, -5.2, 1.7), 62, -.2),
         ('4_stool', (-1.1, -1.6, -1.2), (1.4, -8.0, .9), 55, .2)]
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_shadows = True
sc.display.light_direction = (-.4, -.5, .75)
sc.view_settings.view_transform = 'Standard'
sc.view_settings.exposure = 0.7
sc.render.resolution_x, sc.render.resolution_y = 1280, 800
cams = []
for name, look, pos, lens, shift in stops:
    e = bpy.data.objects.new('look_' + name, None); e.location = look; sc.collection.objects.link(e)
    cam = bpy.data.cameras.new('cam_' + name); cam.lens = lens; cam.shift_x = shift
    c = bpy.data.objects.new('cam_' + name, cam); c.location = pos; sc.collection.objects.link(c)
    c.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cams.append((name, c))
sc.camera = cams[0][1]
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/greybox.blend', compress=True)
bpy.ops.export_scene.gltf(filepath=OUT + '/greybox.glb', export_cameras=True, export_apply=True)
for name, c in cams:
    sc.camera = c; sc.render.filepath = OUT + '/stop_' + name + '.png'
    bpy.ops.render.render(write_still=True)
print('DONE', len([o for o in sc.objects if o.type == 'MESH']), 'meshes')
