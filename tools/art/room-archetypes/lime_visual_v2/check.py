
"""Separate populated-study evidence from actual exported bytes; no gameplay/SDK grant."""
from pathlib import Path
import sys,copy,json,hashlib,subprocess,math
import numpy as np
from common import ROOT,SRC,OUT,DOC,BASE,OLD,sha,dump,read
from geom import bounds
from decode import decode
from build import original_bone_streams
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
from check_authoring import full_support,clear_segment,matrix,clipped_area
PREFIXES=['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes']
def need(ok,msg):
 if not ok:raise ValueError(msg)
def freeze():
 p=SRC/'frozen-inputs.json'
 if p.exists():return read(p)
 rows=subprocess.run(['git','ls-tree','-r','-z',BASE,'--',*PREFIXES],cwd=ROOT,capture_output=True,check=True).stdout
 files=[];proc=subprocess.Popen(['git','cat-file','--batch'],cwd=ROOT,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
 try:
  for row in rows.split(b'\0'):
   if not row:continue
   meta,path=row.split(b'\t');mode,kind,oid=meta.decode().split();name=path.decode()
   need(kind=='blob','Only fixed file inputs')
   proc.stdin.write((oid+'\n').encode());proc.stdin.flush()
   head=proc.stdout.readline().decode().split();size=int(head[2]);hasher=hashlib.sha256();remaining=size
   local=hashlib.sha256((ROOT/name).read_bytes()).hexdigest()
   while remaining:
    buf=proc.stdout.read(min(remaining,1024*1024));need(bool(buf),'Short Git blob');hasher.update(buf);remaining-=len(buf)
   need(proc.stdout.read(1)==b'\n','Git framing')
   need(local==hasher.hexdigest(),'Older Artist file differs '+name)
   files.append(dict(path=name,gitBlobId=oid,sha256=local,bytes=size))
 finally:proc.stdin.close();proc.wait()
 need(len(files)==1114,'Expected1114 older Artist files, including complete c1 study')
 d=dict(baselineCommit=BASE,oldDetailedStudyCommit=OLD,files=files,policy='All old Artist, c1 source/mesh/skin/views and canonical files fixed. Separate new study only.');dump(p,d);return d
def sources():
 orig=ROOT/'source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer3-old-drains.twee'
 image=ROOT/'assets/illustrations/rooms/L3/TheLimeVault-v1.png';record=ROOT/'art-source/room-illustrations/L3/TheLimeVault/v1.record.json'
 text='\n'.join(orig.read_text(encoding='utf-8').splitlines()[238:266])
 need(sha(orig)=='51e15bda4aef283a84ae19f2c8a396ffff23e4b2eb50b3c56c3205a743c308b3','Original source pin')
 need(sha(image)=='aa729398801ca52325215cd166ee030886f9197bb0c1778930943d738463be0a','Selected picture pin')
 need(sha(record)=='5c814c10fa477cff7f38400ffddf61719879648686d7e6e0bf40d7a125757c97','Selected record pin')
 exact='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>'
 need(exact in text and 'Nothing wet grows here.' in text and 'Nothing soft lives here.' in text,'Dry identity and original automatic rest')
 need('Back to the choked arch' in text and 'beyond the far door' in text,'Return versus far identity')
 return dict(originalCommit='0f3451fc69956d68219d75f6c40928527c88e0ae',originalFile=dict(path=orig.relative_to(ROOT).as_posix(),sha256=sha(orig),rawLines=[239,266]),selectedImage=dict(path=image.relative_to(ROOT).as_posix(),sha256=sha(image)),selectedRecord=dict(path=record.relative_to(ROOT).as_posix(),sha256=sha(record)),originalSourceCode=exact,sourceCodeExecuted=False,sourceExitAssociations=[dict(sourceExitId='TheLimeVault:exit:1',targetContentId='TheChokedArch',studyPort='study.return',externalSupport=None,crossingBound=False),dict(sourceExitId='TheLimeVault:exit:0',targetContentId='TheDeadLetterDrain',studyPort='study.far',externalSupport=None,crossingBound=False)],newInterpretation=['New3.6x12m/spring2.85/crown4.25m shell and side-return placement; not recovered picture measurements.','Exact c1 remains an independent old comparison; no canonical kit, catalogue or native selector changed.','All drifts, crust and substantial cloth/sack/masonry/rack geometry obstruct the conservative query.','Only small rat/bird bones are cosmetic; no support, actor, source effect or item grant.'])
def flat_floor(meshes):
 floor=next(m for m in meshes if m['id']=='floor.finite-study');tri=[]
 for f in floor['triangles']:
  t=floor['vertices'][f]
  if np.max(np.abs(t[:,2]))<1e-9 and np.cross(t[1]-t[0],t[2]-t[0])[2]>1e-9:tri.append(t[:,:2])
 need(len(tri)==10,'One concave finite floor, ten top triangles used once')
 need(abs(sum(abs((t[1,0]-t[0,0])*(t[2,1]-t[0,1])-(t[1,1]-t[0,1])*(t[2,0]-t[0,0]))/2 for t in tri)-43.875)<1e-5,'Finite floor area')
 return tri
def sweep(points,blocks,floors,radius,height):
 for aa,bb in zip(points,points[1:]):
  a=np.array(aa,float);b=np.array(bb,float)
  need(abs(a[0]-b[0])<1e-9 or abs(a[1]-b[1])<1e-9,'Explicit axis-aligned bends')
  rect=[min(a[0],b[0])-radius,min(a[1],b[1])-radius,max(a[0],b[0])+radius,max(a[1],b[1])+radius]
  if not full_support(rect,floors) or not clear_segment(a,b,blocks,radius,height):return False
 return True
def validate_comp(c):
 need(c['roomId']=='TheLimeVault' and c['sourceEffectsImplemented'] is False,'Inert source identity')
 need(c['canonicalKitChanged'] is False and c['assemblyFloorId'] is None and c['nativeFloorId'] is None,'Separate study/local datum')
 need(c['route']['widthM']==1 and c['route']['heightM']==2.4,'Full declared lane')
 need([(p['sourceExitId'],p['targetContentId']) for p in c['ports']]==[('TheLimeVault:exit:1','TheChokedArch'),('TheLimeVault:exit:0','TheDeadLetterDrain')],'Distinct original source associations')
 need(c['route']['waypoints'][0]==c['ports'][0]['approach'] and c['route']['waypoints'][-1]==c['ports'][1]['approach'],'Named inward pads distinct from outer plane')
 for i in c['instances']:
  need(not any(k in i for k in ['scale','matrix']),'No scale/mirror')
  need(i['collisionTreatment']=='solid' or (i['collisionTreatment']=='cosmetic' and i['instanceId'].startswith('remains.')),'Only bones cosmetic')
def main():
 f=freeze()
 for v in f['files']:need(sha(ROOT/v['path'])==v['sha256'],'Older path changed '+v['path'])
 dump(SRC/'source-evidence.json',sources())
 c=read(SRC/'composition.json');validate_comp(c)
 architecture=read(OUT/'production-architecture.json')['meshes'];lib=read(OUT/'production-assets.json')['meshes']
 origin=ROOT/'assets/room-archetypes/lime-vault-detailed-v1/asset-library.json';old=original_bone_streams();reuse=[]
 for key,m in lib.items():
  if not key.startswith(('rat.','bird.')):continue
  streams={}
  for stream in ['vertices','normals','uv','triangles']:
   dtype='<u4' if stream=='triangles' else '<f4'
   a=np.asarray(m[stream],dtype=dtype);b=np.asarray(old[key][stream],dtype=dtype)
   need(a.tobytes()==b.tobytes(),'Deliberately reused bone stream differs '+key+'/'+stream)
   streams[stream]=dict(sha256=hashlib.sha256(a.tobytes()).hexdigest(),bytes=a.nbytes)
  reuse.append(dict(assetId=key,streams=streams))
 dump(SRC/'reuse-provenance.json',dict(sourceCommit=OLD,sourceAssetLibrary=dict(path=origin.relative_to(ROOT).as_posix(),sha256=sha(origin)),selectedProductionScene=dict(path='assets/room-archetypes/lime-vault-detailed-v1/room.gltf',sha256=sha(ROOT/'assets/room-archetypes/lime-vault-detailed-v1/room.gltf')),assets=reuse,policy='Only selected original c1 small-bone production accessor streams copied exactly; pre-clean source arrays are not substituted. New buffer backing and placements are charged; no old shell geometry reused or changed.'))
 doc,meshes,acc=decode();by={m['id']:m for m in meshes};checks=0
 # Verify all exported position, normal, UV, index and proper-instance streams.
 expected={k:(v,np.eye(3),np.zeros(3)) for k,v in architecture.items()}
 for i in c['instances']:
  a=i['yawRad'];r=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
  expected[i['instanceId']]=(lib[i['assetId']],r,np.array(i['position']))
 need(set(by)==set(expected),'Exact scene instance closure')
 for key,(source,r,t) in expected.items():
  actual=by[key]
  for stream in ['vertices','normals','uv']:
   val=np.asarray(source[stream],np.float32).astype(float)
   if stream in ['vertices','normals']:val=val@r.T+(t if stream=='vertices' else 0)
   need(np.max(np.abs(actual[stream]-val))<1e-7,'Decoded stream differs '+key+'/'+stream);checks+=val.size
  need(np.array_equal(actual['triangles'],source['triangles']),'Exact actual indices '+key);checks+=actual['triangles'].size
  need(np.isfinite(actual['vertices']).all() and np.isfinite(actual['normals']).all(),'Finite streams')
  need(np.max(np.abs(np.linalg.norm(actual['normals'],axis=1)-1))<1e-5,'Unit decoded normals')
 floors=flat_floor(meshes);blocks=[];objects=[]
 for m in meshes:
  kind=m['extra']['collisionTreatment'];bb=bounds(m['vertices'])
  objects.append(dict(instanceId=m['id'],assetId=m['extra']['assetId'],bounds=bb,collisionTreatment=kind))
  if kind=='solid':
   need(all(bb['max'][k]>bb['min'][k] for k in ['x','y','h']),'Positive obstacle volume '+m['id'])
   blocks.append(dict(id=m['id'],bounds=bb,sourceIds=[m['id']]))
 # Complete query includes every actual solid, no support from paint or bones.
 allv=np.concatenate([m['vertices'] for m in meshes])
 query=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds(allv),floors=[dict(floorId='floor.lime-v2-local',surfaceH=0)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in meshes],supports=[],blockers=blocks)
 for k,lo,hi in [('main',[-1.8,-6,0],[1.8,6,0]),('side-threshold',[-2.05,-5.475,0],[-1.8,-4.125,0]),('far-threshold',[-.675,6,0],[.675,6.25,0])]:
  rect=[lo[0],lo[1],hi[0],hi[1]];need(full_support(rect,floors),'Actual floor support rectangle '+k)
  query['supports'].append(dict(id='support.'+k,floorId='floor.lime-v2-local',surfaceH=0,bounds=dict(min=dict(zip(['x','y','h'],lo)),max=dict(zip(['x','y','h'],hi))),sourceIds=['floor.finite-study']))
 dump(OUT/'populated-query-overlay.json',query)
 paths=[]
 for label,r,h in [('ordinary-body',.25,1.75),('full-declared-lane',.5,2.4)]:
  route=c['route']['waypoints']
  for name,p in [('main-forward',route),('main-return',route[::-1])]:
   need(sweep(p,blocks,floors,r,h),'Obstructed '+label+'/'+name);paths.append(dict(case=name,envelope=label,widthM=r*2,heightM=h,points=p,result='clear-on-actual-finite-floor'))
  for p in c['ports']:
   a=np.array(p['approach']);b=np.array(p['position']);rect=[a[0]-r,a[1]-r,a[0]+r,a[1]+r]
   need(full_support(rect,floors) and clear_segment(a,b,blocks,r,h),'Own-side pad/headroom '+p['portId'])
   if p['outwardNormal'][0]:rect=[min(a[0],b[0]),a[1]-r,max(a[0],b[0]),a[1]+r]
   else:rect=[a[0]-r,min(a[1],b[1]),a[0]+r,max(a[1],b[1])]
   need(full_support(rect,floors),'Owned corridor reaches outer seam')
   paths.append(dict(case=p['portId'],envelope=label,widthM=r*2,heightM=h,approach=a.tolist(),outerPlane=b.tolist(),result='own-side-only; no outboard square or crossing'))
 rest=[[0,-2.9,0],c['standingPoints']['rest']]
 need(sweep(rest,blocks,floors,.25,1.75),'Rest access after contents')
 for k,p in c['standingPoints'].items():
  need(sweep([p,p],blocks,floors,.25,1.75),'Actual supported standing point '+k)
 contacts=[]
 for i in c['instances']:
  if not i['assetId'].startswith(('bag.weighted.','bag.hardened.','bag.torn.','bag.tucked','bag.hero-open')):continue
  vv=by[i['instanceId']]['vertices'];minh=vv[:,2].min();base=vv[np.abs(vv[:,2]-minh)<1e-6]
  need(abs(minh-i['position'][2])<1e-6,'Load base height '+i['instanceId'])
  if i['restsOn']=='floor.finite-study':supports=floors
  else:
   sup=by[i['restsOn']];supports=[]
   for f in sup['triangles']:
    t=sup['vertices'][f]
    if np.max(np.abs(t[:,2]-minh))<1e-6 and np.cross(t[1]-t[0],t[2]-t[0])[2]>0:supports.append(t[:,:2])
  need(len(base)>2,'Flat loaded bottom '+i['instanceId']);rect=[*base[:,:2].min(0),*base[:,:2].max(0)]
  need(full_support(rect,supports),'Actual load base unsupported '+i['instanceId'])
  contacts.append(dict(instanceId=i['instanceId'],restsOn=i['restsOn'],baseHeightM=float(minh),wholeBaseBoundsBacked=True))
 transforms=[]
 for q in range(4):
  r=matrix(q);t=np.array([17,-11,3.0]);need(abs(np.linalg.det(r)-1)<1e-10,'Proper quarter turn')
  tf=[(np.column_stack([f,np.zeros(3)])@r.T+t)[:,:2] for f in floors];tb=[]
  for b in blocks:
   lo=list(b['bounds']['min'].values());hi=list(b['bounds']['max'].values())
   cc=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])
   tb.append(dict(id=b['id'],bounds=bounds(cc@r.T+t),sourceIds=b['sourceIds']))
  for label,rad,height in [('ordinary-body',.25,1.75),('full-declared-lane',.5,2.4)]:
   p=(np.array(c['route']['waypoints'])@r.T+t).tolist()
   need(sweep(p,tb,tf,rad,height),'Transformed continuous path')
   need(sweep(p[::-1],tb,tf,rad,height),'Transformed reverse path')
   transforms.append(dict(quarterTurn=q,translation=t.tolist(),envelope=label,directions=2,result='clear',floorScope='separate evidence frame only, assembly/native null'))
 negatives=[]
 def refused(name,fn):
  try:fn()
  except ValueError:negatives.append(dict(case=name,result='refused'));return
  raise ValueError('Negative accepted '+name)
 refused('merge-return-and-far-source-identities',lambda:validate_comp(dict(c,ports=[dict(c['ports'][0],sourceExitId='TheLimeVault:exit:0'),c['ports'][1]])))
 refused('turn-on-original-rest',lambda:validate_comp(dict(c,sourceEffectsImplemented=True)))
 mutated=copy.deepcopy(c);mutated['instances'][0]['scale']=[1,1,1]
 refused('scaled-instance-labelled-exact',lambda:validate_comp(mutated))
 refused('floor-created-from-powder',lambda:need(sweep([[2.4,0,0],[2.6,0,0]],blocks,floors,.25,1.75),'No exterior support'))
 p=c['ports'][0]['position'];refused('outer-plane-as-isolated-landing',lambda:need(full_support([p[0]-.5,p[1]-.5,p[0]+.5,p[1]+.5],floors),'No outboard landing'))
 # Actual full corridor must refuse blockers between samples and above ordinary-body height.
 thin=dict(id='test-only.thin',bounds=dict(min=dict(x=-.6,y=.013,h=0),max=dict(x=.6,y=.0131,h=2.5)),sourceIds=[])
 refused('thin-obstacle-between-discrete-poses',lambda:need(sweep([[0,-.5,0],[0,.5,0]],blocks+[thin],floors,.25,1.75),'Continuous thin blocker'))
 overhead=copy.deepcopy(thin);overhead['bounds']['min']['h']=2.0;overhead['bounds']['max']['h']=2.1
 need(sweep([[0,-.5,0],[0,.5,0]],blocks+[overhead],floors,.25,1.75),'Body-clear overhead control')
 refused('body-clear-but-full-lane-overhead-blocked',lambda:need(sweep([[0,-.5,0],[0,.5,0]],blocks+[overhead],floors,.5,2.4),'Declared2.4m headroom'))
 shortened=[t for t in floors if t[:,1].max()<0]
 refused('missing-finite-floor-panels',lambda:need(sweep(c['route']['waypoints'],blocks,shortened,.25,1.75),'Missing floor'))
 wrong=copy.deepcopy(c);wrong['instances'][0]['collisionTreatment']='cosmetic'
 refused('substantial-shelf-cosmetic-bypass',lambda:validate_comp(wrong))
 report=dict(result='pass',scope='New populated offline room-study only, canonical files/SDK/source entry unchanged',decodedStreamScalarChecks=checks,sceneMeshCount=len(meshes),substantialMeshBackedBlockers=len(blocks),cosmeticExclusions=[o for o in objects if o['collisionTreatment']=='cosmetic'],supportPolicy='Actual single finite floor top triangles, clipped area once; no paint/bone/bank supplies support',localFloorId='floor.lime-v2-local',assemblyFloorId=None,nativeFloorId=None,paths=paths,restAccess=dict(points=rest,bodyHeightM=1.75,radiusM=.25,result='clear'),sackContacts=contacts,properTransformChecks=transforms,negativeCases=negatives,objects=objects,queryIdentity=dict(path=(OUT/'populated-query-overlay.json').relative_to(ROOT).as_posix(),sha256=sha(OUT/'populated-query-overlay.json')),sourceEntryBound=False,nativeProviderProved=False,visualFidelityCertified=False)
 dump(OUT/'clearance-report.json',report)
 print(json.dumps(dict(result='pass',decodedStreamScalarChecks=checks,meshes=len(meshes),blockers=len(blocks),sackContacts=len(contacts),bodyAndLanePaths=len(paths),transformedDirectedSweeps=len(transforms)*2,refusals=len(negatives))))
if __name__=='__main__':main()
