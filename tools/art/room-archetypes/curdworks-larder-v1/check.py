"""Check the actual decoded visual grade and the single pallet solid."""
import json

import numpy as np

from build import ASSETS, ROOT, read, reference
from visual import decoded, placement

manifest = read(ASSETS / 'joined.manifest.json')
entry, = manifest['arrangements']
for r in [manifest['sourceData'], manifest['doorDefinition'], entry['document'], entry['recipe'],
          *manifest['visualResources'], *(c['definition'] for c in manifest['components'])]:
    assert reference(ROOT/r['path']) == r, r['path']
source=read(ROOT/manifest['sourceData']['path'])
for r in [source['original'], *source['selectedArt']]:
    assert reference(ROOT/r['path']) == r

recipe=read(ROOT/entry['recipe']['path'])
document=read(ROOT/entry['document']['path'])
gltf=read(ROOT/entry['scene']['path'])
nodes={gltf['nodes'][index]['name']:gltf['nodes'][index] for index in gltf['scenes'][gltf['scene']]['nodes']}
assert len(nodes)==len(recipe['instances'])==253
assert document['instances'][:-1]==recipe['instances'] and document['instances'][-1]['id']=='larder-return'
for instance in recipe['instances']:
    n=nodes[instance['id']]
    assert n['matrix']==placement(instance['transform'], instance['parameters'].get('mountH',0))
    assert n['extras']['definition']==instance['definition']
    assert n['extras']['visualVariant']==recipe['visualSelections'][instance['id']]

meshes=decoded(ROOT/entry['scene']['path'])
grade=[m for m in meshes if m['id'].startswith('larder-grade/grade.flag.')]
assert len(grade)==20
points=np.concatenate([m['vertices'] for m in grade])
top, bottom, rise=(recipe['grade'][k] for k in ['topY','bottomY','riseM'])
error=float(np.max(np.abs(points[:,2]-rise*np.clip((points[:,1]-bottom)/(top-bottom),0,1))))
assert error<2e-7  # Float32 encoding of the measured plane.
for j in range(5):
    row=grade[j*4:j*4+4]
    assert row[0]['vertices'][:,0].min()==6 and row[-1]['vertices'][:,0].max()==8
    for a,b in zip(row,row[1:]):
        assert a['vertices'][:,0].max()==b['vertices'][:,0].min()
    if j:
        assert grade[(j-1)*4]['vertices'][:,1].max()==row[0]['vertices'][:,1].min()
assert points[:,1].max()==5 and abs(points[:,1].min()-bottom)<2e-7

instance=next(i for i in recipe['instances'] if i['id']=='larder-pallet')
component=next(c for c in manifest['components'] if c['id']==instance['definition']['id'])
solid,=read(ROOT/component['definition']['path'])['parts']
assert solid['type']=='solid' and solid['id']=='heap'
heap=[m['vertices'] for m in meshes if m['id'].startswith('larder-pallet/')]
assert len(heap)>50
lower=np.array([solid['bounds']['min'][k]+instance['transform'][k] for k in ['x','y','h']])
upper=np.array([solid['bounds']['max'][k]+instance['transform'][k] for k in ['x','y','h']])
points=np.concatenate(heap)
assert np.array_equal(points.min(0),lower) and np.array_equal(points.max(0),upper)
assert lower[0]>7.5 and lower[2]==0
assert len([i for i in recipe['instances'] if ':spoiled-' in i['definition']['id']])==52
assert all(np.isfinite(m['vertices']).all() and np.isfinite(m['normals']).all() for m in meshes)
print(json.dumps({'rigidInstances':len(nodes),'gradePanels':len(grade),'decodedGradeMaxDeltaM':error,
                  'palletMeshNodes':len(heap),'palletNativeSolids':1, 'worldBounds':[lower.tolist(),upper.tolist()]}))
