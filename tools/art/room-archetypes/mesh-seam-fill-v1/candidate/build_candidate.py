"""Apply reviewed public tool; append real glTF patch streams, preserving originals."""
from candidate_lib import *

def patch_component(label,original=None):
 mesh=read(OUT/(label+'.candidate.json'));carrier={'bag-decoded':'bag-production-decoded','duct':'bent-duct-original','duct-before':'bent-duct-original','duct-nudged':'bent-duct-original'}[label]
 old=read(A/'fixtures'/(carrier+'.preview-mesh.json'));new=mesh['triangles'][len(old['triangles']):]
 positions=[];normals=[];uvs=[]
 for face in new:
  for i in face['corners']:
   c=mesh['corners'][i];positions.append(mesh['positions'][c['position']]);normals.append(mesh['normals'][c['normal']]);uvs.append(mesh['uvs'][c['uv']])
 target=OUT/(label+'.gltf');binary=bytearray();views=[];accessors=[]
 def acc(array,kind,ctype):
  array=np.asarray(array,dtype='<f4' if ctype==5126 else '<u4');off=len(binary);data=array.tobytes();binary.extend(data);vi=len(views);views.append(dict(buffer=0,byteOffset=off,byteLength=len(data)));row=dict(bufferView=vi,componentType=ctype,count=len(array),type=kind)
  if kind=='VEC3':row.update(min=array.min(0).tolist(),max=array.max(0).tolist())
  accessors.append(row);return len(accessors)-1
 if original:
  doc=rebase(read(original),original,target);bo=len(doc['buffers']);vo=len(doc['bufferViews']);ao=len(doc['accessors'])
 else:
  doc=dict(asset=dict(version='2.0',generator='Reviewed selected-stitch candidate / no game registration'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=label,mesh=0)],meshes=[dict(name=label,primitives=[])],buffers=[],bufferViews=[],accessors=[],materials=[dict(name='study:bare-metal',pbrMetallicRoughness=dict(baseColorFactor=[.38,.43,.45,1],metallicFactor=.7,roughnessFactor=.55))]);bo=vo=ao=0
  # Nonbag: include actual original streams, with a declared one-point nudge only
  # for the separate nudged example. No cap is added to protected open ends.
  pos=[mesh['positions'][c['position']] for c in old['corners']];nn=[mesh['normals'][c['normal']] for c in old['corners']];uu=[mesh['uvs'][c['uv']] for c in old['corners']]
  at=dict(POSITION=acc(pos,'VEC3',5126),NORMAL=acc(nn,'VEC3',5126),TEXCOORD_0=acc(uu,'VEC2',5126));ind=acc([x for t in old['triangles'] for x in t['corners']],'SCALAR',5125)
  doc['meshes'][0]['primitives'].append(dict(attributes=at,indices=ind,material=0))
 if new:
  at=dict(POSITION=ao+acc(positions,'VEC3',5126),NORMAL=ao+acc(normals,'VEC3',5126),TEXCOORD_0=ao+acc(uvs,'VEC2',5126));ind=ao+acc(list(range(len(positions))),'SCALAR',5125)
 doc['buffers'].append(dict(uri=label+'.patch.bin',byteLength=len(binary)))
 doc['bufferViews'] += [dict(v,buffer=v['buffer']+bo) for v in views]
 doc['accessors'] += [dict(v,bufferView=v['bufferView']+vo) for v in accessors]
 if new:doc['meshes'][0]['primitives'].append(dict(attributes=at,indices=ind,material=0))
 doc.setdefault('extras',{}).update(candidateId='mesh-seam:'+label+'@candidate-1',toolCommit=TOOL,notRegistered=True)
 (OUT/(label+'.patch.bin')).write_bytes(binary);dump(target,doc)
 return target

def room(candidate):
 origin=OLD/'lime-vault-v2.gltf';target=OUT/'room-after.gltf';doc=rebase(read(origin),origin,target)
 pp,aa=gltf(candidate);primitive=copy.deepcopy(pp['meshes'][0]['primitives'][-1]);bo=len(doc['buffers']);vo=len(doc['bufferViews']);ao=len(doc['accessors']);patch_buffer=len(pp['buffers'])-1
 doc['buffers'].append(dict(pp['buffers'][-1],uri=rel((candidate.parent/pp['buffers'][-1]['uri']).resolve(),target.parent)))
 # Append only the patch accessors/views, referencing its unchanged shared buffer.
 chosen=[]
 for i,v in enumerate(pp['bufferViews']):
  if v['buffer']==patch_buffer:chosen.append(i)
 vm={v:vo+i for i,v in enumerate(chosen)};doc['bufferViews'] += [dict(pp['bufferViews'][i],buffer=bo) for i in chosen]
 aids=[i for i,x in enumerate(pp['accessors']) if x['bufferView'] in vm];am={v:ao+i for i,v in enumerate(aids)}
 doc['accessors'] += [dict(pp['accessors'][i],bufferView=vm[pp['accessors'][i]['bufferView']]) for i in aids]
 primitive['attributes']={k:am[v] for k,v in primitive['attributes'].items()};primitive['indices']=am[primitive['indices']]
 count=0
 for node in doc['nodes']:
  if node.get('name','').endswith('/weighted-closed.body'):
   gm=doc['meshes'][node['mesh']];need(len(gm['primitives'])==1,'Original single body primitive');p=copy.deepcopy(primitive);p['material']=gm['primitives'][0]['material'];gm['primitives'].append(p);count+=1
 need(count>0,'Actual closed bag instances selected');doc['asset']['generator']='Artist seam candidate / original room + reviewed patch primitives';dump(target,doc)
 return count

def main():
 tool=source_snapshot();run(['node',Path(__file__).with_name('apply_candidates.mjs'),ROOT,tool],'public-application',600)
 dump(OUT/'duct-before.candidate.json',read(A/'fixtures/bent-duct-original.preview-mesh.json'));patch_component('duct-before')
 target=patch_component('bag-decoded',OLD/'components/weighted-closed-finish-0.gltf');patch_component('duct');patch_component('duct-nudged');count=room(target)
 dump(SRC/'candidate-policy.json',dict(candidateId='lime-kit:weighted-closed@seam-candidate-1',sourceDefinition='lime-kit:weighted-closed@1.0.0',sourceDefinitionChanged=False,toolCommit=TOOL,fixtureCommit='71885ba870ed486f353eb5a7a8ce9c732d7fa378',seams=['C30','C01','C12','C23'],bagMovementM=0,maxBridgeSpanM=.055,originalBuffersUnchanged=True,patchMaterial='lime-kit:sack-cloth',patchUvPolicy='Frozen explicit narrow metric chart; B lip remains a distinct UV render boundary',oldSourcesProtected=True,nativeRegistration=False,sourceEffectsExecuted=False))
 entries=[target,OUT/'room-after.gltf',OUT/'duct.gltf',OUT/'duct-nudged.gltf'];resources=sorted(set(p for x in entries for p in closure(x)))
 dump(OUT/'visual-manifest.json',dict(candidateIdentity='mesh-seam:closed-bag-candidate-1',toolSelection=ref(SRC/'tool-selection.json'),policy=ref(SRC/'candidate-policy.json'),closedInstancesInRoom=count,entries=[ref(p) for p in entries],completeReachableResources=[ref(p) for p in resources],resourceBytes=sum(p.stat().st_size for p in resources),candidateNotAcceptedReplacement=True))
 print(json.dumps(dict(result='pass',closedBagInstances=count,visualResources=len(resources))))
if __name__=='__main__':main()
