"""Decode actual shared-buffer glTF and its proper rigid node placements."""
import json,math
import numpy as np


def read_scene(path):
    doc=json.loads(path.read_text(encoding='utf-8'))
    if doc.get('scene')!=0 or doc['scenes'][0]['nodes']!=[0]:raise ValueError('Unexpected service-cell scene graph')
    root=doc['nodes'][0]
    if any(k in root for k in ['scale','matrix','rotation','translation','mesh']):raise ValueError('Unexpected root transform/mesh')
    if set(root['children'])!={i for i,n in enumerate(doc['nodes']) if 'mesh' in n}:raise ValueError('Unreachable/hidden mesh node')
    buffers=[(path.parent/b['uri']).read_bytes() for b in doc['buffers']]
    def acc(i):
        a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5125:'<u4'}[a['componentType']];n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
        return np.frombuffer(buffers[v['buffer']],dtype=dtype,count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    result={}
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        if 'scale' in node or 'matrix' in node:raise ValueError('Only declared proper rigid instance placements')
        x,y,z,w=node.get('rotation',[0,0,0,1])
        if abs(x*x+y*y+z*z+w*w-1)>1e-10:raise ValueError('Nonunit node rotation')
        r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                    [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                    [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        if abs(np.linalg.det(r)-1)>1e-10:raise ValueError('Improper node transform')
        t=np.array(node.get('translation',[0,0,0]))
        primitive=doc['meshes'][node['mesh']]['primitives'][0]
        p=acc(primitive['attributes']['POSITION'])@r.T+t
        normal=acc(primitive['attributes']['NORMAL'])@r.T
        result[node['name']]=dict(vertices=p[:,[0,2,1]]*[1,-1,1],normals=normal[:,[0,2,1]]*[1,-1,1],
            uv=acc(primitive['attributes']['TEXCOORD_0']),triangles=acc(primitive['indices']).reshape(-1,3),
            moduleId=node['extras'].get('moduleId'),geometrySha256=node['extras']['geometrySha256'],
            materialIndex=primitive['material'],node=node)
    return doc,result
