"""Source-linked public records, actual-mesh proof and an offline early review."""
from pathlib import Path
from html import escape
import copy,hashlib,importlib.util,json,math,os,sys
import numpy as np
from build import ROOT,SRC,LIB,CFG,active,pt,vec,bounds,rotation,dump,sha,read
DOC=ROOT/'docs/art/room-archetypes/passage-runs-v1';UP='../../../../'
OLD=ROOT/'tools/art/room-archetypes';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('accepted_artist_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require

def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))
def source_data():
    cat=read(ROOT/'source/catalogue.json');selected=read(ROOT/'source/room-art-selection.json');refs={e['contentId']:e for e in selected['selected']}
    query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selected['catalogue']['sha256'])
    ids=['TheLostConduit','TheGalleryOfGrates','TheAreaGrate'];records=[]
    for cid in ids:
        r=refs[cid];src=r['source'];original=ROOT/'source/original/twine'/src['commit']/src['path'];raw=original.read_bytes()
        need(sha(original)==src['fileSha256'],'Original source file changed')
        part=b''.join(raw.splitlines(keepends=True)[src['span']['startLine']-1:src['span']['endLine']]);need(hashlib.sha256(part).hexdigest()==src['passageSha256'],'Source span changed')
        for key in ['image','record']:need(sha(ROOT/r[key]['path'])==r[key]['sha256'],'Selected image/record changed')
        need((ROOT/src['snapshotPath']).read_bytes()==part,'Source snapshot differs')
        records.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid],
            classification='independent source location' if cid!='TheAreaGrate' else 'co-located Gallery endpoint; not another reuse location'))
    need(refs['TheAreaGrate']['physicalLocationId']=='TheGalleryOfGrates','Gallery endpoint alias changed')
    lost=records[0]['outgoingExits'];need([e['toContentId'] for e in lost]==['TheRatRun','GritChamber'] and all(e['conditions']==[] for e in lost),'Lost source route changed')
    need('The longer you stand' in (ROOT/refs['TheLostConduit']['source']['snapshotPath']).read_text(),'Standing source evidence missing')
    return cat,refs,records

