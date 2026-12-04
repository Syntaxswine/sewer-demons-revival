"""Selected immutable fixtures only. No stitch/cap implementation or repair output."""
import sys,subprocess,math,posixpath
from collections import defaultdict
import numpy as np
from common import *
NATIVE='lime-vault-native-kit-v1'
def original(path,copy_name=None):
 if (ROOT/'.git').exists():
  data=subprocess.check_output(['git','show',BASE+':'+path],cwd=ROOT)
  oid=subprocess.check_output(['git','rev-parse',BASE+':'+path],cwd=ROOT).decode().strip()
 else:
  known=[]
  def collect(v):
   if isinstance(v,dict):
    if v.get('selectedFromCommit')==BASE and 'gitBlobId' in v:known.append(v)
    for x in v.values():collect(x)
   elif isinstance(v,list):
    for x in v:collect(x)
  collect(read(SRC/'sources.json'));row=next(v for v in known if v['path']==path)
  data=(ROOT/path).read_bytes();oid=row['gitBlobId'];need(hashlib.sha256(data).hexdigest()==row['sha256'],'Git-free immutable input hash')
  need(hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==oid,'Git-free original blob identity')
 row=dict(path=path,gitBlobId=oid,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),selectedFromCommit=BASE)
 if copy_name:
  p=SRC/'originals'/copy_name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);row['copy']=ref(p)
 return row,data
def edges(mesh):
 result=defaultdict(list)
 for face,t in enumerate(mesh['triangles']):
  ids=t['corners']
  for ca,cb in zip(ids,ids[1:]+ids[:1]):
   a=mesh['corners'][ca]['position'];b=mesh['corners'][cb]['position']
   result[tuple(sorted((a,b)))].append(dict(face=face,fromPoint=a,toPoint=b))
 return result
def preview(id,m):
 # Exact provisional shape relayed by Architect, not a frozen independent API.
 return dict(schemaVersion=1,id=id,units='m',positions=np.asarray(m['vertices'])[:,[0,2,1]].tolist(),normals=np.asarray(m['normals'])[:,[0,2,1]].tolist(),uvs=np.asarray(m['uv']).tolist(),corners=[dict(position=i,normal=i,uv=i) for i in range(len(m['vertices']))],triangles=[dict(corners=[int(t[0]),int(t[2]),int(t[1])],material='lime-kit:sack-cloth') for t in m['triangles']])
def boundary(mesh,A,B,id,maxspan):
 p=np.asarray(mesh['positions']);ee=edges(mesh);half=[];directions={}
 for tag,chain in [('A',A),('B',B)]:
  ds=[]
  for a,b in zip(chain,chain[1:]):
   rows=ee[tuple(sorted((a,b)))];need(len(rows)==1,'Selected actual boundary')
   h=rows[0];ds.append(1 if h['fromPoint']==a else -1);half.append(dict(chain=tag,**h,requiredPatchHalfEdge=[h['toPoint'],h['fromPoint']]))
  need(len(set(ds))==1,'Consistent source chain orientation');directions[tag]=ds[0]
 need(directions['A']==-directions['B'],'Opposite original boundary winding')
 aliases=[]
 for label,j in [('start',0),('end',len(A)-1)]:
  need(np.array_equal(p[A[j]],p[B[j]]),'Exact coincident endpoint')
  group=np.where(np.all(p==p[A[j]],axis=1))[0].tolist()
  aliases.append(dict(end=label,positions=group,exactPosition=p[A[j]].tolist(),renderCornerMerge=False))
 gap=np.linalg.norm(p[A]-p[B],axis=1)
 triangles=p[np.asarray([[mesh['corners'][c]['position'] for c in t['corners']] for t in mesh['triangles']])]
 lo=np.minimum(p[A].min(0),p[B].min(0));hi=np.maximum(p[A].max(0),p[B].max(0))
 near=int((np.all(triangles.max(1)>=lo,axis=1)&np.all(triangles.min(1)<=hi,axis=1)).sum())
 attr=[]
 for j,(a,b) in enumerate(zip(A,B)):
  attr.append(dict(positionA=a,positionB=b,normalA=mesh['normals'][a],normalB=mesh['normals'][b],uvA=[1.,j/(len(A)-1)],uvB=[1.+float(gap[j])/.75,j/(len(A)-1)],material='lime-kit:sack-cloth'))
 return dict(id=id,operationIntent='stitch',selected=dict(A=A,B=B),winding='a-forward' if directions['A']==-1 else 'b-forward',originalBoundaryDirections=directions,sourceHalfEdges=half,endpointAliases=aliases,endRules=dict(start='shared',end='shared'),maxBridgeSpanM=maxspan,maxNudgeM=0,allOriginalPositionsLocked=True,measuredMaximumGapM=float(gap.max()),newCornerAttributeScaffold=attr,originalTrianglesIntersectingSeamAabb=near,estimatedBaseAddedFaces=2*(len(A)-1)-2,addedFacesActuallyConstructed=0)
