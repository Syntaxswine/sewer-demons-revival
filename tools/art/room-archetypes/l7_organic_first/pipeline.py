"""L7 first-source choice, public individual records and actual native mesh witnesses."""
from pathlib import Path
from collections import Counter
import copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l7-organic-first-v1';OUT=ROOT/'assets/room-archetypes'/P['profileId'];sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('fixed_scene_io',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))
def frozen():
    fs=read(SRC/'frozen-inputs.json')['files'];need(len(fs)==405,'Expected405 fixed Artist paths')
    for f in fs:need(sha(ROOT/f['path'])==f['sha256'],'Fixed prior input changed '+f['path'])

def source_data():
    cat=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json');selected={r['contentId']:r for r in selection['selected']};query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selection['catalogue']['sha256']);choices=[]
    for cid in CFG['chosenIndependentIds']:
        r=selected[cid];s=r['source'];original=ROOT/'source/original/twine'/s['commit']/s['path'];raw=original.read_bytes();lines=raw.splitlines(keepends=True);part=b''.join(lines[s['span']['startLine']-1:s['span']['endLine']]);need(sha(original)==s['fileSha256'] and hashlib.sha256(part).hexdigest()==s['passageSha256'] and part==(ROOT/s['snapshotPath']).read_bytes(),'Original full file/span/snapshot changed')
        for k in ['image','record']:need(sha(ROOT/r[k]['path'])==r[k]['sha256'],'Selected art/QA changed')
        need(r['physicalLocationId']==cid,'Chosen locations must be genuinely independent')
        exits=[e for e in cat['exits'] if e['fromContentId']==cid];witnesses=[]
        for e in exits:
            token=('<<goto "'+e['targetPassageId']+'">>').encode();found=[(i+1,line) for i,line in enumerate(lines) if s['span']['startLine']<=i+1<=s['span']['endLine'] and token in line]
            need(len(found)==1,'Exact unique original route witness missing');line_no,line=found[0];witnesses.append(dict(sourceExitId=e['exitId'],actualOriginalLine=line_no,originalLineSha256=hashlib.sha256(line).hexdigest(),exactOriginalLine=line.decode('utf-8'),inheritedCatalogueLine=e['source']['line'],catalogueMinusActual=e['source']['line']-line_no))
        effects=[e for e in cat['effects'] if e['passageId']==cid];effect_witnesses=[]
        for e in effects:
            token=('<<'+e['macro']+' '+e['source']+'>>').encode('utf-8');found=[(i+1,line) for i,line in enumerate(lines) if s['span']['startLine']<=i+1<=s['span']['endLine'] and token in line]
            need(len(found)==1,'Exact unique original effect witness missing '+e['effectId']);line_no,line=found[0];effect_witnesses.append(dict(sourceEffectId=e['effectId'],actualOriginalLine=line_no,originalLineSha256=hashlib.sha256(line).hexdigest(),exactOriginalLine=line.decode('utf-8'),inheritedCatalogueLine=e['line'],catalogueMinusActual=e['line']-line_no))
        choices.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=exits,incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=effects,actualExitLineWitnesses=witnesses,actualEffectLineWitnesses=effect_witnesses))
    surgery,still=choices;t=(ROOT/selected['TheSurgery']['source']['snapshotPath']).read_text(encoding='utf-8');u=(ROOT/selected['TheStillborn']['source']['snapshotPath']).read_text(encoding='utf-8')
    need('white\ngrown-bone tile' in t and 'off the back of the meat-row' in t and '<<soothe 8>>' in t and 'setup.installGraft(_gid)' in t,'Surgery source floor/return/graft requirements missing')
    need([e['exitId'] for e in surgery['outgoingExits']]==['TheSurgery:exit:0'] and surgery['outgoingExits'][0]['toContentId']=='TheMeatRow' and surgery['outgoingExits'][0]['precedingActionEffects']==['8'],'Decline return must preserve preceding soothe8')
    need([e['toContentId'] for e in still['outgoingExits']]==['TheBoneLoom','TheCloaca'],'Stillborn distinct routes changed')
    need('Nothing\nflexes or weeps or breathes' in u and 'never opened and never will' in u and '<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>' in u,'Stillborn death/false valve/automatic rest source changed')
    return cat,selected,choices

