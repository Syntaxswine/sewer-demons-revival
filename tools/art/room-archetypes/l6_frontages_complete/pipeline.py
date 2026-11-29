"""Two independent L6 profiles: exact sources, finite mesh witnesses and component reuse.

The first profile is read-only. This tool never rebuilds or amends its 350 inputs.
"""
from pathlib import Path
from collections import Counter
import copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l6-frontages-complete-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('fixed_artist_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require
QUIET=ROOT/'assets/room-archetypes/quiet-booth-frontage-v1'
FIRSTSRC=ROOT/'art-source/room-archetypes/l6-frontages-v1'

def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def frozen_check():
    frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==350,'Frozen350 path count changed')
    for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Accepted path changed '+f['path'])

def source_data():
    cat=read(ROOT/'source/catalogue.json');selected=read(ROOT/'source/room-art-selection.json');refs={e['contentId']:e for e in selected['selected']};records=[]
    query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selected['catalogue']['sha256'])
    for cid in CFG['chosenIndependentIds']:
        r=refs[cid];s=r['source'];original=ROOT/'source/original/twine'/s['commit']/s['path'];raw=original.read_bytes();part=b''.join(raw.splitlines(keepends=True)[s['span']['startLine']-1:s['span']['endLine']])
        need(sha(original)==s['fileSha256'] and hashlib.sha256(part).hexdigest()==s['passageSha256'],'Original file/span changed')
        need((ROOT/s['snapshotPath']).read_bytes()==part,'Original snapshot changed')
        for k in ['image','record']:need(sha(ROOT/r[k]['path'])==r[k]['sha256'],'Selected art/QA bytes changed')
        need(r['physicalLocationId']==cid,'Pair is not independent physical source locations')
        records.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid]))
    quiet,lost=records
    need([e['toContentId'] for e in quiet['outgoingExits']]==['TheMidway'],'Quiet sole return changed')
    need([e['exitId'] for e in lost['outgoingExits']]==P['sourceExitIds'] and [e['toContentId'] for e in lost['outgoingExits']]==['TheTill','TheWheel'],'LostAndFound distinct directed exits changed')
    need(all(not e['conditions'] and not e['precedingActionEffects'] for e in lost['outgoingExits']),'Original unconditional exits were changed')
    q=(ROOT/refs['TheQuietBooth']['source']['snapshotPath']).read_text(encoding='utf-8');rest='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>'
    need(rest in q and 'shutters down, lamp dark' in q and "You sit on the booth's step" in q,'Quiet automatic entry/source face changed')
    t=(ROOT/refs['TheLostAndFound']['source']['snapshotPath']).read_text(encoding='utf-8')
    need('<<if $lostFoundLooted>>' in t and '<<if not $keeperTalked>>' in t and '<<set $keeperTalked to true>>' in t and 'Left his coil of rope' in t,'Keeper/loot/fire-tree/rope data changed')
    effects=[e for e in cat['effects'] if e['passageId']==P['contentId']]
    need(len(effects)==1 and effects[0]['effectId']=='TheLostAndFound:effect:0' and effects[0]['source']=='$keeperTalked to true' and effects[0]['conditions']==['not $keeperTalked'] and effects[0]['trigger']=='action','Original keeper action identity changed')
    c=CFG['coreLootEntry'];core=ROOT/'source/original/twine'/c['commit']/c['path'];raw=core.read_bytes();part=b''.join(raw.splitlines(keepends=True)[c['span']['startLine']-1:c['span']['endLine']])
    need(sha(core)==c['fileSha256'] and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==c['gitBlob'],'Original core SHA256/Git-SHA1 identity changed')
    need(part==(ROOT/c['snapshotPath']).read_bytes() and hashlib.sha256(part).hexdigest()==c['snapshotSha256'],'Original loot-table entry changed')
    need(b'flag: "lostFoundLooted", type: "coins", min: 5, max: 9' in part,'Original loot type/range/flag changed')
    return cat,refs,records,rest