def handoff(p,refs,cat):
    out=ROOT/'assets/room-archetypes'/p['profileId'];native=read(out/'production-mesh.json')['meshes'];c=read(out/'construction.json')
    supports=[dict(id=f['id'],floorId=p['localFloorId'],surfaceH=0.,bounds=dict(min=pt(f['rect'][0],f['rect'][1],0),max=pt(f['rect'][2],f['rect'][3],0)),sourceIds=f['sourceMeshIds']) for f in c['floorGroups']]
    blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
    def at(pos):return next(s['id'] for s in supports if all(s['bounds']['min'][k]-1e-7<=pos[k]<=s['bounds']['max'][k]+1e-7 for k in ['x','y']))
    anchors=[dict(anchorId=name,role=role,position=p['standingCentre'],supportId=at(p['standingCentre'])) for name,role in [('story.centre','story'),('standing.centre','standing')]]
    ports=[];apertures=[]
    for d in p['doors']:
        axis=d['axis'];pos=pt(d['centre'],d['coordinate'],0) if axis=='y' else pt(d['coordinate'],d['centre'],0);n=dict(x=d['outwardSign'] if axis=='x' else 0,y=d['outwardSign'] if axis=='y' else 0)
        inward=pt(pos['x']-.55*n['x'],pos['y']-.55*n['y'],0);sid=at(inward)
        anchors.append(dict(anchorId='approach.'+d['id'],role='standing',position=inward,supportId=sid))
        ports.append(dict(portId='port.'+d['id'],kind='walk',position=pos,normal=n,clearWidthM=p['laneWidthM'],clearHeightM=p['laneHeightM'],supportId=sid,approachAnchorId='approach.'+d['id']))
        apertures.append(dict(portId='port.'+d['id'],physicalWidthM=d['physicalWidthM'],physicalSpringM=d['springM'],physicalCrownM=d['springM']+d['riseM'],matingPlane=pos,
            inwardSetbackM=.55,ownedCollar='Last1.2m of the named finite floor bay, inside the shell, not an exterior apron',allowedMateLane=dict(widthM=p['laneWidthM'],heightM=p['laneHeightM']),outsideSupportSupplied=False))
    reserve=p['emptyReservation'];pos=pt((reserve['min']['x']+reserve['max']['x'])/2,(reserve['min']['y']+reserve['max']['y'])/2,0)
    anchors.append(dict(anchorId='item-reserved.source-contents',role='item-reserved',position=pos,supportId=at(pos)))
    if 'coLocatedEndpoint' in p:
        e=p['coLocatedEndpoint'];anchors += [dict(anchorId='story.area-grate',role='story',position=e['storyAnchor'],supportId=at(e['storyAnchor'])),dict(anchorId='landmark.overhead-grate',role='landmark',position=e['overheadLandmark'],supportId=None),dict(anchorId='landmark.unbuilt-continuation',role='landmark',position=pt(0,p['continuationBoundary']['coordinate'],0),supportId=None)]
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=p['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers)
    dump(out/'geometry.json',geo)
    limits=['New native authored measurements, not recovered image scale or provider/campaign permission.',
      'Finite floor and own-side collars only; no support in unbuilt neighbors or liquid paint.',
      'Shared fixed-size construction differs from whole-form interchangeability; roof/end closures and source bindings remain profile-specific.',
      'No items, actors, machines, actual shortcut, loot/rest/corruption/story action or special-body capability is implemented.',
      'Query geometry hash and complete visual closure are separate identities. Assembly/native floor mappings remain null.']
    form=dict(archetypeId=p['archetypeId'],revision=1,levelIds=[p['levelId']],referenceContentIds=[p['contentId']],geometryRef=ref(out/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=[dict(zoneId='empty.source-contents',role='item-reserved',bounds=reserve,contents=[])],limits=limits)
    dump(out/'archetype.json',form)
    exits=[e for e in cat['exits'] if e['fromContentId']==p['contentId']];associations=[]
    for e in exits:
        d=next((d for d in p['doors'] if d['sourceExitId']==e['exitId']),None)
        associations.append(dict(sourceExit=e,portId='port.'+d['id'] if d else None,physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False))
    author=dict(profile='artist-passage-profile-authoring-v1',measurements=p,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=refs[p['contentId']],localFloorId=p['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,physicalApertures=apertures,sourceExitAssociations=associations,limits=limits)
    if 'coLocatedEndpoint' in p:author['protectedEndpoint']=dict(source=refs['TheAreaGrate'],native=p['coLocatedEndpoint'],continuation=p['continuationBoundary'],originalExits=[e for e in cat['exits'] if e['fromContentId']=='TheAreaGrate'],sourceEffectsImplemented=False,reachOrUpwardTravelProved=False)
    dump(out/'authoring.json',author)
    doc=read(out/'production.gltf');runtime=[out/'production.gltf']+[(out/e['uri']).resolve() for e in doc['buffers']+doc['images']]
    files=runtime+[out/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/p['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]
    files += [SRC/'construction.json',SRC/'materials/paint-source.json',LIB/'modules.json',LIB/'reuse.json']+sorted((SRC/'materials').glob('*.svg'))
    files += [ROOT/'tools/art/room-archetypes/passage_runs'/n for n in ['build.py','pipeline.py','paint.py']]+[OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json']
    dump(out/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=p['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=refs[p['contentId']],visualEntry=(out/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(x) for x in dict.fromkeys(files)],runtimeVisualFiles=[ref(x) for x in runtime],frame='Native(x,y,h) -> glTF(x,h,-y), determinant+1 once; rigid instances only',limits=limits))
    return form,author

def records():
    cat,refs,choices=source_data();forms=[];authors=[]
    for p in active():
        a,h=handoff(p,refs,cat);forms.append(a);authors.append(h)
    base=read(ROOT/'assets/room-archetypes/catalogue-v3.json');design=copy.deepcopy(base);design.update(libraryVersion='a5-passage-service-run-two-profile1',evidence=dict(kind='authored-candidate',label='Two independent empty service-run profiles; exact shared core, incompatible lane heights and source-specific roofs. Prior6 forms frozen',authoringCommit=None));design['archetypes']+=forms
    ids={p['contentId'] for p in active()}
    for p,a in zip(active(),forms):
        b=next(b for b in design['contentBindings'] if b['contentId']==p['contentId']);b.update(archetypeId=a['archetypeId'],status='archetype',reason='Measured empty service-run profile; outside source endpoints remain unbuilt and cast/items/effects deferred.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=d['sourceExitId'],portId='port.'+d['id']) for d in p['doors']])
        if 'coLocatedEndpoint' in p:
            alias=next(b for b in design['contentBindings'] if b['contentId']=='TheAreaGrate');alias.update(storyAnchorId='story.area-grate',reason='Same Gallery low endpoint: supported near-end story approach only; overhead landmark/helper/reach/effects remain unbound, not a second room.')
    design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and set(u['contentIds'])&ids)]
    for p in active():
        design['unresolved'].append(dict(unresolvedId='passage.'+p['contentId']+'.external',contentIds=[p['contentId']],sourceExitIds=[d['sourceExitId'] for d in p['doors']],code='UNBUILT_RUN_NEIGHBORS',reason='Finite authored core/own-side lanes only; neighboring source geometry/body ability and story binding remain unbuilt. No source lock or shortcut invented.'))
    if any('coLocatedEndpoint' in p for p in active()):
        design['unresolved'].append(dict(unresolvedId='passage.gallery.overhead-scene',contentIds=['TheGalleryOfGrates','TheAreaGrate'],sourceExitIds=['TheGalleryOfGrates:exit:0','TheAreaGrate:exit:0','TheAreaGrate:exit:1'],code='COLOCATED_OVERHEAD_ACTIONS_UNBOUND',reason='Near-end supported story approach belongs to this same gallery. Overhead helper/retreat/ending effects remain original source data, not a physical upward port or executed action.'))
    dump(ROOT/'assets/room-archetypes/catalogue-v4.json',design)
    ledger=copy.deepcopy(read(ROOT/'art-source/room-archetypes/l3-measured-v1/source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit']
    for p,a in zip(active(),forms):
        e=next(e for e in ledger['entries'] if e['contentId']==p['contentId']);e['proposedMeasurement'].update(status='archetype',archetypeId=a['archetypeId'],reason='Measured finite service-run, shared fixed-size core and profile-specific closure; no outside support or source actions.',profileRef=ref(ROOT/'assets/room-archetypes'/p['profileId']/'authoring.json'))
    ledger['counts']['proposedMeasuredForms']=6+len(forms);ledger['counts']['bindingStatuses'].update(archetype=6+len(forms),**{'requires-special':163-len(forms)})
    ledger['limits'][1]='Eight individual empty profiles are measured; two passage profiles share fixed components with incompatible lane heights. Campaign/native and whole-form interchangeability remain unproved.'
    ledger['unresolved']=[u for u in ledger['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and u['contentId'] in ids)]
    ledger['passageRunScope']=dict(activeProfileIds=CFG['activeProfileIds'],pendingL1=CFG.get('pendingL1Choice'),wholeFormReuseProved=False,componentReuseKit=(LIB/'modules.json').relative_to(ROOT).as_posix())
    dump(SRC/'source-art-catalogue.json',ledger)
    source=dict(profile='artist-passage-source-choice-v1',assignmentCommit=CFG['assignmentCommit'],originalSourceCommit='0f3451fc69956d68219d75f6c40928527c88e0ae',artSelectionCommit='99a453321b27103f3a2c590e74ccb62502a57869',chosenIndependentIds=['TheGalleryOfGrates','TheLostConduit'],activeProfileIds=CFG['activeProfileIds'],pendingL1=CFG.get('pendingL1Choice'),sourceRecords=choices,
       rejectedStandingCandidates=[dict(contentId='TheCulvertRun',reason='Original explicitly requires stooping; no standing clearance forced.'),dict(contentId='TheBlackValve',reason='Initial chest-deep hostile fluid; no water floor or standing dry bypass.'),dict(contentId='TheRatRun',reason='Low crawl; no standing profile substituted.'),dict(contentId='TheRisers',reason='Ladders/vertical galleries; no flat service-run replacing ascent.')],
       distinction='Two independent source locations intended; AreaGrate is a co-located endpoint, not a second room/reuse instance. All source gates, actions, endings and physical aliases remain unchanged.')
    dump(LIB/'source-choice.json',source)

def validate():
    frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==218,'Accepted218 path count')
    for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Accepted path changed: '+f['path'])
    cat,refs,choices=source_data();base=read(ROOT/'art-source/room-archetypes/l3-measured-v1/source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json')
    need(ledger['passageDispositions']==base['passageDispositions'] and len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245,'187/245 source coverage changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected aliases/relations/families changed')
    ids={p['contentId'] for p in active()}
    for olde,newe in zip(base['entries'],ledger['entries']):
        x,y=copy.deepcopy(olde),copy.deepcopy(newe);x.pop('proposedMeasurement');y.pop('proposedMeasurement');need(x==y,'Original source/art/QA/disposition changed')
        if olde['contentId'] not in ids:need(olde==newe,'Unassigned measurement changed')
    reports=[];neg=[];core=read(LIB/'modules.json');corebytes=(LIB/'production.bin').read_bytes();signatures={};instance_counts=[]
    for item in core['modules']:
        for part in item['primitiveRecords']:signatures[part['partId']]=part
    need(len(signatures)==3 and sha(LIB/'production.bin')==core['sharedBufferSha256'],'Shared core identity changed')
    for p in active():
        out=ROOT/'assets/room-archetypes'/p['profileId'];g=read(out/'geometry.json');a=read(out/'archetype.json');author=read(out/'authoring.json');doc,meshes=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes'];dense=read(SRC/p['profileId']/'source-mesh.json')['meshes']
        need({s['sourceId'] for s in g['sourceElements']}==set(meshes)=={m['id'] for m in native},'Source mesh IDs differ')
        for m in native:
            x=meshes[m['id']];need(np.max(abs(x['vertices']-m['vertices']))<2e-6 and np.max(abs(x['normals']-m['normals']))<2e-6 and np.max(abs(x['uv']-m['uv']))<2e-6 and np.array_equal(x['triangles'],m['triangles']),'Actual export/source/UV/normal mismatch')
            tri=x['vertices'][x['triangles']];cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);areas=np.linalg.norm(cross,axis=1)
            need(np.min(areas)>1e-10 and np.min(np.einsum('ij,ij->i',cross,x['normals'][x['triangles'][:,0]])/areas)>.99999,'Degenerate/inward exported face')
            # Closed individual construction, independent of flat support/proxy tests.
            from collections import Counter
            edges=Counter()
            for face in tri:
                for u,v in zip(face,np.roll(face,-1,axis=0)):edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6)))))]+=1
            need(all(c==2 for c in edges.values()),'Non-closed individual construction '+m['id'])
            need(float(np.sum(np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2])))/6)>1e-10,'Nonpositive construction volume')
        for b in g['blockers']:
            actual=bounds(meshes[b['sourceIds'][0]]['vertices']);need(np.max(abs(vec(actual['min'])-vec(b['bounds']['min'])))<2e-6 and np.max(abs(vec(actual['max'])-vec(b['bounds']['max'])))<2e-6,'Blocker not exact conservative mesh AABB')
        supports=[{**s,'sourceMeshIds':s['sourceIds']} for s in g['supports']];triangles=query.flat_triangles(supports,meshes);centre=vec(p['standingCentre']);routes=[]
        actual_blockers=[dict(id=b['id'],bounds=bounds(meshes[b['sourceIds'][0]]['vertices'])) for b in g['blockers']]
        counts_by_module=Counter()
        for node in doc['nodes']:
            mid=node.get('extras',{}).get('moduleId')
            if mid is None:continue
            need(mid in signatures and 'scale' not in node and 'matrix' not in node,'Unrecognised/scaled shared module')
            prim=doc['meshes'][node['mesh']]['primitives'][0];need({k:v for k,v in prim.items() if k!='material'}==signatures[mid]['primitive'],'Shared accessor references differ')
            lo,hi=signatures[mid]['byteRange'];need(hashlib.sha256(corebytes[lo:hi]).hexdigest()==signatures[mid]['geometrySha256'],'Shared primitive bytes differ')
            counts_by_module[mid]+=1
        instance_counts.append(dict(profileId=p['profileId'],moduleInstances=dict(counts_by_module)))
        def corridor(start,end,radius,height):
            start,end=np.array(start),np.array(end);rect=[min(start[0],end[0])-radius,min(start[1],end[1])-radius,max(start[0],end[0])+radius,max(start[1],end[1])+radius]
            need(query.full_support(rect,triangles),'Finite corridor support missing');need(query.clear_segment(start,end,g['blockers'],radius=radius,height=height) and query.clear_segment(end,start,g['blockers'],radius=radius,height=height),'Continuous lane/body envelope blocked')
            need(query.clear_segment(start,end,actual_blockers,radius=radius,height=height) and query.clear_segment(end,start,actual_blockers,radius=radius,height=height),'Actual float32 exported mesh AABBs block lane/body')
        for port in a['ports']:
            anchor=next(x for x in a['anchors'] if x['anchorId']==port['approachAnchorId']);start=vec(anchor['position']);pos=vec(port['position']);r=port['clearWidthM']/2
            own=query.flat_triangles([s for s in supports if s['id']==port['supportId']],meshes);need(query.full_support([start[0]-r,start[1]-r,start[0]+r,start[1]+r],own),'Full width inward square is not on its named support')
            need(not query.full_support([pos[0]-r,pos[1]-r,pos[0]+r,pos[1]+r],triangles),'Outer seam mistaken for isolated body landing')
            corridor(start,centre,r,port['clearHeightM']);corridor(start,centre,.25,1.75)
            need(query.clear_segment(start,pos,g['blockers'],radius=r,height=port['clearHeightM']),'Own-side seam height blocked')
            need(query.clear_segment(start,pos,actual_blockers,radius=r,height=port['clearHeightM']),'Actual exported seam height blocked')
            routes.append(dict(portId=port['portId'],fromAnchor=start.tolist(),toCentre=centre.tolist(),bothDirections=True,laneWidthM=port['clearWidthM'],laneHeightM=port['clearHeightM']))
        for anchor in a['anchors']:
            if anchor['role'] in ['standing','story']:
                start=vec(anchor['position']);corridor(start,centre,p['laneWidthM']/2,p['laneHeightM']);corridor(start,centre,.25,1.75)
                if anchor['anchorId']=='story.area-grate':routes.append(dict(storyAnchorId=anchor['anchorId'],fromAnchor=start.tolist(),toCentre=centre.tolist(),bothDirections=True,laneWidthM=p['laneWidthM'],laneHeightM=p['laneHeightM']))
        for q in range(4):
            r=rotation(q);query.validate_transform(r);t=np.array([10.,8.,2.]);moved=[(np.column_stack([tr,np.zeros(3)])@r.T+t)[:,:2] for tr in triangles]
            blockers=[]
            for b in g['blockers']:
                lo,hi=vec(b['bounds']['min']),vec(b['bounds']['max']);pts=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@r.T+t;blockers.append(dict(bounds=bounds(pts)))
            for route in routes:
                u=np.array(route['fromAnchor'])@r.T+t;v=centre@r.T+t;half=route['laneWidthM']/2
                need(query.full_support([min(u[0],v[0])-half,min(u[1],v[1])-half,max(u[0],v[0])+half,max(u[1],v[1])+half],moved),'Transformed support missing')
                for radius,height in [(half,route['laneHeightM']),(.25,1.75)]:
                    need(query.clear_segment(u,v,blockers,radius=radius,height=height) and query.clear_segment(v,u,blockers,radius=radius,height=height),'Transformed clearance failed')
        counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Simplification changed size')
        need(sum(len(m['triangles']) for m in dense)==counts['source']['triangles'] and sum(len(m['triangles']) for m in native)==counts['production']['triangles'],'Measured count mismatch')
        need(.28<counts['productionFraction']<.37,'Not toward one-third source complexity')
        for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Visual closure drift')
        for association in author['sourceExitAssociations']:
            e=association['sourceExit'];need(e==next(x for x in cat['exits'] if x['exitId']==e['exitId']),'Source route/effect changed')
            d=next((d for d in p['doors'] if d['sourceExitId']==e['exitId']),None);need(association['portId']==('port.'+d['id'] if d else None),'Source port association changed')
        need(len(author['sourceExitAssociations'])==len([e for e in cat['exits'] if e['fromContentId']==p['contentId']]),'Source exit disappeared')
        if 'coLocatedEndpoint' in p:
            design=read(ROOT/'assets/room-archetypes/catalogue-v4.json');alias=next(b for b in design['contentBindings'] if b['contentId']=='TheAreaGrate')
            need(alias['physicalLocationId']=='TheGalleryOfGrates' and alias['status']=='co-located' and alias['archetypeId'] is None and alias['storyAnchorId']=='story.area-grate','Endpoint became a separate physical room')
            need([x['portId'] for x in a['ports']]==['port.catch-return','port.street-stair'],'Invented overhead/continuation travel port')
            need(author['protectedEndpoint']['originalExits']==[e for e in cat['exits'] if e['fromContentId']=='TheAreaGrate'],'Original helper/retreat effects changed')
            need(not p['continuationBoundary']['supportBeyond'] and not any(m['id'].startswith('cap.') for m in native),'Invented far gate/end wall/support')
            near=vec(p['coLocatedEndpoint']['storyAnchor']);need(not query.clear_segment(near,near,actual_blockers,radius=.5,height=2.4),'Low gallery falsely admits2.4m envelope')
            neg.append(query.negative('low-Gallery-refuses2.4m-envelope',lambda:need(query.clear_segment(near,near,actual_blockers,radius=.5,height=2.4),'Actual grate/beam headroom below2.4m')))
            neg.append(query.negative('overhead-grate-blocks-upward-body',lambda:need(query.clear_segment([0,0,0],[0,0,2.2],actual_blockers,radius=.25,height=1.75),'Roof grate/beam collision')))
            neg.append(query.negative('unbuilt-Gallery-continuation',lambda:need(query.full_support([-.5,5.6,.5,6.6],triangles),'Finite Gallery support stops at6m')))
        ceiling_h=(1.75+p['laneHeightM'])/2;thin=dict(bounds=dict(min=pt(-.6,.112,ceiling_h),max=pt(.6,.1121,ceiling_h+.04)))
        need(query.clear_segment([0,-1,0],[0,1,0],[thin],radius=.25,height=1.75),'Body-clear fixture wrong')
        neg.append(query.negative(p['profileId']+':declared-height-blocker',lambda:need(query.clear_segment([0,-1,0],[0,1,0],[thin],radius=.5,height=p['laneHeightM']),'Full lane blocked above body')))
        neg.append(query.negative(p['profileId']+':missing-neighbor-floor',lambda:need(query.full_support([-.5,-p['bays']-.5,.5,-p['bays']+.5],triangles),'No exterior support')))
        reports.append(dict(**counts,localPortRoutes=routes,properWholeProfileTransforms=4,supports=len(supports),blockers=len(g['blockers']),sourceElements=len(meshes)))
    for name,r in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:neg.append(query.negative(name,lambda r=r:query.validate_transform(r)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest)
    neg.append(query.negative('real-catalogue-content-change',lambda:query.source_catalogue_identity(lf.replace(b'TheLostConduit',b'TheLostConduix',1),digest)))
    if len(active())==2:
        left,right=[read(ROOT/'assets/room-archetypes'/p['profileId']/'archetype.json')['ports'][0] for p in active()]
        neg.append(query.negative('different-lane-heights-do-not-mate',lambda:need(left['clearHeightM']==right['clearHeightM'] and left['clearWidthM']==right['clearWidthM'],'Incompatible declared lane profiles')))
    early=CFG.get('earlyCheckpoint',{})
    if early:
        need(sha(ROOT/'assets/room-archetypes/lost-conduit-service-run-v1/geometry.json')==early['geometrySha256'],'Early Lost query geometry changed')
        for f in early['retainedNativeInputs']:need(sha(ROOT/f['path'])==f['sha256'],'Early Lost native/core geometry changed')
    used=sum(sum(row['moduleInstances'].values()) for row in instance_counts)
    reuse=dict(fixedSizeModuleTypes=3,verifiedAccessorSignatures=12,sharedBufferBytes=len(corebytes),sharedBufferSha256=sha(LIB/'production.bin'),profiles=instance_counts,totalRigidCoreInstances=used,
        sharedCoreStoredTriangles=36,expandedCoreTriangles=used*12,rawGeometryBytesWithoutSharing=used*len(corebytes)//3,
        scope='Actual shared primitive bytes/POSITION/NORMAL/UV/indices; figures exclude scene/JSON/texture overhead and expanded editable sources. No performance claim.',wholeFormReuseProved=False)
    dump(DOC/'headless-evidence.json',dict(result='pass',profile='artist-passage-source-mesh-evidence-v1',frozenEarlierPaths=218,canonicalEntries=187,dispositions=245,profiles=reports,negativeCases=neg,componentReuse=reuse,earlyCheckpointComparison=early,
        sourceCatalogueLfCrlfEquivalent=True,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]))
    print(json.dumps(dict(result='pass',profiles=len(reports),frozenPaths=218,negativeCases=len(neg))))

def main():records();validate()
if __name__=='__main__':main()
