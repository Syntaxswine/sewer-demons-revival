
"""Source-linked empty FortuneTeller authoring and strict decoded-mesh witnesses."""
from collections import Counter
from pathlib import Path
import argparse,copy,hashlib,json,sys
import numpy as np
from build import ROOT,SRC,OUT,DOC,HERE,CFG,pt,vec,bounds,rotation,dump,sha,read,ref,load_tool
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
scene=load_tool('fortune_actual_scene','tools/art/room-archetypes/service_cells/scene_io.py')
short=load_tool('fortune_original_source','tools/art/room-archetypes/reuse_shortlist/study.py')
query=load_tool('fortune_geometry_tools','tools/art/room-archetypes/check_authoring.py')
FORM=CFG['archetypeId'];DESIGN=ROOT/'assets/room-archetypes/catalogue-v15.json'
def need(v,m):
 if not v:raise ValueError(m)
def encoded(d):return (json.dumps(d,indent=2,ensure_ascii=False)+'\n').encode()
def output(p,d,write):
 if write:dump(p,d)
 else:need(p.read_bytes()==encoded(d),'Derived bytes '+p.relative_to(ROOT).as_posix())
def exact_bounds(points):
 p=np.asarray(points);return dict(min=dict(zip(['x','y','h'],map(float,p.min(0)))),max=dict(zip(['x','y','h'],map(float,p.max(0)))))
