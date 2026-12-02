"""Package-relative actual meshes, separate from strict parts definitions.

Nautilus (x,y,h) -> glTF (x,h,y). This axis swap reverses handedness,
so exported index winding is reversed. Proper quarter turns use exact 0/+1/-1
matrices rather than a rounded quaternion. No scale/mirror/mesh fitting.
"""
import copy,json,math
import numpy as np
from common import *

def quarter(q):
 return np.array([[[1,0,0],[0,1,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,1]],[[0,1,0],[-1,0,0],[0,0,1]]][q],float)
S=np.array([[1,0,0],[0,0,1],[0,1,0]],float)
def placement(transform,mount=0):
 r=S@quarter(transform['quarterTurns'])@S
 t=S@np.array([transform['x'],transform['y'],transform['h']+mount])
 m=np.eye(4);m[:3,:3]=r;m[:3,3]=t
 return m.T.reshape(-1).tolist()

def component(key,meshes):
 directory=OUT/'components';directory.mkdir(exist_ok=True)
 data=bytearray();views=[];accessors=[];nodes=[];gmeshes=[]
 roles=sorted({m['material'] for m in meshes});old=read(SRC/'selected-materials.json')
 materials=[];images=[];textures=[]
 for role in roles:
  m=copy.deepcopy(next(m for m in old['materials'] if m['name']==role));m['name']='lime-kit:'+role
  for target in [m['pbrMetallicRoughness'].get('baseColorTexture'),m.get('normalTexture')]:
   if not target:continue
   origin=old['images'][old['textures'][target['index']]['source']]['uri'].split('/')[-1]
   target['index']=len(textures);textures.append(dict(source=len(images)));images.append(dict(uri='../materials/'+origin))
  materials.append(m)
 def accessor(a,typ,component_type):
  a=np.asarray(a,dtype='<u4' if component_type==5125 else '<f4')
  while len(data)%4:data.append(0)
  offset=len(data);raw=a.tobytes();data.extend(raw);view=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=len(raw)))
  entry=dict(bufferView=view,componentType=component_type,count=len(a),type=typ)
  if typ=='VEC3':entry.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  accessors.append(entry);return len(accessors)-1
 for m in meshes:
  p=accessor(np.asarray(m['vertices'])[:,[0,2,1]],'VEC3',5126)
  n=accessor(np.asarray(m['normals'])[:,[0,2,1]],'VEC3',5126)
  u=accessor(m['uv'],'VEC2',5126);i=accessor(np.asarray(m['triangles'])[:,[0,2,1]].reshape(-1),'SCALAR',5125)
  gmeshes.append(dict(name=m['id'],primitives=[dict(attributes=dict(POSITION=p,NORMAL=n,TEXCOORD_0=u),indices=i,material=roles.index(m['material']))]))
  nodes.append(dict(name=m['id'],mesh=len(gmeshes)-1,extras=dict(componentId=key,queryPartId=m.get('queryPartId'))))
 doc=dict(asset=dict(version='2.0',generator='Artist native kit actual mesh export v1'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=gmeshes,buffers=[dict(uri=key+'.bin',byteLength=len(data))],bufferViews=views,accessors=accessors,materials=materials,images=images,textures=textures)
 (directory/(key+'.bin')).write_bytes(data);dump(directory/(key+'.gltf'),doc)
 return ref(directory/(key+'.gltf'))

def scene(name,instances):
 result=dict(asset=dict(version='2.0',generator='Native-kit rigid composition v1'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],buffers=[],bufferViews=[],accessors=[],materials=[],images=[],textures=[])
 for inst in instances:
  key=inst['definition']['id'].split(':',1)[1];doc=read(OUT/'components'/(key+'.gltf'))
  offsets={k:len(result[k]) for k in ['nodes','meshes','buffers','bufferViews','accessors','materials','images','textures']}
  for b in doc['buffers']:result['buffers'].append(dict(b,uri='components/'+b['uri']))
  for b in doc['bufferViews']:result['bufferViews'].append(dict(b,buffer=b['buffer']+offsets['buffers']))
  for a in doc['accessors']:result['accessors'].append(dict(a,bufferView=a['bufferView']+offsets['bufferViews']))
  for im in doc['images']:result['images'].append(dict(im,uri='materials/'+im['uri'].split('/')[-1]))
  for tex in doc['textures']:result['textures'].append(dict(tex,source=tex['source']+offsets['images']))
  for mat in doc['materials']:
   mat=copy.deepcopy(mat)
   for target in [mat['pbrMetallicRoughness'].get('baseColorTexture'),mat.get('normalTexture')]:
    if target:target['index']+=offsets['textures']
   result['materials'].append(mat)
  for mesh in doc['meshes']:
   mesh=copy.deepcopy(mesh)
   for prim in mesh['primitives']:
    prim['attributes']={k:v+offsets['accessors'] for k,v in prim['attributes'].items()};prim['indices']+=offsets['accessors'];prim['material']+=offsets['materials']
   result['meshes'].append(mesh)
  for node in doc['nodes']:result['nodes'].append(dict(node,name=inst['id']+'/'+node['name'],mesh=node['mesh']+offsets['meshes']))
  root=len(result['nodes']);result['nodes'].append(dict(name=inst['id'],matrix=placement(inst['transform'],inst['parameters'].get('mountH',0)),children=[i+offsets['nodes'] for i in doc['scenes'][0]['nodes']],extras=dict(definition=inst['definition'],parameters=inst['parameters'])))
  result['scenes'][0]['nodes'].append(root)
 # Repeated references are real shared buffers. Keep one URI and remap views;
 # this is resource deduplication, not an inferred GPU/CPU benefit.
 unique=[];mapping={};uris={}
 for i,b in enumerate(result['buffers']):
  if b['uri'] not in uris:uris[b['uri']]=len(unique);unique.append(b)
  mapping[i]=uris[b['uri']]
 for view in result['bufferViews']:view['buffer']=mapping[view['buffer']]
 result['buffers']=unique
 dump(OUT/(name+'.gltf'),result)
 return result

def decoded(path):
 doc=read(path);buffers=[(path.parent/b['uri']).read_bytes() for b in doc['buffers']]
 def acc(i):
  a=doc['accessors'][i];b=doc['bufferViews'][a['bufferView']];size={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  return np.frombuffer(buffers[b['buffer']],dtype='<f4' if a['componentType']==5126 else '<u4',count=a['count']*size,offset=b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,size).astype(float if a['componentType']==5126 else int)
 result=[]
 def walk(i,parent):
  node=doc['nodes'][i];m=parent@np.asarray(node.get('matrix',np.eye(4).T.reshape(-1)),float).reshape(4,4).T
  need(abs(np.linalg.det(m[:3,:3])-1)==0,'Proper exact rigid matrix')
  if 'mesh' in node:
   for prim in doc['meshes'][node['mesh']]['primitives']:
    v=acc(prim['attributes']['POSITION'])@m[:3,:3].T+m[:3,3]
    n=acc(prim['attributes']['NORMAL'])@m[:3,:3].T
    result.append(dict(id=node['name'],vertices=v[:,[0,2,1]],normals=n[:,[0,2,1]],uv=acc(prim['attributes']['TEXCOORD_0']),triangles=acc(prim['indices']).reshape(-1,3)[:,[0,2,1]],extras=node.get('extras',{})))
  for child in node.get('children',[]):walk(child,m)
 for i in doc['scenes'][doc.get('scene',0)]['nodes']:walk(i,np.eye(4))
 return result
