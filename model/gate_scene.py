"""Blender 4.3+. Isolated south gate study. Loads only trusted model geometry."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from window_scene import material, surface, frame_review

CX, CZ = -15.85, 9.435
WIDTH, HEIGHT = 6.08, 1.898


def original(source, context, previous):
    with bpy.data.libraries.load(str(source), link=False) as (lib, dest):
        gate = [s for s in lib.objects if '校门与校名' in s]
        building = [s for s in lib.objects if s.startswith('南教学组团') and '主楼' in s]
        if len(gate) != 1:
            raise ValueError('未定位到唯一的南门模型')
        dest.objects = gate + building[:1]
    obj = dest.objects[0]
    context.objects.link(obj)
    if len(dest.objects) > 1:
        context.objects.link(dest.objects[1])
    bpy.context.view_layer.update()
    mesh = obj.data
    verts = [obj.matrix_world @ v.co for v in mesh.vertices]
    sign, rest = [], []
    for face in mesh.polygons:
        name = mesh.materials[face.material_index].name
        is_sign = name in ('bronze', 'gold', '#134371') and all(
            verts[j].y < -144.1 for j in face.vertices)
        (sign if is_sign else rest).append(face)
    indices = {j for face in sign for j in face.vertices}
    if not indices:
        raise ValueError('校牌材质与原版不一致')
    for k, low, high in [(0,CX-WIDTH/2,CX+WIDTH/2), (2,CZ-HEIGHT/2,CZ+HEIGHT/2)]:
        if (abs(min(verts[j][k] for j in indices)-low) > .005 or
                abs(max(verts[j][k] for j in indices)-high) > .005):
            raise ValueError('原校牌安装位置已变化')
    for faces, col, name in [(rest, context, '南门 · 原钢架和门柱'), (sign, previous, '原校牌')]:
        ids = sorted({j for f in faces for j in f.vertices})
        mapping = {j: i for i,j in enumerate(ids)}
        part = bpy.data.meshes.new(name)
        part.from_pydata([verts[j] for j in ids], [], [[mapping[j] for j in f.vertices] for f in faces])
        for m in mesh.materials:
            part.materials.append(m)
        for f, src in zip(part.polygons, faces):
            f.material_index = src.material_index
            f.use_smooth = src.use_smooth
        part.update()
        col.objects.link(bpy.data.objects.new(name, part))
    bpy.data.objects.remove(obj, do_unlink=True)


def relief(obs, col):
    w, h = WIDTH*obs['span'][0], HEIGHT*obs['span'][1]
    border = material('青铜包边', (.213,.071,.012), .42, .52)
    gild = material('边饰 · 暗金', (.51,.218,.042), .36, .57)
    bronze = material('包边阴线', (.15,.052,.01), .44, .48)
    blue = material('匾心 · 蓝釉', (.002,.054,.193), .36, .10)
    letters = material('校名 · 金铜', (.71,.296,.047), .34, .58)

    def block(name, x, y, z, dx, dy, dz, mat, bevel=.006):
        points = [(CX+x+i*dx/2, y+j*dy/2, CZ+z+k*dz/2)
                  for k in (-1,1) for j in (-1,1) for i in (-1,1)]
        faces = [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
        obj = surface(name, points, faces, mat, col)
        mod = obj.modifiers.new('倒角','BEVEL')
        mod.width = bevel
        mod.segments = 3

    block('匾座',0,-144.297,0,WIDTH,.344,HEIGHT,bronze,.026)
    block('匾心',0,-144.476,0,w+.025,.046,h+.025,blue)
    dx, dz = (WIDTH-w)/2, (HEIGHT-h)/2
    for sign in (-1,1):
        block('横框',0,-144.489,sign*(h+dz)/2,WIDTH,.066,dz,border)
        block('竖框',sign*(w+dx)/2,-144.489,0,dx,.066,h,border)
        for width,height in [(WIDTH-.065,HEIGHT-.065),(w+.028,h+.028)]:
            block('框线',0,-144.529,sign*height/2,width+.02,.024,.024,gild)
            block('框线',sign*width/2,-144.529,0,.024,.024,height,gild)

    # A reversible approximation of the raised lattice. Only the position
    # of the four frame edges and character contours comes from measurement.
    wire = bpy.data.curves.new('菱纹','CURVE')
    wire.dimensions = '3D'
    wire.bevel_depth = .008
    wire.bevel_resolution = 1
    wire.materials.append(gild)
    col.objects.link(bpy.data.objects.new('菱纹 · 示意', wire))

    def loop(points):
        spline = wire.splines.new('POLY')
        spline.points.add(len(points)-1)
        for p,(x,z) in zip(spline.points, points):
            p.co = CX+x, -144.526, CZ+z, 1
        spline.use_cyclic_u = True

    for side in (-1,1):
        for horizontal in (True, False):
            extent, thick = (w,dz) if horizontal else (h,dx)
            base = side*((h if horizontal else w)+thick)/2
            count = round(extent/(thick*.45))
            step = extent/count
            for i in range(count):
                mid = (i+.5)*step-extent/2
                pts = [(mid+u*step*.78, base+v*thick*.32) for u,v in [(-1,0),(0,1),(1,0),(0,-1)]]
                loop(pts if horizontal else [(v,u) for u,v in pts])
        for s in (-1,1):
            for scale in (.26,.13):
                loop([(side*(w+dx)/2+u*scale*dx, s*(h+dz)/2+v*scale*dz)
                      for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]])

    for char, glyph in zip('大同一中', obs['glyphs'], strict=True):
        curve = bpy.data.curves.new(char, 'CURVE')
        curve.dimensions = '2D'
        curve.fill_mode = 'BOTH'
        curve.extrude = .029
        curve.bevel_depth = .005
        curve.bevel_resolution = 2
        curve.materials.append(letters)
        for path in glyph['paths']:
            # Round pixel stair steps without changing the order of the strokes.
            path = [(x*(1-t)+u*t, y*(1-t)+v*t)
                    for (x,y),(u,v) in zip(path,path[1:]+path[:1]) for t in (.17,.83)]
            spline = curve.splines.new('POLY')
            spline.points.add(len(path)-1)
            for p,(x,y) in zip(spline.points, path):
                if not (0 < x < 1 and 0 < y < 1):
                    raise ValueError('字形轮廓超出匾心')
                p.co = (x-.5)*w, (.5-y)*h, 0, 1
            spline.use_cyclic_u = True
        obj = bpy.data.objects.new('校名 · '+char, curve)
        obj.location = CX, -144.526, CZ
        obj.rotation_euler.x = math.pi/2
        col.objects.link(obj)


def main():
    root, source = map(Path, sys.argv[sys.argv.index('--')+1:])
    obs = json.loads((root/'observation.json').read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    base, old, candidate = [bpy.data.collections.new(n) for n in
                            ('01 · 校门原景','02 · 原校牌','03 · 试修校牌（待复核）')]
    for col in (base,old,candidate):
        scene.collection.children.link(col)
    original(source, base, old)
    relief(obs, candidate)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 40 if (root/'fine').exists() else 10
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 97
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('天空')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs['Color'].default_value = (.72,.84,1,1)
    sky.inputs['Strength'].default_value = 1.1
    sun = bpy.data.lights.new('日光','SUN')
    sun.energy = 3.8
    sun.angle = .16
    light = bpy.data.objects.new('日光',sun)
    scene.collection.objects.link(light)
    light.rotation_euler = Vector((.62,.88,-.64)).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    for obj in scene.objects:
        obj.select_set(obj.name in candidate.objects)
    bpy.context.view_layer.objects.active = candidate.objects[0]
    bpy.ops.export_scene.gltf(filepath=str(root/'plaque.glb'), export_format='GLB',
        use_selection=True, export_apply=True, export_animations=False, export_cameras=False,
        export_lights=False, export_extras=False, export_yup=True, export_texcoords=False)

    for prefix, title, pos, target, lens in [
        ('gate-', '校门 · 街道视角', (CX-1.4,-174,2.6), (CX,-144.48,8.9), 55),
        ('', '校门 · 正面特写', (CX,-160,8.65), (CX,-144.48,CZ), 67)]:
        scene.render.resolution_x, scene.render.resolution_y = (1600,720)
        cam = bpy.data.objects.new(title, bpy.data.cameras.new(title))
        scene.collection.objects.link(cam)
        cam.location = pos
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.lens = lens
        scene.camera = cam
        for tag in ('before','after'):
            old.hide_render = tag=='after'
            candidate.hide_render = tag=='before'
            scene.render.filepath = str(root/(prefix+tag+'.jpg'))
            bpy.ops.render.render(write_still=True)
    old.hide_viewport = True
    frame_review()
    scene.render.filepath = '//preview.jpg'
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'review.blend'), compress=True)


if __name__ == '__main__':
    main()
