"""Exact source choices, current public individual records and measured first-example proof."""
from pathlib import Path
from collections import Counter
import copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,active,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l6-frontages-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('fixed_artist_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def source_data():
    cat=read(ROOT/'source/catalogue.json');selected=read(ROOT/'source/room-art-selection.json');refs={e['contentId']:e for e in selected['selected']};records=[]
    query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selected['catalogue']['sha256'])
    for cid in CFG['chosenIndependentIds']:
        r=refs[cid];s=r['source'];original=ROOT/'source/original/twine'/s['commit']/s['path'];raw=original.read_bytes();part=b''.join(raw.splitlines(keepends=True)[s['span']['startLine']-1:s['span']['endLine']])
        need(sha(original)==s['fileSha256'] and hashlib.sha256(part).hexdigest()==s['passageSha256'],'Original file/span changed')
        need((ROOT/s['snapshotPath']).read_bytes()==part,'Original snapshot changed')
        for k in ['image','record']:need(sha(ROOT/r[k]['path'])==r[k]['sha256'],'Selected art/QA bytes changed')
        need(r['physicalLocationId']==cid,'Not independent physical source locations')
        records.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid]))
    quiet,lost=records
    need([e['toContentId'] for e in quiet['outgoingExits']]==['TheMidway'],'Quiet sole return changed')
    need([e['toContentId'] for e in lost['outgoingExits']]==['TheTill','TheWheel'],'LostAndFound directed routes changed')
    text=(ROOT/refs['TheQuietBooth']['source']['snapshotPath']).read_text(encoding='utf-8')
    fragment='<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>'
    need(fragment in text and 'shutters down, lamp dark' in text and "You sit on the booth's step" in text,'Closed face/step/automatic rest evidence changed')
    other=(ROOT/refs['TheLostAndFound']['source']['snapshotPath']).read_text(encoding='utf-8')
    need('<<if $lostFoundLooted>>' in other and '<<if not $keeperTalked>>' in other and "Left his coil of rope" in other,'LostAndFound state/story evidence changed')
    return cat,refs,records,fragment

