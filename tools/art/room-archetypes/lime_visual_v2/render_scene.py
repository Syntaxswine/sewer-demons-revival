"""Pinned Blender actual-glTF review renderer. No renderer-side geometry modifiers."""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
import bpy,sys,math,json,hashlib,struct,zlib
import numpy as np
from mathutils import Vector
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from common import ROOT,OUT,DOC,SRC,NAME,sha,dump,read
from decode import decode
VIEWS=[
 dict(id='01-entry-eye',eye=[-.50,-5.65,1.60],target=[0,4.7,1.70],fov=64,label='New study entry-side view / eye1.60m'),
 dict(id='02-return-eye',eye=[.05,5.25,1.60],target=[-.15,-4.8,1.70],fov=64,label='Far approach looking towards the side return'),
 dict(id='03-weighted-sacks',eye=[.15,-2.7,1.65],target=[-1.30,-1.6,1.55],fov=58,label='Weighted, torn and hardened cloth / actual contents'),
 dict(id='04-dry-accumulation',eye=[.02,-3.0,.72],target=[.98,-2.0,.17],fov=58,label='Connected dry banks, small remains and rack feet'),
 dict(id='05-bay-clay',eye=[.20,-3.0,1.70],target=[-1.31,-1.7,1.60],fov=60,label='Neutral/clay representative shelf bay',clay=True),
 dict(id='06-rest-space',eye=[-.15,-.6,1.60],target=[1.10,-2.9,1.0],fov=62,label='Quiet supported shelf-backed space / source rest inert')]
LIGHTS=[
 dict(id='warm-return-key',position=[-2.8,-4.8,2.8],target=[.0,-3.0,1.5],power=550,color=[1.0,.80,.61],size=1.8),
 dict(id='near-shelf-bounce',position=[.1,-3.8,2.6],target=[-1.3,-2.5,1.4],power=45,color=[1,.85,.69],size=2.0),
 dict(id='cool-ceiling-fill',position=[.0,.3,3.8],target=[0,.4,.3],power=85,color=[.60,.70,1.0],size=3.0),
 dict(id='far-legibility-fill',position=[.0,4.9,3.6],target=[0,4.6,1.2],power=15,color=[.65,.72,.92],size=2.0)]
COMMON_LIGHTS=[
 dict(id='common-near',position=[-.65,-2.25,2.65],target=[0,.3,.6],power=160,color=[1,.8,.63],size=1.4),
 dict(id='common-far',position=[.8,1.6,2.65],target=[0,0,.7],power=75,color=[.65,.75,1],size=1.5)]

def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for block in list(bpy.data.materials):
  if block.users==0:bpy.data.materials.remove(block)
