
"""Actual glTF byte decoder. Every rendered object is an exported proper rigid instance."""
import math,json
import numpy as np
from common import ROOT,OUT,read
def decode(path=OUT/'room.gltf'):
 doc=read(path);buffers=[(path.parent/b['uri']).read_bytes() for b in doc['buffers']]
 def accessor(i):
  a=doc['accessors'][i];b=doc['bufferViews'][a['bufferView']]
  count={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']];dt={5126:'<f4',5125:'<u4'}[a['componentType']]
  assert b.get('byteStride') is None and a.get('sparse') is None
  return np.frombuffer(buffers[b['buffer']],dt,count=a['count']*count,offset=b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],count).astype(float if a['componentType']==5126 else int)
 meshes=[]
 for node in doc['nodes']:
  if 'mesh' not in node:continue
  if any(k in node for k in ['scale','matrix']):raise ValueError('No scale or reflection')
  x,y,z,w=node.get('rotation',[0,0,0,1])
  rot=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
  if abs(np.linalg.det(rot)-1)>1e-10:raise ValueError('Improper transform')
  for prim in doc['meshes'][node['mesh']]['primitives']:
   vv=accessor(prim['attributes']['POSITION'])@rot.T+node.get('translation',[0,0,0]);nn=accessor(prim['attributes']['NORMAL'])@rot.T
   meshes.append(dict(id=node['name'],vertices=vv[:,[0,2,1]]*[1,-1,1],normals=nn[:,[0,2,1]]*[1,-1,1],uv=accessor(prim['attributes']['TEXCOORD_0']),triangles=accessor(prim['indices']).reshape(-1,3),extra=node.get('extras',{}),materialIndex=prim['material']))
 return doc,meshes,accessor
