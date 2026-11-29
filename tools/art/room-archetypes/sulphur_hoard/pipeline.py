"""Source-linked empty SulphurHoard with strict decoded-mesh witnesses."""
from collections import Counter
from pathlib import Path
import argparse,copy,hashlib,json,sys
import numpy as np
from build import ROOT,SRC,OUT,DOC,HERE,CFG,pt,vec,bounds,rotation,dump,sha,read,ref,load_tool
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
scene=load_tool('hoard_actual_scene','tools/art/room-archetypes/service_cells/scene_io.py')
short=load_tool('hoard_original_source','tools/art/room-archetypes/reuse_shortlist/study.py')
query=load_tool('hoard_geometry_tools','tools/art/room-archetypes/check_authoring.py')
FORM=CFG['archetypeId'];DESIGN=ROOT/'assets/room-archetypes/catalogue-v16.json'
def need(v,m):
 if not v:raise ValueError(m)
def encoded(d):return (json.dumps(d,indent=2,ensure_ascii=False)+'\n').encode()
def output(p,d,write):
 if write:dump(p,d)
 else:need(p.read_bytes()==encoded(d),'Derived bytes '+p.relative_to(ROOT).as_posix())
def exact_bounds(points):
 p=np.asarray(points);return dict(min=dict(zip(['x','y','h'],map(float,p.min(0)))),max=dict(zip(['x','y','h'],map(float,p.max(0)))))