def setup(path,clay=False,rig='new',empty=False):
 clear();bpy.ops.import_scene.gltf(filepath=str(path))
 for obj in bpy.context.scene.objects:
  if obj.type=='MESH' and len(obj.modifiers):raise ValueError('No render-only mesh modifiers')
  if obj.type=='MESH':
   # Blender importer keeps glTF coordinates/rigid placements; custom normals are imported.
   obj['review_source']='actual fixed glTF, no evaluated-geometry substitution'
 if clay:
  mat=bpy.data.materials.new('review-neutral-clay');mat.use_nodes=True
  bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.38,.36,.32,1);bsdf.inputs['Roughness'].default_value=.96
  for obj in bpy.context.scene.objects:
   if obj.type=='MESH':
    for i in range(len(obj.data.materials)):obj.data.materials[i]=mat
 _,expected,_=decode(path);by={m['id']:m for m in expected};errors=[]
 actual={o.name:o for o in bpy.context.scene.objects if o.type=='MESH'}
 if set(actual)!=set(by):raise ValueError('Imported node closure differs from fixed glTF')
 for name,obj in actual.items():
  obj.data.calc_loop_triangles()
  if len(obj.data.loop_triangles)!=len(by[name]['triangles']):raise ValueError('Imported triangle count differs '+name)
  points=np.array([obj.matrix_world @ v.co for v in obj.data.vertices])
  want=by[name]['vertices'];error=float(max(np.max(np.abs(points.min(0)-want.min(0))),np.max(np.abs(points.max(0)-want.max(0)))))
  if error>2e-5:raise ValueError('Imported world bounds differ '+name)
  errors.append(error)
 removed=0
 if empty:
  architecture=set(read(OUT/'production-architecture.json')['meshes'])
  for name,obj in list(actual.items()):
   if name not in architecture:bpy.data.objects.remove(obj,do_unlink=True);removed+=1
 scene=bpy.context.scene;scene['removed_contents_meshes']=removed
 scene['verified_import_meshes']=len(actual);scene['maximum_decoded_import_bounds_delta_m']=max(errors)
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=871009;scene.cycles.use_animated_seed=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=True
 if hasattr(scene.cycles,'denoiser'):scene.cycles.denoiser='OPENIMAGEDENOISE'
 if hasattr(scene.cycles,'denoising_use_gpu'):scene.cycles.denoising_use_gpu=False
 scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=4;scene.cycles.glossy_bounces=2;scene.render.threads_mode='FIXED';scene.render.threads=4
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False
 for prop in scene.render.bl_rna.properties:
  if prop.identifier.startswith('use_stamp') and prop.type=='BOOLEAN':setattr(scene.render,prop.identifier,False)
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 world=bpy.data.worlds.new('declared-review-environment');world.use_nodes=True;scene.world=world
 nodes=world.node_tree.nodes;nodes.clear();output=nodes.new('ShaderNodeOutputWorld');mix=nodes.new('ShaderNodeMixShader');lp=nodes.new('ShaderNodeLightPath')
 ambient=nodes.new('ShaderNodeBackground');ambient.inputs['Color'].default_value=(.24,.27,.34,1);ambient.inputs['Strength'].default_value=.07
 background=nodes.new('ShaderNodeBackground');background.inputs['Color'].default_value=(.008,.009,.011,1);background.inputs['Strength'].default_value=1
 world.node_tree.links.new(lp.outputs['Is Camera Ray'],mix.inputs[0]);world.node_tree.links.new(ambient.outputs[0],mix.inputs[1]);world.node_tree.links.new(background.outputs[0],mix.inputs[2]);world.node_tree.links.new(mix.outputs[0],output.inputs[0])
 for light in (COMMON_LIGHTS if rig=='common' else LIGHTS):
  data=bpy.data.lights.new(light['id'],'AREA');data.energy=light['power'];data.color=light['color'];data.shape='DISK';data.size=light['size'];obj=bpy.data.objects.new(light['id'],data);scene.collection.objects.link(obj);obj.location=light['position'];obj.rotation_euler=(Vector(light['target'])-obj.location).to_track_quat('-Z','Y').to_euler()
 return scene
def normalize_png(path):
 # Encoding-only step: discard wall-clock/render-time text and Exif.
 # IDAT pixels, IHDR, colour/profile and other chunks remain byte-for-byte intact.
 raw=path.read_bytes();out=bytearray(raw[:8]);offset=8;before=hashlib.sha256();after=hashlib.sha256()
 while offset<len(raw):
  n=struct.unpack('>I',raw[offset:offset+4])[0];kind=raw[offset+4:offset+8];chunk=raw[offset:offset+n+12]
  payload=raw[offset+8:offset+8+n]
  if zlib.crc32(kind+payload)&0xffffffff!=struct.unpack('>I',chunk[-4:])[0]:raise ValueError('PNG CRC')
  if kind==b'IDAT':before.update(payload)
  if kind not in [b'tEXt',b'zTXt',b'iTXt',b'eXIf']:
   out.extend(chunk)
   if kind==b'IDAT':after.update(payload)
  offset+=n+12
 if offset!=len(raw) or before.digest()!=after.digest():raise ValueError('Pixel-stream normalization changed')
 path.write_bytes(out);return before.hexdigest()