def bag_selection(mesh,nu,nv):
 stride=nu+1;size=stride*(nv+1);rows=[]
 for i in range(4):
  A=[(i+1)*size+j*stride+nu for j in range(nv+1)];B=[((i+1)%4+1)*size+j*stride for j in range(nv+1)]
  rows.append(boundary(mesh,A,B,f'C{i}{(i+1)%4}',.055))
 return dict(kind='artist-selected-seams-v1',lockedPositions=list(range(len(mesh['positions']))),contactPositionIds=[i for i,p in enumerate(mesh['positions']) if p[1]==0],silhouetteConstraint='All original positions locked; future patch must remain inside the original AABB',schemaStatus='Request intent pending the fixed reviewed Coder types',meshId=mesh['id'],first=['C30'],completeExplicitOrder=['C30','C01','C12','C23'],seams=rows,allOtherBoundariesProtected=True,rawIndexBoundaryEdges=sum(len(v)==1 for v in edges(mesh).values()),wholeMeshWatertightnessClaim=False,repairApplied=False)
def duct():
 ts=[0,.03,.09,.18,.31,.46,.62,.73,.84,.94,1.];nu=13;v=[];uv=[];tri=[]
 for t in ts:
  gap=.04*math.sin(math.pi*t) if t not in [0,1] else 0.;cx=.08*math.sin(math.pi*t);cz=.30+.05*math.sin(2*math.pi*t)
  for i in range(nu+1):
   a=math.pi/2+gap+(2*math.pi-2*gap)*i/nu
   if i==nu and t in [0,1]:a=math.pi/2
   v.append([cx+.24*math.cos(a),1.1*t,cz+.24*math.sin(a)]);uv.append([2*i/nu,t])
 for j in range(len(ts)-1):
  for i in range(nu):
   a=j*(nu+1)+i;b=a+1;c=b+nu+1;d=a+nu+1;tri += [[a,c,b],[a,d,c]]
 p=np.asarray(v);ns=np.zeros_like(p)
 for f in tri:
  a,b,c=p[f];n=np.cross(b-a,c-a)
  for i in f:ns[i]+=n
 ns/=np.linalg.norm(ns,axis=1,keepdims=True)
 mesh=preview('bent-duct-original',dict(vertices=v,normals=ns.tolist(),uv=uv,triangles=tri))
 for t in mesh['triangles']:t['material']='study:bare-metal'
 A=[j*(nu+1)+nu for j in range(len(ts))];B=[j*(nu+1) for j in range(len(ts))]
 s=boundary(mesh,A,B,'duct-longitudinal-split',.025);s['nonuniformLongitudinalSamples']=ts
 for j,row in enumerate(s['newCornerAttributeScaffold']):
  row.update(uvA=[2.,ts[j]],uvB=[2.+float(np.linalg.norm(np.asarray(mesh['positions'][A[j]])-mesh['positions'][B[j]]))/(2*math.pi*.24),ts[j]],material='study:bare-metal')
 s.update(protectedOpenEnds=[dict(id='near',positions=list(range(nu+1)),capRequested=False),dict(id='far',positions=list(range((len(ts)-1)*(nu+1),len(v))),capRequested=False)],sourceContentId=None,standingFloor=None,repairApplied=False)
 point=B[5];old=mesh['positions'][point];target=(np.asarray(old)+[.003,.001,0]).tolist()
 nudge=dict(kind='artist-nudge-request-v1',meshId=mesh['id'],selectedPosition=point,before=old,target=target,maxNudgeM=.005,allOtherOriginalPositionsLocked=True,requestedSquaredDistanceM2=float(np.sum((np.asarray(target)-old)**2)),applied=False,actualToolResult=None,controls=[dict(id='zero-budget',maxNudgeM=0,expected='refuse'),dict(id='point-locked',maxNudgeM=.005,selectedPointLocked=True,expected='refuse'),dict(id='over-limit',target=(np.asarray(old)+[.006,0,0]).tolist(),maxNudgeM=.005,expected='refuse')])
 return mesh,s,nudge
