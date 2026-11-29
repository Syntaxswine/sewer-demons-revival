"""First L8 source/empty-industrial authoring; strict mesh helpers derive from fixed organic-pair evidence."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,pt,vec,bounds,rotation,dump,sha,read,modules as build_modules
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l8-industrial-first-v1';FIRSTSRC=ROOT/'art-source/room-archetypes/l7-organic-complete-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('industrial_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def frozen_check():
    files=read(SRC/'frozen-inputs.json')['files'];need(len(files)==511,'Expected511 fixed earlier Artist paths')
    for f in files:need(sha(ROOT/f['path'])==f['sha256'],'Accepted earlier bytes changed '+f['path'])

def source_data():
    cat=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json');selected={r['contentId']:r for r in selection['selected']};query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selection['catalogue']['sha256']);choices=[]
    for cid in CFG['chosenIndependentIds']:
        r=selected[cid];s=r['source'];original=ROOT/'source/original/twine'/s['commit']/s['path'];raw=original.read_bytes();lines=raw.splitlines(keepends=True);part=b''.join(lines[s['span']['startLine']-1:s['span']['endLine']]);need(sha(original)==s['fileSha256'] and hashlib.sha256(part).hexdigest()==s['passageSha256'] and part==(ROOT/s['snapshotPath']).read_bytes(),'Original full file/span/snapshot changed')
        for k in ['image','record']:need(sha(ROOT/r[k]['path'])==r[k]['sha256'],'Exact selected original art/QA changed')
        need(r['physicalLocationId']==cid,'Independent physical source root lost');exits=[e for e in cat['exits'] if e['fromContentId']==cid];effects=[e for e in cat['effects'] if e['passageId']==cid]
        def witnesses(rows,effect=False):
            result=[]
            for e in rows:
                token=('<<'+e['macro']+' '+e['source']+'>>').encode('utf-8') if effect else ('<<goto "'+e['targetPassageId']+'">>').encode('utf-8');found=[(i+1,line) for i,line in enumerate(lines) if s['span']['startLine']<=i+1<=s['span']['endLine'] and token in line];need(len(found)==1,'Unique original line witness missing');number,line=found[0];indexed=e['line'] if effect else e['source']['line'];result.append({('sourceEffectId' if effect else 'sourceExitId'):e['effectId'] if effect else e['exitId'],**dict(actualOriginalLine=number,originalLineSha256=hashlib.sha256(line).hexdigest(),exactOriginalLine=line.decode('utf-8'),inheritedCatalogueLine=indexed,catalogueMinusActual=indexed-number)})
            return result
        choices.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=exits,incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=effects,actualExitLineWitnesses=witnesses(exits),actualEffectLineWitnesses=witnesses(effects,True)))
    cooling,cold=choices;t=(ROOT/cooling['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8');u=(ROOT/cold['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8');need('Nothing renders here. Nothing\nboils or screams or moves.' in t and '<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>' in t,'Cooling dry/inert/automatic-rest source changed');need([e['toContentId'] for e in cooling['outgoingExits']]==['TheTallowStore','TheKillingFloor'],'Cooling source destinations changed');need([e['toContentId'] for e in cold['outgoingExits']]==['TheForemansWalk'] and '<<set $coldStoreLooted to true>>' in u and 'setup.gainCoins(random(14, 20))' in u,'ColdStore return or original automatic14–20 loot changed');need(not any({e['fromContentId'],e['toContentId']}=={'TheCooling','TheColdStore'} for e in cat['exits']),'Invented direct Cooling/ColdStore shortcut')
    contexts=[]
    for cid in ['TheTallowStore','TheKillingFloor','TheConveyorFork','TheForemansWalk']:
        r=selected[cid];s=r['source'];need(sha(ROOT/s['snapshotPath'])==s['passageSha256'],'Original approach context changed');contexts.append(dict(contentId=cid,fullOriginalPassage=s,outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid],incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=[e for e in cat['effects'] if e['passageId'] in r['passageIds']],physicalGeometrySupplied=False,sourceEffectsImplemented=False))
    ledger=read(FIRSTSRC/'source-art-catalogue.json');aliases=[dict(contentId=e['contentId'],alias=e['alias']) for e in ledger['entries'] if e['contentId'] in CFG['chosenIndependentIds']];need(len(aliases)==2,'Physical alias evidence missing')
    return cat,selected,choices,contexts,aliases

def source_guard(proposal,choices):
    need(proposal['sourceRecords']==choices,'Original source/effect/witness rows were reinterpreted')
    need(proposal['firstMeasuredContentId']=='TheCooling' and proposal['proposalOnly']['contentId']=='TheColdStore' and proposal['proposalOnly']['profileId'] is None,'First-only authoring boundary changed')

def nonroute_guard(form):
    need([p['portId'] for p in form['ports']]==['port.tallow-store','port.floor-return'],'Only original two door associations are measured')
    anchor=next(a for a in form['anchors'] if a['anchorId']=='landmark.roof-tie');need(anchor['role']=='landmark' and anchor['supportId'] is None,'Overhead tie is not a standing route or floor')

def records():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();proposal=dict(profile='artist-l8-first-industrial-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],priorAcceptedOrganic=dict(producer=CFG['priorArtistProducer'],acceptance=CFG['priorAcceptance']),chosenIndependentIds=CFG['chosenIndependentIds'],firstMeasuredContentId='TheCooling',sourceRecords=choices,approachContexts=contexts,chosenPhysicalAliases=aliases,proposalOnly=CFG['proposalOnly'],sourceConstraints=['Cooling has dry cold still aisles, two distinct TallowStore/KillingFloor source exits and automatic conditional REST_TIME then hp=maxhp. Original rack labels and set tallow remain source data, not modeled stock.','ColdStore is an independent grey-block store with original automatic first-entry coldStoreLooted/gainCoins(random(14,20)); later stripped text is same place. Its sole outgoing return is ForemansWalk, while incoming Fork high/low/cost/steam routes remain exact and unbuilt.','Ward/Hooks are co-located, not the chosen pair. Vat/Line shared-volume uncertainty remains unchanged. No timing, conveyor, gantry, ladder, thermal/fluid or special-body capability is supplied.'],acceptedArtInterpretation=['Exact Coolingv2 picture supplies dry stone floor and iron industrial framing/riveted construction cues; cream stock, rack tags and lamps are deferred.','Exact ColdStorev1 supplies the separate grey-block, roof-high storage identity and old iron construction family; no second native form exists.'],proposedMeasurement=dict(Cooling=P,ColdStore=CFG['proposalOnly']['newProposedInteriorM']),sourceLinePolicy='Indexed canonical rows/line offsets stay exact. Separate actual-original line numbers and exact-byte witnesses are supplied.',reuse=dict(plannedComponentIds=CFG['proposalOnly']['plannedSharedModules'],measuredIndependentLocations=1,twoLocationReuseProved=False,wholeFormReuseProved=False),limits=CFG['limits']);source_guard(proposal,choices);dump(SRC/'source-choice.json',proposal);dump(LIB/'source-choice.json',proposal)
    native=read(OUT/'production-mesh.json')['meshes'];construction=read(OUT/'construction.json');supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in construction['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor'];anchors=[dict(anchorId=n,role=r,position=p,supportId='support.centre') for n,r,p in [('story.centre','story',pt(0,3,0)),('approach.tallow-store','standing',pt(0,5.69,0)),('approach.floor-return','standing',pt(0,.31,0)),('standing.left','standing',pt(-.9,3,0)),('standing.right','standing',pt(.9,3,0))]];anchors.append(dict(anchorId='landmark.roof-tie',role='landmark',position=pt(0,2.52,3.),supportId=None))
    ports=[dict(portId='port.tallow-store',kind='walk',position=pt(0,6.24,0),normal=dict(x=0,y=1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.tallow-store'),dict(portId='port.floor-return',kind='walk',position=pt(0,-.24,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.floor-return')]
    geometry=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',geometry)
    limits=CFG['limits']+['Only two rectangular end openings have geometric ports. Overhead ties and deferred rack bays are nonroute and supply no extra floor.','Racks, set-tallow stock, unread tags and practical lamps from the original image are empty reservations only; no source state is selected.'];form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L8'],referenceContentIds=['TheCooling'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=[dict(zoneId='empty.rack-stock-'+side,role='item-reserved',bounds=dict(min=pt(x0,.8,0),max=pt(x1,5.2,2.8)),contents=[]) for side,x0,x1 in [('left',-1.9,-1.5),('right',1.5,1.9)]],limits=limits);nonroute_guard(form);dump(OUT/'archetype.json',form)
    author=dict(profile='artist-l8-first-industrial-authoring-v1',measurements=P,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheCooling'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,sourceExitAssociations=[dict(sourceExit=e,portId=ports[i]['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for i,e in enumerate(choices[0]['outgoingExits'])],incomingSourceExits=choices[0]['incomingExits'],originalEffects=choices[0]['originalEffects'],actualSourceWitnesses=choices[0]['actualExitLineWitnesses'],actualEffectWitnesses=choices[0]['actualEffectLineWitnesses'],sourceMechanics=dict(automaticConditionalRestTimeRetained=True,hpEqualsMaxOnEntryRetained=True,optionalRestSubstitution=False,implemented=False,emptyGeometryIsNotRestedLootedOrCleared=True),physicalApertures=[dict(portId=p['portId'],widthM=1.6,heightM=2.7,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=p['position'],inwardApproachAnchorId=p['approachAnchorId'],inwardSetbackM=.55,collarDepthM=.24,externalSupportSupplied=False) for p in ports],limits=limits);dump(OUT/'authoring.json',author)
    previous=read(ROOT/'assets/room-archetypes/catalogue-v8.json');design=copy.deepcopy(previous);design.update(libraryVersion='a5-l8-industrial-first1',evidence=dict(kind='authored-candidate',label='One measured dry industrial Cooling cell; independent ColdStore remains proposal-only; all12 earlier forms fixed',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheCooling');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Dry industrial iron-bent cooling architecture with finite stone floor and distinct TallowStore/KillingFloor door associations; stock/racks, automatic entry rest and all exterior support remain deferred.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=e,portId=p['portId']) for e,p in zip(P['sourceExitIds'],ports)]);design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and 'TheCooling' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='industrial.cooling.exterior-and-rest',contentIds=['TheCooling'],sourceExitIds=P['sourceExitIds'],code='UNBUILT_TALLOW_STORE_KILLING_FLOOR_AND_REST',reason='Only local doorways/inward pads; no outside counterparts/floor, automatic rest, source entry, rack/stock or process capability.'));dump(ROOT/'assets/room-archetypes/catalogue-v9.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];entry=next(e for e in ledger['entries'] if e['contentId']=='TheCooling');entry['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=13;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Thirteen empty individual forms; only Cooling is measured in this first industrial pilot. ColdStore is proposal-only and does not prove two-location reuse.';ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheCooling')];ledger['l8IndustrialScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=CFG['activeProfileIds'],twoLocationReuseProved=False,wholeFormReuseProved=False);dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/'construction.json',SRC/'frozen-inputs.json',SRC/'source-choice.json',SRC/'materials/paint-source.json',LIB/'modules.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))
    files += [Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'l6_frontages/build.py',OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json',ROOT/'art-source/room-archetypes/service-cells-v1/construction.json',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json'];dump(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=selected['TheCooling'],visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))

def decoded_bounds(points):
    values=np.asarray(points);return dict(min=dict(zip(['x','y','h'],map(float,values.min(0)))),max=dict(zip(['x','y','h'],map(float,values.max(0)))))

def strict_rectangle_cover(rect,rectangles):
    """Exact interval-cell union: no area epsilon may hide a positive gap."""
    x0,y0,x1,y1=rect
    if not x0<x1 or not y0<y1:return False
    clipped=[(max(x0,a),max(y0,b),min(x1,c),min(y1,d)) for a,b,c,d in rectangles if max(x0,a)<min(x1,c) and max(y0,b)<min(y1,d)]
    xs=sorted({x0,x1,*[x for r in clipped for x in [r[0],r[2]]]})
    for a,c in zip(xs,xs[1:]):
        spans=sorted((b,d) for x,b,z,d in clipped if x<=a and z>=c);end=y0
        for b,d in spans:
            if b>end:return False
            end=max(end,d)
        if end<y1:return False
    return True

def decoded_floor_rectangles(supports,meshes):
    """Strict INSCRIBED rectangles in actual flat quad triangles, never expanded bounds."""
    rectangles=[]
    for support in supports:
        for mid in support['sourceIds']:
            mesh=meshes[mid];top=[mesh['vertices'][face] for face in mesh['triangles'] if np.all(mesh['vertices'][face,2]==support['surfaceH']) and np.cross(mesh['vertices'][face[1]]-mesh['vertices'][face[0]],mesh['vertices'][face[2]]-mesh['vertices'][face[0]])[2]>0]
            need(len(top)==2,'Flat floor must be an actual two-triangle quad');raw=np.unique(np.concatenate(top)[:,:2],axis=0);need(len(raw)==4,'Floor top quad has wrong corner identity');centre=raw.mean(0);poly=raw[np.argsort(np.arctan2(raw[:,1]-centre[1],raw[:,0]-centre[0]))];lo,hi=raw.min(0)+1e-10,raw.max(0)-1e-10
            for corner in [np.array([x,y]) for x in [lo[0],hi[0]] for y in [lo[1],hi[1]]]:need(all(float((b-a)[0]*(corner-a)[1]-(b-a)[1]*(corner-a)[0])>=0 for a,b in zip(poly,np.roll(poly,-1,axis=0))),'Inscribed rectangle escaped actual quad')
            # Two triangles must use exactly one shared diagonal, covering quad.
            counts=Counter(tuple(sorted((tuple(a),tuple(b)))) for tri in top for a,b in zip(tri[:,:2],np.roll(tri[:,:2],-1,axis=0)));need(sorted(counts.values())==[1,1,1,1,2],'Floor triangles do not cover one quad');rectangles.append([lo[0],lo[1],hi[0],hi[1]])
    return rectangles

def strict_clear(a,b,blockers,radius,height):
    """Continuous open-interior slab test with no positive gap/headroom tolerance."""
    a=np.asarray(a);b=np.asarray(b)
    for blocker in blockers:
        lo,hi=vec(blocker['bounds']['min'])-[radius,radius,height],vec(blocker['bounds']['max'])+[radius,radius,0];first,last=0.,1.;hit=True
        for k in range(3):
            if b[k]==a[k]:
                if not lo[k]<a[k]<hi[k]:hit=False;break
            else:
                t0,t1=sorted([(lo[k]-a[k])/(b[k]-a[k]),(hi[k]-a[k])/(b[k]-a[k])]);first=max(first,t0);last=min(last,t1)
                if first>=last:hit=False;break
        if hit and first<last:return False
    return True

def profile_proof(out,source_dir):
    g=read(out/'geometry.json');form=read(out/'archetype.json');doc,meshes=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes'];negative=[];errors=[];need(set(meshes)=={m['id'] for m in native}=={m['sourceId'] for m in g['sourceElements']},'Actual/native/source IDs differ')
    for m in native:
        actual=meshes[m['id']];deltas=dict(position=float(np.max(abs(actual['vertices']-m['vertices']))),normal=float(np.max(abs(actual['normals']-m['normals']))),uv=float(np.max(abs(actual['uv']-m['uv']))));need(max(deltas.values())<2e-6 and np.array_equal(actual['triangles'],m['triangles']),'Native/glTF format mismatch');errors.append(deltas);tris=actual['vertices'][actual['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);areas=np.linalg.norm(cross,axis=1);need(areas.min()>1e-10 and np.min(np.einsum('ij,ij->i',cross,actual['normals'][actual['triangles'][:,0]])/areas)>.99999,'Degenerate/inward actual face');edges=Counter()
        for face in tris:
            for u,v in zip(face,np.roll(face,-1,axis=0)):edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(v,6)))))]+=1
        need(all(n==2 for n in edges.values()),'Nonclosed individual solid');need(float(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])).sum()/6)>1e-10,'Nonpositive actual volume')
    actual_blockers=[]
    for blocker in g['blockers']:
        need(len(blocker['sourceIds'])==1,'Ambiguous blocker');bb=decoded_bounds(meshes[blocker['sourceIds'][0]]['vertices']);need(max(np.max(abs(vec(bb[k])-vec(blocker['bounds'][k]))) for k in ['min','max'])<2e-6,'Actual mesh/proxy bounds disagree');actual_blockers.append(dict(bounds=bb))
    rects=decoded_floor_rectangles(g['supports'],meshes);query_rects=[[s['bounds']['min']['x'],s['bounds']['min']['y'],s['bounds']['max']['x'],s['bounds']['max']['y']] for s in g['supports']];standing=[a for a in form['anchors'] if a['role'] in ['standing','story']];routes=[]
    def corridor(u,v,r,h,bs=actual_blockers,rs=rects,margin=0.):
        radius=r+margin;need(strict_rectangle_cover([min(u[0],v[0])-radius,min(u[1],v[1])-radius,max(u[0],v[0])+radius,max(u[1],v[1])+radius],rs),'Actual finite support union has a gap');need(strict_clear(u,v,bs,radius,h+margin),'Actual full envelope blocked')
    for f in standing:
        for t in standing:
            u,v=vec(f['position']),vec(t['position'])
            for r,h in [(.25,1.75),(.5,2.4)]:
                corridor(u,v,r,h,g['blockers'],query_rects);corridor(u,v,r,h);corridor(u,v,r,h,margin=.001)
            if f['anchorId']!=t['anchorId']:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],fromPoint=u.tolist(),toPoint=v.tolist(),ordinaryBodyHeightM=1.75,laneWidthM=1.,laneHeightM=2.4))
    ports=[]
    for port in form['ports']:
        anchor=next(a for a in form['anchors'] if a['anchorId']==port['approachAnchorId']);inside=vec(anchor['position']);plane=vec(port['position']);normal=np.array([port['normal']['x'],port['normal']['y'],0]);need(abs(np.dot(plane-inside,normal)-.55)<1e-9 and np.linalg.norm(np.cross(plane-inside,normal))<1e-9,'Port plane/normal/inward setback differs');named=decoded_floor_rectangles([s for s in g['supports'] if s['id']==port['supportId']],meshes);need(strict_rectangle_cover([inside[0]-.501,inside[1]-.501,inside[0]+.501,inside[1]+.501],named),'Full lane is not inside its named pad');need(not strict_rectangle_cover([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],rects),'Unmatched plane gained support')
        for r,h in [(.25,1.75),(.5,2.4)]:
            for bs in [g['blockers'],actual_blockers]:need(strict_clear(inside,plane,bs,r+.001,h+.001) and strict_clear(plane,inside,bs,r+.001,h+.001),'Own-side full-height envelope blocked')
        ports.append(dict(portId=port['portId'],inside=inside,plane=plane,normal=normal))
    for q in range(4):
        r=rotation(q);query.validate_transform(r);translation=np.array([10.,8.,2.]);moved=[]
        for a,b,c,d in rects:
            points=np.array([[x,y,0] for x in [a,c] for y in [b,d]])@r.T+translation;lo,hi=points.min(0),points.max(0);moved.append([lo[0],lo[1],hi[0],hi[1]])
        blockers=[]
        for blocker in actual_blockers:
            lo,hi=vec(blocker['bounds']['min']),vec(blocker['bounds']['max']);points=np.array([[x,y,h] for x in [lo[0],hi[0]] for y in [lo[1],hi[1]] for h in [lo[2],hi[2]]])@r.T+translation;blockers.append(dict(bounds=decoded_bounds(points)))
        for route in routes:
            u=np.array(route['fromPoint'])@r.T+translation;v=np.array(route['toPoint'])@r.T+translation
            for rr,hh in [(.25,1.75),(.5,2.4)]:corridor(u,v,rr,hh,blockers,moved,.001)
        for port in ports:
            inside=port['inside']@r.T+translation;plane=port['plane']@r.T+translation;normal=port['normal']@r.T;need(abs(np.dot(plane-inside,normal)-.55)<1e-9,'Transformed port/setback changed');need(not strict_rectangle_cover([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],moved),'Transformed unmatched plane gained support')
            for rr,hh in [(.25,1.75),(.5,2.4)]:need(strict_clear(inside,plane,blockers,rr+.001,hh+.001) and strict_clear(plane,inside,blockers,rr+.001,hh+.001),'Transformed own-side envelope blocked')
    counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Source/production native bounds changed');need(.30<counts['productionFraction']<.40,'Actual curved reduction plus retained flat-member cost outside declared bound')
    for q,path in [('source',source_dir),('production',out)]:need(sum(len(m['triangles']) for m in read(path/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Measured triangles disagree')
    for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual input drift '+f['path'])
    centre=vec(next(a for a in form['anchors'] if a['anchorId']=='story.centre')['position']);front=ports[-1]['inside'];thin=dict(bounds=dict(min=pt(-.6,.63,2.),max=pt(.6,.6301,2.04)));need(strict_clear(front,centre,[thin],.25,1.75),'Body-clear negative control failed')
    tests=[('above-body-full-lane-blocker',lambda:need(strict_clear(front,centre,[thin],.5,2.4),'Declared2.4m lane blocked')),('exterior-plane-support',lambda:need(strict_rectangle_cover([-.5,-.74,.5,.26],rects),'Outside landing absent')),('side-exterior-support',lambda:need(strict_rectangle_cover([1.5,1.,2.5,2.],rects),'Side support absent')),('closed-left-wall',lambda:need(strict_clear(centre,[-2.3,centre[1],0],actual_blockers,.25,1.75),'Left wall/valve blocks body'))]
    for port in ports:tests.append(('door-denies2.8m.'+port['portId'],lambda p=port:need(strict_clear(p['inside'],p['plane'],actual_blockers,.5,2.8),'Actual rectangular doorway denies2.8m height')))
    for name,fn in tests:negative.append(dict(profileId=out.name,**query.negative(name,fn)))
    return dict(**counts,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,sourceElements=len(meshes),supports=len(g['supports']),blockers=len(g['blockers']),decodedMeshAdmissionExtraMarginM=.001,numericFormatDeltas={k:max(e[k] for e in errors) for k in ['position','normal','uv']},formatPolicy='Format deltas do not bridge a support gap, blocker or height deficit. Admitted envelopes are strictly checked against actual mesh-backed rectangles/solids with1mm extra margin.'),negative,doc

def module_proof(doc):
    module_doc=read(LIB/'modules.json');all_records=[r for m in module_doc['modules'] for r in m['primitiveRecords']];records={r['partId']:r for r in all_records};need(len(records)==len(all_records),'Primitive ID collision');blob=(LIB/'production.bin').read_bytes();need(hashlib.sha256(blob).hexdigest()==module_doc['sharedBufferSha256'],'Module buffer changed');expanded=0;unshared=0
    for module in module_doc['modules']:need(module['nativeSourceBounds']==module['nativeProductionBounds'],'Module dimensions changed in simplification')
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        rec=records[doc['meshes'][node['mesh']]['name']];primitive=doc['meshes'][node['mesh']]['primitives'][0];need({k:v for k,v in primitive.items() if k!='material'}==rec['primitive'] and 'scale' not in node and 'matrix' not in node,'Instanced accessors or proper placement changed');lo,hi=rec['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==rec['geometrySha256'],'Actual shared primitive data differs');expanded+=1;unshared+=hi-lo
    # The I section's three bars have shared depth and overlapping web/flange
    # construction, rather than three disconnected strips. This is a recorded
    # construction check, not structural engineering or native-body conformance.
    for quality in ['source','production']:
        parts=build_modules(quality)['industrial.iron-bent'];need(all(m['role']=='iron' for m in parts),'Industrial bent lost its iron section')
        for name in ['bent.column.left','bent.column.right','bent.tie']:
            group=[m for m in parts if m['id'].startswith(name+'.')];need(len(group)==3,'Missing I-section bar');web=next(m for m in group if m['id'].endswith('.web'))
            for flange in [m for m in group if not m['id'].endswith('.web')]:need(np.all(np.minimum(vec(web['bounds']['max']),vec(flange['bounds']['max']))-np.maximum(vec(web['bounds']['min']),vec(flange['bounds']['min']))>0),'Detached straight I flange')
    return dict(moduleTypes=len(module_doc['modules']),rigidModuleInstances=len(read(OUT/'construction.json')['sharedInstances']),primitiveSignatures=len(records),accessorSignatures=4*len(records),expandedMeshNodes=expanded,sharedBufferBytes=len(blob),unsharedRawGeometryBytes=unshared,sharedBufferSha256=hashlib.sha256(blob).hexdigest(),scope='Within Cooling only; exact POSITION/NORMAL/UV/index data. Textures/source/review costs are separate; no two-location/whole-form or runtime memory/draw-call/FPS proof.')

def validate():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245 and ledger['passageDispositions']==base['passageDispositions'],'Coverage/source dispositions changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected aliases/relations/realms/families changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheCooling':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Original source/art/QA or earlier measurement changed')
    previous=read(ROOT/'assets/room-archetypes/catalogue-v8.json');design=read(ROOT/'assets/room-archetypes/catalogue-v9.json');need(design['archetypes'][:-1]==previous['archetypes'] and len(design['archetypes'])==13,'Twelve earlier forms changed');need([b for b in design['contentBindings'] if b['contentId']!='TheCooling']==[b for b in previous['contentBindings'] if b['contentId']!='TheCooling'],'Other186 bindings changed');need(next(b for b in design['contentBindings'] if b['contentId']=='TheColdStore')['archetypeId'] is None,'Proposal became a second measured form')
    report,negative,doc=profile_proof(OUT,SRC/P['profileId']);instancing=module_proof(doc);form=read(OUT/'archetype.json');nonroute_guard(form);author=read(OUT/'authoring.json');need([a['sourceExit'] for a in author['sourceExitAssociations']]==choices[0]['outgoingExits'] and all(a['physicalBindingStatus']=='unbound' and not a['sourceTriggerBound'] and not a['sourceEffectsImplemented'] for a in author['sourceExitAssociations']),'Source route execution or changed association');need(author['localFloorId']==P['localFloorId'] and author['assemblyFloorId'] is None and author['nativeProviderFloorId'] is None,'Local floor became global/native');need(author['sourceMechanics']['automaticConditionalRestTimeRetained'] and not author['sourceMechanics']['optionalRestSubstitution'] and not author['sourceMechanics']['implemented'] and author['sourceMechanics']['emptyGeometryIsNotRestedLootedOrCleared'],'Empty architecture was turned into a source outcome')
    _,actual=scene.read_scene(OUT/'production.gltf');geometry=read(OUT/'geometry.json')
    for zone in form['reservedZones']:
        need(zone['contents']==[],'Reserved contents instantiated');lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max'])
        for blocker in geometry['blockers']:
            bb=decoded_bounds(actual[blocker['sourceIds'][0]]['vertices']);need(not np.all(np.minimum(hi,vec(bb['max']))-np.maximum(lo,vec(bb['min']))>0),'Empty reservation intersects actual structure')
    complexity=read(OUT/'complexity.json');need(complexity['curvedTriangles']=={'source':21600,'production':7200} and complexity['unchangedFlatTriangles']=={'source':1512,'production':1512},'Curve/flat simplification account changed')
    for name,mat in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda mat=mat:query.validate_transform(mat)))
    proposal=read(LIB/'source-choice.json');source_guard(proposal,choices);bad=copy.deepcopy(proposal);bad['sourceRecords'][0]['originalEffects'][0]['trigger']='action';negative.append(query.negative('cooling-entry-rest-cannot-be-optional',lambda:source_guard(bad,choices)));bad=copy.deepcopy(proposal);bad['sourceRecords'][1]['originalEffects'][0]['trigger']='action';negative.append(query.negative('cold-store-entry-loot-cannot-be-optional',lambda:source_guard(bad,choices)));bad=copy.deepcopy(proposal);bad['proposalOnly']['profileId']='invented-second-native';negative.append(query.negative('cold-store-remains-proposal-only',lambda:source_guard(bad,choices)))
    bad=copy.deepcopy(form);next(a for a in bad['anchors'] if a['anchorId']=='landmark.roof-tie')['role']='standing';negative.append(query.negative('overhead-tie-is-not-standing-route',lambda:nonroute_guard(bad)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-change',lambda:query.source_catalogue_identity(lf.replace(b'TheCooling',b'TheCoolinx',1),digest)));negative.append(query.negative('positive-support-gap',lambda:need(strict_rectangle_cover([0,0,1,1],[(0,0,.5,1),(.500000000001,0,1,1)]),'Positive support gap must refuse')))
    for svg in (SRC/'materials').glob('*.svg'):ET.parse(svg)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Manual review authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Actually inspected picture changed')
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=511,canonicalEntries=187,passageDispositions=245,measuredIndependentLocations=1,proposalOnlyIndependentLocations=1,chosenIndependentSourceLocations=2,profile=report,withinProfileInstancing=instancing,negativeCases=negative,sourceCatalogueLfCrlfEquivalent=True,twoLocationReuseProved=False,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]));print(json.dumps(dict(result='pass',firstProfile='TheCooling',frozenPaths=511,directedPaths=len(report['localDirectedPaths']),negativeCases=len(negative),primitiveSignatures=instancing['primitiveSignatures'])))

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--records-only',action='store_true');parser.add_argument('--check-only',action='store_true');args=parser.parse_args()
    if not args.check_only:records()
    if not args.records_only:validate()
if __name__=='__main__':main()
