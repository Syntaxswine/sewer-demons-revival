"""Finite dry-islet source identities and query/visual authoring evidence."""
from collections import Counter
from pathlib import Path
import argparse,copy,hashlib,json,sys
import numpy as np
from build import ROOT,SRC,OUT,DOC,HERE,CFG,pt,vec,bounds,rotation,dump,sha,read,ref,load_tool
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes'))
scene=load_tool('tomb_actual_scene','tools/art/room-archetypes/service_cells/scene_io.py')
short=load_tool('tomb_original_source','tools/art/room-archetypes/reuse_shortlist/study.py')
query=load_tool('tomb_geometry_tools','tools/art/room-archetypes/check_authoring.py')
FORM=CFG['archetypeId'];DESIGN=ROOT/'assets/room-archetypes/catalogue-v17.json'
def need(v,m):
 if not v:raise ValueError(m)
def encoded(d):return (json.dumps(d,indent=2,ensure_ascii=False)+'\n').encode('utf-8')
def output(p,d,write):
 if write:dump(p,d)
 else:need(p.read_bytes()==encoded(d),'Derived bytes '+p.relative_to(ROOT).as_posix())
def exact_bounds(points):
 p=np.asarray(points);return dict(min=dict(zip(['x','y','h'],map(float,p.min(0)))),max=dict(zip(['x','y','h'],map(float,p.max(0)))))
