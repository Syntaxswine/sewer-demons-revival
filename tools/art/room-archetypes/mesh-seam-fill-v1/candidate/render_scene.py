"""Actual exported glTF views. No mesh modifiers, retouch or repair in the renderer."""
import sys,math,struct,zlib
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from candidate_lib import *
import bpy
from mathutils import Vector

def B(p):return Vector((p[0],-p[1],p[2]))
def png(path):
 b=path.read_bytes();o=bytearray(b[:8]);i=8
 while i<len(b):
  n=struct.unpack('>I',b[i:i+4])[0];k=b[i+4:i+8];chunk=b[i:i+12+n]
  need(zlib.crc32(chunk[4:-4])&0xffffffff==struct.unpack('>I',chunk[-4:])[0],'PNG CRC')
  if k not in [b'tEXt',b'eXIf',b'zTXt',b'iTXt']:o.extend(chunk)
  i+=12+n
 path.write_bytes(o)
def main():
 need(bpy.app.version==(4,5,17) and bpy.app.build_hash==b'2f5ec98689b8','Pinned Blender')
 plan=read(SRC/'render-plan.json');args=sys.argv[sys.argv.index('--')+1:];v=next(x for x in plan['views'] if x['id']==args[args.index('--view')+1]);source=ROOT/v['scene']
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(source))
 objects=[o for o in bpy.context.scene.objects if o.type=='MESH'];need(all(len(o.modifiers)==0 for o in objects),'No geometry modifiers')
 if v['mode'] in ['clay','wire']:
  mat=bpy.data.materials.new('review-'+v['mode']);mat.use_nodes=True;nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.47,.43,.36,1);bs.inputs['Roughness'].default_value=.88
  if v['mode']=='wire':
   wire=nodes.new('ShaderNodeWireframe');wire.use_pixel_size=True;wire.inputs['Size'].default_value=.8;mix=nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.22,.18,.14,1);mix.inputs[2].default_value=(.07,.8,.85,1);mat.node_tree.links.new(wire.outputs[0],mix.inputs[0]);mat.node_tree.links.new(mix.outputs[0],bs.inputs['Base Color']);mat.node_tree.links.new(wire.outputs[0],bs.inputs['Emission Strength']);bs.inputs['Emission Color'].default_value=(.03,.45,.5,1)
  for o in objects:
   for i in range(len(o.data.materials)):o.data.materials[i]=mat
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=871009;scene.cycles.use_animated_seed=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=True;scene.cycles.denoiser='OPENIMAGEDENOISE';scene.cycles.denoising_use_gpu=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=4;scene.cycles.glossy_bounces=2
 scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.resolution_x=v['resolution'][0];scene.render.resolution_y=v['resolution'][1];scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 world=bpy.data.worlds.new('same-fixed-review-world');world.use_nodes=True;scene.world=world;world.node_tree.nodes['Background'].inputs['Color'].default_value=(*v['environment']['color'],1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=v['environment']['strength']
 for light in v['lights']:
  l=bpy.data.lights.new(light['id'],'AREA');l.energy=light['energy'];l.color=light['color'];l.shape='DISK';l.size=light['size'];o=bpy.data.objects.new(light['id'],l);scene.collection.objects.link(o);o.location=B(light['position']);o.rotation_euler=(B(light['target'])-o.location).to_track_quat('-Z','Y').to_euler()
 cam=bpy.data.cameras.new('same-pose-review');o=bpy.data.objects.new('same-pose-review',cam);scene.collection.objects.link(o);o.location=B(v['position']);o.rotation_euler=(B(v['target'])-o.location).to_track_quat('-Z','Y').to_euler();cam.clip_start=.03;cam.clip_end=100;cam.lens_unit='FOV';cam.angle=math.radians(v['fovDeg']);scene.camera=o
 target=DOC/'views'/(v['id']+'.png');target.parent.mkdir(parents=True,exist_ok=True);scene.render.filepath=str(target);bpy.ops.render.render(write_still=True);png(target)
 dump(DOC/'view-records'/(v['id']+'.json'),dict(**v,image=ref(target),sceneIdentity=ref(source),rendererSource=ref(Path(__file__)),meshObjects=len(objects),importedTriangles=sum(len(o.data.polygons) for o in objects),modifiers=0,hiddenMeshes=[],retouched=False,wireMode='Shader displays actual triangle edges, no geometry mutation' if v['mode']=='wire' else None))
if __name__=='__main__':main()