def records():
    frozen_check();cat,refs,choices,rest=source_data()
    proposal=dict(profile='artist-l6-frontage-complete-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],chosenIndependentIds=CFG['chosenIndependentIds'],sourceRecords=choices,
        firstCheckpoint=dict(artistCommit=CFG['assignmentCommit'],scope='Quiet measured, LostAndFound proposal only; that fixed snapshot remains unchanged',acceptance=CFG['fixedFirst']),
        completeCheckpoint=dict(profileIds=['quiet-booth-frontage-v1',P['profileId']],independentMeasuredSourceLocations=2,commonModuleIds=CFG['sharedModuleIds'],wholeFormReuseProved=False),
        sourceConstraints=['Quiet is a closed boarded/shuttered face with an exterior shaded step and sole Midway return. Original automatic conditional REST_TIME followed by hp=maxhp is retained without execution or optionalization.',
            'LostAndFound is an independent open counter/roof frontage. Till and Wheel keep separate source identities/directions/conditions despite sharing a generic front geometric seam.',
            'Keeper/loot text, keeperTalked action, original room-thought loot table and fire-tree/rope story remain exact source data. Empty geometry is not a looted or keeper-absent state.',
            'Their common public aisle, ground elevations and all destination counterparts are unbuilt. No direct Quiet-LostAndFound route, shortcut, lock or source trigger is authored.'],
        acceptedArtInterpretation=['Quiet faded timber/oxblood canvas, closed face and finite exterior step remain fixed.','LostAndFound has an open service counter under patched canvas/wood hood with partial end enclosure; all original stock/keeper/props remain deferred.'],
        proposedMeasurement=dict(LostAndFound=P,Quiet='Unchanged first measured profile; all dimensions in both profiles are new art authoring, not recovered image measurements.'),
        originalCoreLootTable=CFG['coreLootEntry'],excludedReuseIds=['TheSmithStall','TheTrinketStall','TheFlyOnTheWall'],limits=CFG['limits'])
    dump(SRC/'complete-source-handoff.json',proposal);dump(LIB/'source-choice.json',proposal)
    native=read(OUT/'production-mesh.json')['meshes'];c=read(OUT/'construction.json');sid='support.customer-pad'
    supports=[dict(id=f['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(f['rect'][0],f['rect'][1],0),max=pt(f['rect'][2],f['rect'][3],0)),sourceIds=f['sourceMeshIds']) for f in c['floorGroups']]
    blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
    centre=P['standingCentre'];approach=pt(0,-.85,0)
    anchors=[dict(anchorId=n,role=r,position=pos,supportId=sid) for n,r,pos in [('story.counter','story',centre),('standing.centre','standing',centre),('approach.public-front','standing',approach),('standing.left','standing',pt(-.65,-.65,0)),('standing.right','standing',pt(.65,-.65,0))]]
    anchors += [dict(anchorId='landmark.counter',role='landmark',position=pt(0,-.06,.97),supportId=None),dict(anchorId='landmark.deferred-staff-space',role='landmark',position=pt(0,.9,1.45),supportId=None),dict(anchorId='item-reserved.deferred-content',role='item-reserved',position=pt(.65,.9,1.2),supportId=None)]
    port=dict(portId='port.public-front',kind='walk',position=pt(0,-1.4,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId=sid,approachAnchorId='approach.public-front')
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers)
    dump(OUT/'geometry.json',geo)
    limits=CFG['limits']+['No source counterpart at the front; matching lane dimensions do not connect Quiet and this booth.','The shared seam is geometric; distinct source exit IDs and future story triggers remain separate.','Counter top/staff space are not declared standing support. The floor exists only at the customer pad.']
    form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L6'],referenceContentIds=[P['contentId']],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[port],anchors=anchors,
        reservedZones=[dict(zoneId='empty.deferred-content',role='item-reserved',bounds=dict(min=pt(-1.12,.65,1.05),max=pt(1.12,1.3,2.65)),contents=[])],limits=limits)
    dump(OUT/'archetype.json',form)
    author=dict(profile='artist-l6-frontage-complete-authoring-v1',measurements=P,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=refs[P['contentId']],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,
        sourceExitAssociations=[dict(sourceExit=e,portId=port['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for e in choices[1]['outgoingExits']],
        sourceMechanics=dict(exactRoomSource=refs[P['contentId']]['source'],originalCoreLootTable=CFG['coreLootEntry'],originalRoomEffects=[e for e in cat['effects'] if e['passageId']==P['contentId']],
            keeperTalkedActionRetained=True,lostFoundLootedTextRetained=True,fireTreeAndRopeStoryRetained=True,originalLootMechanismRetained=True,emptyKitIsNotLootedState=True,implemented=False),
        physicalAperture=dict(frontOpeningBetweenPostsM=2.38,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=port['position'],inwardApproachAnchorId=port['approachAnchorId'],inwardSetbackM=.55,ownedCollar='Only the finite1.4m customer step ending at y=-1.4; no projecting outside apron'),
        boundaries=dict(front='Unmatched public seam; both source exits stay distinct and exterior counterparts are unsupported',sides='Partial rear screens; open customer-side edges have no outside floor',back='Rear wood boundary under hood; counter closes the public approach to unbuilt staff floor',localDatum=P['externalDatum']),limits=limits)
    dump(OUT/'authoring.json',author)
    # A new versioned design changes only the second selected binding. The first nine forms are exact records.
    base=read(ROOT/'assets/room-archetypes/catalogue-v5.json');design=copy.deepcopy(base);design.update(libraryVersion='a5-l6-frontage-complete1',evidence=dict(kind='authored-candidate',label='Two independent measured L6 frontage profiles; real component-only reuse, all prior9 forms fixed',authoringCommit=None));design['archetypes'].append(form)
    b=next(b for b in design['contentBindings'] if b['contentId']==P['contentId']);b.update(archetypeId=form['archetypeId'],status='archetype',reason='Finite customer pad and solid counter beneath an open partial-enclosure service hood; source stock/keeper/actions and exterior remain unbound.',storyAnchorId='story.counter',portBindings=[dict(sourceExitId=e,portId=port['portId']) for e in P['sourceExitIds']])
    design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and P['contentId'] in u['contentIds'])]
    design['unresolved'].append(dict(unresolvedId='frontage.laf.external-and-content',contentIds=[P['contentId']],sourceExitIds=P['sourceExitIds'],code='UNBUILT_PUBLIC_AISLE_AND_STAFF_SUPPORT',reason='Both original destinations share a public-front association only; no outside/staff floor, counterpart, source trigger, cast/stock, keeper action or loot execution is supplied.'))
    dump(ROOT/'assets/room-archetypes/catalogue-v6.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];e=next(e for e in ledger['entries'] if e['contentId']==P['contentId']);e['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=b['reason'],profileRef=ref(OUT/'authoring.json'))
    ledger['counts']['proposedMeasuredForms']=10;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Ten empty individual forms; Quiet and LostAndFound are now independently measured with shared fixed-size components. Whole-form reuse and outside/source entry remain unproved.'
    ledger['unresolved']=[u for u in ledger['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and u['contentId']==P['contentId'])];ledger['l6FrontageScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=['quiet-booth-frontage-v1',P['profileId']],twoLocationComponentReuse=True,wholeFormReuseProved=False,firstCheckpointPreserved=True)
    dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']]
    files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]
    files += [SRC/'construction.json',SRC/'materials/paint-source.json',SRC/'complete-source-handoff.json',SRC/'source-evidence/laf-original-loot-entry.twee',LIB/'shared-origin.json',LIB/'reuse.json',LIB/'source-choice.json',ROOT/CFG['fixedFirst']['moduleRecords']['path']]+sorted((SRC/'materials').glob('*.svg'))
    files += [Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'l6_frontages/build.py',OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json']
    # Shared geometry still depends on its fixed editable construction. Carry
    # that first manifest's complete inputs as exact references, not a repack.
    files += [QUIET/'visual-manifest.json',SRC/'frozen-inputs.json']+[ROOT/f['path'] for f in read(QUIET/'visual-manifest.json')['files']]
    dump(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=refs[P['contentId']],visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(x) for x in dict.fromkeys(files)],runtimeVisualFiles=[ref(x) for x in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))

def profile_proof(out,profile_id,source_dir):
    g=read(out/'geometry.json');a=read(out/'archetype.json');doc,meshes=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes'];negative=[]
    need({s['sourceId'] for s in g['sourceElements']}==set(meshes)=={m['id'] for m in native},'Actual/source mesh IDs differ')
    for m in native:
        x=meshes[m['id']];need(np.max(abs(x['vertices']-m['vertices']))<2e-6 and np.max(abs(x['normals']-m['normals']))<2e-6 and np.max(abs(x['uv']-m['uv']))<2e-6 and np.array_equal(x['triangles'],m['triangles']),'Actual vertex/normal/UV/index mismatch')
        tris=x['vertices'][x['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1)
        need(np.min(areas)>1e-10 and np.min(np.einsum('ij,ij->i',cross,x['normals'][x['triangles'][:,0]])/areas)>.99999,'Degenerate/inward faces')
        edges=Counter()
        for face in tris:
            for u,v in zip(face,np.roll(face,-1,axis=0)):edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6)))))]+=1
        need(all(n==2 for n in edges.values()),'Nonclosed individual solid')
        need(float(np.sum(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])))/6)>1e-10,'Nonpositive solid volume')
    actual=[]
    for b in g['blockers']:
        bb=bounds(meshes[b['sourceIds'][0]]['vertices']);need(np.max(abs(vec(bb['min'])-vec(b['bounds']['min'])))<2e-6 and np.max(abs(vec(bb['max'])-vec(b['bounds']['max'])))<2e-6,'Proxy differs from actual mesh bounds');actual.append(dict(bounds=bb))
    supports=[{**s,'sourceMeshIds':s['sourceIds']} for s in g['supports']];triangles=query.flat_triangles(supports,meshes);half=1.8 if profile_id=='quiet-booth-frontage-v1' else 1.35
    need(query.full_support([-half,-1.4,half,0],triangles),'Finite full pad is not mesh-backed')
    standing=[n for n in a['anchors'] if n['role'] in ['standing','story']];routes=[]
    def corridor(u,v,radius,height,bs=g['blockers'],ts=triangles):
        rect=[min(u[0],v[0])-radius,min(u[1],v[1])-radius,max(u[0],v[0])+radius,max(u[1],v[1])+radius]
        need(query.full_support(rect,ts),'Missing full corridor support');need(query.clear_segment(u,v,bs,radius=radius,height=height),'Body/full-lane envelope blocked')
    for f in standing:
        for t in standing:
            u,v=vec(f['position']),vec(t['position'])
            for radius,height in [(.25,1.75),(.5,2.4)]:
                corridor(u,v,radius,height)
                corridor(u,v,radius,height,actual)
            if f['anchorId']!=t['anchorId']:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],fromPoint=u.tolist(),toPoint=v.tolist(),ordinaryBodyHeightM=1.75,laneWidthM=1.,laneHeightM=2.4))
    port=a['ports'][0];anchor=next(n for n in a['anchors'] if n['anchorId']==port['approachAnchorId']);start=vec(anchor['position']);plane=vec(port['position']);normal=np.array([port['normal']['x'],port['normal']['y'],0.])
    need(abs(np.linalg.norm(normal)-1)<1e-10 and abs(np.dot(plane-start,normal)-.55)<1e-9 and np.linalg.norm(np.cross(plane-start,normal))<1e-9,'Plane/normal/setback differ')
    named=query.flat_triangles([s for s in supports if s['id']==port['supportId']],meshes);need(query.full_support([start[0]-.5,start[1]-.5,start[0]+.5,start[1]+.5],named),'Named inward pad lacks full1m support')
    need(not query.full_support([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],triangles),'Isolated seam gained exterior support')
    for bs in [g['blockers'],actual]:
        for radius,height in [(.25,1.75),(.5,2.4)]:need(query.clear_segment(start,plane,bs,radius=radius,height=height) and query.clear_segment(plane,start,bs,radius=radius,height=height),'Own-side seam envelope blocked')
    for q in range(4):
        r=rotation(q);query.validate_transform(r);t=np.array([10.,8.,2.]);moved=[(np.column_stack([tr,np.zeros(3)])@r.T+t)[:,:2] for tr in triangles];bs=[]
        for b in actual:
            lo,hi=vec(b['bounds']['min']),vec(b['bounds']['max']);corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@r.T+t;bs.append(dict(bounds=bounds(corners)))
        outer=plane@r.T+t;inside=start@r.T+t;outward=normal@r.T
        need(abs(np.dot(outer-inside,outward)-.55)<1e-9 and np.linalg.norm(np.cross(outer-inside,outward))<1e-9,'Transformed port relation changed')
        need(not query.full_support([outer[0]-.5,outer[1]-.5,outer[0]+.5,outer[1]+.5],moved),'Transformed seam gained support')
        for radius,height in [(.25,1.75),(.5,2.4)]:need(query.clear_segment(inside,outer,bs,radius=radius,height=height) and query.clear_segment(outer,inside,bs,radius=radius,height=height),'Transformed own-side seam blocked')
        for route in routes:
            u=np.array(route['fromPoint'])@r.T+t;v=np.array(route['toPoint'])@r.T+t
            for radius,height in [(.25,1.75),(.5,2.4)]:corridor(u,v,radius,height,bs,moved)
    hem_min=min(float(np.min(m['vertices'][:,2])) for name,m in meshes.items() if 'awning.hem-' in name);need(abs(hem_min-2.47)<2e-6,'Shared hem changed')
    counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Source/production size differs');need(.30<counts['productionFraction']<.37,'Reduction not toward one third')
    for q,target in [('source',source_dir),('production',out)]:need(sum(len(m['triangles']) for m in read(target/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Triangle count differs')
    for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual identity drift '+f['path'])
    thin=dict(bounds=dict(min=pt(-.6,-.78,2.),max=pt(.6,-.7799,2.04)));centre=np.array([0,-.65,0.])
    need(query.clear_segment(start,centre,[thin],radius=.25,height=1.75),'Body-clear control wrong')
    for name,fn in [('declared-height-above-body',lambda:need(query.clear_segment(start,centre,[thin],radius=.5,height=2.4),'Full-height lane blocked')),
        ('front-exterior-support',lambda:need(query.full_support([-.5,-1.9,.5,-.9],triangles),'No outside support')),
        ('side-exterior-support',lambda:need(query.full_support([half-.4,-1.1,half+.6,-.1],triangles),'No side platform')),
        ('canopy-refuses2.8m',lambda:need(query.clear_segment(start,plane,actual,radius=.5,height=2.8),'Canopy/beam is below2.8m'))]:negative.append(dict(profileId=profile_id,**query.negative(name,fn)))
    if profile_id==P['profileId']:
        for name,fn in [('solid-counter-blocks-body',lambda:need(query.clear_segment(centre,[0,.4,0],actual,radius=.25,height=1.75),'Actual counter blocks public body')),
            ('staff-floor-unbuilt',lambda:need(query.full_support([-.5,.7,.5,1.7],triangles),'No staff floor')),
            ('counter-top-not-standing-floor',lambda:need(any(abs(f['surfaceH']-.97)<1e-6 for f in g['floors']),'Counter top is not a declared floor'))]:negative.append(dict(profileId=profile_id,**query.negative(name,fn)))
    else:negative.append(dict(profileId=profile_id,**query.negative('closed-shutter-no-interior',lambda:need(query.clear_segment(centre,[0,.5,0],actual,radius=.25,height=1.75),'Actual boards block public body'))))
    return dict(**counts,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,lowestSharedHemM=round(hem_min,6),sourceElements=len(meshes),supports=len(g['supports']),supportAreaM2=round(2*half*1.4,6),blockers=len(g['blockers'])),negative,doc

def shared_proof(documents):
    modules=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);common=[m for m in modules['modules'] if m['moduleId'] in CFG['sharedModuleIds']];signatures={r['partId']:r for m in common for r in m['primitiveRecords']};blob=(ROOT/CFG['fixedFirst']['sharedBuffer']['path']).read_bytes()
    need(len(blob)==81408 and sha(ROOT/CFG['fixedFirst']['sharedBuffer']['path'])==CFG['fixedFirst']['sharedBuffer']['sha256'],'Shared exact original buffer differs')
    prefix=documents[0];new=documents[1];need(new['bufferViews'][:len(prefix['bufferViews'])]==prefix['bufferViews'] and new['accessors'][:len(prefix['accessors'])]==prefix['accessors'],'Original shared accessor/view prefix differs')
    reports=[]
    for doc in documents:
        parts=set();placements=set();expanded=0
        for node in doc['nodes']:
            mid=node.get('extras',{}).get('moduleId')
            if mid not in CFG['sharedModuleIds']:continue
            part=doc['meshes'][node['mesh']]['name'];record=signatures[part];prim=doc['meshes'][node['mesh']]['primitives'][0]
            need({k:v for k,v in prim.items() if k!='material'}==record['primitive'] and 'scale' not in node and 'matrix' not in node,'Common primitive/accessors/rigid transform changed')
            lo,hi=record['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==record['geometrySha256'],'Shared byte range differs')
            parts.add(part);placements.add((mid,tuple(node.get('translation',[])),tuple(node.get('rotation',[]))));expanded+=1
        need(parts==set(signatures),'Both source profiles must actually use every common primitive')
        reports.append(dict(commonRigidModulePlacements=len(placements),expandedCommonMeshNodes=expanded,exactPrimitiveSignatures=len(parts),exactAccessorSignatures=4*len(parts)))
    unique_bytes=sum(r['byteRange'][1]-r['byteRange'][0] for r in signatures.values())
    # Genuine different form construction, not scaled Quiet beam or closed-face reskin.
    need(len(new['buffers'])==2 and new['buffers'][0]['byteLength']==81408,'Unique buffer boundary changed')
    need(all(n.get('extras',{}).get('moduleId') in [None,*CFG['sharedModuleIds']] for n in new['nodes']),'LostAndFound reused an incompatible complete beam/back form')
    return dict(commonModuleTypes=3,commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveSignatures=len(signatures),commonAccessorSignatures=4*len(signatures),commonRawGeometryBytes=unique_bytes,originalReachableBufferBytes=len(blob),originalSharedBufferSha256=CFG['fixedFirst']['sharedBuffer']['sha256'],profiles=reports,newUniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size,wholeFormReuseProved=False,performanceProved=False,scope='Raw POSITION/NORMAL/UV/index bytes only. Materials differ; entire81408-byte first buffer remains reachable. No runtime draw-call/memory/FPS measurement.')

def validate():
    frozen_check();cat,refs,choices,rest=source_data();base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json')
    need(ledger['passageDispositions']==base['passageDispositions'] and len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245,'Source coverage changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Alias/relation/realm/family changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']==P['contentId']:a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Source/art/QA or other measurement changed')
    design=read(ROOT/'assets/room-archetypes/catalogue-v6.json');old=read(ROOT/'assets/room-archetypes/catalogue-v5.json')
    need(design['archetypes'][:-1]==old['archetypes'] and len(design['archetypes'])==10,'Earlier9 forms changed')
    need([b for b in design['contentBindings'] if b['contentId']!=P['contentId']]==[b for b in old['contentBindings'] if b['contentId']!=P['contentId']],'Other186 bindings changed')
    binding=next(b for b in design['contentBindings'] if b['contentId']==P['contentId']);need(binding['portBindings']==[dict(sourceExitId=e,portId='port.public-front') for e in P['sourceExitIds']],'Two distinct source IDs were merged')
    reports=[];negative=[];docs=[]
    for out,pid,src in [(QUIET,'quiet-booth-frontage-v1',FIRSTSRC/'quiet-booth-frontage-v1'),(OUT,P['profileId'],SRC/P['profileId'])]:
        report,neg,doc=profile_proof(out,pid,src);reports.append(report);negative+=neg;docs.append(doc)
    reuse=shared_proof(docs)
    for name,r in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda r=r:query.validate_transform(r)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest)
    negative.append(query.negative('real-source-content-mutation',lambda:query.source_catalogue_identity(lf.replace(b'TheLostAndFound',b'TheLostAndFounx',1),digest)))
    bad=copy.deepcopy(docs);first_node=next(n for n in bad[1]['nodes'] if n.get('extras',{}).get('moduleId') in CFG['sharedModuleIds']);pi=bad[1]['meshes'][first_node['mesh']]['primitives'][0];pi['attributes']['POSITION']+=1
    negative.append(query.negative('changed-common-accessor',lambda:shared_proof(bad)))
    author=read(OUT/'authoring.json');need([a['sourceExit'] for a in author['sourceExitAssociations']]==choices[1]['outgoingExits'] and len(author['archetype']['ports'])==1,'Source routes/port count changed')
    counter=next(m for m in read(OUT/'production-mesh.json')['meshes'] if m['id']=='unique.counter-top')['bounds']
    need(abs(counter['min']['y']-P['counterFrontY'])<1e-9 and abs(counter['max']['y']-P['counterBackY'])<1e-9 and abs(counter['max']['y']-counter['min']['y']-P['counterDepthM'])<1e-9 and abs(counter['max']['h']-P['counterHeightM'])<1e-9,'Declared counter dimensions disagree with actual top/overhang')
    need(all(a['physicalBindingStatus']=='unbound' and not a['sourceTriggerBound'] for a in author['sourceExitAssociations']),'Outside/source route execution claimed')
    need(not author['sourceMechanics']['implemented'] and author['sourceMechanics']['emptyKitIsNotLootedState'] and author['sourceMechanics']['originalCoreLootTable']==CFG['coreLootEntry'],'Source state/effect boundary changed')
    for p in (SRC/'materials').glob('*.svg'):ET.parse(p)
    manual=read(DOC/'artist-visual-review.json')
    need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Manual review scope changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Manually reviewed image changed '+f['path'])
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=350,canonicalEntries=187,dispositions=245,measuredIndependentLocations=2,profiles=reports,negativeCases=negative,componentReuse=reuse,sourceCatalogueLfCrlfEquivalent=True,twoLocationComponentReuseProved=True,wholeFormReuseProved=False,physicalConnectionBetweenProfilesProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]))
    print(json.dumps(dict(result='pass',profiles=2,frozenPaths=350,directedPaths=sum(len(r['localDirectedPaths']) for r in reports),negativeCases=len(negative),sharedPrimitives=reuse['commonPrimitiveSignatures'])))

def main():records();validate()
if __name__=='__main__':main()
