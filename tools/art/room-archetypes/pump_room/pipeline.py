
"""Source-bound authoring checks. Actual decoded mesh admits no positive support gap."""
from collections import Counter
from pathlib import Path
import argparse,copy,hashlib,importlib.util,json,math,re,sys
import numpy as np
from build import ROOT,SRC,OUT,DOC,HERE,CFG,pt,vec,bounds,rotation,dump,sha,read,ref,load_tool
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
scene=load_tool('pump_actual_scene','tools/art/room-archetypes/service_cells/scene_io.py')
short=load_tool('pump_original_source','tools/art/room-archetypes/reuse_shortlist/study.py')
query=load_tool('pump_authoring_geometry','tools/art/room-archetypes/check_authoring.py')
FORM=CFG['archetypeId'];DESIGN=ROOT/'assets/room-archetypes/catalogue-v14.json'
def need(v,m):
 if not v:raise ValueError(m)
def encoded(d):return (json.dumps(d,indent=2,ensure_ascii=False)+'\n').encode()
def output(p,d,write):
 if write:dump(p,d)
 else:need(p.read_bytes()==encoded(d),'Derived bytes '+p.relative_to(ROOT).as_posix())

def inputs(write):
 frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==802,'802 immutable paths')
 for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Frozen '+f['path'])
 paths=['source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v13.json','source/room-reuse-proposal-selection-v2.json','docs/contracts/pump-room-configuration-v1.md']
 refs=[]
 for name in paths:
  raw=(ROOT/name).read_bytes().replace(b'\r\n',b'\n');refs.append(dict(path=name,sha256=hashlib.sha256(raw).hexdigest(),readPolicy='explicit-generated-control-or-contract-crlf-to-lf-read-v1'))
 book=dict(assignmentCommit=CFG['assignmentCommit'],refs=refs,policy='ONLY these named generated controls/contract permit LF/CRLF equivalence. Original Twine/art/materials/mesh/accessor bytes exact; portable export always raw Git blobs.')
 if write:dump(SRC/'input-ledger.json',book)
 else:need(read(SRC/'input-ledger.json')==book,'Control content changed')
 return refs

