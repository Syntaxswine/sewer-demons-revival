"""Finite populated-room evidence, exact sources, continuous body/lane refusals."""
from pathlib import Path
import copy,json,math,sys,subprocess,hashlib
import numpy as np
from build import ROOT,SRC,OUT,DOC,BASE,NAME,sha,dump,bounds
from raster import scene
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
from check_authoring import clear_segment,full_support,clipped_area,matrix
PREFIX=['art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/']
QUERY_SHA='221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215'
VISUAL_SHA='29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794'
IMAGE_SHA='aa729398801ca52325215cd166ee030886f9197bb0c1778930943d738463be0a'
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def need(ok,msg):
 if not ok:raise ValueError(msg)
def freeze():
 p=SRC/'frozen-inputs.json'
 if p.exists():return read(p)
 rows=subprocess.run(['git','ls-tree','-r','-z',BASE,'--',*[x.rstrip('/') for x in PREFIX]],cwd=ROOT,capture_output=True,check=True).stdout
 files=[]
 for row in rows.split(b'\0'):
  if not row:continue
  meta,name=row.split(b'\t');mode,kind,oid=meta.decode().split();name=name.decode()
  need(kind=='blob','Nonfile input');raw=subprocess.run(['git','cat-file','blob',oid],cwd=ROOT,capture_output=True,check=True).stdout
  need((ROOT/name).read_bytes()==raw,'Fixed Artist checkout differs: '+name)
  files.append(dict(path=name,gitBlobId=oid,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
 need(len(files)==1043,'Expected1043 prior Artist paths')
 d=dict(baseline=BASE,files=files,meaning='All previously accepted Artist files exact; new detailed study is separate.');dump(p,d);return d
def source_evidence():
 orig=ROOT/'source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer3-old-drains.twee'
 image=ROOT/'assets/illustrations/rooms/L3/TheLimeVault-v1.png';rec=ROOT/'art-source/room-illustrations/L3/TheLimeVault/v1.record.json'
 raw=orig.read_bytes();lines=raw.decode('utf-8').splitlines();text='\n'.join(lines[238:266])
 need(sha(orig)=='51e15bda4aef283a84ae19f2c8a396ffff23e4b2eb50b3c56c3205a743c308b3','Original source bytes')
 need(sha(image)==IMAGE_SHA and sha(rec)=='5c814c10fa477cff7f38400ffddf61719879648686d7e6e0bf40d7a125757c97','Exact selected image/record')
 need('Nothing wet grows here.' in text and 'Nothing soft lives here.' in text,'Dry source identity')
 exact='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>'
 need(exact in text,'Automatic source behavior changed')
 need('<<link "A silted dead-end drain, beyond the far door">><<goto "TheDeadLetterDrain">><</link>>' in text and '<<link "Back to the choked arch">><<goto "TheChokedArch">><</link>>' in text,'Source routes')
 return dict(sourceCommit='0f3451fc69956d68219d75f6c40928527c88e0ae',originalFile=dict(path=orig.relative_to(ROOT).as_posix(),sha256=sha(orig),lines=[239,266]),sourceCode=exact,sourceCodeExecuted=False,selectedImage=dict(path=image.relative_to(ROOT).as_posix(),sha256=sha(image)),selectedRecord=dict(path=rec.relative_to(ROOT).as_posix(),sha256=sha(rec)),exits=[dict(sourceExitId='TheLimeVault:exit:1',target='TheChokedArch',port='port.return',crossingBound=False),dict(sourceExitId='TheLimeVault:exit:0',target='TheDeadLetterDrain',port='port.far',crossingBound=False)],interpretation=['Shelf design/material, sack proportions/layout and new room-specific skins are authored interpretation.','Both skeletal remains are inanimate cosmetic bones, not actors or source effects.','The furnished trial precedes any item/system/provider/campaign adoption.'])
def triangle_support(meshes):
 out=[]
 for m in meshes:
  if not m['id'].startswith('floor.'):continue
  for f in m['triangles']:
   t=m['vertices'][f]
   if np.max(np.abs(t[:,2]))<1e-10 and np.cross(t[1]-t[0],t[2]-t[0])[2]>0:out.append(t[:,:2])
 need(len(out)==10,'Five actual shell floor panels /ten top triangles')
 return out
def sweep(points,blockers,floors,radius,height):
 for a,b in zip(points,points[1:]):
  a=np.array(a,float);b=np.array(b,float)
  # The actual chosen paths are axis-aligned; exact entire swept rectangle.
  need(abs(a[0]-b[0])<1e-10 or abs(a[1]-b[1])<1e-10,'Do not replace bends with diagonals')
  rect=[min(a[0],b[0])-radius,min(a[1],b[1])-radius,max(a[0],b[0])+radius,max(a[1],b[1])+radius]
  if not full_support(rect,floors) or not clear_segment(a,b,blockers,radius,height):return False
 return True
def validate_comp(comp):
 need(comp['roomId']=='TheLimeVault' and not comp['sourceRest']['implemented'],'Room/source-effect scope')
 need(comp['route']['widthM']==1 and comp['route']['heightM']==2.4,'Declared full lane')
 need(comp['route']['waypoints'][0]==[0,-3.45,0] and comp['route']['waypoints'][-1]==[0,3.45,0],'Fixed distinct approaches')
 need(len({i['instanceId'] for i in comp['instances']})==len(comp['instances']),'Unique instance identity')
 for ins in comp['instances']:
  need('scale' not in ins and 'matrix' not in ins,'No scaled/mirrored instances')
  need(ins['collisionTreatment'] in ['solid','cosmetic'],'Explicit collision treatment')
def main():
 frozen=freeze()
 for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Frozen path changed '+f['path'])
 se=source_evidence();dump(SRC/'source-evidence.json',se)
 shell=ROOT/'assets/room-archetypes/dry-masonry-vaulted-bay-v1';need(sha(shell/'geometry.json')==QUERY_SHA and sha(shell/'visual-manifest.json')==VISUAL_SHA,'Canonical query/visual identity')
 comp=read(SRC/'composition.json');validate_comp(comp);doc,meshes,textures=scene();by={m['id']:m for m in meshes};native=read(OUT/'asset-library.json')['assets']
 shells=read(shell/'production-mesh.json')['meshes'];mesh_checks=0
 for m in shells:
  actual=by[m['id']]
  for key in ['vertices','normals','uv']:
   expected=np.asarray(m[key],dtype=np.float32).astype(float);need(np.allclose(actual[key],expected,atol=1e-7,rtol=0),'Shell decoded stream changed '+m['id']+key);mesh_checks+=expected.size
  need(np.array_equal(actual['triangles'],m['triangles']),'Shell indices changed');mesh_checks+=len(m['triangles'])*3
 for ins in comp['instances']:
  m=by[ins['instanceId']];a=ins['yawRad'];rot=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
  local=np.asarray(native[ins['assetId']]['vertices'],dtype=np.float32).astype(float);expected=local@rot.T+ins['position']
  need(np.max(np.abs(expected-m['vertices']))<1e-7,'Actual rigid mesh differs '+ins['instanceId']);mesh_checks+=expected.size
  localn=np.asarray(native[ins['assetId']]['normals'],dtype=np.float32).astype(float)@rot.T
  need(np.max(np.abs(localn-m['normals']))<1e-7,'Decoded normal stream')
  need(np.array_equal(np.asarray(native[ins['assetId']]['uv'],dtype=np.float32),m['uv']),'Decoded UV stream')
  need(np.array_equal(native[ins['assetId']]['triangles'],m['triangles']),'Decoded custom indices')
  need(np.isfinite(m['vertices']).all() and np.isfinite(m['normals']).all() and np.isfinite(m['uv']).all(),'Finite decoded stream')
  need(np.max(np.abs(m['vertices'][:,:2]),axis=0)[0]<=2 and np.max(np.abs(m['vertices'][:,:2]),axis=0)[1]<=3 and m['vertices'][:,2].max()<2.2,'Custom content crosses fixed floor or spring')
  mesh_checks+=localn.size+m['uv'].size+m['triangles'].size
 floors=triangle_support(meshes);base=read(shell/'geometry.json');blockers=copy.deepcopy(base['blockers']);overlay=copy.deepcopy(base);content=[]
 for m in meshes:
  if not m['custom']:continue
  b=bounds(m['vertices']);kind=m['extra']['collisionTreatment'];rec=dict(instanceId=m['id'],assetId=m['extra']['assetId'],bounds=b,collisionTreatment=kind,source='Actual decoded transformed glTF POSITION')
  content.append(rec)
  if kind=='solid':
   blockers.append(dict(id='contents.'+m['id'],bounds=b,sourceIds=[m['id']]))
   overlay['sourceElements'].append(dict(sourceId=m['id'],kind='mesh'))
 overlay['blockers']=blockers;dump(OUT/'populated-query-overlay.json',overlay)
 route=comp['route']['waypoints'];tested=[]
 for label,r,h in [('ordinary-body',.25,1.75),('full-declared-lane',.5,2.4)]:
  for name,points in [('route-forward',route),('route-backward',route[::-1]),('near-own-side',[[0,-3.45,0],[0,-4,0]]),('far-own-side',[[0,3.45,0],[0,4,0]])]:
   # Own-side sweep terminates at the outer plane: no outboard square/support is claimed.
   if name.endswith('own-side'):
    p=points[0];rect=[p[0]-r,p[1]-r,p[0]+r,p[1]+r]
    need(full_support(rect,floors) and clear_segment(*map(np.array,points),blockers,r,h),'Own-side pad/headroom '+name)
    # Entire corridor up to plane must be backed; clip envelope to owned side.
    lo=min(p[1],points[1][1]);hi=max(p[1],points[1][1]);need(full_support([-r,lo,r,hi],floors),'Own-side corridor to plane')
   else:need(sweep(points,blockers,floors,r,h),'Populated route obstructed '+label)
   tested.append(dict(case=name,envelope=label,radiusM=r,heightM=h,points=points,result='clear-within-owned-support-only'))
 rest=[route[1],[0,-1.4,0],comp['standingPoints']['restByHardenedShelf']]
 need(sweep(rest,blockers,floors,.25,1.75),'Shelf-backed standing/rest access')
 for name,p in comp['standingPoints'].items():
  need(full_support([p[0]-.25,p[1]-.25,p[0]+.25,p[1]+.25],floors) and clear_segment(np.array(p),np.array(p)+[0,1e-7,0],blockers,.25,1.75),'Standing point '+name)
 # Every sack's actual horizontal bottom footprint is fully supported by its shelf or floor.
 contacts=[]
 for ins in comp['instances']:
  if not ins['assetId'].startswith('sack.') or ins['assetId']=='sack.tie':continue
  m=by[ins['instanceId']];bottom=m['vertices'][np.abs(m['vertices'][:,2]-ins['position'][2])<1e-7];need(len(bottom)>3,'Actual flat sack base')
  if ins['restsOn']=='shell.floor':support=floors
  else:
   sup=by[ins['restsOn']];support=[sup['vertices'][f][:,:2] for f in sup['triangles'] if np.max(np.abs(sup['vertices'][f][:,2]-ins['position'][2]))<1e-7]
  bb=np.array(bottom)[:,:2];rect=[*bb.min(0),*bb.max(0)]
  need(full_support(rect,support),'Sack bottom footprint not backed '+ins['instanceId'])
  contacts.append(dict(instanceId=ins['instanceId'],restsOn=ins['restsOn'],heightM=ins['position'][2],entireFlatBaseBoundsSupported=True))
 # Proper rigid turns and positive-height evidence on real floor triangles.
 transforms=[]
 for q in range(4):
  rot=matrix(q);t=np.array([13,-9,2.]);need(abs(np.linalg.det(rot)-1)<1e-12,'Proper turn')
  # Transform then inverse all scene vertices and route witnesses; no floor-global claim.
  max_error=max(float(np.max(np.abs(((m['vertices']@rot.T+t)-t)@rot-m['vertices']))) for m in meshes)
  need(max_error<1e-12,'Rigid reconstruction')
  tr_floors=[(np.column_stack([f,np.zeros(3)])@rot.T+t)[:,:2] for f in floors]
  tr_blockers=[]
  for b in blockers:
   lo=np.array(list(b['bounds']['min'].values()));hi=np.array(list(b['bounds']['max'].values()))
   corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])
   tr_blockers.append(dict(id=b['id'],bounds=bounds(corners@rot.T+t),sourceIds=b['sourceIds']))
  tr_route=(np.array(route)@rot.T+t).tolist()
  for rad,height in [(.25,1.75),(.5,2.4)]:
   need(sweep(tr_route,tr_blockers,tr_floors,rad,height) and sweep(tr_route[::-1],tr_blockers,tr_floors,rad,height),'Transformed continuous populated route')
  transforms.append(dict(quarterTurn=q,translation=t.tolist(),maxRoundTripErrorM=max_error,continuousDirectedBodyAndLaneSweeps=4,localFloorId='floor.dry-bay',evidenceContext='independent-query-fixture-'+str(q),assemblyFloorId=None,nativeFloorId=None))
 negatives=[]
 def reject(name,fn):
  try:result=fn()
  except (ValueError,AssertionError):negatives.append(dict(case=name,result='refused'));return
  need(result is False,'Negative failed '+name);negatives.append(dict(case=name,result='refused'))
 def obstruction(lo,hi):return blockers+[dict(id='TEST-ONLY',bounds=dict(min=dict(zip(['x','y','h'],lo)),max=dict(zip(['x','y','h'],hi))),sourceIds=[])]
 reject('substantial-sack-in-central-route',lambda:sweep(route,obstruction([-.32,-.2,0],[.32,.2,.58]),floors,.25,1.75))
 reject('thin-intrusion-between-waypoints',lambda:sweep(route,obstruction([-.7,.013,0],[.7,.0131,2]),floors,.5,2.4))
 high=obstruction([-.7,.013,2.0],[.7,.0131,2.1]);need(sweep(route,high,floors,.25,1.75),'High control must remain ordinary-body clear')
 reject('above-body-below-declared-lane',lambda:sweep(route,high,floors,.5,2.4))
 reject('unsupported-outboard-square',lambda:full_support([-.5,3.5,.5,4.5],floors))
 reject('missing-finite-floor-panel',lambda:sweep(route,blockers,[t for t in floors if t[:,1].max()<0 or t[:,1].min()>0],.25,1.75))
 reject('false-powder-support-height',lambda:full_support([-.25,-.25,.25,.25],[]))
 bad=copy.deepcopy(comp);bad['sourceRest']['implemented']=True;reject('source-rest-execution-claim',lambda:validate_comp(bad))
 bad=copy.deepcopy(comp);bad['instances'][0]['scale']=[1,1,1.1];reject('scaled-exact-shell-instance',lambda:validate_comp(bad))
 bad=copy.deepcopy(comp);bad['route']['waypoints'][0]=[0,3.45,0];reject('return-far-approach-collapse',lambda:validate_comp(bad))
 dump(OUT/'clearance-report.json',dict(result='pass',scope='Populated authoring query only; no installed movement/source crossing',ordinaryBody=dict(heightM=1.75,radiusM=.25),fullLane=dict(heightM=2.4,widthM=1),canonicalQuerySha256=QUERY_SHA,overlay=dict(path=(OUT/'populated-query-overlay.json').relative_to(ROOT).as_posix(),sha256=sha(OUT/'populated-query-overlay.json')),actualDecodedMeshScalarChecks=mesh_checks,floorTriangles=10,supportSource='Only unchanged five shell floor panels; no shelf/powder/bone floor',contents=content,paths=tested,shelfBackedRestAccess=dict(points=rest,bodyClear=True,sourceRestExecuted=False),sackContacts=contacts,properTransformContexts=transforms,negatives=negatives,cosmeticExclusions=['All tiny static bone meshes; no actor or contact support.','Low powder drifts, chalk bag-shadow ribbons and sack ties; no step, standing floor or walking grant.'],substantialCollision='Every shelf board, post, crossbar, brace and sack uses its actual decoded mesh bounds conservatively as a blocker. Cosmetic exclusions are recorded per instance.',limits=['No canonical catalogue/query/selector/reserved-zone update.','Own-side path to mating plane does not prove a full square centred on an isolated outer seam.','No geometry tolerance is an installed-native contact margin.','Local floor floor.dry-bay is not a realm/assembly/native floor mapping.']))
 print(json.dumps(dict(result='pass',frozenOldPaths=len(frozen['files']),actualMeshScalarChecks=mesh_checks,substantialBlockers=len(blockers)-len(base['blockers']),sackContacts=len(contacts),refusals=len(negatives))))
if __name__=='__main__':main()
