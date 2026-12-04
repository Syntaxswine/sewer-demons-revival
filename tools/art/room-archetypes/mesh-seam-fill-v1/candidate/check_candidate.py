"""Independent actual-float32, exact incidence and populated-scene checks; no repair."""
from candidate_lib import *
from collections import defaultdict
from fractions import Fraction as F
import argparse

def edges(mesh,aliases=None):
 aliases=aliases or list(range(len(mesh['positions'])));ee=defaultdict(list)
 for t in mesh['triangles']:
  ids=[aliases[mesh['corners'][c]['position']] for c in t['corners']]
  for a,b in zip(ids,ids[1:]+ids[:1]):ee[tuple(sorted((a,b)))].append((a,b))
 return ee

def check_mesh(label,carrier,selection):
 original=read(A/'fixtures'/(carrier+'.preview-mesh.json'));candidate=read(OUT/(label+'.candidate.json'));select=read(S/'selections'/(selection+'.json'));seams=select.get('seams',[select]);old=len(original['triangles']);need(candidate['positions']==original['positions'],'All original positions locked')
 for k in ['normals','uvs','corners','triangles']:need(candidate[k][:len(original[k])]==original[k],'Original pool/triangle values exact '+k)
 aliases=list(range(len(original['positions'])))
 for seam in seams:
  chosen=set(seam['selected']['A']+seam['selected']['B'])
  for group in seam['endpointAliases']:
   ids=group['positions'];rep=min(x for x in ids if x in chosen)
   need(all(original['positions'][i]==original['positions'][rep] for i in ids),'Exact declared endpoint aliases')
   for i in ids:aliases[i]=rep
 before=edges(original,aliases);after=edges(candidate,aliases);selected=set()
 for seam in seams:
  for tag in ['A','B']:
   chain=[aliases[i] for i in seam['selected'][tag]]
   for a,b in zip(chain,chain[1:]):
    key=tuple(sorted((a,b)));need(len(before[key])==1 and len(after[key])==2,'Every selected edge exactly closed')
    need(after[key][0]==tuple(reversed(after[key][1])),'Opposite closure winding');selected.add(key)
  for a,b in zip(seam['selected']['A'],seam['selected']['B']):need(sum((F(x)-F(y))**2 for x,y in zip(original['positions'][a],original['positions'][b]))<=F(seam['maxBridgeSpanM'])**2,'Exact bridge span')
 oldboundary={k for k,v in before.items() if len(v)==1};newboundary={k for k,v in after.items() if len(v)==1}
 need(newboundary==oldboundary-selected,'No unselected boundary filled or new open edge')
 for key,vals in after.items():
  if key not in before:need(len(vals)==2 and vals[0]==tuple(reversed(vals[1])),'Internal patch edge exactly paired')
 pp=np.asarray(candidate['positions']);need(np.array_equal(pp.min(0),np.asarray(original['positions']).min(0)) and np.array_equal(pp.max(0),np.asarray(original['positions']).max(0)),'Original bounds exact')
 for t in candidate['triangles'][old:]:
  v=[[F(x) for x in candidate['positions'][candidate['corners'][i]['position']]] for i in t['corners']];a=[x-y for x,y in zip(v[1],v[0])];b=[x-y for x,y in zip(v[2],v[0])]
  need(any(x!=0 for x in [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]),'Actual nondegenerate patch face')
 return dict(label=label,inputFaces=old,addedFaces=len(candidate['triangles'])-old,selectedEdgesClosed=len(selected),unchangedOtherLogicalBoundaryEdges=len(newboundary),movedPositions=0,entireMeshWatertight=False)

