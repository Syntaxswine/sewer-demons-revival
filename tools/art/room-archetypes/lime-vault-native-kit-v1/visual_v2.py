"""Full-kit finish entries; strict native definitions remain separate.

Native(x,y,h)->glTF(x,h,y), with reversed winding. UV finish variants never
change the metre dimensions or the rigid placement of an instance.
"""
import copy,os
import numpy as np
from common import *
from visual import placement,decoded,quarter

VOUT=OUT/'visual-v2'
VSRC=SRC/'visual-v2'
VDOC=DOC/'visual-v2'

def uri(path,parent):return os.path.relpath(path,parent).replace('\\','/')

def component(key,variant,meshes,materials):
 directory=VOUT/'components';directory.mkdir(parents=True,exist_ok=True)
 binary=bytearray();views=[];accessors=[];nodes=[];gmeshes=[]
 roles=sorted({m['material'] for m in meshes});mats=[];images=[];textures=[]
 for role in roles:
  source=materials['roles'][role];mat=copy.deepcopy(source['pbr']);mat['name']='lime-kit:'+role
  for field,refkey in [('pbrMetallicRoughness','color'),('normalTexture','normal')]:
   if refkey not in source:continue
   resource=source[refkey];texture=len(textures);textures.append(dict(source=len(images)));images.append(dict(uri=uri(ROOT/resource['path'],directory)))
   if field=='pbrMetallicRoughness':mat[field]['baseColorTexture']=dict(index=texture)
   else:mat[field]=dict(index=texture,scale=source.get('normalScale',.3))
  mats.append(mat)
 def acc(a,kind,ctype):
  array=np.asarray(a,dtype='<u4' if ctype==5125 else '<f4')
  while len(binary)%4:binary.append(0)
  offset=len(binary);data=array.tobytes();binary.extend(data);vi=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=len(data)))
  item=dict(bufferView=vi,componentType=ctype,count=len(array),type=kind)
  if kind=='VEC3':item.update(min=array.min(0).tolist(),max=array.max(0).tolist())
  accessors.append(item);return len(accessors)-1
 for m in meshes:
  p=acc(np.asarray(m['vertices'])[:,[0,2,1]],'VEC3',5126);n=acc(np.asarray(m['normals'])[:,[0,2,1]],'VEC3',5126);uv=acc(m['uv'],'VEC2',5126);ind=acc(np.asarray(m['triangles'])[:,[0,2,1]].reshape(-1),'SCALAR',5125)
  gmeshes.append(dict(name=m['id'],primitives=[dict(attributes=dict(POSITION=p,NORMAL=n,TEXCOORD_0=uv),indices=ind,material=roles.index(m['material']))]))
  extra=dict(componentId=key,visualVariant=variant,queryPartId=m['queryPartId'])
  if 'innerRowCount' in m:extra['innerRowCount']=m['innerRowCount']
  nodes.append(dict(name=m['id'],mesh=len(gmeshes)-1,extras=extra))
 doc=dict(asset=dict(version='2.0',generator='Artist native kit full finish v2'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=gmeshes,buffers=[dict(uri=variant+'.bin',byteLength=len(binary))],bufferViews=views,accessors=accessors,materials=mats,images=images,textures=textures)
 (directory/(variant+'.bin')).write_bytes(binary);dump(directory/(variant+'.gltf'),doc)
 return ref(directory/(variant+'.gltf'))

def scene(name,recipe,records):
 path=VOUT/(name+'.gltf');by={c['id']:c for c in records}
 out=dict(asset=dict(version='2.0',generator='Native kit v2 rigid finish composition'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],buffers=[],bufferViews=[],accessors=[],materials=[],images=[],textures=[])
 for inst in recipe['instances']:
  c=by[inst['definition']['id']];choice=recipe['visualSelections'][inst['id']];selected=next(v for v in c['visualVariants'] if v['id']==choice);source=ROOT/selected['visual']['path'];doc=read(source)
  offsets={k:len(out[k]) for k in ['nodes','meshes','buffers','bufferViews','accessors','materials','images','textures']}
  for b in doc['buffers']:out['buffers'].append(dict(b,uri=uri((source.parent/b['uri']).resolve(),path.parent)))
  for b in doc['bufferViews']:out['bufferViews'].append(dict(b,buffer=b['buffer']+offsets['buffers']))
  for a in doc['accessors']:out['accessors'].append(dict(a,bufferView=a['bufferView']+offsets['bufferViews']))
  for im in doc['images']:out['images'].append(dict(im,uri=uri((source.parent/im['uri']).resolve(),path.parent)))
  for tx in doc['textures']:out['textures'].append(dict(tx,source=tx['source']+offsets['images']))
  for mat in doc['materials']:
   mat=copy.deepcopy(mat)
   for target in [mat['pbrMetallicRoughness'].get('baseColorTexture'),mat.get('normalTexture')]:
    if target:target['index']+=offsets['textures']
   out['materials'].append(mat)
  for gm in doc['meshes']:
   gm=copy.deepcopy(gm)
   for prim in gm['primitives']:
    prim['attributes']={k:v+offsets['accessors'] for k,v in prim['attributes'].items()};prim['indices']+=offsets['accessors'];prim['material']+=offsets['materials']
   out['meshes'].append(gm)
  for node in doc['nodes']:out['nodes'].append(dict(node,name=inst['id']+'/'+node['name'],mesh=node['mesh']+offsets['meshes']))
  root=len(out['nodes']);out['nodes'].append(dict(name=inst['id'],matrix=placement(inst['transform'],inst['parameters'].get('mountH',0)),children=[j+offsets['nodes'] for j in doc['scenes'][0]['nodes']],extras=dict(definition=inst['definition'],parameters=inst['parameters'],visualVariant=choice)))
  out['scenes'][0]['nodes'].append(root)
 unique=[];remap={};uris={}
 for i,b in enumerate(out['buffers']):
  if b['uri'] not in uris:uris[b['uri']]=len(unique);unique.append(b)
  remap[i]=uris[b['uri']]
 for view in out['bufferViews']:view['buffer']=remap[view['buffer']]
 out['buffers']=unique;dump(path,out);return ref(path)