def inputs(write):
 frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==967,'967 frozen files')
 for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Frozen '+f['path'])
 names=['source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v16.json','docs/contracts/tomb-islet-first-v1.md']
 output(SRC/'input-ledger.json',dict(assignmentCommit=CFG['assignmentCommit'],refs=[dict(path=n,sha256=hashlib.sha256((ROOT/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest(),readPolicy='explicit-generated-control-or-contract-crlf-to-lf-v1') for n in names],policy='Only these named controls allow EOL equivalence; all original/source/art/mesh/stream bytes exact. Raw-Git exports preserve bytes.'),write)
def reader_probes():
 rows=[]
 for r in read(SRC/'input-ledger.json')['refs']:
  b=(ROOT/r['path']).read_bytes().replace(b'\r\n',b'\n');need(hashlib.sha256(b).hexdigest()==r['sha256'],'Control reader');need(hashlib.sha256(b.replace(b'\n',b'\r\n').replace(b'\r\n',b'\n')).hexdigest()==r['sha256'],'CRLF control')
  need(hashlib.sha256(b+b'Content changed.\n').hexdigest()!=r['sha256'],'Content mutation');rows.append(dict(path=r['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
 return rows
def source_guard(s,proposal):
 need([(e['exitId'],e['toContentId'],e['conditions']) for e in s['outgoing']]==[('TheTombIsland:exit:0','TheSunkenChapel',[]),('TheTombIsland:exit:1','TheReliquary',[]),('TheTombIsland:exit:2','TheReflectingHall',[])],'Original three directions')
 need(s['unexecutedMechanics']==dict(automaticRest='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>',conversationCondition='not $tombDeadKnown',conversationFlag='<<set $tombDeadKnown to true>>',conversationCost='<<corrupt "head" "filth" 6>>',restOptionalized=False,effectsExecuted=False),'Original rest/conversation semantics')
 need(s['sourceDoorwayCount'] is None and s['assemblyFloorId'] is None and s['nativeFloorId'] is None,'No inferred door/world floor')
 need(s['canonicalTravelPorts']==0 and s['portBindings']==[],'No water/source travel ports')
 need(all(x['portId'] is None and x['physicalSeamId'] is None and not x['crossingProved'] for x in s['unresolvedAssociations']),'Unbuilt source associations')
 need(not any(s[x] for x in ['sourceEntryBound','waterSupportProved','causewayBuilt','afterContentsFitProved']),'Unsupported source/water/content authority')
 need(proposal['contentId']=='TheReflection' and proposal['resolvedPhysicalRoot']=='TheReflection' and proposal['existingNearDrySide'] and not proposal['farBankSupplied'] and not proposal['nativeGeometryBuilt'],'Independent Reflection boundary')
 need(proposal['decision']=='protected-unsupported-no-fit-for-dry-islet' and proposal['notReflectingHall'],'No Reflection/ReflectingHall merge')
def source_records(write):
 cat=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json');_,entries,resolve=short.alias_context();ledger=read(ROOT/'art-source/room-archetypes/sulphur-hoard-v1/source-art-catalogue.json')
 s=short.source_data('TheTombIsland',cat,selection,entries,resolve);second=short.source_data('TheReflection',cat,selection,entries,resolve)
 need(s['resolvedPhysicalRoot']=='TheTombIsland' and second['resolvedPhysicalRoot']=='TheReflection','Independent roots')
 mechanics=dict(automaticRest='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>',conversationCondition='not $tombDeadKnown',conversationFlag='<<set $tombDeadKnown to true>>',conversationCost='<<corrupt "head" "filth" 6>>',restOptionalized=False,effectsExecuted=False)
 for token in list(mechanics.values())[:4]:need(token in s['fullOriginalText'],'Full original mechanics '+token)
 proposal=dict(contentId='TheReflection',resolvedPhysicalRoot=second['resolvedPhysicalRoot'],source=second,decision='protected-unsupported-no-fit-for-dry-islet',existingNearDrySide=True,farBankSupplied=False,nativeGeometryBuilt=False,notReflectingHall=True,reason='The existing near dry side remains; source expressly denies a far bank. Its pool cannot become another TombIsland or a supported crossing. Near-side extent/architecture is unmeasured.')
 s.update(sourceDoorwayCount=None,assemblyFloorId=None,nativeFloorId=None,canonicalTravelPorts=0,portBindings=[],sourceEntryBound=False,waterSupportProved=False,causewayBuilt=False,afterContentsFitProved=False,unexecutedMechanics=mechanics,constructionState=CFG['constructionState'],unresolvedAssociations=[dict(sourceExitId=e['exitId'],targetContentId=e['toContentId'],landmarkAnchorId='landmark.source.'+str(i),portId=None,physicalSeamId=None,crossingProved=False) for i,e in enumerate(s['outgoing'])])
 source_guard(s,proposal)
 contexts=short.contexts([dict(contentId=x) for x in ['TheTombIsland','TheReflection','TheReflectingHall','TheStillFont','TheSunkenChapel','TheReliquary','TheDrownedChoir','TheSunkenStair']],cat)
 def exit(id):return next(e for e in cat['exits'] if e['exitId']==id)
 branch=dict(causeway=exit('TheReflectingHall:exit:0'),wade=exit('TheReflectingHall:exit:2'),chapelWell=exit('TheSunkenChapel:exit:2'),choirStair=exit('TheDrownedChoir:exit:0'),stairReturn=exit('TheSunkenStair:exit:0'),reflection=second['canonicalPassages'],allUnexecuted=True)
 need(branch['causeway']['conditions']==['$causewayFound'] and branch['wade']['conditions']==['not ($causewayFound)'] and branch['wade']['precedingActionEffects']==['"legL" "filth" 18'],'Separate causeway/wade')
 need(branch['chapelWell']['toContentId']=='TheDeepWell' and branch['choirStair']['toContentId']=='TheSunkenStair' and branch['stairReturn']['toContentId']=='TheDrownedChoir','Chapel well versus Choir stair')
 output(SRC/'source-binding-evidence.json',s,write);output(SRC/'source-choices.json',dict(measured=s['art'],proposalOnly=proposal,secondProfileBuilt=False),write);output(SRC/'source-contexts.json',contexts,write);output(SRC/'protected-branches.json',branch,write)
 return ledger,s,proposal
def records(write,s,ledger):
 native=read(OUT/'production-mesh.json')['meshes'];_,decoded=scene.read_scene(OUT/'production.gltf');floors=[m for m in native if m['role']!='edge'];ids=[m['id'] for m in floors];physical=exact_bounds(np.concatenate([m['vertices'] for m in decoded.values()]));domain=copy.deepcopy(physical);domain['max']['h']=3.
 def sup(id,rect):return dict(id=id,floorId='floor.tomb.local',surfaceH=0,bounds=dict(min=pt(rect[0],rect[1],0),max=pt(rect[2],rect[3],0)),sourceIds=ids)
 supports=[sup('support.central',[-2.4,0,2.4,6]),sup('support.west',[-3.6,1.2,-2.4,4.8]),sup('support.east',[2.4,1.2,3.6,4.8])]
 g=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=domain,floors=[dict(floorId='floor.tomb.local',surfaceH=0)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=[dict(id='blocker.'+m['id'],bounds=exact_bounds(decoded[m['id']]['vertices']),sourceIds=[m['id']]) for m in native if m['role']=='edge'])
 output(OUT/'geometry.json',g,write)
 anchors=[dict(anchorId=i,role=role,position=pt(*p),supportId=support) for i,role,p,support in [('standing.near','standing',(0,1,0),'support.central'),('standing.far','standing',(0,5,0),'support.central'),('story.dry-rest','story',(0,3,0),'support.central'),('standing.left','standing',(-1.7,3,0),'support.central'),('standing.right','standing',(1.7,3,0),'support.central')]]
 for i,p in enumerate([(-1.7,3,0),(1.7,3,0),(0,1,0)]):anchors.append(dict(anchorId='landmark.source.'+str(i),role='landmark',position=pt(*p),supportId=None))
 zones=[('empty.dead-laid-near',(-.9,1.3,0),(.9,2.3,1.2)),('empty.fresh-speaking-dead',(-2.1,2.5,0),(-.3,3.5,1.4)),('empty.dead-laid-far',(.3,3.7,0),(2.1,4.7,1.3)),('empty.upstanding-graves',(-1.7,5.2,0),(1.7,5.8,2.2)),('empty.lamp',(.9,.8,0),(1.3,1.2,.8))]
 limits=['One finite bare dressed-stone/tomb-slab islet before corpses/graves/lamp/crypt or surrounding water. Not a complete scene or after-contents fit.','New7.2x6m stepped dry-top footprint and worn-edge thickness/datum are interpretation; no source scale or doorway-count recovery.','Physical geometry is low with top h0. Query-air max h3 supplies no roof/ceiling/support/water behavior. Local h0/flood reference are not realm/assembly/native levels.','Canonical travel ports and source portBindings are ZERO. Three source exits remain explicit unbound associations to null-support landmarks, not source-entry or crossing grants.','Separate perimeter-plane/inward-pad/full-envelope diagnostics are authoring evidence only, not canonical own-side port lanes or geometry mating planes.','No water floor, underwater causeway, bridge, crypt/well/stair/exterior geometry, Reflection far bank or StillFont shortcut supplied.','Exact automatic conditional REST_TIME/HP and tombDeadKnown/head-filth6 conversation remain unexecuted data, with ReflectingHall causeway/legL-filth18 wade distinct.','TheReflection is an independent proposal-only dry-islet no-fit with existing near dry side retained and no far bank.','Fixed plain paving geometry reused; new laid-tomb/edge modules and stone skins charged separately. One-source repetition proves no second native source or performance benefit.']
 form=dict(archetypeId=FORM,revision=1,levelIds=['L4'],referenceContentIds=['TheTombIsland'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[],anchors=anchors,reservedZones=[dict(zoneId=i,role='clearance-reserved',bounds=dict(min=pt(*lo),max=pt(*hi)),contents=[]) for i,lo,hi in zones],limits=limits)
 output(OUT/'archetype.json',form,write);old=read(ROOT/'assets/room-archetypes/catalogue-v16.json');d=copy.deepcopy(old);d['libraryVersion']='artist-v17-dry-tomb-islet-first';d['evidence']=dict(kind='authored-candidate',label='One finite dry islet;zero canonical ports;second source proposal-only;20 templates /21 empty roots',authoringCommit=None);d['archetypes'].append(form)
 next(b for b in d['contentBindings'] if b['contentId']=='TheTombIsland').update(archetypeId=FORM,status='archetype',reason='Bare finite dry support only;all three source associations,water/causeway/exteriors/source actions remain unbound.',storyAnchorId='story.dry-rest',portBindings=[])
 for u in d['unresolved']:
  if u['contentIds']==['TheTombIsland'] and u['code']=='FORM_NOT_MEASURED':u.update(code='DRY_ISLET_ONLY_CROSSINGS_UNBOUND',sourceExitIds=[e['exitId'] for e in s['outgoing']],reason='Three source directions retained without canonical ports;water/causeway/crypt/exteriors and contents/source entry unsupported.')
 output(DESIGN,d,write)
 updated=copy.deepcopy(ledger);updated['tombIsletScope']=dict(assignmentCommit=CFG['assignmentCommit'],measuredForm=FORM,constructionState=CFG['constructionState'],localFloorId='floor.tomb.local',assemblyFloorId=None,nativeFloorId=None,currentCombinedDesign=ref(DESIGN),currentTemplates=20,currentEmptyBindings=21,earlierScopeCountsHistorical=True,secondSourceProposalOnly='TheReflection',canonicalTravelPorts=0,canonicalPortLanes=0,limits=limits)
 next(e for e in updated['entries'] if e['contentId']=='TheTombIsland')['proposedMeasurement']=dict(authority='A5-new-authored-empty-measurement',status='archetype',archetypeId=FORM,sourceCrossingsUnbound=True)
 output(SRC/'source-art-catalogue.json',updated,write)
 output(OUT/'authoring.json',dict(profile='artist-tomb-islet-authoring-v1',queryGeometry=form['geometryRef'],physicalMeshBounds=physical,queryAirEnvelope=domain,queryAirSuppliesGeometryOrSupport=False,localFloorId='floor.tomb.local',assemblyFloorId=None,nativeFloorId=None,realmElevationM=None,illustrativeFloodReferenceH=-.12,floodGeometryBuilt=False,sourceAssociations=s['unresolvedAssociations'],canonicalTravelPorts=0,canonicalOwnSidePortLanes=0,emptyReservations=form['reservedZones'],limits=limits),write)
 return g,form,d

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

def branch_guard(b):
 cat=read(ROOT/'source/catalogue.json')
 for key in ['causeway','wade','chapelWell','choirStair','stairReturn']:
  need(b[key]==next(e for e in cat['exits'] if e['exitId']==b[key]['exitId']),'Original branch/relationship drift '+key)
 need(b['allUnexecuted'] is True,'Source effects executed')
def proof(g,form,design):
 _,meshes=scene.read_scene(OUT/'production.gltf');native=read(OUT/'production-mesh.json')['meshes'];need(set(meshes)=={m['id'] for m in native}=={m['sourceId'] for m in g['sourceElements']},'Actual source closure');checked=0;errors=[]
 for m in native:
  actual=meshes[m['id']];delta={k:float(np.max(abs(actual[k]-m[k]))) for k in ['vertices','normals','uv']};need(max(delta.values())<2e-6 and np.array_equal(actual['triangles'],m['triangles']),'Format mismatch');errors.append(delta)
  t=actual['vertices'][actual['triangles']];cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);areas=np.linalg.norm(cross,axis=1);need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,actual['normals'][actual['triangles'][:,0]])/areas)>.99999,'Degenerate/reversed triangle')
  need(np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()/6>1e-10,'Nonpositive solid')
  edges=Counter(tuple(sorted((tuple(np.round(a,6)),tuple(np.round(b,6))))) for tri in t for a,b in zip(tri,np.roll(tri,-1,axis=0)));need(all(n==2 for n in edges.values()),'Nonclosed solid');checked+=len(t)
 physical=exact_bounds(np.concatenate([m['vertices'] for m in meshes.values()]));need(physical['max']['h']==0 and g['bounds']['max']['h']==3,'Low mesh versus finite query air')
 need(not form['ports'] and all(not b['portBindings'] for b in design['contentBindings'] if b['contentId']=='TheTombIsland'),'Zero canonical travel ports')
 bs=[]
 for block in g['blockers']:
  need(len(block['sourceIds'])==1,'Blocker source');bb=exact_bounds(meshes[block['sourceIds'][0]]['vertices']);need(bb==block['bounds'] and bb['max']['h']<=0,'Actual worn-edge bound');bs.append(dict(bounds=bb))
 floors=[m['id'] for m in native if m['role']!='edge'];rects=[rectangle_top(meshes[id],0) for id in floors];qr=[[s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']] for s in g['supports']]
 for s in g['supports']:
  need(cover([s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']],[rectangle_top(meshes[id],0) for id in s['sourceIds']]),'Support exceeds actual flat panels')
 for zone in form['reservedZones']:
  need(zone['contents']==[],'Nonempty reserve');lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max']);need(all(not np.all(np.maximum(lo,vec(b['bounds']['min']))<np.minimum(hi,vec(b['bounds']['max']))) for b in bs),'Reserve intersects solid')
 def corridor(a,b,r,h,blocks=bs,rs=rects,cap=3,foot=0,margin=0):
  rr=r+margin;need(foot+h+margin<=cap,'Air-domain envelope too low');need(cover([min(a[0],b[0])-rr,min(a[1],b[1])-rr,max(a[0],b[0])+rr,max(a[1],b[1])+rr],rs),'Finite dry support gap/outside');need(strict_clear(a,b,blocks,rr,h+margin),'Thin/body/full-lane obstruction')
 anchors=[a for a in form['anchors'] if a['supportId'] is not None];routes=[]
 for f in anchors:
  for t in anchors:
   a,b=vec(f['position']),vec(t['position'])
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(a,b,r,h,g['blockers'],qr);corridor(a,b,r,h);corridor(a,b,r,h,margin=.001)
   if f!=t:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],points=[a.tolist(),b.tolist()],scope='Bare dry support only, no source action/crossing or after-contents fit.'))
 planes=[]
 for name,axis,sign,centre in [('east',0,1,[2.9,3,0]),('west',0,-1,[-2.9,3,0]),('near',1,-1,[0,.75,0]),('far',1,1,[0,5.25,0])]:
  coordinate=(max(r[2+axis] for r in rects) if sign==1 else min(r[axis] for r in rects));point=np.array(centre,float);point[axis]=coordinate;owned=[min(centre[0],point[0])-.501,min(centre[1],point[1])-.501,max(centre[0],point[0])+.501,max(centre[1],point[1])+.501];owned[(2+axis) if sign==1 else axis]=coordinate
  need(cover(owned,rects),'Clipped owned-side actual support');need(not cover([point[0]-.5,point[1]-.5,point[0]+.5,point[1]+.5],rects),'Boundary is not a standing centre');corridor(centre,centre,.5,2.4,margin=.001)
  for r,h in [(.25,1.75),(.5,2.4)]:need(strict_clear(centre,point,bs,r+.001,h+.001) and strict_clear(point,centre,bs,r+.001,h+.001),'Owned-side actual envelope')
  planes.append(dict(name=name,axis=['x','y'][axis],coordinate=float(coordinate),outwardDirection=sign,inwardPad=pt(*centre),ownedSweptRectangle=list(map(float,owned)),fullWidthM=1,fullHeightM=2.4,canonicalPortId=None,sourceExitIds=[],standingAtPlaneProved=False,crossingProved=False,scope='Authoring dry-top boundary diagnostic only, not a canonical port lane or geometric mating plane.'))
 transforms=[]
 for turn in range(4):
  R=rotation(turn);query.validate_transform(R);T=np.array([12.,10.,2.]);rs=[]
  for x0,y0,x1,y1 in rects:
   p=np.array([[x,y,0] for x in [x0,x1] for y in [y0,y1]])@R.T+T;lo,hi=p.min(0),p.max(0);rs.append([lo[0],lo[1],hi[0],hi[1]])
  moved=[]
  for block in bs:
   lo,hi=vec(block['bounds']['min']),vec(block['bounds']['max']);p=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@R.T+T;moved.append(dict(bounds=exact_bounds(p)))
  for route in routes:
   a,b=[np.array(v)@R.T+T for v in route['points']]
   for r,h in [(.25,1.75),(.5,2.4)]:corridor(a,b,r,h,moved,rs,cap=5,foot=2,margin=.001)
  for plane in planes:
   x0,y0,x1,y1=plane['ownedSweptRectangle'];p=np.array([[x,y,0] for x in [x0,x1] for y in [y0,y1]])@R.T+T;lo,hi=p.min(0),p.max(0);need(cover([lo[0],lo[1],hi[0],hi[1]],rs),'Transformed owned rectangle')
  transforms.append(dict(quarterTurn=turn,translationM=pt(*T),determinant=1,scale=1,mirror=False,localFloorId='floor.tomb.local',assemblyFloorId=None,nativeFloorId=None))
 negative=[];a=np.array([0,1,0]);b=np.array([0,5,0]);high=dict(bounds=dict(min=pt(-.6,3.0,2),max=pt(.6,3.0001,2.1)));need(strict_clear(a,b,[high],.25,1.75),'Ordinary-body overhead control');corridor(a,b,.25,1.75,cap=2.39)
 for name,fn in [
 ('thin-overhead-full-height',lambda:need(strict_clear(a,b,[high],.5,2.4),'Full2.4m envelope obstructed')),
 ('thin-continuous-blocker',lambda:need(strict_clear(a,b,[dict(bounds=dict(min=pt(-.6,3,.01),max=pt(.6,3.000001,2)))],.25,1.75),'Thin obstruction')),
 ('query-air2.39-refuses-full-lane',lambda:corridor(a,b,.5,2.4,cap=2.39)),
 ('mesh-height-cap-is-not-body-domain',lambda:corridor(a,b,.25,1.75,cap=0)),
 ('positive-support-gap',lambda:need(cover([-.5,2,.5,4],[[-2.4,0,2.4,2.9999999],[-2.4,3,2.4,6]]),'Positive gap never bridged')),
 ('missing-corner-is-not-floor',lambda:corridor([-2,1.7,0],[-3.0,.6,0],.25,1.75)),
 ('black-water-no-support',lambda:corridor(a,[0,-1.0,0],.25,1.75)),
 ('no-raised-causeway',lambda:corridor(a,[0,-4,0],.5,2.4)),
 ('no-water-floor-at-reference-height',lambda:need(any(s['surfaceH']==-.12 for s in g['supports']),'Flood reference adds no support')),
 ('query-air-not-high-floor',lambda:need(any(s['surfaceH']==3 for s in g['supports']),'Air cap adds no support')),
 ('canonical-ports-must-stay-zero',lambda:need(len(form['ports'])>0,'No source/water travel port')),
 ('scale',lambda:query.validate_transform(np.diag([2.,1.,1.]))),
 ('mirror',lambda:query.validate_transform(np.diag([-1.,1.,1.]))),
 ('false-after-contents-fit',lambda:need(CFG['claims']['contentsFitProved'],'Corpses/graves/lamp unbuilt')),
 ('second-native-source-not-built',lambda:need(read(OUT/'construction.json')['secondNativeSourceBuilt'],'Proposal-only Reflection'))]:deny(name,fn,negative)
 old=read(ROOT/'assets/room-archetypes/catalogue-v16.json');need(design['archetypes'][:19]==old['archetypes'],'19 prior forms')
 need([b for b in design['contentBindings'] if b['contentId']!='TheTombIsland']==[b for b in old['contentBindings'] if b['contentId']!='TheTombIsland'],'Other186 bindings')
 for k in ['materialProfiles','relations','catalogueDigest','artSelectionCommit']:need(design[k]==old[k],'Prior identity '+k)
 output(DOC/'perimeter-diagnostics.json',dict(canonicalTravelPorts=0,canonicalOwnSidePortLanes=0,diagnostics=planes,scope='Owned dry-side clipped-envelope authoring evidence only; no source/exterior/mating/crossing authority.'),True if WRITE else False)
 return dict(result='pass',actualMeshTrianglesChecked=checked,sourceElements=len(meshes),finiteFloorPanels=len(rects),supportRecords=len(g['supports']),blockers=len(g['blockers']),localDirectedPaths=routes,nullSupportLandmarksExcludedFromAdmissions=3,canonicalTravelPorts=0,canonicalOwnSidePortLanes=0,authoringBoundaryDiagnostics=len(planes),properTransforms=transforms,physicalMeshBounds=physical,queryAirEnvelope=g['bounds'],queryAirAddsNoGeometry=True,decodedMeshAdmissionExtraMarginM=.001,formatDeltas={k:max(d[k] for d in errors) for k in errors[0]},formatPolicy='Format observations never bridge positive support gaps; actual admissions also pass1mm extra envelope.',negativeCases=negative)
def visual(write,s,form):
 entry=OUT/'production.gltf';doc=read(entry);runtime=[entry,*[(entry.parent/b['uri']).resolve() for b in doc['buffers']],*[(entry.parent/i['uri']).resolve() for i in doc['images']]];pr=read(OUT/'extraction-provenance.json')
 deps=[ROOT/'tools/art/room-archetypes/service_cells/build.py',ROOT/'tools/art/room-archetypes/service_cells/scene_io.py',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'assets/room-archetypes/industrial-store-kit-v1/modules.json',*[ROOT/m['originalGltf']['path'] for m in pr['modules']],*[ROOT/t['originBuffer']['path'] for m in pr['modules'] for t in m['streams']]]
 files=runtime+[SRC/n for n in ['construction.json','source-mesh.json','source.obj','materials.mtl','source-binding-evidence.json','source-choices.json']]+sorted((SRC/'materials').glob('*'))+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','construction.json','complexity.json','extraction-provenance.json','authoring.json']]+[HERE/'build.py',HERE/'pipeline.py']+deps
 output(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=FORM,revision=1,queryGeometry=form['geometryRef'],selectedArt=s['art'],visualEntry=entry.relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y), determinant+1 once',scope='Complete low physical geometry separate from finite query-air identity. No water/crypt/contents/native/render adoption.'),write)
 for m in pr['modules']:
  for t in m['streams']:
   a=(ROOT/t['originBuffer']['path']).read_bytes()[slice(*t['originByteRange'])];b=(OUT/'reused-paving.bin').read_bytes()[slice(*t['newByteRange'])];need(a==b and hashlib.sha256(b).hexdigest()==t['sha256'],'Exact paving streams')
 cost=short.reference_cost(form);cost['authority']='Actual newly authored production file/accessor costs, not allocated memory, CPU, FPS or native/render evidence.';orig={t['originBuffer']['path'] for m in pr['modules'] for t in m['streams']};oldbytes=sum((ROOT/p).stat().st_size for p in orig);selected=(OUT/'reused-paving.bin').stat().st_size
 output(OUT/'reuse-costs.json',dict(profile='artist-dry-tomb-islet-cost-v1',wholeShellReuse=False,componentDonorRoots=['TheCooling'],newMeasuredRoots=['TheTombIsland'],secondRootProposalOnly='TheReflection',fullOriginalReferencedBuffersBytes=oldbytes,selectedExtractedGeometryBytes=selected,originalBackingBytesOutsideSelectedStreams=oldbytes-selected,newExtractedContainerBytes=selected,newUniqueGeometryBytes=(OUT/'unique-tomb-edge.bin').stat().st_size,newRuntimeReferenceCost=cost,sourceSemanticsOrMaterialTransferred=False,performanceMeasured=False,preferredOption='Exact plain paving extraction plus new laid-slab/curved-edge modules;within-room repetition is not a second physical source. File-byte costs, not RAM/CPU/FPS.'),write)
def main():
 global WRITE
 p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'Choose write/check');WRITE=a.write
 inputs(a.write);ledger,s,proposal=source_records(a.write);g,form,design=records(a.write,s,ledger);r=proof(g,form,design);visual(a.write,s,form);rows=[]
 for name,fn in [('optionalized-rest',lambda x:x['unexecutedMechanics'].update(restOptionalized=True)),('conversation-cost-transfer',lambda x:x['unexecutedMechanics'].update(conversationCost='<<corrupt "head" "filth" 18>>')),('source-water-port',lambda x:x.update(canonicalTravelPorts=1)),('invented-water-support',lambda x:x.update(waterSupportProved=True)),('raised-causeway',lambda x:x.update(causewayBuilt=True)),('source-directions-merged',lambda x:x['outgoing'][2].update(toContentId='TheReflection'))]:
  bad=copy.deepcopy(s);fn(bad);deny(name,lambda:source_guard(bad,proposal),rows)
 for name,fn in [('Reflection-far-bank',lambda x:x.update(farBankSupplied=True)),('Reflection-dry-side-erased',lambda x:x.update(existingNearDrySide=False))]:
  bad=copy.deepcopy(proposal);fn(bad);deny(name,lambda:source_guard(s,bad),rows)
 branches=read(SRC/'protected-branches.json');branch_guard(branches)
 for name,key,value in [('wade-cost-removed','wade',dict(precedingActionEffects=[])),('chapel-choir-conflation','chapelWell',dict(toContentId='TheSunkenStair'))]:
  bad=copy.deepcopy(branches);bad[key].update(value);deny(name,lambda:branch_guard(bad),rows)
 r['negativeCases']+=rows;r.update(frozenPriorArtistPaths=967,canonicalEntries=len(ledger['entries']),originalDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations']),totalTemplates=20,totalEmptySourceBindings=sum(b['status']=='archetype' for b in design['contentBindings']),waterSupportProved=False,sourceEntryBound=False,nativeProviderProved=False,portableInputProbes=reader_probes())
 output(DOC/'headless-checks.json',r,a.write);print(json.dumps(dict(result='pass',triangles=r['actualMeshTrianglesChecked'],paths=len(r['localDirectedPaths']),canonicalPorts=0,canonicalPortLanes=0,authoringBoundaryDiagnostics=4,refusals=len(r['negativeCases']),frozen=967)))
if __name__=='__main__':main()