def records():
    cat,refs,choices,rest=source_data()
    proposal=dict(profile='artist-l6-frontage-source-proposal-v1',assignmentCommit=CFG['assignmentCommit'],chosenIndependentIds=CFG['chosenIndependentIds'],sourceRecords=choices,
        firstMeasuredProfileIds=CFG['activeProfileIds'],futureProposal=CFG['proposalOnly'],
        sourceConstraints=['Quiet has closed shutters/boards, unlit lamp, open awning-shadow/step and exactly one Midway return.','Quiet original entry automatically conditionally passes REST_TIME then sets hp=maxhp; retained, not implemented or changed to an optional rest.','LostAndFound has its own roof/counter, conditional keeper/loot text and fire-tree escape story; exact Till/Wheel routes stay distinct.',
            'They are not adjacent by this proposal: original Till lies between their source-ordered views. No shortcut or new canonical junction is created.'],
        acceptedArtInterpretation=['Faded timber/oxblood canvas and an exterior step at the closed Quiet frontage; no lit interior.','Open LostAndFound service counter beneath a roof, with public aisle at its edge; this first kit omits all stock/keeper/props.'],
        proposedMeasurement=dict(Quiet=active()[0],LostAndFound=CFG['proposalOnly']),
        protectedBoundaries=dict(Quiet=dict(closedFace=True,interiorOrBackPort=False,externalGroundOrStepDownProved=False,entryEffectsImplemented=False),LostAndFound=dict(nativeGeometrySupplied=False,counterIsNotPlayerDoorway=True,stockKeeperRopeClueOrLootSupplied=False)),
        reuse=dict(plannedComponentIds=CFG['proposalOnly']['proposedSharedModules'],measuredIndependentLocations=1,twoLocationReuseProved=False,wholeFormReuseProved=False),
        excludedCandidates=[dict(contentId=c,physicalLocationId=refs[c]['physicalLocationId'],reason='Existing co-located detail view, not independent-room reuse') for c in ['TheSmithStall','TheTrinketStall','TheFlyOnTheWall']],
        limits=CFG['limits'])
    dump(LIB/'source-choice.json',proposal);dump(SRC/'proposal.json',proposal)
    forms=[]
    for p in active():
        out=ROOT/'assets/room-archetypes'/p['profileId'];native=read(out/'production-mesh.json')['meshes'];c=read(out/'construction.json')
        supports=[dict(id=f['id'],floorId=p['localFloorId'],surfaceH=0.,bounds=dict(min=pt(f['rect'][0],f['rect'][1],0),max=pt(f['rect'][2],f['rect'][3],0)),sourceIds=f['sourceMeshIds']) for f in c['floorGroups']]
        blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
        centre=p['standingCentre'];approach=pt(0,-.85,0);sid='support.step.centre'
        anchors=[dict(anchorId=n,role=r,position=pos,supportId=sid) for n,r,pos in [('story.centre','story',centre),('standing.centre','standing',centre),('approach.midway','standing',approach)]]
        anchors += [dict(anchorId='landmark.closed-shutters',role='landmark',position=pt(0,0,1.5),supportId=None),dict(anchorId='landmark.unlit-lamp',role='landmark',position=pt(.9,-.08,2.2),supportId=None),dict(anchorId='landmark.old-price-list',role='landmark',position=pt(1.25,-.015,1.5),supportId=None),dict(anchorId='item-reserved.deferred-detail',role='item-reserved',position=pt(-1.25,-.375,0),supportId='support.step.left')]
        port=dict(portId='port.midway',kind='walk',position=pt(0,-1.4,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId=sid,approachAnchorId='approach.midway')
        geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=p['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers)
        dump(out/'geometry.json',geo)
        limits=CFG['limits']+['Open front and sides over a finite LOCAL step; closed shutter face does not imply a modeled interior cell.','Only the inward pad is a standing landing; the unmatched outer plane and side edges cannot authorize crossing.']
        form=dict(archetypeId=p['archetypeId'],revision=1,levelIds=['L6'],referenceContentIds=[p['contentId']],geometryRef=ref(out/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[port],anchors=anchors,
            reservedZones=[dict(zoneId='empty.deferred-detail',role='item-reserved',bounds=dict(min=pt(-1.5,-.6,0),max=pt(-1.,-.15,2.1)),contents=[])],limits=limits)
        dump(out/'archetype.json',form);forms.append(form)
        author=dict(profile='artist-l6-frontage-authoring-v1',measurements=p,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=refs[p['contentId']],localFloorId=p['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,
            sourceExitAssociations=[dict(sourceExit=e,portId='port.midway',physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for e in choices[0]['outgoingExits']],
            sourceEntryMechanics=dict(exactOriginalFragment=rest,automaticBehaviourRetained=True,optionalized=False,implemented=False),
            physicalAperture=dict(frontOpeningBetweenPostsM=3.28,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=port['position'],inwardApproachAnchorId='approach.midway',inwardSetbackM=.55,ownedCollar='Actual last1.4m finite step, ending at the front plane; no projecting exterior platform'),
            boundaries=dict(frontAndSides='Open, but all outside support and source counterparts are unbuilt',back='Actual closed board/shutter face; no interior/back port',localStepDatum='h0 is the step top; outside elevation and step-down capability are null/unproved'),limits=limits)
        dump(out/'authoring.json',author)
        doc=read(out/'production.gltf');runtime=[out/'production.gltf']+[(out/e['uri']).resolve() for e in doc['buffers']+doc['images']]
        files=runtime+[out/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/p['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]
        files += [SRC/'construction.json',SRC/'materials/paint-source.json',SRC/'proposal.json',LIB/'modules.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))
        files += [ROOT/'tools/art/room-archetypes/l6_frontages'/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json']
        dump(out/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=p['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=refs[p['contentId']],visualEntry=(out/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(x) for x in dict.fromkeys(files)],runtimeVisualFiles=[ref(x) for x in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))
    base=read(ROOT/'assets/room-archetypes/catalogue-v4.json');design=copy.deepcopy(base);design.update(libraryVersion='a5-l6-frontage-first1',evidence=dict(kind='authored-candidate',label='One measured Quiet frontage; independent LostAndFound remains source/art proposal only. Prior8 forms fixed',authoringCommit=None));design['archetypes']+=forms
    for p,a in zip(active(),forms):
        b=next(b for b in design['contentBindings'] if b['contentId']==p['contentId']);b.update(archetypeId=a['archetypeId'],status='archetype',reason='Finite empty awning-shadow step at a closed frontage; original automatic rest retained as unexecuted source data, exterior unbuilt.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=p['sourceExitId'],portId='port.midway')])
    design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and 'TheQuietBooth' in u['contentIds'])]
    design['unresolved'].append(dict(unresolvedId='frontage.quiet.external',contentIds=['TheQuietBooth'],sourceExitIds=['TheQuietBooth:exit:0'],code='UNBUILT_MIDWAY_AND_STEP_DATUM',reason='Supported local step only. Exterior ground/height, step-down, source trigger/rest implementation and Midway counterpart remain unbound. Closed back face is not a source lock.'))
    dump(ROOT/'assets/room-archetypes/catalogue-v5.json',design)
    ledger=copy.deepcopy(read(ROOT/'art-source/room-archetypes/passage-runs-v1/source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit']
    e=next(e for e in ledger['entries'] if e['contentId']=='TheQuietBooth');e['proposedMeasurement'].update(status='archetype',archetypeId=forms[0]['archetypeId'],reason='Measured finite shaded step/open frontage against closed shutters; no interior, external support or optionalized rest.',profileRef=ref(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/authoring.json'))
    ledger['counts']['proposedMeasuredForms']=9;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Nine empty individual forms; L6 first checkpoint measures only QuietBooth. LostAndFound proposal does not prove a second geometry/reuse location.'
    ledger['unresolved']=[u for u in ledger['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheQuietBooth')];ledger['l6FrontageScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=CFG['activeProfileIds'],twoLocationReuseProved=False,wholeFormReuseProved=False)
    dump(SRC/'source-art-catalogue.json',ledger)

def validate():
    frozen=read(SRC/'frozen-inputs.json');need(len(frozen['files'])==298,'Frozen298 path count changed')
    for f in frozen['files']:need(sha(ROOT/f['path'])==f['sha256'],'Accepted earlier path changed '+f['path'])
    cat,refs,choices,rest=source_data();base=read(ROOT/'art-source/room-archetypes/passage-runs-v1/source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json')
    need(ledger['passageDispositions']==base['passageDispositions'] and len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245,'Source coverage changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Original aliases/relations/realm/families changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheQuietBooth':
            a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Source/art/QA or unassigned measurement changed')
    report=[];negative=[];module_doc=read(LIB/'modules.json');signatures={r['partId']:r for m in module_doc['modules'] for r in m['primitiveRecords']};blob=(LIB/'production.bin').read_bytes();need(sha(LIB/'production.bin')==module_doc['sharedBufferSha256'],'Shared buffer changed')
    instances=Counter();unshared_bytes=0
    for p in active():
        out=ROOT/'assets/room-archetypes'/p['profileId'];g=read(out/'geometry.json');a=read(out/'archetype.json');author=read(out/'authoring.json');doc,meshes=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes']
        need({s['sourceId'] for s in g['sourceElements']}==set(meshes)=={m['id'] for m in native},'Actual/source mesh IDs differ')
        for m in native:
            x=meshes[m['id']];need(np.max(abs(x['vertices']-m['vertices']))<2e-6 and np.max(abs(x['normals']-m['normals']))<2e-6 and np.max(abs(x['uv']-m['uv']))<2e-6 and np.array_equal(x['triangles'],m['triangles']),'Actual vertex/normal/UV/index mismatch')
            tris=x['vertices'][x['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1)
            need(np.min(areas)>1e-10 and np.min(np.einsum('ij,ij->i',cross,x['normals'][x['triangles'][:,0]])/areas)>.99999,'Degenerate/inward faces')
            edges=Counter()
            for face in tris:
                for u,v in zip(face,np.roll(face,-1,axis=0)):edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6)))))]+=1
            need(all(n==2 for n in edges.values()),'Nonclosed individual source solid')
            need(float(np.sum(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])))/6)>1e-10,'Nonpositive solid volume')
        actual=[]
        for b in g['blockers']:
            actual_bounds=bounds(meshes[b['sourceIds'][0]]['vertices']);need(np.max(abs(vec(actual_bounds['min'])-vec(b['bounds']['min'])))<2e-6 and np.max(abs(vec(actual_bounds['max'])-vec(b['bounds']['max'])))<2e-6,'Proxy not exact conservative actual mesh bounds');actual.append(dict(bounds=actual_bounds))
        supports=[{**s,'sourceMeshIds':s['sourceIds']} for s in g['supports']];triangles=query.flat_triangles(supports,meshes);need(query.full_support([-1.8,-1.4,1.8,0],triangles),'Finite full step is not mesh-backed')
        def corridor(u,v,radius,height):
            u,v=np.array(u),np.array(v);rect=[min(u[0],v[0])-radius,min(u[1],v[1])-radius,max(u[0],v[0])+radius,max(u[1],v[1])+radius]
            need(query.full_support(rect,triangles),'Missing full corridor support')
            for blockers in [g['blockers'],actual]:need(query.clear_segment(u,v,blockers,radius=radius,height=height) and query.clear_segment(v,u,blockers,radius=radius,height=height),'Body/full-lane headroom blocked')
        centre=vec(p['standingCentre']);port=a['ports'][0];anchor=next(n for n in a['anchors'] if n['anchorId']==port['approachAnchorId']);start=vec(anchor['position']);plane=vec(port['position'])
        normal=np.array([port['normal']['x'],port['normal']['y'],0.]);need(abs(np.linalg.norm(normal)-1)<1e-10 and abs(np.dot(plane-start,normal)-.55)<1e-9 and np.linalg.norm(np.cross(plane-start,normal))<1e-9,'Outer plane/inward normal/setback differ')
        named=query.flat_triangles([s for s in supports if s['id']==port['supportId']],meshes);need(query.full_support([start[0]-.5,start[1]-.5,start[0]+.5,start[1]+.5],named),'Inward full1m pad lacks named support')
        need(not query.full_support([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],triangles),'Unmatched seam became an isolated landing')
        routes=[]
        for n in a['anchors']:
            if n['role'] in ['standing','story']:
                u=vec(n['position']);corridor(u,centre,.25,1.75);corridor(u,centre,.5,2.4);routes.append(dict(fromAnchorId=n['anchorId'],fromPoint=u.tolist(),toCentre=centre.tolist(),bothDirections=True,ordinaryBodyHeightM=1.75,laneWidthM=1.,laneHeightM=2.4))
        for blockers in [g['blockers'],actual]:need(query.clear_segment(start,plane,blockers,radius=.5,height=2.4) and query.clear_segment(plane,start,blockers,radius=.5,height=2.4),'Own-side outer-plane lane blocked')
        for q in range(4):
            r=rotation(q);query.validate_transform(r);t=np.array([10.,8.,2.]);moved=[(np.column_stack([tr,np.zeros(3)])@r.T+t)[:,:2] for tr in triangles];bs=[]
            for b in g['blockers']:
                lo,hi=vec(b['bounds']['min']),vec(b['bounds']['max']);corners=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@r.T+t;bs.append(dict(bounds=bounds(corners)))
            outer=plane@r.T+t;inside=start@r.T+t;outward=normal@r.T
            need(abs(np.dot(outer-inside,outward)-.55)<1e-9 and np.linalg.norm(np.cross(outer-inside,outward))<1e-9,'Transformed port/normal/approach differ')
            need(not query.full_support([outer[0]-.5,outer[1]-.5,outer[0]+.5,outer[1]+.5],moved),'Transformed unmatched seam gained outside support')
            for radius,height in [(.25,1.75),(.5,2.4)]:need(query.clear_segment(inside,outer,bs,radius=radius,height=height) and query.clear_segment(outer,inside,bs,radius=radius,height=height),'Transformed own-side seam envelope blocked')
            for route in routes:
                u=np.array(route['fromPoint'])@r.T+t;v=centre@r.T+t
                for radius,height in [(.25,1.75),(.5,2.4)]:
                    need(query.full_support([min(u[0],v[0])-radius,min(u[1],v[1])-radius,max(u[0],v[0])+radius,max(u[1],v[1])+radius],moved),'Transformed full support missing');need(query.clear_segment(u,v,bs,radius=radius,height=height) and query.clear_segment(v,u,bs,radius=radius,height=height),'Proper transformed envelope blocked')
        for node in doc['nodes']:
            if 'mesh' not in node:continue
            part=doc['meshes'][node['mesh']]['name'];record=signatures[part];primitive=doc['meshes'][node['mesh']]['primitives'][0]
            need({k:v for k,v in primitive.items() if k!='material'}==record['primitive'] and 'scale' not in node and 'matrix' not in node,'Shared primitive/accessors or transform differ')
            lo,hi=record['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==record['geometrySha256'],'Shared exact bytes differ');instances[node['extras']['moduleId']]+=1;unshared_bytes+=hi-lo
        hem_min=min(float(np.min(m['vertices'][:,2])) for name,m in meshes.items() if 'awning.hem-' in name);need(abs(hem_min-2.47)<2e-6,'Authored hem height changed')
        counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Source/production size changed');need(.30<counts['productionFraction']<.37,'Reduction not toward one third')
        for q,target in [('source',SRC/p['profileId']),('production',out)]:need(sum(len(m['triangles']) for m in read(target/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Measured triangle count differs')
        for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual identity drift')
        need(author['sourceEntryMechanics']['exactOriginalFragment']==rest and not author['sourceEntryMechanics']['implemented'] and not author['sourceEntryMechanics']['optionalized'],'Automatic rest was altered')
        need([x['sourceExit'] for x in author['sourceExitAssociations']]==choices[0]['outgoingExits'] and len(a['ports'])==1,'Source return changed or back route invented')
        thin=dict(bounds=dict(min=pt(-.6,-.78,2.0),max=pt(.6,-.7799,2.04)))
        need(query.clear_segment(start,centre,[thin],radius=.25,height=1.75),'Body-clear control wrong')
        for name,fn in [('declared-height-above-body',lambda:need(query.clear_segment(start,centre,[thin],radius=.5,height=2.4),'Full-height lane blocked')),
            ('closed-shutter-no-interior',lambda:need(query.clear_segment(centre,[0,.5,0],actual,radius=.25,height=1.75),'Closed boards block the body')),
            ('front-exterior-support',lambda:need(query.full_support([-.5,-1.9,.5,-.9],triangles),'No outside step support')),
            ('open-side-exterior-support',lambda:need(query.full_support([1.4,-1.1,2.4,-.1],triangles),'No outside side platform')),
            ('canopy-beam-refuses2.8m',lambda:need(query.clear_segment(start,plane,actual,radius=.5,height=2.8),'Actual canopy/beam minimum below2.8m'))]:negative.append(query.negative(name,fn))
        report.append(dict(**counts,localRoutes=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,lowestAuthoredHemM=round(hem_min,6),sourceElements=len(meshes),supports=len(g['supports']),blockers=len(g['blockers']),sourceExitAssociations=1))
    for name,r in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda r=r:query.validate_transform(r)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest)
    negative.append(query.negative('real-source-content-mutation',lambda:query.source_catalogue_identity(lf.replace(b'TheQuietBooth',b'TheQuietBootx',1),digest)))
    design=read(ROOT/'assets/room-archetypes/catalogue-v5.json');laf=next(b for b in design['contentBindings'] if b['contentId']=='TheLostAndFound');need(laf['archetypeId'] is None and laf['status']=='requires-special','Proposal became second native geometry')
    for p in (SRC/'materials').glob('*.svg'):ET.parse(p)
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=298,canonicalEntries=187,dispositions=245,measuredIndependentLocations=1,proposedIndependentLocations=2,profiles=report,negativeCases=negative,
        componentInstancing=dict(moduleTypes=len(module_doc['modules']),rigidModuleInstances=len(read(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/construction.json')['sharedInstances']),primitiveSignatures=len(signatures),accessorSignatures=len(signatures)*4,expandedMeshNodes=sum(instances.values()),storedPrimitiveTriangles=sum(m['productionTriangles'] for m in module_doc['modules']),expandedTriangles=sum(p['production']['triangles'] for p in report),sharedBufferBytes=len(blob),unsharedRawGeometryBytes=unshared_bytes,sharedBufferSha256=sha(LIB/'production.bin'),withinFirstProfileOnly=True,scope='Raw geometry only; excludes scene/JSON/material/review/editable-source overhead and any phone performance claim'),
        sourceCatalogueLfCrlfEquivalent=True,twoLocationReuseProved=False,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]))
    print(json.dumps(dict(result='pass',profiles=1,frozenPaths=298,negativeCases=len(negative))))
def main():records();validate()
if __name__=='__main__':main()