def exported():
 path=OUT/'bag-decoded.gltf';doc,acc=gltf(path);original=OLD/'components/weighted-closed-finish-0.gltf';od,oa=gltf(original);candidate=read(OUT/'bag-decoded.candidate.json');input=read(A/'fixtures/bag-production-decoded.preview-mesh.json');prim=doc['meshes'][0]['primitives'][-1]
 need(len(doc['meshes'][0]['primitives'])==2,'Original body + actual patch primitive')
 for m,om in zip(doc['meshes'],od['meshes']):need(m['primitives'][0]==om['primitives'][0],'Original primitive accessor/material identities')
 for field,typ in [('POSITION','positions'),('NORMAL','normals'),('TEXCOORD_0','uvs')]:
  index=prim['attributes'][field];got=acc(index);expected=[]
  for t in candidate['triangles'][len(input['triangles']):]:
   for c in t['corners']:
    c=candidate['corners'][c];expected.append(candidate[typ][c[{'positions':'position','normals':'normal','uvs':'uv'}[typ]]])
  need(np.array_equal(got,np.asarray(expected,dtype='<f4')),'Actual rounded patch stream '+field)
  if typ=='positions':need(np.array_equal(got,np.asarray(expected)),'Actual patch positions already exact float32; no collapse or gap introduced')
 need(np.array_equal(acc(prim['indices']).ravel(),np.arange(360)),'Actual patch indices and winding')
 for i,b in enumerate(od['buffers']):need((path.parent/doc['buffers'][i]['uri']).read_bytes()==(original.parent/b['uri']).read_bytes(),'Original geometry buffer bytes')
 for i,im in enumerate(od['images']):need((path.parent/doc['images'][i]['uri']).read_bytes()==(original.parent/im['uri']).read_bytes(),'Original image bytes')
 return dict(positions=360,triangles=120,appendedBufferBytes=(OUT/'bag-decoded.patch.bin').stat().st_size,originalBufferAndImageBytesExact=True,positionsUseOnlyOriginalFloat32Values=True,normalsExactFloat32OriginalLipValues=True,uvsExplicitlyRoundedToFloat32=True)

