"""Actual imported component bay. Declared review camera/light only."""
import sys
sys.dont_write_bytecode=True
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy,json,math,hashlib,struct,zlib
import numpy as np
from mathutils import Vector
from common import *
from visual import decoded
from visual_v2 import VOUT,VSRC,VDOC
PLAN=read(VSRC/'render-plan.json')
PREVIEW='--preview' in sys.argv
TARGET=(ROOT/'tmp/native-visual-v2-preview') if PREVIEW else VDOC
SAMPLES=PLAN['previewSamples'] if PREVIEW else PLAN['samples']
RESOLUTION=PLAN['previewResolution'] if PREVIEW else PLAN['resolution']
VIEWS=PLAN['views'];LIGHTS=PLAN['lights'];NEUTRAL_LIGHTS=PLAN['neutralLights']

def B(p):return Vector((p[0],-p[1],p[2]))
def normalise_png(path):
 data=path.read_bytes();need(data[:8]==b'\x89PNG\r\n\x1a\n','PNG signature');out=bytearray(data[:8]);offset=8;idats=[]
 while offset<len(data):
  n=struct.unpack('>I',data[offset:offset+4])[0];kind=data[offset+4:offset+8];chunk=data[offset:offset+n+12]
  need(len(chunk)==n+12 and zlib.crc32(chunk[4:-4])&0xffffffff==struct.unpack('>I',chunk[-4:])[0],'PNG CRC')
  if kind==b'IDAT':idats.append(chunk[8:-4])
  if kind not in [b'tEXt',b'eXIf',b'zTXt',b'iTXt']:out.extend(chunk)
  offset+=n+12
 path.write_bytes(out);return hashlib.sha256(b''.join(idats)).hexdigest()
def setup(view):
 clay=view['clay']
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 path=VOUT/(view['scene']+'.gltf');expected=decoded(path)
 bpy.ops.import_scene.gltf(filepath=str(path))
 objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
 need(len(objects)==len(expected),'Actual imported mesh count')
 need(sum(len(o.data.polygons) for o in objects)==sum(len(m['triangles']) for m in expected),'Actual imported triangle count')
 actual=np.concatenate([np.array([o.matrix_world@v.co for v in o.data.vertices]) for o in objects])
 vv=np.concatenate([m['vertices'] for m in expected]);vv[:,1]*=-1
 delta=max(float(np.max(np.abs(actual.min(0)-vv.min(0)))),float(np.max(np.abs(actual.max(0)-vv.max(0)))))
 need(delta<2e-5,'Blender imported bounds, rendering observation only')
 need(all(len(o.modifiers)==0 for o in objects),'No renderer-only geometry modifiers')
 hidden=[]
 if view.get('cutaway'):
  for o in objects:
   root=o.name.split('/',1)[0]
   if root.startswith(('roof','wr','ur')) or root=='cap-near':o.hide_render=True;hidden.append(o.name)
  need(hidden,'Explicit cutaway selects actual imported mesh names')
 if clay:
  mat=bpy.data.materials.new('neutral-clay');mat.diffuse_color=(.47,.43,.36,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.47,.43,.36,1);bs.inputs['Roughness'].default_value=.88
  for o in objects:
   for i in range(len(o.data.materials)):o.data.materials[i]=mat
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=SAMPLES;scene.cycles.seed=871009;scene.cycles.use_animated_seed=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=True
 if hasattr(scene.cycles,'denoiser'):scene.cycles.denoiser='OPENIMAGEDENOISE'
 if hasattr(scene.cycles,'denoising_use_gpu'):scene.cycles.denoising_use_gpu=False
 scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=4;scene.cycles.glossy_bounces=2
 scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.resolution_x=RESOLUTION[0];scene.render.resolution_y=RESOLUTION[1];scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 world=bpy.data.worlds.new('review-neutral-background');world.use_nodes=True;scene.world=world
 world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.27,.34,1);environment=PLAN['originalEnvironment'] if view['rig']=='original-v1' else PLAN['environment']
 world.node_tree.nodes['Background'].inputs['Strength'].default_value=environment['strength']
 rig=(PLAN['originalLights'] if view['scene']=='lime-vault-v2' else PLAN['originalNeutralLights']) if view['rig']=='original-v1' else (LIGHTS if view['scene']=='lime-vault-v2' else NEUTRAL_LIGHTS)
 for light in rig:
  lamp=bpy.data.lights.new(light['id'],'AREA');lamp.energy=light['energy'];lamp.color=light['color'];lamp.shape='DISK';lamp.size=light['size']
  o=bpy.data.objects.new(light['id'],lamp);scene.collection.objects.link(o);o.location=B(light['position']);o.rotation_euler=(B(light['target'])-o.location).to_track_quat('-Z','Y').to_euler()
 return scene,len(objects),delta,hidden
def main():
 need(bpy.app.version==(4,5,17) and bpy.app.build_hash==b'2f5ec98689b8','Exact Blender version/build')
 rows=[];(TARGET/'views').mkdir(parents=True,exist_ok=True)
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 wanted=args[args.index('--view')+1] if '--view' in args else None
 for v in VIEWS:
  if wanted and v['id']!=wanted:continue
  scene,count,delta,hidden=setup(v)
  camera=bpy.data.cameras.new('actual-size-review-camera');o=bpy.data.objects.new('actual-size-review-camera',camera);scene.collection.objects.link(o);o.location=B(v['position']);o.rotation_euler=(B(v['target'])-o.location).to_track_quat('-Z','Y').to_euler();scene.camera=o
  camera.clip_start=.03;camera.clip_end=100
  if 'orthoScale' in v:camera.type='ORTHO';camera.ortho_scale=v['orthoScale']
  else:camera.type='PERSP';camera.lens_unit='FOV';camera.angle=math.radians(v['fovDeg'])
  target=TARGET/'views'/(v['id']+'.png');scene.render.filepath=str(target);bpy.ops.render.render(write_still=True);idat=normalise_png(target)
  rows.append(dict(**v,path=target.relative_to(ROOT).as_posix(),sha256=sha(target),pngIdatSha256=idat,resolution=RESOLUTION,samples=SAMPLES,preview=PREVIEW,hiddenActualMeshNames=hidden,importedMeshCount=count,maximumImportBoundsDeltaM=delta,sourceScene=ref(VOUT/(v['scene']+'.gltf'))))
 for row in rows:dump(TARGET/'view-records'/(row['id']+'.json'),row)
 if wanted:return
 dump(TARGET/'view-provenance.json',dict(renderer='Pinned Blender4.5.17 LTS / Cycles CPU',views=rows,lights=LIGHTS,neutralLights=NEUTRAL_LIGHTS,seed=871009,samples=SAMPLES,threads=4,geometryModifiers=False,groundReceiverAdded=False,bodyClearanceIsSeparate=True,environment=PLAN['environment'],coordinateConversion='native(x,y,h) -> glTF(x,h,y) -> Blender(x,-y,h)',limits=['Offline actual export views; not an engine presenter/workshop/native-play proof.','No source effects, exterior support or extra walking floor.','Only neutral-storage-cutaway hides explicitly listed imported meshes; all other views retain every scene mesh.']))
if __name__=='__main__':main()