def source_choice_guard(proposal,choices):
    need(proposal['sourceRecords']==choices,'Original source rows/effects/witnesses were reinterpreted')
    need(proposal['firstMeasuredContentId']=='TheSurgery' and proposal['proposalOnly']['contentId']=='TheStillborn' and proposal['proposalOnly']['profileId'] is None,'First-only measurement boundary changed')

def records():
    frozen();cat,selected,choices=source_data();proposal=dict(profile='artist-l7-organic-first-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],priorAcceptedL6=dict(producer=CFG['priorArtistProducer'],acceptance=CFG['priorAcceptance']),chosenIndependentIds=CFG['chosenIndependentIds'],firstMeasuredContentId='TheSurgery',sourceRecords=choices,proposalOnly=CFG['proposalOnly'],
        sourceConstraints=['Surgery is off the back of MeatRow with a firm white grown-bone tile floor. Its sole return is the original decline action, preceded by soothe8.','Graft enumeration/conditional choices/install, Cutter, slab and instruments remain source data and empty reservations, without execution.','Stillborn is explicitly cold/dead/inert, with a floor of cold-tallow texture. Its two source exits stay distinct, and the never-opened valve is not a route.','Stillborn original automatic conditional REST_TIME then hp=maxhp remains automatic source data, unimplemented and not optionalized.','The pair is independent and is not adjacent by this handoff; no direct Surgery-Stillborn route is invented.'],
        acceptedArtInterpretation=['Surgery pale grown-bone tiled room, articulated branching/ribbed enclosure and clean organic material. Props/Cutter in the illustration are deferred.','Stillborn cold grey unfinished rib beginnings and closed inactive mouth/valve; living motion and warm flesh are absent.'],
        proposedMeasurement=dict(Surgery=P,Stillborn=CFG['proposalOnly']['newProposedInteriorM']),
        sourceLinePolicy='Original catalogue exit/effect rows are preserved exactly, including inherited line offsets. Separate witnesses give actual original-file line numbers and exact bytes; no canonical line edits.',
        excludedBodies=['Gutway peristaltic conveyance','Gullet ascent','Chute/falls','Sphincter gate','Molt basin/crouch','Latrine water','Gap high/low alternatives'],
        reuse=dict(plannedComponentIds=CFG['proposalOnly']['plannedSharedModules'],measuredIndependentLocations=1,twoLocationReuseProved=False,wholeFormReuseProved=False),limits=CFG['limits'])
    source_choice_guard(proposal,choices);dump(SRC/'source-choice.json',proposal);dump(LIB/'source-choice.json',proposal)
    native=read(OUT/'production-mesh.json')['meshes'];c=read(OUT/'construction.json');supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in c['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
    anchors=[dict(anchorId=n,role=r,position=p,supportId=s) for n,r,p,s in [('story.centre','story',pt(0,1.2,0),'support.centre'),('approach.return','standing',pt(0,.31,0),'support.centre'),('standing.left','standing',pt(-1.1,1.2,0),'support.left'),('standing.right','standing',pt(1.1,1.2,0),'support.right')]]
    anchors += [dict(anchorId=n,role='landmark',position=p,supportId=None) for n,p in [('landmark.deferred-slab',pt(0,3.05,.8)),('landmark.deferred-cutter',pt(1.1,4.0,1.3)),('landmark.deferred-tray',pt(1.25,2.6,.9))]]
    port=dict(portId='port.meat-row-return',kind='walk',position=pt(0,-.24,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.return')
    geo=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',geo)
    limits=CFG['limits']+['Only the front arch has a geometric port. The other wall/roof faces are enclosed; no exterior light aperture is adopted from the picture.','The full slab/Cutter/tray anatomy and biology are deferred, without a placement or interaction guarantee.']
    form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L7'],referenceContentIds=['TheSurgery'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=[port],anchors=anchors,
        reservedZones=[dict(zoneId=n,role=r,bounds=dict(min=pt(*lo),max=pt(*hi)),contents=[]) for n,r,lo,hi in [('empty.slab','item-reserved',[-.6,2.2,0],[.6,3.9,1.0]),('empty.tray','item-reserved',[.85,2.2,0],[1.65,3.,1.1]),('empty.cutter','encounter-reserved',[.8,3.6,0],[1.6,4.45,2.7])]],limits=limits);dump(OUT/'archetype.json',form)
    author=dict(profile='artist-l7-organic-first-authoring-v1',measurements=P,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheSurgery'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,
        sourceExitAssociations=[dict(sourceExit=e,portId=port['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for e in choices[0]['outgoingExits']],incomingSourceExits=choices[0]['incomingExits'],originalEffects=choices[0]['originalEffects'],actualSourceWitnesses=choices[0]['actualExitLineWitnesses'],actualEffectWitnesses=choices[0]['actualEffectLineWitnesses'],
        sourceMechanics=dict(declineSoothe8Retained=True,graftEnumerationAndInstallRetained=True,implemented=False,emptyGeometryDoesNotSelectSourceState=True),
        physicalAperture=dict(widthM=1.6,springM=2.5,crownM=2.8,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=port['position'],inwardApproachAnchorId='approach.return',inwardSetbackM=.55,collarDepthM=.24,externalSupportSupplied=False),limits=limits);dump(OUT/'authoring.json',author)
    base=read(ROOT/'assets/room-archetypes/catalogue-v6.json');design=copy.deepcopy(base);design.update(libraryVersion='a5-l7-organic-first1',evidence=dict(kind='authored-candidate',label='One measured Surgery organic standing cell; independent Stillborn remains proposal-only, previous10 forms fixed',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheSurgery');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Empty pale grown-bone standing cell off MeatRow, preserving decline/soothe8 and deferred graft/actor/fixture source mechanics; exterior unbound.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=P['sourceExitId'],portId=port['portId'])]);design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and 'TheSurgery' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='organic.surgery.external-and-treatment',contentIds=['TheSurgery'],sourceExitIds=[P['sourceExitId']],code='UNBUILT_MEAT_ROW_AND_TREATMENT',reason='Geometric arch only; MeatRow counterpart, declined-appointment effects, graft treatment, cast and fixtures remain unbound.'))
    dump(ROOT/'assets/room-archetypes/catalogue-v7.json',design)
    baseledger=read(ROOT/'art-source/room-archetypes/l6-frontages-complete-v1/source-art-catalogue.json');ledger=copy.deepcopy(baseledger);ledger['assignmentCommit']=CFG['assignmentCommit'];e=next(e for e in ledger['entries'] if e['contentId']=='TheSurgery');e['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=11;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Eleven empty individual measured forms. Only Surgery is measured in this L7 pilot; Stillborn is a source/art proposal and does not prove two-location reuse.';ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheSurgery')];ledger['l7OrganicScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=CFG['activeProfileIds'],twoLocationReuseProved=False,wholeFormReuseProved=False);dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/'construction.json',SRC/'source-choice.json',SRC/'materials/paint-source.json',LIB/'modules.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))
    files += [Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'l6_frontages/build.py',OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json']
    dump(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=selected['TheSurgery'],visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))

def validate():
    frozen();cat,selected,choices=source_data();base=read(ROOT/'art-source/room-archetypes/l6-frontages-complete-v1/source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(ledger['passageDispositions']==base['passageDispositions'] and len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245,'Source coverage changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected aliases/relations/profile/families changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheSurgery':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Prior source/art/QA/measurement changed')
    design=read(ROOT/'assets/room-archetypes/catalogue-v7.json');old=read(ROOT/'assets/room-archetypes/catalogue-v6.json');need(len(design['archetypes'])==11 and design['archetypes'][:-1]==old['archetypes'],'Previous10 forms changed');need([b for b in design['contentBindings'] if b['contentId']!='TheSurgery']==[b for b in old['contentBindings'] if b['contentId']!='TheSurgery'],'Other186 bindings changed');need(next(b for b in design['contentBindings'] if b['contentId']=='TheStillborn')['archetypeId'] is None,'Proposal became second geometry')
    g=read(OUT/'geometry.json');a=read(OUT/'archetype.json');doc,meshes=scene.read_scene(OUT/'production.gltf');native=read(OUT/'production-mesh.json')['meshes'];need({s['sourceId'] for s in g['sourceElements']}==set(meshes)=={m['id'] for m in native},'Source mesh registry differs')
    for m in native:
        x=meshes[m['id']];need(np.max(abs(x['vertices']-m['vertices']))<2e-6 and np.max(abs(x['normals']-m['normals']))<2e-6 and np.max(abs(x['uv']-m['uv']))<2e-6 and np.array_equal(x['triangles'],m['triangles']),'Actual glTF vertex/normal/UV/index mismatch');tris=x['vertices'][x['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1);need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,x['normals'][x['triangles'][:,0]])/areas)>.99999,'Degenerate/inward face');edges=Counter()
        for face in tris:
            for u,v in zip(face,np.roll(face,-1,axis=0)):edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6)))))]+=1
        need(all(n==2 for n in edges.values()),'Nonclosed authored source solid');need(float(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])).sum()/6)>1e-10,'Nonpositive solid volume')
    actual=[]
    for b in g['blockers']:
        bb=bounds(meshes[b['sourceIds'][0]]['vertices']);need(np.max(abs(vec(bb['min'])-vec(b['bounds']['min'])))<2e-6 and np.max(abs(vec(bb['max'])-vec(b['bounds']['max'])))<2e-6,'Blocker differs from actual mesh bounds');actual.append(dict(bounds=bb))
    supports=[{**s,'sourceMeshIds':s['sourceIds']} for s in g['supports']];triangles=query.flat_triangles(supports,meshes);need(query.full_support([-1.8,-.24,1.8,4.8],triangles),'Finite actual floor is incomplete')
    standing=[n for n in a['anchors'] if n['role'] in ['standing','story']];routes=[]
    def corridor(u,v,radius,height,bs,ts):
        need(query.full_support([min(u[0],v[0])-radius,min(u[1],v[1])-radius,max(u[0],v[0])+radius,max(u[1],v[1])+radius],ts),'Missing full support along path');need(query.clear_segment(u,v,bs,radius=radius,height=height),'Body/full declared lane blocked')
    for f in standing:
        for t in standing:
            u,v=vec(f['position']),vec(t['position'])
            for radius,height in [(.25,1.75),(.5,2.4)]:
                for bs in [g['blockers'],actual]:corridor(u,v,radius,height,bs,triangles)
            if f['anchorId']!=t['anchorId']:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],fromPoint=u.tolist(),toPoint=v.tolist(),ordinaryBodyHeightM=1.75,laneWidthM=1.,laneHeightM=2.4))
    port=a['ports'][0];approach=next(n for n in a['anchors'] if n['anchorId']==port['approachAnchorId']);inside=vec(approach['position']);plane=vec(port['position']);normal=np.array([port['normal']['x'],port['normal']['y'],0.]);need(abs(np.dot(plane-inside,normal)-.55)<1e-9 and np.linalg.norm(np.cross(plane-inside,normal))<1e-9,'Port normal/setback differ');named=query.flat_triangles([s for s in supports if s['id']==port['supportId']],meshes);need(query.full_support([inside[0]-.5,inside[1]-.5,inside[0]+.5,inside[1]+.5],named),'Named inward full-lane pad is not supported');need(not query.full_support([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],triangles),'Unmatched plane became an isolated landing')
    for bs in [g['blockers'],actual]:
        for r,h in [(.25,1.75),(.5,2.4)]:need(query.clear_segment(inside,plane,bs,radius=r,height=h) and query.clear_segment(plane,inside,bs,radius=r,height=h),'Own-side plane envelope blocked')
    for q in range(4):
        r=rotation(q);query.validate_transform(r);t=np.array([10.,8.,2.]);ts=[(np.column_stack([tri,np.zeros(3)])@r.T+t)[:,:2] for tri in triangles];bs=[]
        for b in actual:
            lo,hi=vec(b['bounds']['min']),vec(b['bounds']['max']);bs.append(dict(bounds=bounds(np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@r.T+t)))
        ip=inside@r.T+t;op=plane@r.T+t;no=normal@r.T;need(abs(np.dot(op-ip,no)-.55)<1e-9 and np.linalg.norm(np.cross(op-ip,no))<1e-9,'Transformed seam/normal/approach differ');need(not query.full_support([op[0]-.5,op[1]-.5,op[0]+.5,op[1]+.5],ts),'Transformed plane gained exterior support')
        for rr,hh in [(.25,1.75),(.5,2.4)]:need(query.clear_segment(ip,op,bs,radius=rr,height=hh) and query.clear_segment(op,ip,bs,radius=rr,height=hh),'Transformed own seam blocked')
        for route in routes:
            u=np.array(route['fromPoint'])@r.T+t;v=np.array(route['toPoint'])@r.T+t
            for rr,hh in [(.25,1.75),(.5,2.4)]:corridor(u,v,rr,hh,bs,ts)
    counts=read(OUT/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Dense/production outer dimensions changed');need(.30<counts['productionFraction']<.36,'Real curved simplification is not near one-third')
    for q,p in [('source',SRC/P['profileId']),('production',OUT)]:need(sum(len(m['triangles']) for m in read(p/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Actual triangle counts differ')
    module_doc=read(LIB/'modules.json');all_records=[r for m in module_doc['modules'] for r in m['primitiveRecords']];records={r['partId']:r for r in all_records};need(len(all_records)==len(records),'Global primitive ID collision');blob=(LIB/'production.bin').read_bytes();need(sha(LIB/'production.bin')==module_doc['sharedBufferSha256'],'Shared buffer identity changed');expanded=0;unshared=0
    for m in module_doc['modules']:need(m['nativeSourceBounds']==m['nativeProductionBounds'],'Fixed module dimensions changed during simplification')
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        name=doc['meshes'][node['mesh']]['name'];rec=records[name];prim=doc['meshes'][node['mesh']]['primitives'][0];need({k:v for k,v in prim.items() if k!='material'}==rec['primitive'] and 'scale' not in node and 'matrix' not in node,'Shared accessors or proper placement changed');lo,hi=rec['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==rec['geometrySha256'],'Shared primitive bytes changed');expanded+=1;unshared+=hi-lo
    for f in read(OUT/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual identity drift '+f['path'])
    negative=[];centre=vec(P['standingCentre']);thin=dict(bounds=dict(min=pt(-.6,.63,2.),max=pt(.6,.6301,2.04)));need(query.clear_segment(inside,centre,[thin],radius=.25,height=1.75),'Body-clear control failed')
    tests=[('full-height-thin-blocker',lambda:need(query.clear_segment(inside,centre,[thin],radius=.5,height=2.4),'Above-body blocker denies full lane')),
        ('unmatched-exterior-support',lambda:need(query.full_support([-.5,-.74,.5,.26],triangles),'Outside landing is unbuilt')),
        ('side-floor-unbuilt',lambda:need(query.full_support([1.5,1.0,2.5,2.0],triangles),'Outside side support absent')),
        ('closed-back',lambda:need(query.clear_segment(centre,[0,5.3,0],actual,radius=.25,height=1.75),'Actual back wall blocks body')),
        ('closed-side',lambda:need(query.clear_segment(centre,[2.3,1.2,0],actual,radius=.25,height=1.75),'Actual side wall blocks body')),
        ('arch-refuses3m',lambda:need(query.clear_segment(inside,plane,actual,radius=.5,height=3.),'Real arch denies3m envelope'))]
    for name,fn in tests:negative.append(query.negative(name,fn))
    for name,m in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda m=m:query.validate_transform(m)))
    proposal=read(LIB/'source-choice.json');bad=copy.deepcopy(proposal);bad['sourceRecords'][0]['outgoingExits'][0]['precedingActionEffects']=[];negative.append(query.negative('decline-cannot-be-free-return',lambda:source_choice_guard(bad,choices)));bad=copy.deepcopy(proposal);bad['proposalOnly']['profileId']='invented-open-valve';negative.append(query.negative('stillborn-valve-not-native-route',lambda:source_choice_guard(bad,choices)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-mutation',lambda:query.source_catalogue_identity(lf.replace(b'TheSurgery',b'TheSurgerx',1),digest)))
    for svg in (SRC/'materials').glob('*.svg'):ET.parse(svg)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Manual review authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Inspected candidate image changed '+f['path'])
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=405,canonicalEntries=187,dispositions=245,measuredIndependentLocations=1,proposedIndependentLocations=2,profile=dict(**counts,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,sourceElements=len(meshes),supports=len(g['supports']),supportAreaM2=18.144,blockers=len(g['blockers'])),negativeCases=negative,
        withinProfileInstancing=dict(moduleTypes=len(module_doc['modules']),rigidModuleInstances=len(read(OUT/'construction.json')['sharedInstances']),primitiveSignatures=len(records),accessorSignatures=4*len(records),expandedMeshNodes=expanded,sharedBufferBytes=len(blob),unsharedRawGeometryBytes=unshared,sharedBufferSha256=sha(LIB/'production.bin'),scope='Raw geometry only, one source profile; no whole-form/two-location/performance proof'),sourceCatalogueLfCrlfEquivalent=True,twoLocationReuseProved=False,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]))
    print(json.dumps(dict(result='pass',frozenPaths=405,localDirectedPaths=len(routes),negativeCases=len(negative))))
def main():records();validate()
if __name__=='__main__':main()