def populated():
 # Existing exact slab/support + segment-box routines operate on the NEW decoded
 # composition. No new mesh ever becomes standing support.
 native=ROOT/'tools/art/room-archetypes/lime-vault-native-kit-v1';sys.path.insert(0,str(native))
 from visual import decoded,quarter
 from geom import bounds
 from check_bay import clear,top_triangles
 from support_exact import full_support
 before=decoded(OLD/'lime-vault-v2.gltf');after=decoded(OUT/'room-after.gltf');need(len(after)==len(before)+21,'21 real instance patch primitives')
 oldby={m['id']:m for m in before};newgroups=defaultdict(list)
 for m in after:newgroups[m['id']].append(m)
 floors=[];blocks=[];patches=[]
 for m in after:
  b=bounds(m['vertices'])
  if m['extras']['queryPartId']=='deck':floors+=top_triangles(m,0)
  else:blocks.append(b)
  if m['id'].endswith('/weighted-closed.body') and len(m['triangles'])==120:
   patches.append(m);v=m['vertices'];old=oldby[m['id']]['vertices'];need(np.all(v.min(0)>=old.min(0)) and np.all(v.max(0)<=old.max(0)),'Patch stays inside exact transformed original bounds')
  else:
   old=oldby[m['id']]
   for k in ['vertices','normals','uv','triangles']:need(np.array_equal(m[k],old[k]),'Other actual decoded geometry/attribute exact '+m['id']+'/'+k)
 recipe=read(OLD_SRC/'lime-vault-v2.recipe.json');checks=[]
 for name,r,h in [('ordinary-body',.25,1.75),('full-lane',.5,2.4)]:
  route=recipe['ordinaryAndLaneRoute']
  for direction,points in [('forward',route),('reverse',route[::-1])]:need(clear(points,blocks,floors,r,h),'New populated actual route '+name);checks.append(dict(envelope=name,direction=direction))
  for pad in recipe['pads']:need(clear([pad['point'],pad['point']],blocks,floors,r,h),'Own-side pad '+pad['id']);checks.append(dict(envelope=name,pad=pad['id']))
 need(clear(recipe['ordinaryRestRoute'],blocks,floors,.25,1.75),'Existing ordinary rest access still clear; rest unexecuted')
 transforms=[]
 for q in range(4):
  rot=quarter(q);translation=np.array([11.,-7.,3.]);tf=[(np.column_stack([f,np.zeros(3)])@rot.T+translation)[:,:2] for f in floors];tb=[]
  for bb in blocks:
   lo=list(bb['min'].values());hi=list(bb['max'].values());corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]]);tb.append(bounds(corners@rot.T+translation))
  points=(np.asarray(recipe['ordinaryAndLaneRoute'])@rot.T+translation).tolist()
  for r,h in [(.25,1.75),(.5,2.4)]:
   need(clear(points,tb,tf,r,h) and clear(points[::-1],tb,tf,r,h),'Actual patch proper turns / separate positive evidence floor')
   transforms.append(dict(quarterTurns=q,translation=translation.tolist(),radiusM=r,heightM=h,directedSweeps=2,mappedEvidenceFloorH=3,nativeFloorMap=None))
 contacts=[]
 for c in recipe['contacts']:
  if not any(m['id'].startswith(c['instanceId']+'/') and len(m['triangles'])==120 for m in patches):continue
  board=oldby[c['supportInstanceId']+'/'+c['boardNode']];plane=float(board['vertices'][:,2].max());tri=top_triangles(board,plane)
  combined=np.concatenate([m['vertices'] for id,mm in newgroups.items() if id.startswith(c['instanceId']+'/') for m in mm]);lo=combined.min(0);hi=combined.max(0)
  need(lo[2]==plane and full_support([lo[0],lo[1],hi[0],hi[1]],tri),'Actual complete repaired load remains backed and in contact')
  contacts.append(dict(instanceId=c['instanceId'],support=c['supportInstanceId'],decodedContactH=plane,structuralCapacityProved=False))
 negative=[]
 thin=dict(min=dict(x=5,y=9,h=0),max=dict(x=7,y=9+2**-40,h=2.5));need(not clear(recipe['ordinaryAndLaneRoute'],blocks+[thin],floors,.25,1.75),'Thin obstacle refused');negative.append('positive-thin-blocker')
 over=dict(min=dict(x=5,y=9,h=2),max=dict(x=7,y=9.1,h=2.1));need(clear(recipe['ordinaryAndLaneRoute'],blocks+[over],floors,.25,1.75) and not clear(recipe['ordinaryAndLaneRoute'],blocks+[over],floors,.5,2.4),'Body versus full lane distinct');negative.append('body-clear-full-lane-blocked')
 need(not clear([[6,3.9,0],[6,4.5,0]],blocks,floors,.25,1.75),'Outside support refused');negative.append('unbuilt-exterior')
 return dict(decodedMeshes=len(after),patchInstances=len(patches),checks=checks,ordinaryRestAccess=True,contacts=contacts,properTransforms=transforms,refusals=negative,fullLane=dict(widthM=1,heightM=2.4),ordinaryBody=dict(radiusM=.25,heightM=1.75),newStandingFloors=0,sourceEffectsExecuted=False)

def main():
 rows=[check_mesh(*x) for x in [('bag-decoded','bag-production-decoded','bag-production-decoded'),('bag-production','bag-production-authoring','bag-production-authoring'),('bag-dense','bag-dense-authoring','bag-dense-authoring'),('duct','bent-duct-original','bent-duct')]]
 ex=exported();room=populated()
 dump(OUT/'geometry-checks.json',dict(result='pass',independentScope='Exact Fraction area/incidence/span and actual decoded stream/finite support/populated envelopes; no second repair algorithm',carriers=rows,exported=ex,populated=room,wholeMeshIntersectionClaim=False,sourceEntryOrSdkAuthority=False))
 print(json.dumps(dict(result='pass',carriers=rows,roomPatches=room['patchInstances'])))
if __name__=='__main__':main()
