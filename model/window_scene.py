"""Blender batch stage. Operates on a separate scene, without source photo pixels."""
from pathlib import Path
import json
import math
import sys

import bpy
from mathutils import Vector
import numpy as np


def material(name, rgb, rough=.43, metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    m.diffuse_color=(*rgb,1)
    return m


def surface(name,vertices,faces,m,collection):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(m)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    collection.objects.link(obj)
    return obj


def building(root,source,collection):
    if source:
        with bpy.data.libraries.load(str(source),link=False) as (library,dest):
            main=[name for name in library.objects if name.startswith('南教学组团') and '主楼' in name]
            if len(main)!=1:raise ValueError('找不到唯一的南教学组团主楼')
            dest.objects=main
        obj=dest.objects[0]
        collection.objects.link(obj)
        if abs(obj.location.x+13.15)>.05 or abs(obj.location.y+64.735)>.05:
            raise ValueError('主楼原点已变化，请重新核对构件坐标')
        return
    geometry=np.fromfile(root/'facade.bin',dtype='<f4').reshape(-1,3)
    start=0
    for name,color,count in json.loads((root/'facade.json').read_text()):
        glass=name.startswith(('window','glass','awning'))
        m=material(name,[.14,.23,.31] if glass else color,.18 if glass else .46,.36 if glass else .12)
        # Consecutive triples are the independently exported triangles.
        n=3*count
        surface(name,geometry[start:start+n].tolist(),np.arange(n).reshape(-1,3).tolist(),m,collection)
        start+=n
    if start!=len(geometry) or start<300:raise ValueError('未读取到完整的主楼几何')


def panel(recipe,coll):
    # Merge boxes by finish. Keep groups separate and editable in the .blend.
    faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
    corners=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
    for key,value in recipe['palette'].items():
        verts=[];polys=[]
        for name,x,y,z,w,d,h in recipe['parts']:
            if key!=name:continue
            k=len(verts)
            verts.extend((x+i*w/2,y+j*d/2,z+l*h/2) for i,j,l in corners)
            polys.extend([k+v for v in f] for f in faces)
        if not verts:continue
        glass=key in ('pane','blue','slate','shade')
        color=[(((value>>bit&255)/255+.055)/1.055)**2.4 for bit in (16,8,0)]
        mat=material('Panel.'+key,color,.21 if glass else .39,.19 if glass else .37)
        obj=surface('Bridge.'+key,verts,polys,mat,coll)
        obj['boxes']=len(verts)//8
        obj['finish']=key


def frame_review():
    # Open the saved review scene at the measured facade, rather than the
    # factory perspective camera over the empty origin of the campus map.
    for obj in bpy.context.scene.objects:obj.select_set(False)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=20
                space.shading.type='SOLID'
                space.shading.color_type='MATERIAL'
                space.overlay.show_overlays=False


def main():
    args=sys.argv[sys.argv.index('--')+1:]
    root=Path(args[0])
    source=Path(args[1]) if len(args)>1 else None
    recipe=json.loads((root/'recipe.json').read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    base=bpy.data.collections.new('01 · 主楼参考')
    changes=bpy.data.collections.new('02 · 横窗候选件')
    scene.collection.children.link(base)
    scene.collection.children.link(changes)
    building(root,source,base)
    panel(recipe,changes)
    changes['proposal']=json.dumps(recipe['proposal'])
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=40 if (root/'fine').exists() else 10
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=760
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=95
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    world=bpy.data.worlds.new('Day')
    world.use_nodes=True
    scene.world=world
    sky=world.node_tree.nodes.get('Background')
    sky.inputs['Color'].default_value=(.66,.79,1,1)
    sky.inputs['Strength'].default_value=1.02
    sun=bpy.data.lights.new('Afternoon','SUN')
    sun.energy=3.1
    sun.angle=.11
    lamp=bpy.data.objects.new('Sun',sun)
    scene.collection.objects.link(lamp)
    lamp.rotation_euler=Vector((.5,.7,-.8)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Teaching · upper entrance')
    cam=bpy.data.objects.new('固定比对机位',data)
    scene.collection.objects.link(cam)
    cam.location=(-13.15,-103,2.3)
    cam.rotation_euler=(Vector((-13.15,-67.37,18.52))-cam.location).to_track_quat('-Z','Y').to_euler()
    data.lens=52
    scene.camera=cam
    # Only the replaceable assembly is exported. Neither the photo nor the
    # original school mesh belongs in the public component.
    for obj in scene.objects:obj.select_set(obj.name in changes.objects)
    bpy.context.view_layer.objects.active=changes.objects[0]
    bpy.ops.export_scene.gltf(filepath=str(root/'panel.glb'),export_format='GLB',
        use_selection=True,export_animations=False,export_cameras=False,export_lights=False,
        export_extras=False,export_yup=True,export_texcoords=False)
    for tag in ('before','after'):
        changes.hide_render=(tag=='before')
        scene.render.filepath=str(root/(tag+'.jpg'))
        bpy.ops.render.render(write_still=True)
    frame_review()
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'review.blend'),compress=True)


if __name__=='__main__':main()