def reader_probes():
 rows=read(SRC/'input-ledger.json')['refs'];result=[]
 for row in rows:
  raw=(ROOT/row['path']).read_bytes().replace(b'\r\n',b'\n')
  need(hashlib.sha256(raw).hexdigest()==row['sha256'],'Reader expected bytes')
  need(hashlib.sha256(raw.replace(b'\n',b'\r\n').replace(b'\r\n',b'\n')).hexdigest()==row['sha256'],'CRLF variant')
  changed=(encoded({**json.loads(raw),'actualContentMutation':True}) if row['path'].endswith('.json') else raw+b'Actual changed contract.\n')
  need(hashlib.sha256(changed.replace(b'\r\n',b'\n')).hexdigest()!=row['sha256'],'Real content mutation must refuse')
  result.append(dict(path=row['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
 source=read(ROOT/'source/room-art-selection.json');row=next(r for r in source['selected'] if r['contentId']=='ThePumpRoom')['source'];raw=(ROOT/row['snapshotPath']).read_bytes();alt=raw.replace(b'\r\n',b'\n')
 if alt==raw:alt=raw.replace(b'\n',b'\r\n')
 need(hashlib.sha256(raw).hexdigest()==row['passageSha256'] and hashlib.sha256(alt).hexdigest()!=row['passageSha256'],'Original source byte policy')
 result.append(dict(path=row['snapshotPath'],originalTwineEolMutationRefused=True))
 return result

def source_guard(s):
 need([e['toContentId'] for e in s['outgoing']]==['TheBackflow','Confluence'],'Distinct original source destinations')
 need(s['automaticRest']['implemented'] is False and s['automaticRest']['optionalRestSubstitution'] is False,'No source rest implementation or optionalization')
 need(s['sourceDoorwayCount'] is None and s['assemblyFloorId'] is None and s['nativeFloorId'] is None,'No invented source count or floor authority')
 need(s['sourceEntryBound'] is False and s['contentsFitProved'] is False,'Empty authoring only')

def source_records(write):
 cat=read(ROOT/'source/catalogue.json');sel=read(ROOT/'source/room-art-selection.json');ledger,entries,resolve=short.alias_context();s=short.source_data('ThePumpRoom',cat,sel,entries,resolve)
 need(s['resolvedPhysicalRoot']=='ThePumpRoom' and s['aliasChain']==['ThePumpRoom'],'Pump physical identity')
 need([e['toContentId'] for e in s['outgoing']]==['TheBackflow','Confluence'],'Far Backflow /Confluence source order')
 t=s['fullOriginalText'];need('cold and enormous' in t and 'The door still shuts.' in t and 'under a film of honest dust' in t,'Dry enormous source')
 rest='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>'
 need(rest in t,'Automatic conditional rest')
 ctxt=short.contexts([dict(contentId='ThePumpRoom')],cat)
 need(any(c['passage']['passageId']=='Confluence' for c in ctxt['contexts']) and any(c['passage']['passageId']=='TheBackflow' for c in ctxt['contexts']),'Both original contexts')
 core=ROOT/'source/original/twine'/short.ORIGINAL/'src/sewer-demons.twee';lines=core.read_bytes().splitlines(keepends=True)
 start=next(i for i,l in enumerate(lines) if b'setup.REST_TIME   = 4;' in l);end=next(i for i in range(start,len(lines)) if b'setup.passTime = function' in lines[i])+40
 restctx=dict(file=ref(core),span=dict(startLine=start+1,endLine=end),spanSha256=hashlib.sha256(b''.join(lines[start:end])).hexdigest(),exactText=b''.join(lines[start:end]).decode('utf-8'),scope='Original time/rest context retained, never executed or awarded by this shell.')
 s.update(automaticRest=dict(originalMacro=rest,implemented=False,optionalRestSubstitution=False),sourceAuthority='Exact original text; indexed line rows preserved separately from actual goto witnesses',sourceDoorwayCount=None,assemblyFloorId=None,nativeFloorId=None,sourceEntryBound=False,contentsFitProved=False)
 source_guard(s);output(SRC/'source-binding-evidence.json',s,write);output(SRC/'source-contexts.json',ctxt,write);output(SRC/'rest-context.json',restctx,write)
 return cat,sel,ledger,s

def records(write,s,ledger):
 native=read(OUT/'production-mesh.json')['meshes'];_,decoded=scene.read_scene(OUT/'production.gltf');exact_bounds=lambda ps:dict(min=dict(zip(['x','y','h'],map(float,np.asarray(ps).min(0)))),max=dict(zip(['x','y','h'],map(float,np.asarray(ps).max(0)))));floor=[m for m in native if m['role']=='floor'];ids=[m['id'] for m in floor];g=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=read(OUT/'complexity.json')['production']['bounds'],floors=[dict(floorId='floor.pump.local',surfaceH=0)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=[],blockers=[])
 actual_extent=exact_bounds(np.concatenate([m['vertices'] for m in decoded.values()]));g['bounds']=actual_extent
 for m in floor:
  b=exact_bounds(decoded[m['id']]['vertices']);b['min']['h']=b['max']['h']=0;g['supports'].append(dict(id='support.'+m['id'],floorId='floor.pump.local',surfaceH=0,bounds=b,sourceIds=[m['id']]))
 def support(name,lo,hi,sources):g['supports'].append(dict(id=name,floorId='floor.pump.local',surfaceH=0,bounds=dict(min=dict(zip(['x','y','h'],map(float,lo))),max=dict(zip(['x','y','h'],map(float,hi)))),sourceIds=sources))
 support('support.return-pad',[-.6,actual_extent['min']['y'],0],[.6,1.2,0],ids);support('support.far-pad',[-.6,10.8,0],[.6,actual_extent['max']['y'],0],ids);support('support.floor',[-3,0,0],[3,12,0],[m['id'] for m in floor if 'paving.' in m['id']])
 for m in native:
  if m['role']!='floor':g['blockers'].append(dict(id='blocker.'+m['id'],bounds=exact_bounds(decoded[m['id']]['vertices']),sourceIds=[m['id']]))
 output(OUT/'geometry.json',g,write)
 anchors=[dict(anchorId=i,role=role,position=pt(*p),supportId=su) for i,role,p,su in [('approach.confluence','standing',(0,.6,0),'support.return-pad'),('approach.backflow','standing',(0,11.4,0),'support.far-pad'),('story.pump-hall','story',(.6,6,0),'support.floor'),('standing.right-aisle','standing',(1.6,6,0),'support.floor'),('standing.rear-aisle','standing',(.6,9,0),'support.floor')]]
 zones=[('empty.pump-row-plinths',(-2.85,1.6,0),(-.65,10.4,4.5)),('empty.overhead-pipes',(-2.6,1,4.5),(2.6,11,5.0)),('empty.controls-chair-jacket',(2.2,1.4,0),(2.9,3.4,2.3)),('empty.entry-closure-leaf',(-.89,0,0),(.89,1.1,2.85))]
 limits=['New6x12m local authoring, spring4.5/crown6.0; not recovered source scale or machine fit.','Empty architectural configuration. Source enormous machines, plinths, control board/chair/jacket/door leaf and overhead pipes reserved, unbuilt.','Source automatic conditional rest retained as data; no effects, door state, lock or source-entry trigger executed.','Port source associations preserve far Backflow and distinct Confluence return; unmatched exteriors/basin/support remain unbuilt.','Local floor only. No shared realm/assembly/SDK floor mapping or native/campaign adoption.','Fixed extracted component geometry reused; new whole shell/skins/buffer containers; no whole-form/performance or after-contents path claim.']
 form=dict(archetypeId=FORM,revision=1,levelIds=['L2'],referenceContentIds=['ThePumpRoom'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[dict(portId=i,kind='walk',position=dict(x=0,y=float(y),h=0),normal=dict(x=0,y=ny),clearWidthM=1,clearHeightM=2.4,supportId=su,approachAnchorId=aid) for i,y,ny,su,aid in [('port.confluence',actual_extent['min']['y'],-1,'support.return-pad','approach.confluence'),('port.far-backflow',actual_extent['max']['y'],1,'support.far-pad','approach.backflow')]],anchors=anchors,reservedZones=[dict(zoneId=i,role='clearance-reserved',bounds=dict(min=pt(*lo),max=pt(*hi)),contents=[]) for i,lo,hi in zones],limits=limits)
 output(OUT/'archetype.json',form,write)
 old=read(ROOT/'assets/room-archetypes/catalogue-v13.json');design=copy.deepcopy(old);design['libraryVersion']='artist-v14-pump-configuration';design['evidence']=dict(kind='authored-candidate',label='One empty measured tall PumpRoom;17 templates/18 source-root bindings; no contents/native/source authority',authoringCommit=None);design['archetypes'].append(form)
 binding=next(b for b in design['contentBindings'] if b['contentId']=='ThePumpRoom');binding.update(archetypeId=FORM,status='archetype',reason='Measured empty tall masonry configuration; opposite near/far openings are new authored interpretation, no source doorway-count or machine fit claim.',storyAnchorId='story.pump-hall',portBindings=[dict(sourceExitId='ThePumpRoom:exit:0',portId='port.far-backflow'),dict(sourceExitId='ThePumpRoom:exit:1',portId='port.confluence')])
 for pending in design['unresolved']:
  if pending['contentIds']==['ThePumpRoom'] and pending['code']=='FORM_NOT_MEASURED':
   pending.update(code='MEASURED_EMPTY_EXTERIORS_UNBOUND',reason='Empty tall PumpRoom measured; both outside counterparts, machinery/contents fit and source/native authority remain unbound.')
 output(DESIGN,design,write)
 def diff(a,b,path=''):
  if type(a)!=type(b):return [dict(path=path,before=a,after=b)]
  if isinstance(a,dict):
   return [r for k in sorted(a.keys()|b.keys()) for r in (diff(a[k],b[k],path+'/'+k) if k in a and k in b else [dict(path=path+'/'+k,before=a.get(k),after=b.get(k))])]
  if isinstance(a,list):
   return [r for i in range(max(len(a),len(b))) for r in (diff(a[i],b[i],path+'/'+str(i)) if i<len(a) and i<len(b) else [dict(path=path+'/'+str(i),before=a[i] if i<len(a) else None,after=b[i] if i<len(b) else None)])]
  return [] if a==b else [dict(path=path,before=a,after=b)]
 output(SRC/'design-metadata-diff.json',dict(previousDesign=ref(ROOT/'assets/room-archetypes/catalogue-v13.json'),newDesign=ref(DESIGN),changes=diff(old,design),scope='One new form and PumpRoom binding; source-specific pending note now describes unbound exteriors instead of falsely saying unmeasured. All other16 form/186 binding/unresolved rows exact.'),write)
 updated=copy.deepcopy(ledger);updated['pumpRoomScope']=dict(assignmentCommit=CFG['assignmentCommit'],measuredForm=FORM,localFloorId='floor.pump.local',assemblyFloorId=None,nativeFloorId=None,otherSourceIdentitiesUnchanged=True,inheritedLedgerCountsAndNonPumpProposalsAreHistorical=True,currentCombinedDesign=ref(DESIGN),currentTemplateCount=17,currentEmptySourceRootBindingCount=18,scope=limits)
 next(e for e in updated['entries'] if e['contentId']=='ThePumpRoom')['proposedMeasurement']=dict(authority='A5-new-authored-measured-configuration',status='archetype',archetypeId=FORM,dimensionsRecoveredFromImage=False,contentsFitProved=False)
 output(SRC/'source-art-catalogue.json',updated,write)
 metadata=dict(profile='artist-pump-local-arrangement-v1',queryGeometry=form['geometryRef'],localFloorId='floor.pump.local',assemblyFloorId=None,realmElevationM=None,nativeFloorId=None,physicalMeshBounds=read(OUT/'complexity.json')['production']['bounds'],decodedMeshBounds=actual_extent,queryEnvelope=g['bounds'],dimensions=CFG['authoredDimensionsM'],portMeasurements=[dict(portId=p['portId'],outerPlane=p['position'],outwardNormal=p['normal'],inwardApproachId=p['approachAnchorId'],inwardSetbackM=float(np.dot(vec(p['position'])-vec(next(a for a in anchors if a['anchorId']==p['approachAnchorId'])['position']),[p['normal']['x'],p['normal']['y'],0])),nominalConstructionSeamY=(-.24 if p['normal']['y']<0 else 12.24),physicalApertureWidthM=1.8,physicalApertureHeightM=2.9,guaranteedLaneWidthM=1,guaranteedLaneHeightM=2.4,sourceTriggerPlane=None,matchedCounterpart=None) for p in form['ports']],reservedStateVolumes=form['reservedZones'],limits=limits)
 output(OUT/'authoring.json',metadata,write)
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
 top=[mesh['vertices'][f] for f in mesh['triangles'] if np.all(mesh['vertices'][f,2]==height) and np.cross(mesh['vertices'][f[1]]-mesh['vertices'][f[0]],mesh['vertices'][f[2]]-mesh['vertices'][f[0]])[2]>0]
 need(len(top)==2,'Actual two-triangle top quad');points=np.unique(np.concatenate(top)[:,:2],axis=0);need(len(points)==4,'Actual four corners');lo,hi=points.min(0),points.max(0)
 # Axis-aligned decoded corners, strict exact cover; never expand or bridge a gap.
 need({tuple(p) for p in points}=={(x,y) for x in [lo[0],hi[0]] for y in [lo[1],hi[1]]},'Nonrectangular floor; explicit triangle clipping required')
 edges=Counter(tuple(sorted((tuple(a),tuple(b)))) for tri in top for a,b in zip(tri,np.roll(tri,-1,axis=0)));need(sorted(edges.values())==[1,1,1,1,2],'Top triangles do not cover quad')
 return [lo[0],lo[1],hi[0],hi[1]]
def deny(name,fn,rows):
 try:fn()
 except (ValueError,AssertionError) as e:rows.append(dict(case=name,refused=True,reason=str(e)))
 else:raise ValueError('Negative accepted '+name)

def proof(g,form,design):
 doc,meshes=scene.read_scene(OUT/'production.gltf');native=read(OUT/'production-mesh.json')['meshes'];need(set(meshes)=={m['id'] for m in native}=={m['sourceId'] for m in g['sourceElements']},'Actual source-element closure')
 errors=[];checks=0
 for m in native:
  a=meshes[m['id']];delta={k:float(np.max(abs(a[k]-m[k]))) for k in ['vertices','normals','uv']};need(max(delta.values())<2e-6 and np.array_equal(a['triangles'],m['triangles']),'Native/actual bytes');errors.append(delta);tris=a['vertices'][a['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1)
  need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,a['normals'][a['triangles'][:,0]])/areas)>.99999,'Degenerate or reversed actual triangle');need(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])).sum()/6>1e-10,'Nonpositive actual solid')
  edges=Counter(tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6))))) for tri in tris for u,v in zip(tri,np.roll(tri,-1,axis=0)));need(all(n==2 for n in edges.values()),'Nonclosed source solid');checks+=len(tris)
 actualbs=[]
 for b in g['blockers']:
  need(len(b['sourceIds'])==1,'Blocker provenance');ps=meshes[b['sourceIds'][0]]['vertices'];bb=dict(min=dict(zip(['x','y','h'],map(float,ps.min(0)))),max=dict(zip(['x','y','h'],map(float,ps.max(0)))));need(max(np.max(abs(vec(bb[k])-vec(b['bounds'][k]))) for k in ['min','max'])<2e-6,'Proxy/actual bounds mismatch');actualbs.append(dict(bounds=bb))
 for z in form['reservedZones']:
  lo,hi=vec(z['bounds']['min']),vec(z['bounds']['max'])
  need(all(not np.all(np.maximum(lo,vec(b['bounds']['min']))<np.minimum(hi,vec(b['bounds']['max']))) for b in actualbs),'Empty clearance reserve intersects actual solid '+z['zoneId'])
 rects=[rectangle_top(meshes[m['id']],0) for m in native if m['role']=='floor'];queryrects=[[s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']] for s in g['supports']]
 for s in g['supports']:
  rr=[rectangle_top(meshes[i],0) for i in s['sourceIds']];need(cover([s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']],rr),'Declared support exceeds actual finite union')
 def corridor(a,b,r,h,bs=actualbs,rs=rects,margin=0):
  rr=r+margin;need(cover([min(a[0],b[0])-rr,min(a[1],b[1])-rr,max(a[0],b[0])+rr,max(a[1],b[1])+rr],rs),'Finite support gap');need(strict_clear(a,b,bs,rr,h+margin),'Body/full lane obstructed')
 anchors=form['anchors'];routes=[]
 for f in anchors:
  for t in anchors:
   a,b=vec(f['position']),vec(t['position'])
   for r,h in [(.25,1.75),(.5,2.4)]:
    corridor(a,b,r,h,g['blockers'],queryrects);corridor(a,b,r,h);corridor(a,b,r,h,margin=.001)
   if f!=t:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],points=[a.tolist(),b.tolist()],scope='Empty template-local support only; no source travel or contents-fit claim.'))
 for p in form['ports']:
  anchor=next(a for a in anchors if a['anchorId']==p['approachAnchorId']);a,b=vec(anchor['position']),vec(p['position']);normal=np.array([p['normal']['x'],p['normal']['y'],0]);need(np.dot(b-a,normal)>.8399999 and np.linalg.norm(np.cross(b-a,normal))==0,'Decoded outer plane/inward setback')
  ss=next(s for s in g['supports'] if s['id']==p['supportId']);rr=[rectangle_top(meshes[i],0) for i in ss['sourceIds']]
  need(cover([a[0]-.501,a[1]-.501,a[0]+.501,a[1]+.501],rr),'Full inward pad');need(not cover([b[0]-.5,b[1]-.5,b[0]+.5,b[1]+.5],rects),'Unmatched outer seam is not landing centre')
  for r,h in [(.25,1.75),(.5,2.4)]:
   for bs in [g['blockers'],actualbs]:need(strict_clear(a,b,bs,r+.001,h+.001) and strict_clear(b,a,bs,r+.001,h+.001),'Own-side lane height')
 transforms=[]
 for turn in range(4):
  R=rotation(turn);query.validate_transform(R);T=np.array([20.,16.,2.])
  rs=[]
  for a,b,c,d in rects:
   ps=np.array([[x,y,0] for x in [a,c] for y in [b,d]])@R.T+T;lo,hi=ps.min(0),ps.max(0);rs.append([lo[0],lo[1],hi[0],hi[1]])
  bs=[]
  for b in actualbs:
   lo,hi=vec(b['bounds']['min']),vec(b['bounds']['max']);ps=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@R.T+T;bs.append(dict(bounds=bounds(ps)))
  for route in routes:
   a,b=[np.array(p)@R.T+T for p in route['points']]
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(a,b,r,h,bs,rs,.001)
  transforms.append(dict(quarterTurn=turn,translationM=pt(*T),determinant=1,scale=1,mirror=False,localFloorId='floor.pump.local',evidenceSurfaceH=2,assemblyFloorId=None,nativeFloorId=None))
 negatives=[];a=np.array([0,.6,0]);b=np.array([0,11.4,0]);thin=dict(bounds=dict(min=pt(-.6,6,2.0),max=pt(.6,6.0001,2.1)))
 need(strict_clear(a,b,[thin],.25,1.75),'Ordinary body control')
 for name,fn in [
 ('above-body-below-lane-headroom',lambda:need(strict_clear(a,b,[thin],.5,2.4),'Full2.4m lane blocked')),
 ('thin-full-height-obstruction',lambda:need(strict_clear(a,b,[dict(bounds=dict(min=pt(-.6,6,.01),max=pt(.6,6.000001,2)))],.25,1.75),'Continuous thin blocker')),
 ('positive-support-gap',lambda:need(cover([-.5,1,.5,11],[[-3,0,3,5.9999999],[-3,6,3,12]]),'Positive finite gap')),
 ('unbuilt-backflow-floor',lambda:corridor([0,11.4,0],[0,13,0],.25,1.75)),
 ('unbuilt-confluence-floor',lambda:corridor([0,.6,0],[0,-1,0],.25,1.75)),
 ('closed-side-wall',lambda:need(strict_clear([0,6,0],[3.2,6,0],actualbs,.25,1.75),'Actual masonry wall')),
 ('tall-envelope-at-door',lambda:need(strict_clear(a,[0,-.24,0],actualbs,.5,3.0),'2.9m physical lintel')),
 ('vault-not-standing-floor',lambda:need(any(s['surfaceH']==4.5 for s in g['supports']),'No upper standing surface')),
 ('nonrigid-scale',lambda:query.validate_transform(np.diag([2.,1.,1.]))),
 ('mirror-transform',lambda:query.validate_transform(np.diag([-1.,1.,1.]))),
 ('outside-repository-reference',lambda:ref(ROOT.parent/'not-a-game-resource')),
 ('false-whole-shell-reuse',lambda:need(CFG['claims']['wholeShellReuse'],'New span/caps are configuration')),
 ('false-populated-fit',lambda:need(CFG['claims']['contentsFitProved'],'Reserves are empty/unfitted')),
 ]:deny(name,fn,negatives)
 old=read(ROOT/'assets/room-archetypes/catalogue-v13.json');need(design['archetypes'][:16]==old['archetypes'],'16 prior templates');need([b for b in design['contentBindings'] if b['contentId']!='ThePumpRoom']==[b for b in old['contentBindings'] if b['contentId']!='ThePumpRoom'],'186 earlier binding rows')
 for key in ['materialProfiles','relations','catalogueDigest','artSelectionCommit']:need(design[key]==old[key],'Unrelated design authority changed '+key)
 need([u for u in design['unresolved'] if u['contentIds']!=['ThePumpRoom']]==[u for u in old['unresolved'] if u['contentIds']!=['ThePumpRoom']],'Other unresolved source rows changed')
 return dict(result='pass',actualMeshTrianglesChecked=checks,sourceElements=len(meshes),finiteFloorPanels=74,supportRecords=len(g['supports']),blockers=len(g['blockers']),localDirectedPaths=routes,properTransforms=transforms,decodedMeshAdmissionExtraMarginM=.001,formatDeltas={k:max(d[k] for d in errors) for k in errors[0]},formatPolicy='Reported float32 deltas never bridge a support gap or blocker. Actual decoded mesh also admits1mm extra envelope margin.',negativeCases=negatives)

def visual(write,s,form):
 entry=OUT/'production.gltf';doc=read(entry);runtime=[entry,*[(entry.parent/b['uri']).resolve() for b in doc['buffers']],*[(entry.parent/i['uri']).resolve() for i in doc['images']]]
 deps=[ROOT/'tools/art/room-archetypes/service_cells/build.py',ROOT/'tools/art/room-archetypes/service_cells/scene_io.py',ROOT/'tools/art/room-archetypes/l6_frontages/build.py',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json']
 files=runtime+[SRC/n for n in ['construction.json','source-mesh.json','source.obj','materials.mtl','source-binding-evidence.json']]+sorted((SRC/'materials').glob('*'))+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','construction.json','complexity.json','extraction-provenance.json','authoring.json']]+[HERE/'build.py',HERE/'pipeline.py']+deps
 manifest=dict(profile='artist-query-visual-handoff-v1',archetypeId=FORM,revision=1,queryGeometry=form['geometryRef'],selectedArt=s['art'],visualEntry=entry.relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y), positive determinant once',scope='Separate complete visual closure;query hash alone is not visual identity. Final human skin/tiling approval, renderer/native conformance open.')
 output(OUT/'visual-manifest.json',manifest,write)
 cost=short.reference_cost(form);cost['authority']='Actual new production file/accessor costs; no allocated-memory, draw-call, CPU/FPS or renderer-conformance inference.';provenance=read(OUT/'extraction-provenance.json');buffers={r['originBuffer']['path']:r['originBuffer'] for m in provenance['modules'] for r in m['streams']};oldbytes=sum((ROOT/p).stat().st_size for p in buffers)
 probe=ROOT/'assets/room-archetypes/gauge-house-service-cell-v1/../service-cell-modules-v1/production.bin'
 need(ref(probe)['path']=='assets/room-archetypes/service-cell-modules-v1/production.bin','Noncanonical reference key')
 for m in provenance['modules']:
  for row in [m['originalGltf'],*[s['originBuffer'] for s in m['streams']]]:
   need(row['path']==(ROOT/row['path']).resolve().relative_to(ROOT.resolve()).as_posix(),'Noncanonical origin reference')
  for stream in m['streams']:
   data=(ROOT/stream['originBuffer']['path']).read_bytes();start,end=stream['originByteRange'];copied=(OUT/'reused-extracted.bin').read_bytes()[slice(*stream['newByteRange'])]
   need(data[start:end]==copied and hashlib.sha256(copied).hexdigest()==stream['sha256'],'Exact accessor extraction differs')
 output(OUT/'reuse-costs.json',dict(profile='artist-pump-component-reuse-cost-v1',measuredIndependentSourceLocations=['TheGaugeHouse','TheCooling','ThePumpRoom'],componentDonorSourceRoots=['TheGaugeHouse','TheCooling'],newlyMeasuredSourceRoots=['ThePumpRoom'],wholeShellReuse=False,geometryOnlyReuse=True,newSkinConfiguration=True,fullOriginalReferencedBuffersBytes=oldbytes,selectedExtractedGeometryBytes=1824,newExtractedContainerBytes=(OUT/'reused-extracted.bin').stat().st_size,newUniqueGeometryBytes=(OUT/'unique-architecture.bin').stat().st_size,oldBackingBytesNotReachableFromNewGltf=oldbytes,originReferencesOnly=list(buffers.values()),newRuntimeReferenceCost=cost,fullReachableBytesAndActiveUnusedCharged=True,performanceMeasured=False),write)

def main():
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check')
 inputs(a.write);cat,sel,ledger,s=source_records(a.write);g,form,design=records(a.write,s,ledger);result=proof(g,form,design);visual(a.write,s,form)
 source_negatives=[]
 for name,mutate in [('invented-Siphon-return',lambda x:x['outgoing'][1].update(toContentId='TheSiphon')),('optionalized-automatic-rest',lambda x:x['automaticRest'].update(optionalRestSubstitution=True)),('new-shared-world-floor',lambda x:x.update(assemblyFloorId='world')),('false-machine-fit',lambda x:x.update(contentsFitProved=True))]:
  changed=copy.deepcopy(s);mutate(changed);deny(name,lambda:source_guard(changed),source_negatives)
 result['negativeCases']+=source_negatives
 result['portableInputProbes']=reader_probes()
 result.update(frozenPriorArtistPaths=802,canonicalEntries=len(ledger['entries']),originalDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations']),newTemplates=1,totalTemplates=17,totalEmptySourceBindings=sum(b['status']=='archetype' for b in design['contentBindings']),sourceEntryBound=False,nativeProviderProved=False,contentsFitProved=False)
 output(DOC/'headless-checks.json',result,a.write);print(json.dumps(dict(result='pass',triangles=result['actualMeshTrianglesChecked'],localDirectedPaths=len(result['localDirectedPaths']),negativeCases=len(result['negativeCases']),frozen=802,templates=17,sourceBindings=result['totalEmptySourceBindings'])))
if __name__=='__main__':main()