def render(view,path,output,early=False,clay=False,rig='new',empty=False):
 scene=setup(path,clay or view.get('clay',False),rig,empty);data=bpy.data.cameras.new('recorded-review-camera');data.type='PERSP';data.sensor_fit='VERTICAL';data.sensor_height=24;data.lens=24/(2*math.tan(math.radians(view['fov'])/2));data.clip_start=.025;data.clip_end=100
 obj=bpy.data.objects.new('recorded-review-camera',data);scene.collection.objects.link(obj);obj.location=view['eye'];obj.rotation_euler=(Vector(view['target'])-obj.location).to_track_quat('-Z','Y').to_euler();scene.camera=obj
 scene.render.resolution_x=1280 if early else 1536;scene.render.resolution_y=854 if early else 1024;scene.render.resolution_percentage=100
 scene.cycles.samples=16 if early else 32
 output.parent.mkdir(parents=True,exist_ok=True);scene.render.filepath=str(output);bpy.ops.render.render(write_still=True)
 pixelhash=normalize_png(output)
 return dict(**{k:v for k,v in view.items() if k!='clay'},path=output.resolve().relative_to(ROOT).as_posix(),sha256=sha(output),resolution=[scene.render.resolution_x,scene.render.resolution_y],samples=scene.cycles.samples,clay=clay or view.get('clay',False),sourceScene=dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path)),rig=rig,empty=empty,removedMeshCount=scene['removed_contents_meshes'],pngIdatSha256=pixelhash,geometryModifierCount=0,importedMeshCount=scene['verified_import_meshes'],maximumImportBoundsDeltaM=scene['maximum_decoded_import_bounds_delta_m'])
def main():
 import argparse
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 ap=argparse.ArgumentParser();ap.add_argument('--early',action='store_true');ap.add_argument('--only');ap.add_argument('--comparisons',action='store_true');a=ap.parse_args(args)
 if a.early:
  rows=[render(VIEWS[0],OUT/'room.gltf',ROOT/'tmp/early-v2/entry-eye.png',True),render(VIEWS[4],OUT/'room.gltf',ROOT/'tmp/early-v2/bay-clay.png',True)]
  dump(ROOT/'tmp/early-v2/render-record.json',dict(scope='Early actual-export work in progress, not final delivery',views=rows,lights=LIGHTS,blenderVersion=bpy.app.version_string));return
 rows=read(DOC/'view-provenance.json')['views'] if a.comparisons else []
 for v in ([] if a.comparisons else VIEWS):
  if a.only and a.only!=v['id']:continue
  rows.append(render(v,OUT/'room.gltf',DOC/'views'/f"{v['id']}.png"))
 if a.only:return
 # Honest controlled pair: both actual old/new exports in the same new renderer, pose and light.
 baseline=dict(id='baseline-pose',eye=[.12,-2.55,1.60],target=[.15,1.7,1.30],fov=70,label='Exact c1 camera, new common review renderer/light')
 oldpath=ROOT/'assets/room-archetypes/lime-vault-detailed-v1/room.gltf'
 if a.comparisons:
  rows=[r for r in rows if r['id'] not in ['baseline-old','baseline-new','baseline-pose','empty-new-entry']]
  for r in rows:r.update(rig='new',empty=False,removedMeshCount=0)
 rows.append(render(dict(baseline,id='baseline-old'),oldpath,DOC/'views/old-common-pose-light.png',rig='common'))
 rows.append(render(dict(baseline,id='baseline-new'),OUT/'room.gltf',DOC/'views/new-common-pose-light.png',rig='common'))
 if not a.comparisons:rows.append(render(dict(**{k:v for k,v in VIEWS[0].items() if k!='id'},id='new-entry-clay'),OUT/'room.gltf',DOC/'views/new-entry-clay.png',clay=True))
 rows.append(render(dict(**{k:v for k,v in VIEWS[0].items() if k!='id'},id='empty-new-entry'),OUT/'room.gltf',DOC/'views/empty-new-entry.png',empty=True))
 order=[v['id'] for v in VIEWS]+['baseline-old','baseline-new','new-entry-clay','empty-new-entry']
 rows=sorted(rows,key=lambda r:order.index(r['id']))
 dump(DOC/'view-provenance.json',dict(schemaVersion=1,renderer='Pinned Blender4.5.17 LTS Cycles CPU',views=rows,lights=LIGHTS,commonLights=COMMON_LIGHTS,environment=dict(diffuseColor=[.24,.27,.34],strength=.07,cameraRayBackground=[.008,.009,.011]),colorManagement='AgX / Medium High Contrast / exposure0 / gamma1',threads=4,seed=871009,adaptiveSampling=False,denoise='OpenImageDenoise CPU',geometryModifiers=False,pngEncodingPolicy='Lossless container normalization removes wall-clock/render-time text and Exif; pixel/colour chunks unchanged.',sourceEffectsImplemented=False,limits=['Actual glTF imports; no concept/image retouch or render-only geometry.','Review rig and renderer, not story lamps or installed-game conformance.','Old common-light pair rerenders old exact glTF; original c1 PNGs remain untouched and are shown separately.']))
if __name__=='__main__':main()