def inputs(write):
 frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==858,'858 immutable paths')
 for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Frozen '+f['path'])
 paths=['source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v14.json','source/room-reuse-proposal-selection-v2.json','docs/contracts/fortune-teller-configuration-v1.md'];refs=[]
 for name in paths:refs.append(dict(path=name,sha256=hashlib.sha256((ROOT/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest(),readPolicy='explicit-generated-control-or-contract-crlf-to-lf-read-v1'))
 output(SRC/'input-ledger.json',dict(assignmentCommit=CFG['assignmentCommit'],refs=refs,policy='Only these named controls/contract permit LF/CRLF equivalence; all original/art/mesh/image/accessor bytes exact. Portable export always raw Git.'),write)
def reader_probes():
 result=[]
 for row in read(SRC/'input-ledger.json')['refs']:
  raw=(ROOT/row['path']).read_bytes().replace(b'\r\n',b'\n');need(hashlib.sha256(raw).hexdigest()==row['sha256'],'Reader expected bytes');need(hashlib.sha256(raw.replace(b'\n',b'\r\n').replace(b'\r\n',b'\n')).hexdigest()==row['sha256'],'CRLF variant')
  changed=encoded({**json.loads(raw),'actualContentMutation':True}) if row['path'].endswith('.json') else raw+b'Actual changed contract.\n';need(hashlib.sha256(changed.replace(b'\r\n',b'\n')).hexdigest()!=row['sha256'],'Content mutation')
  result.append(dict(path=row['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
 s=next(s for s in read(ROOT/'source/room-art-selection.json')['selected'] if s['contentId']=='TheFortuneTeller')['source'];raw=(ROOT/s['snapshotPath']).read_bytes();alt=raw.replace(b'\r\n',b'\n')
 if alt==raw:alt=raw.replace(b'\n',b'\r\n')
 need(hashlib.sha256(raw).hexdigest()==s['passageSha256'] and hashlib.sha256(alt).hexdigest()!=s['passageSha256'],'Original source EOL exact')
 result.append(dict(path=s['snapshotPath'],originalTwineEolMutationRefused=True));return result
def source_guard(s):
 need([e['toContentId'] for e in s['outgoing']]==['ThePuppetShow','TheCarousel'],'Separate original source destinations')
 b=s['unexecutedBranches'];need(b==dict(isDim='setup.isDim()',clueCondition='$fortuneClue',clueSet='<<set $fortuneClue to true>>',optionalAction='<<corrupt "head" "pig" 4>>',effectsExecuted=False,clueGranted=False),'Original branch/action identities or execution scope')
 need(s['sourceDoorwayCount'] is None and s['assemblyFloorId'] is None and s['nativeFloorId'] is None,'No source doorway count/world floor authority')
 need(s['closedFlapPassageProved'] is False and s['contentsFitProved'] is False and s['sourceEntryBound'] is False,'Unbuilt closure/contents/source authority')
 need(s['constructionState']==CFG['constructionState'],'Withdrawn-closure authoring state')
def source_records(write):
 cat=read(ROOT/'source/catalogue.json');sel=read(ROOT/'source/room-art-selection.json');_,entries,resolve=short.alias_context();ledger=read(ROOT/'art-source/room-archetypes/pump-room-v1/source-art-catalogue.json');s=short.source_data('TheFortuneTeller',cat,sel,entries,resolve)
 need(s['resolvedPhysicalRoot']=='TheFortuneTeller' and s['aliasChain']==['TheFortuneTeller'],'Distinct physical root')
 text=s['fullOriginalText']
 for token in ['the cloth heavy enough','the moment the flap falls behind you','<<if setup.isDim()>>','<<if $fortuneClue>>','<<set $fortuneClue to true>>','<<corrupt "head" "pig" 4>>']:need(token in text,'Original source token '+token)
 need('<<linkreplace "Turn your palm back. Ask to hear the rest.">>' in text,'Optional action framing')
 s.update(sourceDoorwayCount=None,assemblyFloorId=None,nativeFloorId=None,closedFlapPassageProved=False,sourceEntryBound=False,contentsFitProved=False,constructionState=CFG['constructionState'],closureRequirement=dict(original='the moment the flap falls behind you',geometrySupplied=False,closedPassageBound=False,acousticAttenuationProved=False,clothPhysicsProved=False),unexecutedBranches=dict(isDim='setup.isDim()',clueCondition='$fortuneClue',clueSet='<<set $fortuneClue to true>>',optionalAction='<<corrupt "head" "pig" 4>>',effectsExecuted=False,clueGranted=False))
 source_guard(s);contexts=short.contexts([dict(contentId='TheFortuneTeller')],cat);need({'ThePuppetShow','TheCarousel'}<={c['passage']['passageId'] for c in contexts['contexts']},'Both counterpart contexts')
 core=ROOT/'source/original/twine'/short.ORIGINAL/'src/sewer-demons.twee';lines=core.read_bytes().splitlines(keepends=True);i=next(i for i,l in enumerate(lines) if b'setup.isDim = function' in l);lo=max(0,i-20);hi=i+4
 condition=dict(file=ref(core),span=dict(startLine=lo+1,endLine=hi),spanSha256=hashlib.sha256(b''.join(lines[lo:hi])).hexdigest(),exactText=b''.join(lines[lo:hi]).decode('utf-8'),scope='Original condition helper/context preserved as data; no mental/body/stat or action execution by this shell.')
 output(SRC/'source-binding-evidence.json',s,write);output(SRC/'source-contexts.json',contexts,write);output(SRC/'condition-context.json',condition,write)
 return ledger,s
def differences(a,b,path=''):
 if type(a)!=type(b):return [dict(path=path,before=a,after=b)]
 if isinstance(a,dict):return [r for k in sorted(a.keys()|b.keys()) for r in (differences(a[k],b[k],path+'/'+k) if k in a and k in b else [dict(path=path+'/'+k,before=a.get(k),after=b.get(k))])]
 if isinstance(a,list):return [r for i in range(max(len(a),len(b))) for r in (differences(a[i],b[i],path+'/'+str(i)) if i<len(a) and i<len(b) else [dict(path=path+'/'+str(i),before=a[i] if i<len(a) else None,after=b[i] if i<len(b) else None)])]
 return [] if a==b else [dict(path=path,before=a,after=b)]
def records(write,s,ledger):
 native=read(OUT/'production-mesh.json')['meshes'];_,decoded=scene.read_scene(OUT/'production.gltf');floor=next(m for m in native if m['role']=='floor');extent=exact_bounds(np.concatenate([m['vertices'] for m in decoded.values()]));fb=exact_bounds(decoded[floor['id']]['vertices']);fb['min']['h']=fb['max']['h']=0
 supports=[dict(id='support.floor',floorId='floor.fortune.local',surfaceH=0,bounds=fb,sourceIds=[floor['id']]),dict(id='support.inward-pad',floorId='floor.fortune.local',surfaceH=0,bounds=dict(min=pt(-.65,0,0),max=pt(.65,1.25,0)),sourceIds=[floor['id']])]
 g=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=extent,floors=[dict(floorId='floor.fortune.local',surfaceH=0)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=[dict(id='blocker.'+m['id'],bounds=exact_bounds(decoded[m['id']]['vertices']),sourceIds=[m['id']]) for m in native if m['role']!='floor'])
 output(OUT/'geometry.json',g,write);anchors=[dict(anchorId=i,role=role,position=pt(*p),supportId=sup) for i,role,p,sup in [('approach.public-flap','standing',(0,.6,0),'support.inward-pad'),('story.teller-approach','story',(0,1.5,0),'support.floor'),('standing.left','standing',(-.65,1.5,0),'support.floor'),('standing.right','standing',(.65,1.5,0),'support.floor'),('standing.rear','standing',(0,2.65,0),'support.floor')]]
 zones=[('empty.movable-flap',(-.74,.01,0),(.74,.2,2.5)),('empty.teller',(-.7,2.8,0),(.7,3.3,2.3)),('empty.table-glass-candle',(-.75,1.9,0),(.75,2.7,1.8)),('empty.chair',(-1.2,.9,0),(-.55,1.6,1.4))]
 limits=['New3.6x3.6m/3.1m-peak authoring; no recovered source scale/doorway count or future contents fit.','Heavy folded velvet sides/back/front header and roof enclose one empty aperture. Canonical construction state withdraws the unbuilt movable flap.','Clear geometry never authorizes walking through a closed flap. Source falling-flap/hush requirement remains unimplemented; no acoustics or cloth physics proof.','Separate PuppetShow/Carousel source exit IDs share one proposed seam; both counterparts/exterior support remain unbuilt and source triggers unbound.','Source isDim/fortuneClue/clue setting/optional head-pig4 branches are exact data, unexecuted. No rest, stock or clue grant copied from donors.','Teller/table/glass/chair/candle are empty reserves. Local floor has no realm/assembly/native mapping.','Fixed timber geometry reused; new cloth/floor/skins are configuration, not whole-shell or performance evidence.']
 form=dict(archetypeId=FORM,revision=1,levelIds=['L6'],referenceContentIds=['TheFortuneTeller'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[dict(portId='port.public-flap',kind='walk',position=dict(x=0,y=extent['min']['y'],h=0),normal=dict(x=0,y=-1),clearWidthM=1,clearHeightM=2.4,supportId='support.inward-pad',approachAnchorId='approach.public-flap')],anchors=anchors,reservedZones=[dict(zoneId=i,role='clearance-reserved',bounds=dict(min=pt(*lo),max=pt(*hi)),contents=[]) for i,lo,hi in zones],limits=limits)
 need(form['ports'][0]['position']['y']==0,'Front outer plane must stay at actual floor/front boundary');output(OUT/'archetype.json',form,write)
 old=read(ROOT/'assets/room-archetypes/catalogue-v14.json');design=copy.deepcopy(old);design['libraryVersion']='artist-v15-fortune-enclosure';design['evidence']=dict(kind='authored-candidate',label='One empty withdrawn-flap FortuneTeller enclosure;18 templates/19 source-root bindings; no closed-flap/source/native authority',authoringCommit=None);design['archetypes'].append(form)
 next(b for b in design['contentBindings'] if b['contentId']=='TheFortuneTeller').update(archetypeId=FORM,status='archetype',reason='Measured empty enclosing cloth configuration in withdrawn-flap construction state; closure/conditions/exteriors remain unbound.',storyAnchorId='story.teller-approach',portBindings=[dict(sourceExitId='TheFortuneTeller:exit:0',portId='port.public-flap'),dict(sourceExitId='TheFortuneTeller:exit:1',portId='port.public-flap')])
 for u in design['unresolved']:
  if u['contentIds']==['TheFortuneTeller'] and u['code']=='FORM_NOT_MEASURED':u.update(code='MOVABLE_CLOSURE_AND_EXTERIORS_UNBOUND',reason='Empty withdrawn-flap enclosure measured; movable closure, both outside counterparts, contents fit/source/native execution remain unsupported.')
 output(DESIGN,design,write);output(SRC/'design-metadata-diff.json',dict(previousDesign=ref(ROOT/'assets/room-archetypes/catalogue-v14.json'),newDesign=ref(DESIGN),changes=differences(old,design),scope='Only one appended form, Fortune binding/pending note and top-level authoring version/evidence. Other17 form/186 binding/unresolved rows exact.'),write)
 updated=copy.deepcopy(ledger);updated['fortuneTellerScope']=dict(assignmentCommit=CFG['assignmentCommit'],measuredForm=FORM,constructionState=CFG['constructionState'],localFloorId='floor.fortune.local',assemblyFloorId=None,nativeFloorId=None,otherSourceIdentitiesUnchanged=True,inheritedLedgerCountsAndNonFortuneProposalsAreHistorical=True,currentCombinedDesign=ref(DESIGN),currentTemplateCount=18,currentEmptySourceRootBindingCount=19,limits=limits)
 next(e for e in updated['entries'] if e['contentId']=='TheFortuneTeller')['proposedMeasurement']=dict(authority='A5-new-authored-measured-configuration',status='archetype',archetypeId=FORM,constructionState=CFG['constructionState'],dimensionsRecoveredFromImage=False,closedFlapPassageProved=False,contentsFitProved=False)
 output(SRC/'source-art-catalogue.json',updated,write);output(OUT/'authoring.json',dict(profile='artist-fortune-local-authoring-v1',queryGeometry=form['geometryRef'],localFloorId='floor.fortune.local',assemblyFloorId=None,realmElevationM=None,nativeFloorId=None,physicalMeshBounds=read(OUT/'complexity.json')['production']['bounds'],decodedMeshBounds=extent,dimensions=CFG['authoredDimensionsM'],constructionState=CFG['constructionState'],portMeasurements=[dict(portId='port.public-flap',outerPlane=form['ports'][0]['position'],outwardNormal=dict(x=0,y=-1),inwardApproachId='approach.public-flap',inwardSetbackM=.6,physicalApertureWidthM=1.5,minimumHeaderHemM=2.53,guaranteedLaneWidthM=1,guaranteedLaneHeightM=2.4,sourceTriggerPlane=None,matchedCounterpart=None)],closureRequirement=s['closureRequirement'],emptyReservations=form['reservedZones'],limits=limits),write)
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
 mask=valid&(u>=0)&(v>=0)&(u+v<=1)&(t>0)&(t<5)
 return float(t[mask].min()) if mask.any() else None
def enclosure_rays(meshes):
 tris=np.concatenate([m['vertices'][m['triangles']] for name,m in meshes.items() if name.startswith('enclosure.')]);closed=opened=0
 for h in [.3,1.2,2.2]:
  for angle in np.arange(180)*np.pi/90+np.pi/360:
   d=np.array([np.cos(angle),np.sin(angle),0]);hit=ray_hit([0,1.8,h],d,tris);xfront=-1.8*d[0]/d[1] if d[1]<0 else None
   if xfront is not None and abs(xfront)<.70:need(hit is None,'Withdrawn aperture unexpectedly covered');opened+=1
   elif xfront is None or abs(xfront)>.80:need(hit is not None,'Actual enclosing cloth ray missed');closed+=1
 for x in [-1.0,.1,1.0]:
  for y in [.6,1.7,2.9]:need(ray_hit([x,y,1.6],[0,0,1],tris) is not None,'Actual roof ray missed');closed+=1
 return dict(sampledClosedClothAndRoofRays=closed,sampledWithdrawnApertureRays=opened,scope='Finite sampled actual-triangle witnesses only; no complete acoustic/cloth-physics/state proof.')

def proof(g,form,design):
 _,meshes=scene.read_scene(OUT/'production.gltf');native=read(OUT/'production-mesh.json')['meshes'];need(set(meshes)=={m['id'] for m in native}=={s['sourceId'] for s in g['sourceElements']},'Actual/source closure');errors=[];checked=0
 for m in native:
  a=meshes[m['id']];delta={k:float(np.max(abs(a[k]-m[k]))) for k in ['vertices','normals','uv']};need(max(delta.values())<2e-6 and np.array_equal(a['triangles'],m['triangles']),'Native/actual format');errors.append(delta);tris=a['vertices'][a['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1);need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,a['normals'][a['triangles'][:,0]])/areas)>.99999,'Degenerate/reversed actual triangle');need(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])).sum()/6>1e-10,'Nonpositive solid volume')
  edges=Counter(tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6))))) for tri in tris for u,v in zip(tri,np.roll(tri,-1,axis=0)));need(all(n==2 for n in edges.values()),'Nonclosed individual solid');checked+=len(tris)
 actualbs=[]
 for b in g['blockers']:
  need(len(b['sourceIds'])==1,'Blocker provenance');bb=exact_bounds(meshes[b['sourceIds'][0]]['vertices']);need(bb==b['bounds'],'Decoded blocker identity');actualbs.append(dict(bounds=bb))
 for zone in form['reservedZones']:
  lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max']);need(all(not np.all(np.maximum(lo,vec(b['bounds']['min']))<np.minimum(hi,vec(b['bounds']['max']))) for b in actualbs),'Empty reserve intersects solid '+zone['zoneId'])
 rects=[rectangle_top(meshes[m['id']],0) for m in native if m['role']=='floor'];qr=[[s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']] for s in g['supports']]
 for s in g['supports']:need(cover([s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']],[rectangle_top(meshes[i],0) for i in s['sourceIds']]),'Support exceeds actual finite quad')
 def corridor(a,b,r,h,bs=actualbs,rs=rects,margin=0):
  rr=r+margin;need(cover([min(a[0],b[0])-rr,min(a[1],b[1])-rr,max(a[0],b[0])+rr,max(a[1],b[1])+rr],rs),'Finite support gap');need(strict_clear(a,b,bs,rr,h+margin),'Body/full lane obstruction')
 routes=[]
 for f in form['anchors']:
  for t in form['anchors']:
   a,b=vec(f['position']),vec(t['position'])
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(a,b,r,h,g['blockers'],qr);corridor(a,b,r,h);corridor(a,b,r,h,margin=.001)
   if f!=t:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],points=[a.tolist(),b.tolist()],scope='Empty withdrawn-closure local support only; no source/closed-flap/contents authority.'))
 p=form['ports'][0];a=vec(next(a for a in form['anchors'] if a['anchorId']==p['approachAnchorId'])['position']);b=vec(p['position']);need(b[1]==0 and a[1]>.5999999,'Outer/inward distinction');need(cover([a[0]-.501,a[1]-.501,a[0]+.501,a[1]+.501],rects),'Full inward pad');need(not cover([b[0]-.5,b[1]-.5,b[0]+.5,b[1]+.5],rects),'Unmatched plane is not a landing centre')
 for r,h in [(.25,1.75),(.5,2.4)]:
  for bs in [g['blockers'],actualbs]:need(strict_clear(a,b,bs,r+.001,h+.001) and strict_clear(b,a,bs,r+.001,h+.001),'Full own-side hem/beam lane')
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
  for r,h in [(.25,1.75),(.5,2.4)]:need(strict_clear(a@R.T+T,b@R.T+T,bs,r+.001,h+.001) and strict_clear(b@R.T+T,a@R.T+T,bs,r+.001,h+.001),'Transformed own-side lane')
  transforms.append(dict(quarterTurn=turn,translationM=pt(*T),scale=1,mirror=False,determinant=1,localFloorId='floor.fortune.local',assemblyFloorId=None,nativeFloorId=None))
 negative=[];high=dict(bounds=dict(min=pt(-.6,.32,2),max=pt(.6,.3201,2.1)));need(strict_clear(a,b,[high],.25,1.75),'Ordinary-body overhead control');closed=dict(bounds=dict(min=pt(-.75,.08,0),max=pt(.75,.115,2.52)))
 for name,fn in [
 ('above-body-below-full-lane',lambda:need(strict_clear(a,b,[high],.5,2.4),'Full2.4m lane overhead refusal')),
 ('thin-closed-flap-test-only',lambda:need(strict_clear(a,b,[closed],.25,1.75),'Closed test-only flap obstructs; no closed passage authority')),
 ('thin-full-height-obstruction',lambda:need(strict_clear(a,b,[dict(bounds=dict(min=pt(-.6,.3,.01),max=pt(.6,.300001,2)))],.25,1.75),'Continuous thin solid')),
 ('positive-support-gap',lambda:need(cover([-.5,.5,.5,3],[[-1.8,0,1.8,1.7999999],[-1.8,1.8,1.8,3.6]]),'Positive gap never bridged')),
 ('unsupported-public-exterior',lambda:corridor(a,[0,-.7,0],.25,1.75)),
 ('closed-rear-not-an-exit',lambda:need(strict_clear([0,2.65,0],[0,3.8,0],actualbs,.25,1.75),'Actual rear velvet')),
 ('closed-side-not-an-exit',lambda:need(strict_clear([0,1.5,0],[2,1.5,0],actualbs,.25,1.75),'Actual side velvet')),
 ('taller-than-hem',lambda:need(strict_clear(a,b,actualbs,.5,2.65),'Measured hem denies taller lane')),
 ('roof-not-standing-support',lambda:need(any(s['surfaceH']==2.8 for s in g['supports']),'Only the floor is support')),
 ('scale',lambda:query.validate_transform(np.diag([2.,1.,1.]))),
 ('mirror',lambda:query.validate_transform(np.diag([-1.,1.,1.]))),
 ('outside-reference',lambda:ref(ROOT.parent/'not-a-game-resource')),
 ('false-whole-shell-reuse',lambda:need(CFG['claims']['wholeShellReuse'],'Cloth/floor configuration is new')),
 ('false-closed-flap-authority',lambda:need(CFG['claims']['closedFlapPassageProved'],'Closed construction is unbuilt')),
 ('false-contents-fit',lambda:need(CFG['claims']['contentsFitProved'],'No teller/customer fit'))]:deny(name,fn,negative)
 old=read(ROOT/'assets/room-archetypes/catalogue-v14.json');need(design['archetypes'][:17]==old['archetypes'],'17 prior forms');need([b for b in design['contentBindings'] if b['contentId']!='TheFortuneTeller']==[b for b in old['contentBindings'] if b['contentId']!='TheFortuneTeller'],'186 other bindings')
 for k in ['materialProfiles','relations','catalogueDigest','artSelectionCommit']:need(design[k]==old[k],'Old authority changed '+k)
 need([u for u in design['unresolved'] if u['contentIds']!=['TheFortuneTeller']]==[u for u in old['unresolved'] if u['contentIds']!=['TheFortuneTeller']],'Other unresolved rows')
 return dict(result='pass',actualMeshTrianglesChecked=checked,sourceElements=len(meshes),finiteFloorPanels=1,supportRecords=2,blockers=len(g['blockers']),localDirectedPaths=routes,properTransforms=transforms,actualEnclosureRayWitnesses=enclosure_rays(meshes),decodedMeshAdmissionExtraMarginM=.001,formatDeltas={k:max(v[k] for v in errors) for k in errors[0]},formatPolicy='Format observations never bridge a support gap or collision deficit; actual decoded admissions also pass1mm extra envelope.',constructionState=CFG['constructionState'],negativeCases=negative)

def visual(write,s,form):
 entry=OUT/'production.gltf';doc=read(entry);runtime=[entry,*[(entry.parent/b['uri']).resolve() for b in doc['buffers']],*[(entry.parent/i['uri']).resolve() for i in doc['images']]]
 deps=[ROOT/'tools/art/room-archetypes/service_cells/build.py',ROOT/'tools/art/room-archetypes/service_cells/scene_io.py',ROOT/'tools/art/room-archetypes/l6_frontages/build.py',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json']
 files=runtime+[SRC/n for n in ['construction.json','source-mesh.json','source.obj','materials.mtl','source-binding-evidence.json']]+sorted((SRC/'materials').glob('*'))+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','construction.json','complexity.json','extraction-provenance.json','authoring.json']]+[HERE/'build.py',HERE/'pipeline.py']+deps
 output(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=FORM,revision=1,queryGeometry=form['geometryRef'],selectedArt=s['art'],visualEntry=entry.relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y), determinant+1 once',constructionState=CFG['constructionState'],scope='Complete visual/query identities separate;human material/tiling/native/render conformance open.'),write)
 cost=short.reference_cost(form);cost['authority']='Actual new production file/accessor costs, no allocated memory/draw-call/CPU/native-render inference.';provenance=read(OUT/'extraction-provenance.json');buffers={r['originBuffer']['path']:r['originBuffer'] for m in provenance['modules'] for r in m['streams']}
 for m in provenance['modules']:
  for row in [m['originalGltf'],*[s['originBuffer'] for s in m['streams']]]:need(row['path']==(ROOT/row['path']).resolve().relative_to(ROOT.resolve()).as_posix(),'Canonical origin reference')
  for stream in m['streams']:
   raw=(ROOT/stream['originBuffer']['path']).read_bytes()[slice(*stream['originByteRange'])];copied=(OUT/'reused-timber.bin').read_bytes()[slice(*stream['newByteRange'])];need(raw==copied and hashlib.sha256(copied).hexdigest()==stream['sha256'],'Exact selected accessor extraction')
 oldbytes=sum((ROOT/p).stat().st_size for p in buffers)
 output(OUT/'reuse-costs.json',dict(profile='artist-fortune-timber-reuse-cost-v1',componentDonorSourceRoots=['TheQuietBooth'],newlyMeasuredSourceRoots=['TheFortuneTeller'],wholeShellReuse=False,geometryOnlyReuse=True,newSkinConfiguration=True,fullOriginalReferencedBuffersBytes=oldbytes,selectedExtractedGeometryBytes=1824,newExtractedContainerBytes=(OUT/'reused-timber.bin').stat().st_size,newUniqueGeometryBytes=(OUT/'unique-enclosure.bin').stat().st_size,oldBackingBytesNotReachableFromNewGltf=oldbytes,originReferencesOnly=list(buffers.values()),newRuntimeReferenceCost=cost,preferredOption='Exact extraction for this bounded authoring: avoids retaining unrelated donor buffer payload while preserving selected streams. This is a file-byte comparison, not measured performance.',performanceMeasured=False),write)
def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check');inputs(a.write);ledger,s=source_records(a.write);g,form,design=records(a.write,s,ledger);result=proof(g,form,design);visual(a.write,s,form);rows=[]
 for name,mutate in [('lost-source-direction',lambda x:x['outgoing'][1].update(toContentId='TheLostAndFound')),('invented-clue-grant',lambda x:x['unexecutedBranches'].update(clueGranted=True)),('dropped-dim-branch',lambda x:x['unexecutedBranches'].update(isDim='true')),('closed-flap-passage',lambda x:x.update(closedFlapPassageProved=True)),('shared-world-floor',lambda x:x.update(assemblyFloorId='world'))]:
  bad=copy.deepcopy(s);mutate(bad);deny(name,lambda:source_guard(bad),rows)
 result['negativeCases']+=rows;result.update(frozenPriorArtistPaths=858,canonicalEntries=len(ledger['entries']),originalDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations']),newTemplates=1,totalTemplates=18,totalEmptySourceBindings=sum(b['status']=='archetype' for b in design['contentBindings']),sourceEntryBound=False,nativeProviderProved=False,closedFlapPassageProved=False,contentsFitProved=False,portableInputProbes=reader_probes())
 output(DOC/'headless-checks.json',result,a.write);print(json.dumps(dict(result='pass',triangles=result['actualMeshTrianglesChecked'],paths=len(result['localDirectedPaths']),refusals=len(result['negativeCases']),rays=result['actualEnclosureRayWitnesses'],frozen=858,templates=18,sourceBindings=result['totalEmptySourceBindings'])))
if __name__=='__main__':main()