def main():
 sources=[]
 for path,name in [(f'assets/room-archetypes/{NATIVE}/visual-v2/components/weighted-closed.production.json','production-authoring.json'),(f'art-source/room-archetypes/{NATIVE}/visual-v2/components/weighted-closed.source.json','dense-authoring.json')]:
  row,data=original(path,name);sources.append(row)
 gpath=f'assets/room-archetypes/{NATIVE}/visual-v2/components/weighted-closed-finish-0.gltf';row,data=original(gpath,'weighted-closed-finish-0.gltf.input.json');sources.append(row);g=json.loads(data)
 need(read(ROOT/gpath)==g,'Working JSON parse equals fixed Git selection')
 for b in g['buffers']:
  path=posixpath.normpath((Path(gpath).parent/b['uri']).as_posix());row,data=original(path,b['uri']);sources.append(row);need((ROOT/path).read_bytes()==data,'Fixed actual buffer')
 sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'/NATIVE));from visual import decoded
 actual=preview('bag-production-decoded',decoded(ROOT/gpath)[0])
 author=preview('bag-production-authoring',read(SRC/'originals/production-authoring.json')['meshes'][0])
 dense=preview('bag-dense-authoring',read(SRC/'originals/dense-authoring.json')['meshes'][0]);entries=[]
 for mesh,nu,nv in [(actual,24,16),(author,24,16),(dense,42,28)]:
  mp=OUT/'fixtures'/(mesh['id']+'.preview-mesh.json');dump(mp,mesh,True);s=bag_selection(mesh,nu,nv);sp=SRC/'selections'/(mesh['id']+'.json');dump(sp,s)
  selected={v for row in s['seams'] for c in row['selected'].values() for v in c};aliases={v for row in s['seams'] for group in row['endpointAliases'] for v in group['positions']}
  entries.append(dict(id=mesh['id'],mesh=ref(mp),selection=ref(sp),vertices=len(mesh['positions']),faces=len(mesh['triangles']),selectedBoundaryPositions=len(selected),selectedIncludingEndpointAliases=len(selected|aliases),sourcePrecision='decoded-float32' if mesh is actual else 'authoring-float64',allOriginalPositionsLocked=True,maxNudgeM=0,repairApplied=False))
 dm,ds,dn=duct();dump(OUT/'fixtures/bent-duct-original.preview-mesh.json',dm,True);dump(SRC/'selections/bent-duct.json',ds);dump(SRC/'selections/bent-duct-nudge-request.json',dn)
 target_visual=[sources[2],sources[3]]
 for item in g.get('images',[]):target_visual.append(original(posixpath.normpath((Path(gpath).parent/item['uri']).as_posix()))[0])
 protected=[]
 for key in ['weighted-burst','empty-cloth','hardened-bag','shelf','shelf-tall','floor']:
  name=key+'-finish-0' if key!='floor' else 'floor-0-0';path=f'assets/room-archetypes/{NATIVE}/visual-v2/components/{name}.gltf';row,data=original(path);d=json.loads(data);resources=[row]
  for item in d['buffers']+d.get('images',[]):resources.append(original(posixpath.normpath((Path(path).parent/item['uri']).as_posix()))[0])
  protected.append(dict(component=key,selectionAllowed=False,resources=resources))
 framepath=f'art-source/room-archetypes/{NATIVE}/visual-v2/render-plan.json';fr,data=original(framepath);plan=json.loads(data)
 recipe_ref,recipe_data=original(f'art-source/room-archetypes/{NATIVE}/visual-v2/lime-vault-v2.recipe.json');recipe=json.loads(recipe_data)
 reference_images=[original(f'docs/art/room-archetypes/{NATIVE}/visual-v2/views/'+name)[0] for name in ['kit-entry-old-rig.png','kit-weighted-cloth.png']]
 dump(SRC/'sources.json',dict(briefCommit=BASE,acceptedArtProducer=ART,originals=sources,targetVisualResources=target_visual,protectedComponents=protected,framePlan=fr,roomRecipe=recipe_ref,referenceImages=reference_images,userMarkedReference=dict(sha256='75ac6898c5dac7d00ac0420d5c46dae59f02c15e2e71403859486f89f842abf3',storedWithArchitect=True,publishedCopy=False),coordinateConversion='All preview meshes use the original glTF basis(x,height,depth). Source-f64 native axes are swapped1<->2 and winding reversed; no shape or scale edit.',allOldResourcesPreserved=True))
 dump(SRC/'attribute-policy.json',dict(kind='artist-render-policy-v1',schemaStatus='Artist intent; final reviewed Coder JSON/types remain authoritative',existing=dict(positions='All locked for bag; original raw buffer retained byte-exact',triangles='Existing triplets retained in original order',normals='Existing values retained; no global recomputation',uvs='Existing values/islands retained',corners='Original position/normal/uv indices remain distinct',materials='Original cloth material and image payloads unchanged'),patch=dict(normals='Explicit supplied original lip normal per appended render corner',uvs='Supplied metric-width chart; B lip retains a deliberate UV boundary. Visual continuity and stripe check still pending.',material='lime-kit:sack-cloth',endpointAliases='Full exact logical incidence groups; no render-corner merge or tolerance welding'),exportPreference='No-movement candidate should preserve original buffer and append separately identified patch streams/nodes; no exporter/repair implemented yet',unsupported=['skin','morph'],repairApplied=False))
 entry=next(v for v in plan['views'] if v['id']=='kit-entry-old-rig')
 closeups=[];prod=read(OUT/'fixtures/bag-production-decoded.preview-mesh.json');seams=read(SRC/'selections/bag-production-decoded.json')
 for instance_id,seam_id in [('load2','C30'),('load50','C01')]:
  inst=next(v for v in recipe['instances'] if v['id']==instance_id);seam=next(v for v in seams['seams'] if v['id']==seam_id);aa,bb=[seam['selected'][k][8] for k in ['A','B']]
  point=(np.asarray(prod['positions'][aa])+prod['positions'][bb])*.5;normal=(np.asarray(prod['normals'][aa])+prod['normals'][bb])*.5
  point=point[[0,2,1]];normal=normal[[0,2,1]];q=inst['transform']['quarterTurns'];R=np.asarray([[[1,0,0],[0,1,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,1]],[[0,1,0],[-1,0,0],[0,0,1]]][q]);point=R@point+np.asarray([inst['transform']['x'],inst['transform']['y'],inst['parameters'].get('mountH',0)]);normal=R@normal;normal[2]=0;normal/=np.linalg.norm(normal)
  target=point+[0,0,.025];camera=target+normal*.75+[0,0,.10]
  closeups.append(dict(id=instance_id+'-'+seam_id,position=camera.tolist(),target=target.tolist(),fovDeg=50,coordinateFrame='Original room native(x,y,h)',modes=['clay','actual-edge wireframe','textured'],lightRig='Exact original room lights/environment, no relighting to conceal seam',samePoseBeforeAfter=True,proposedReviewCamera=True,actualNewRender=False))
 dump(SRC/'review-plan.json',dict(status='Plan only; after-repair frames do not exist',entryCamera=entry,entryLights=plan['originalLights'],entryEnvironment=plan['originalEnvironment'],sourceFramePlan=fr,sourceRoomRecipe=recipe_ref,proposedCloseups=closeups,markedExamples=[dict(instance='load2',seam='C30',approximateNormalizedMarkedRoi=[.82,.46,.99,.99]),dict(instance='load50',seam='C01',approximateNormalizedMarkedRoi=[.16,.17,.23,.33])],requiredModes=['identical-camera/light full-room before-after','same-pose clay/wireframe/textured close of each marked example','unchanged intentional burst mouth control','non-bag before-after plus protected ends'],wireframe='Actual triangle-edge display, no geometry repair modifier',retouchAllowed=False,bodyGate='Actual exported float32 closure/intersections/bounds/attributes/contacts/ordinary body and full1x2.4m lanes, no inherited certificate',visualGate='Slits closed without spikes, crossings, stretched texture stripes or changes to weighted folds, silhouette, contact and intentional mouth'))
 dump(OUT/'fixtures.manifest.json',dict(kind='artist-seam-fixture-checkpoint-v1',stage='unrepaired-selected-fixtures',briefCommit=BASE,acceptedArtProducer=ART,meshSchemaStatus='Provisional exact shape relayed by Architect; no validated kernel consumer claimed',bagVariants=entries,nonBag=dict(mesh=ref(OUT/'fixtures/bent-duct-original.preview-mesh.json'),selection=ref(SRC/'selections/bent-duct.json'),nudgeRequest=ref(SRC/'selections/bent-duct-nudge-request.json'),equalCountChains=11,sourceContentId=None,repairApplied=False),attributePolicy=ref(SRC/'attribute-policy.json'),sources=ref(SRC/'sources.json'),reviewPlan=ref(SRC/'review-plan.json'),reviewedToolCommit=None,candidateAsset=None,engineSchemaChanged=False,existingAssetsEdited=False))
 print(json.dumps(dict(result='fixtures-authored',bagVariants=[dict(id=e['id'],bytes=e['mesh']['bytes'],selected=e['selectedIncludingEndpointAliases']) for e in entries],nonBagVertices=len(dm['positions']),repairApplied=False)))
if __name__=='__main__':main()