def inputs(write):
 frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==914,'914 immutable paths')
 for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Frozen '+f['path'])
 names=['source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v15.json','source/room-reuse-proposal-selection-v2.json','docs/contracts/sulphur-hoard-configuration-v1.md']
 refs=[dict(path=n,sha256=hashlib.sha256((ROOT/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest(),readPolicy='explicit-generated-control-or-contract-crlf-to-lf-read-v1') for n in names]
 output(SRC/'input-ledger.json',dict(assignmentCommit=CFG['assignmentCommit'],refs=refs,policy='Only these named controls/contract permit LF/CRLF equivalence; all original/art/mesh/image/accessor bytes exact. Portable exports use raw Git.'),write)
def reader_probes():
 result=[]
 for row in read(SRC/'input-ledger.json')['refs']:
  raw=(ROOT/row['path']).read_bytes().replace(b'\r\n',b'\n');need(hashlib.sha256(raw).hexdigest()==row['sha256'],'Reader bytes');need(hashlib.sha256(raw.replace(b'\n',b'\r\n').replace(b'\r\n',b'\n')).hexdigest()==row['sha256'],'CRLF variant')
  changed=encoded({**json.loads(raw),'actualContentMutation':True}) if row['path'].endswith('.json') else raw+b'Actual changed contract.\n';need(hashlib.sha256(changed.replace(b'\r\n',b'\n')).hexdigest()!=row['sha256'],'Content mutation')
  result.append(dict(path=row['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
 s=next(s for s in read(ROOT/'source/room-art-selection.json')['selected'] if s['contentId']=='TheSulphurHoard')['source'];raw=(ROOT/s['snapshotPath']).read_bytes();alt=raw.replace(b'\r\n',b'\n')
 if alt==raw:alt=raw.replace(b'\n',b'\r\n')
 need(hashlib.sha256(raw).hexdigest()==s['passageSha256'] and hashlib.sha256(alt).hexdigest()!=s['passageSha256'],'Original source EOL exact')
 result.append(dict(path=s['snapshotPath'],originalTwineEolMutationRefused=True));return result
def source_guard(s):
 need([(e['exitId'],e['toContentId'],e['conditions']) for e in s['outgoing']]==[('TheSulphurHoard:exit:0','TheCourt',[]),('TheSulphurHoard:exit:1','TheYellowHall',[])],'Original distinct directions/conditions')
 need(s['coreFindEvidence']==short.core_data(),'Original CORE find/reset/eligible/take/goodfind evidence changed')
 c=next(r for r in s['coreFindEvidence']['records'] if r['contentId']=='TheSulphurHoard')
 need((c['flag'],c['min'],c['max'],c['freshFieldPresent'],c['fresh'])==('sulphurHoardLooted',8,13,False,None),'Hoard8..13 ABSENT fresh, no Tallow transfer')
 need(s['sourceDoorwayCount'] is None and s['assemblyFloorId'] is None and s['nativeFloorId'] is None,'No source door count/world floor authority')
 for k in ['contentsFitProved','sourceEntryBound','effectsExecuted','footingAfterGrowthProved','automaticEntryLootImplemented','lootedStateSubstitution']:need(s[k] is False,'Authority/branch escalation '+k)
 need(s['constructionState']==CFG['constructionState'],'Empty-before-contents construction state')
def source_records(write):
 cat=read(ROOT/'source/catalogue.json');sel=read(ROOT/'source/room-art-selection.json');_,entries,resolve=short.alias_context();ledger=read(ROOT/'art-source/room-archetypes/fortune-teller-v1/source-art-catalogue.json');s=short.source_data('TheSulphurHoard',cat,sel,entries,resolve)
 need(s['resolvedPhysicalRoot']=='TheSulphurHoard' and s['aliasChain']==['TheSulphurHoard'],'Distinct root')
 for token in ['crystals the size of doors','grown into and over','Nothing here was placed.','floor crunches with the shards','<<if $sulphurHoardLooted>>']:
  need(token in ' '.join(s['fullOriginalText'].split()) if '\n' not in token else token in s['fullOriginalText'],'Original source token '+token)
 s.update(sourceDoorwayCount=None,assemblyFloorId=None,nativeFloorId=None,sourceEntryBound=False,contentsFitProved=False,footingAfterGrowthProved=False,effectsExecuted=False,automaticEntryLootImplemented=False,lootedStateSubstitution=False,constructionState=CFG['constructionState'],coreFindEvidence=short.core_data(),sourceStatePolicy='Original both looted/unlooted text and CORE encounter action remain data. Empty geometry is before growth, not a new stripped/looted state.')
 source_guard(s);contexts=short.contexts([dict(contentId=x) for x in ['TheSulphurHoard','TheYellowHall','TheCourt']],cat)
 need({'TheSulphurHoard','TheYellowHall','TheCourt','TheCourtCleared','TheTribute'}<={c['passage']['passageId'] for c in contexts['contexts']},'Full direct/incoming/Court state contexts')
 state=next(c for c in contexts['contexts'] if c['passage']['passageId']=='TheCourtCleared');need(state['passage']['classification']=='state-variant' and state['passage']['contentId']=='TheCourt','Court cleared is same place')
 output(SRC/'source-binding-evidence.json',s,write);output(SRC/'source-contexts.json',contexts,write);output(SRC/'core-find-evidence.json',s['coreFindEvidence'],write)
 return ledger,s
def differences(a,b,path=''):
 if type(a)!=type(b):return [dict(path=path,before=a,after=b)]
 if isinstance(a,dict):return [r for k in sorted(a.keys()|b.keys()) for r in (differences(a[k],b[k],path+'/'+k) if k in a and k in b else [dict(path=path+'/'+k,before=a.get(k),after=b.get(k))])]
 if isinstance(a,list):return [r for i in range(max(len(a),len(b))) for r in (differences(a[i],b[i],path+'/'+str(i)) if i<len(a) and i<len(b) else [dict(path=path+'/'+str(i),before=a[i] if i<len(a) else None,after=b[i] if i<len(b) else None)])]
 return [] if a==b else [dict(path=path,before=a,after=b)]
def records(write,s,ledger):
 native=read(OUT/'production-mesh.json')['meshes'];_,decoded=scene.read_scene(OUT/'production.gltf');floors=[m for m in native if m['role']=='floor'];core=[m['id'] for m in floors if m['id'].startswith('substrate.')];near=next(m['id'] for m in floors if m['id'].startswith('threshold.yellowhall'));far=next(m['id'] for m in floors if m['id'].startswith('threshold.court'));extent=exact_bounds(np.concatenate([m['vertices'] for m in decoded.values()]));nearbb=exact_bounds(decoded[near]['vertices']);farbb=exact_bounds(decoded[far]['vertices']);ymin=nearbb['min']['y'];ymax=farbb['max']['y']
 def support(i,lo,hi,ids):return dict(id=i,floorId='floor.hoard.local',surfaceH=0,bounds=dict(min=dict(zip(['x','y','h'],map(float,lo))),max=dict(zip(['x','y','h'],map(float,hi)))),sourceIds=ids)
 supports=[support('support.bare-substrate',(-4.8,0,0),(4.8,9.6,0),core),support('support.threshold.yellowhall',(-1.2,ymin,0),(1.2,0,0),[near]),support('support.threshold.court',(-1.2,9.6,0),(1.2,ymax,0),[far]),support('support.inward.yellowhall',(-.65,ymin,0),(.65,1.35,0),core+[near]),support('support.inward.court',(-.65,8.25,0),(.65,ymax,0),core+[far])]
 g=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=extent,floors=[dict(floorId='floor.hoard.local',surfaceH=0)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=[dict(id='blocker.'+m['id'],bounds=exact_bounds(decoded[m['id']]['vertices']),sourceIds=[m['id']]) for m in native if m['role']!='floor'])
 output(OUT/'geometry.json',g,write);anchors=[dict(anchorId=i,role=role,position=pt(*p),supportId=sup) for i,role,p,sup in [('approach.yellowhall','standing',(0,.75,0),'support.inward.yellowhall'),('approach.court','standing',(0,8.85,0),'support.inward.court'),('story.hoard-standing','story',(0,4.8,0),'support.bare-substrate'),('standing.left','standing',(-3.2,4.8,0),'support.bare-substrate'),('standing.right','standing',(3.2,4.8,0),'support.bare-substrate')]]
 ports=[dict(portId='port.'+name,kind='walk',position=dict(x=0.,y=float(y),h=0.),normal=dict(x=0,y=sign),clearWidthM=1,clearHeightM=2.4,supportId='support.inward.'+name,approachAnchorId='approach.'+name) for name,y,sign in [('yellowhall',ymin,-1),('court',ymax,1)]]
 zones=[('empty.intergrowth.left-near',(-3.9,1.4,0),(-1.4,3.6,4.4)),('empty.intergrowth.right-far',(1.4,5.9,0),(3.9,8.2,4.6)),('empty.high-intergrowth',(-1.2,3.4,4.1),(1.2,6.2,6)),('empty.fallen-shard-field',(-3.8,.9,0),(3.8,8.7,.22)),('empty.coin-narrative',(-.5,4.3,.23),(.5,5.3,.35))]
 limits=['New9.6x9.6m bare substrate/6.8m outer crown, cove and sagging wide vault are authored interpretation, not recovered scale/stock fit.','Empty-before-growth-and-shards construction, not a looted-state substitution or a complete as-described hoard.','Original crystals grow into/over each other, nothing placed. All crystal stock, fallen shards, coin and vent-glow/response remain empty reserves/unbuilt.','Bare substrate paths certify no footing after intergrowth/shards exist; do not shrink source door-sized crystals to fit.','Court/YellowHall remain distinct source direction IDs; two opposite apertures are an authored hypothesis, not source door count or a shared source/world floor.','All original incoming/returns/Court state/ending identities and CORE8..13/ABSENTfresh/eligibility/reset/goodfind action remain unexecuted data; no Tallow transfer/automatic-entry loot.','Outer collar planes/support edges keep exact decoded coordinates; nominal.3m dimensions do not round support outward.','Only actual finite floor/support and own-side lanes. All counterpart/exterior floors, source trigger planes and source entry remain unbound.','Exact old mineral floor/threshold streams reused; enclosure/transitions/skins are new configuration, not whole-shell or performance evidence.']
 form=dict(archetypeId=FORM,revision=1,levelIds=['L9'],referenceContentIds=['TheSulphurHoard'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=[dict(zoneId=i,role='clearance-reserved',bounds=dict(min=pt(*lo),max=pt(*hi)),contents=[]) for i,lo,hi in zones],limits=limits)
 output(OUT/'archetype.json',form,write);old=read(ROOT/'assets/room-archetypes/catalogue-v15.json');design=copy.deepcopy(old);design['libraryVersion']='artist-v16-empty-sulphur-hoard';design['evidence']=dict(kind='authored-candidate',label='One empty SulphurHoard grown configuration;19 templates/20 roots, before contents only',authoringCommit=None);design['archetypes'].append(form)
 next(b for b in design['contentBindings'] if b['contentId']=='TheSulphurHoard').update(archetypeId=FORM,status='archetype',reason='Measured bare substrate and grown enclosure before growth/contents; source/exteriors and footing after stock remain unbound.',storyAnchorId='story.hoard-standing',portBindings=[dict(sourceExitId='TheSulphurHoard:exit:0',portId='port.court'),dict(sourceExitId='TheSulphurHoard:exit:1',portId='port.yellowhall')])
 for u in design['unresolved']:
  if u['contentIds']==['TheSulphurHoard'] and u['code']=='FORM_NOT_MEASURED':u.update(code='HOARD_CONTENTS_AND_EXTERIORS_UNBOUND',reason='Bare configuration measured; intergrowth/shards/coin/vent response, after-stock footing and source/exterior/native execution remain unsupported.')
 output(DESIGN,design,write);output(SRC/'design-metadata-diff.json',dict(previousDesign=ref(ROOT/'assets/room-archetypes/catalogue-v15.json'),newDesign=ref(DESIGN),changes=differences(old,design),scope='One appended form, Hoard binding/pending note and top-level authoring evidence only;18 old forms/186 other bindings exact.'),write)
 updated=copy.deepcopy(ledger);updated['sulphurHoardScope']=dict(assignmentCommit=CFG['assignmentCommit'],measuredForm=FORM,constructionState=CFG['constructionState'],localFloorId='floor.hoard.local',assemblyFloorId=None,nativeFloorId=None,allEarlierScopeCountsHistorical=True,currentCombinedDesign=ref(DESIGN),currentTemplateCount=19,currentEmptySourceRootBindingCount=20,limits=limits)
 next(e for e in updated['entries'] if e['contentId']=='TheSulphurHoard')['proposedMeasurement']=dict(authority='A5-new-authored-measured-configuration',status='archetype',archetypeId=FORM,constructionState=CFG['constructionState'],dimensionsRecoveredFromImage=False,footingAfterGrowthProved=False,contentsFitProved=False)
 output(SRC/'source-art-catalogue.json',updated,write)
 measured=[]
 for p in ports:
  a=next(a for a in anchors if a['anchorId']==p['approachAnchorId']);measured.append(dict(portId=p['portId'],outerPlane=p['position'],outwardNormal=p['normal'],inwardApproachId=a['anchorId'],inwardSetbackM=abs(a['position']['y']-p['position']['y']),physicalApertureWidthM=2,minimumArchSpringM=2.55,guaranteedLaneWidthM=1,guaranteedLaneHeightM=2.4,sourceTriggerPlane=None,matchedCounterpart=None))
 output(OUT/'authoring.json',dict(profile='artist-sulphur-hoard-local-v1',queryGeometry=form['geometryRef'],localFloorId='floor.hoard.local',assemblyFloorId=None,realmElevationM=None,nativeFloorId=None,physicalMeshBounds=read(OUT/'complexity.json')['production']['bounds'],decodedMeshBounds=extent,dimensions=CFG['authoredDimensionsM'],constructionState=CFG['constructionState'],portMeasurements=measured,emptyReservations=form['reservedZones'],footingAfterGrowthProved=False,limits=limits),write)
 return g,form,design

def cover(rect,rectangles):
 x0,y0,x1,y1=rect
 if not x0<x1 or not y0<y1:return False
 clipped=[(max(x0,a),max(y0,b),min(x1,c),min(y1,d)) for a,b,c,d in rectangles if max(x0,a)<min(x1,c) and max(y0,b)<min(y1,d)]
 xs=sorted({x0,x1,*[x for r in clipped for x in [r[0],r[2]]]})
 for a,c in zip(xs,xs[1:]):
  end=y0
  for b,d in sorted((b,d) for x,b,z,d in clipped if x<=a and z>=c):
   if b>end:return False
   end=max(end,d)
  if end<y1:return False
 return True
def strict_clear(a,b,bs,r,h):
 a=np.asarray(a);b=np.asarray(b)
 for blocker in bs:
  lo=vec(blocker['bounds']['min'])-[r,r,h];hi=vec(blocker['bounds']['max'])+[r,r,0];first,last=0.,1.;hit=True
  for k in range(3):
   if a[k]==b[k]:
    if not lo[k]<a[k]<hi[k]:hit=False;break
   else:
    p,q=sorted([(lo[k]-a[k])/(b[k]-a[k]),(hi[k]-a[k])/(b[k]-a[k])]);first=max(first,p);last=min(last,q)
    if first>=last:hit=False;break
  if hit and first<last:return False
 return True
def rectangle_top(mesh,height):
 top=[mesh['vertices'][f] for f in mesh['triangles'] if np.all(mesh['vertices'][f,2]==height) and np.cross(mesh['vertices'][f[1]]-mesh['vertices'][f[0]],mesh['vertices'][f[2]]-mesh['vertices'][f[0]])[2]>0];need(len(top)==2,'Actual two-triangle floor top');p=np.unique(np.concatenate(top)[:,:2],axis=0);need(len(p)==4,'Actual four floor corners');lo,hi=p.min(0),p.max(0);need({tuple(v) for v in p}=={(x,y) for x in [lo[0],hi[0]] for y in [lo[1],hi[1]]},'Nonrectangular floor')
 edges=Counter(tuple(sorted((tuple(a),tuple(b)))) for tri in top for a,b in zip(tri,np.roll(tri,-1,axis=0)));need(sorted(edges.values())==[1,1,1,1,2],'Actual quad topology');return [lo[0],lo[1],hi[0],hi[1]]
def deny(name,fn,rows):
 try:fn()
 except (ValueError,AssertionError) as e:rows.append(dict(case=name,refused=True,reason=str(e)))
 else:raise ValueError('Negative accepted '+name)
def ray_hit(origin,direction,triangles):
 e1=triangles[:,1]-triangles[:,0];e2=triangles[:,2]-triangles[:,0];p=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,p);valid=abs(det)>1e-12;inv=np.zeros_like(det);inv[valid]=1/det[valid];tvec=np.asarray(origin)-triangles[:,0];u=np.einsum('ij,ij->i',tvec,p)*inv;q=np.cross(tvec,e1);v=q@direction*inv;t=np.einsum('ij,ij->i',e2,q)*inv
 mask=valid&(u>=0)&(v>=0)&(u+v<=1)&(t>0)&(t<20)
 return float(t[mask].min()) if mask.any() else None

def enclosure_rays(meshes):
 tris=np.concatenate([m['vertices'][m['triangles']] for name,m in meshes.items() if name.startswith('enclosure.')]);closed=opened=0
 for h in [.3,1.2,2.2]:
  for angle in np.arange(180)*np.pi/90+np.pi/360:
   d=np.array([np.cos(angle),np.sin(angle),0]);hit=ray_hit([0,4.8,h],d,tris);crossx=4.8*d[0]/abs(d[1]) if d[1]!=0 else float('inf')
   if abs(crossx)<.9:need(hit is None,'Authored aperture unexpectedly covered');opened+=1
   elif abs(crossx)>1.1:need(hit is not None,'Actual grown enclosure ray missed');closed+=1
 for x in [-2.,0.,2.]:
  for y in [1.8,4.8,7.8]:need(ray_hit([x,y,1.6],[0,0,1],tris) is not None,'Actual roof ray missed');closed+=1
 return dict(sampledClosedGrownAndRoofRays=closed,sampledApertureRays=opened,scope='Finite sampled actual-triangle witnesses only; no optical/material/stock or complete source-geometry proof.')
def proof(g,form,design):
 _,meshes=scene.read_scene(OUT/'production.gltf');native=read(OUT/'production-mesh.json')['meshes'];need(set(meshes)=={m['id'] for m in native}=={s['sourceId'] for s in g['sourceElements']},'Actual/source closure');errors=[];checked=0
 for m in native:
  a=meshes[m['id']];delta={k:float(np.max(abs(a[k]-m[k]))) for k in ['vertices','normals','uv']};need(max(delta.values())<2e-6 and np.array_equal(a['triangles'],m['triangles']),'Native/actual format');errors.append(delta);tris=a['vertices'][a['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1)
  need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,a['normals'][a['triangles'][:,0]])/areas)>.99999,'Degenerate/reversed actual triangle')
  need(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])).sum()/6>1e-10,'Nonpositive solid volume')
  edges=Counter(tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6))))) for tri in tris for u,v in zip(tri,np.roll(tri,-1,axis=0)));need(all(n==2 for n in edges.values()),'Nonclosed individual solid '+m['id']);checked+=len(tris)
 actualbs=[]
 for block in g['blockers']:
  need(len(block['sourceIds'])==1,'Blocker provenance');bb=exact_bounds(meshes[block['sourceIds'][0]]['vertices']);need(bb==block['bounds'],'Decoded blocker identity');actualbs.append(dict(bounds=bb))
 for zone in form['reservedZones']:
  lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max']);need(all(not np.all(np.maximum(lo,vec(b['bounds']['min']))<np.minimum(hi,vec(b['bounds']['max']))) for b in actualbs),'Empty reserve intersects solid '+zone['zoneId']);need(zone['contents']==[],'Populated reserve')
 rects=[rectangle_top(meshes[m['id']],0) for m in native if m['role']=='floor'];qr=[[s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']] for s in g['supports']]
 for s in g['supports']:
  need(cover([s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']],[rectangle_top(meshes[i],0) for i in s['sourceIds']]),'Support exceeds actual finite panel union')
 def corridor(a,b,r,h,bs=actualbs,rs=rects,margin=0):
  rr=r+margin;need(cover([min(a[0],b[0])-rr,min(a[1],b[1])-rr,max(a[0],b[0])+rr,max(a[1],b[1])+rr],rs),'Finite support gap');need(strict_clear(a,b,bs,rr,h+margin),'Body/full lane obstruction')
 routes=[]
 for f in form['anchors']:
  for t in form['anchors']:
   a,b=vec(f['position']),vec(t['position'])
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(a,b,r,h,g['blockers'],qr);corridor(a,b,r,h);corridor(a,b,r,h,margin=.001)
   if f!=t:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],points=[a.tolist(),b.tolist()],scope='Bare substrate before intergrowth/shards only; no after-contents/source/exterior authority.'))
 portPairs=[]
 for p in form['ports']:
  a=vec(next(a for a in form['anchors'] if a['anchorId']==p['approachAnchorId'])['position']);b=vec(p['position']);portPairs.append((a,b))
  need(cover([a[0]-.501,a[1]-.501,a[0]+.501,a[1]+.501],rects),'Full inward pad')
  need(not cover([b[0]-.5,b[1]-.5,b[0]+.5,b[1]+.5],rects),'Unmatched outer plane is not landing centre')
  for r,h in [(.25,1.75),(.5,2.4)]:
   for bs in [g['blockers'],actualbs]:need(strict_clear(a,b,bs,r+.001,h+.001) and strict_clear(b,a,bs,r+.001,h+.001),'Full own-side grown aperture')
 transforms=[]
 for turn in range(4):
  R=rotation(turn);query.validate_transform(R);T=np.array([12.,10.,2.]);rs=[]
  for x0,y0,x1,y1 in rects:
   ps=np.array([[x,y,0] for x in [x0,x1] for y in [y0,y1]])@R.T+T;lo,hi=ps.min(0),ps.max(0);rs.append([lo[0],lo[1],hi[0],hi[1]])
  bs=[]
  for block in actualbs:
   lo,hi=vec(block['bounds']['min']),vec(block['bounds']['max']);ps=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@R.T+T;bs.append(dict(bounds=exact_bounds(ps)))
  for route in routes:
   aa,bb=[np.array(v)@R.T+T for v in route['points']]
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(aa,bb,r,h,bs,rs,.001)
  for a,b in portPairs:
   for r,h in [(.25,1.75),(.5,2.4)]:need(strict_clear(a@R.T+T,b@R.T+T,bs,r+.001,h+.001) and strict_clear(b@R.T+T,a@R.T+T,bs,r+.001,h+.001),'Transformed own-side lane')
  transforms.append(dict(quarterTurn=turn,translationM=pt(*T),scale=1,mirror=False,determinant=1,localFloorId='floor.hoard.local',assemblyFloorId=None,nativeFloorId=None))
 a,b=portPairs[0];negative=[];high=dict(bounds=dict(min=pt(-.6,.2,2),max=pt(.6,.2001,2.1)));need(strict_clear(a,b,[high],.25,1.75),'Body-clear overhead control')
 for name,fn in [
 ('above-body-below-full-lane',lambda:need(strict_clear(a,b,[high],.5,2.4),'Full2.4m overhead refusal')),
 ('thin-continuous-solid',lambda:need(strict_clear(a,b,[dict(bounds=dict(min=pt(-.6,.32,.01),max=pt(.6,.320001,2)))],.25,1.75),'Continuous thin solid')),
 ('positive-support-gap',lambda:need(cover([-.5,4.3,.5,5.3],[[-4.8,0,4.8,4.7999999],[-4.8,4.8,4.8,9.6]]),'Positive gap never bridged')),
 ('unsupported-near-exterior',lambda:corridor(a,[0,-1.2,0],.25,1.75)),
 ('unsupported-far-exterior',lambda:corridor(portPairs[1][0],[0,10.5,0],.25,1.75)),
 ('closed-side-not-an-exit',lambda:need(strict_clear([0,4.8,0],[5.4,4.8,0],actualbs,.25,1.75),'Actual grown side')),
 ('taller-than-arch',lambda:need(strict_clear(a,b,actualbs,.5,3.5),'Actual curved arch refuses taller lane')),
 ('roof-not-standing-support',lambda:need(any(s['surfaceH']==6 for s in g['supports']),'No high-air/roof standing floor')),
 ('future-stock-can-obstruct',lambda:need(strict_clear([0,.75,0],[0,8.85,0],[dict(bounds=dict(min=pt(-.6,4.79,0),max=pt(.6,4.8,3)))],.25,1.75),'TEST-ONLY stock blocks; bare proof grants no after-stock path')),
 ('scale',lambda:query.validate_transform(np.diag([2.,1.,1.]))),
 ('mirror',lambda:query.validate_transform(np.diag([-1.,1.,1.]))),
 ('outside-reference',lambda:ref(ROOT.parent/'not-a-game-resource')),
 ('false-whole-shell-reuse',lambda:need(CFG['claims']['wholeShellReuse'],'New grown enclosure')),
 ('false-after-growth-footing',lambda:need(CFG['claims']['footingAfterGrowthProved'],'No future-stock footing')),
 ('false-contents-fit',lambda:need(CFG['claims']['contentsFitProved'],'No crystal size/placement fit'))]:deny(name,fn,negative)
 old=read(ROOT/'assets/room-archetypes/catalogue-v15.json');need(design['archetypes'][:18]==old['archetypes'],'18 prior forms')
 need([b for b in design['contentBindings'] if b['contentId']!='TheSulphurHoard']==[b for b in old['contentBindings'] if b['contentId']!='TheSulphurHoard'],'186 other bindings')
 for k in ['materialProfiles','relations','catalogueDigest','artSelectionCommit']:need(design[k]==old[k],'Earlier authority changed '+k)
 need([u for u in design['unresolved'] if u['contentIds']!=['TheSulphurHoard']]==[u for u in old['unresolved'] if u['contentIds']!=['TheSulphurHoard']],'Other unresolved rows')
 return dict(result='pass',actualMeshTrianglesChecked=checked,sourceElements=len(meshes),finiteFloorPanels=len(rects),supportRecords=len(g['supports']),blockers=len(g['blockers']),localDirectedPaths=routes,properTransforms=transforms,actualEnclosureRayWitnesses=enclosure_rays(meshes),decodedMeshAdmissionExtraMarginM=.001,formatDeltas={k:max(v[k] for v in errors) for k in errors[0]},formatPolicy='Format observations never bridge a support gap/collision deficit. Actual decoded admissions also pass1mm extra envelope.',constructionState=CFG['constructionState'],negativeCases=negative)
def visual(write,s,form):
 entry=OUT/'production.gltf';doc=read(entry);runtime=[entry,*[(entry.parent/b['uri']).resolve() for b in doc['buffers']],*[(entry.parent/i['uri']).resolve() for i in doc['images']]]
 deps=[ROOT/'tools/art/room-archetypes/service_cells/build.py',ROOT/'tools/art/room-archetypes/service_cells/scene_io.py',ROOT/'tools/art/room-archetypes/l6_frontages/build.py',ROOT/'tools/art/room-archetypes/l9_mineral_first/build.py',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json',ROOT/'art-source/room-archetypes/l9-mineral-first-v1/construction.json']
 provenance=read(OUT/'extraction-provenance.json');buffers={r['originBuffer']['path']:r['originBuffer'] for m in provenance['modules'] for r in m['streams']}
 deps += [ROOT/m['originalGltf']['path'] for m in provenance['modules']]+[ROOT/p for p in buffers]+[ROOT/'assets/room-archetypes/mineral-crust-kit-v1/modules.json']
 files=runtime+[SRC/n for n in ['construction.json','source-mesh.json','source.obj','materials.mtl','source-binding-evidence.json','core-find-evidence.json']]+sorted((SRC/'materials').glob('*'))+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','construction.json','complexity.json','extraction-provenance.json','authoring.json']]+[HERE/'build.py',HERE/'pipeline.py']+deps
 output(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=FORM,revision=1,queryGeometry=form['geometryRef'],selectedArt=s['art'],visualEntry=entry.relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y), determinant+1 once',constructionState=CFG['constructionState'],scope='Separate complete visual/query identities. Empty-before-growth construction; human material/tiling/native/render conformance remain open.'),write)
 cost=short.reference_cost(form);cost['authority']='Actual production file/accessor costs only, no allocated memory/draw-call/CPU/native-render inference.'
 for m in provenance['modules']:
  for stream in m['streams']:
   raw=(ROOT/stream['originBuffer']['path']).read_bytes()[slice(*stream['originByteRange'])];copied=(OUT/'reused-mineral.bin').read_bytes()[slice(*stream['newByteRange'])]
   need(raw==copied and hashlib.sha256(copied).hexdigest()==stream['sha256'],'Exact accessor extraction')
 oldbytes=sum((ROOT/p).stat().st_size for p in buffers);exbytes=(OUT/'reused-mineral.bin').stat().st_size
 output(OUT/'reuse-costs.json',dict(profile='artist-hoard-mineral-reuse-cost-v1',componentDonorSourceRoots=['TheCrust'],newlyMeasuredSourceRoots=['TheSulphurHoard'],wholeShellReuse=False,geometryOnlyReuse=True,newSkinConfiguration=True,fullOriginalReferencedBuffersBytes=oldbytes,selectedExtractedGeometryBytes=exbytes,originalBackingBytesOutsideSelectedStreams=oldbytes-exbytes,newExtractedContainerBytes=exbytes,newUniqueGeometryBytes=(OUT/'unique-enclosure.bin').stat().st_size,oldBackingBytesNotReachableFromNewGltf=oldbytes,originReferencesOnly=list(buffers.values()),newRuntimeReferenceCost=cost,preferredOption='Exact selected-stream extraction at fixed dimensions avoids unrelated donor payload. New grown spans/skins charged separately. File bytes, not measured performance.',performanceMeasured=False),write)
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check');inputs(a.write);ledger,s=source_records(a.write);g,form,design=records(a.write,s,ledger);result=proof(g,form,design);visual(a.write,s,form);rows=[]
 for name,mutate in [
 ('lost-source-direction',lambda x:x['outgoing'][1].update(toContentId='TheCastleGate')),
 ('changed-source-condition',lambda x:x['outgoing'][0].update(conditions=['invented lock'])),
 ('Tallow-range-transfer',lambda x:next(r for r in x['coreFindEvidence']['records'] if r['contentId']=='TheSulphurHoard').update(min=7,max=12)),
 ('Tallow-fresh-transfer',lambda x:next(r for r in x['coreFindEvidence']['records'] if r['contentId']=='TheSulphurHoard').update(freshFieldPresent=True,fresh=True)),
 ('automatic-entry-loot-rewrite',lambda x:x.update(automaticEntryLootImplemented=True)),
 ('looted-state-substitution',lambda x:x.update(lootedStateSubstitution=True)),
 ('false-after-growth-footing',lambda x:x.update(footingAfterGrowthProved=True)),
 ('invented-world-floor',lambda x:x.update(assemblyFloorId='world')),
 ('inferred-door-count',lambda x:x.update(sourceDoorwayCount=2))]:
  bad=copy.deepcopy(s);mutate(bad);deny(name,lambda:source_guard(bad),rows)
 result['negativeCases']+=rows;result.update(frozenPriorArtistPaths=914,canonicalEntries=len(ledger['entries']),originalDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations']),newTemplates=1,totalTemplates=19,totalEmptySourceBindings=sum(b['status']=='archetype' for b in design['contentBindings']),sourceEntryBound=False,nativeProviderProved=False,footingAfterGrowthProved=False,contentsFitProved=False,portableInputProbes=reader_probes())
 output(DOC/'headless-checks.json',result,a.write);print(json.dumps(dict(result='pass',triangles=result['actualMeshTrianglesChecked'],paths=len(result['localDirectedPaths']),refusals=len(result['negativeCases']),rays=result['actualEnclosureRayWitnesses'],frozen=914,templates=19,sourceBindings=result['totalEmptySourceBindings'])))
if __name__=='__main__':main()
