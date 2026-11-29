"""Independent industrial pair; strict source/mesh/query proofs derived from fixed first-profile Artist helpers."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,COOLING,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l8-industrial-complete-v1';FIRSTSRC=ROOT/'art-source/room-archetypes/l8-industrial-first-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('industrial_pair_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require


def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def frozen_check():
    files=read(SRC/'frozen-inputs.json')['files'];need(len(files)==564,'Expected564 fixed earlier Artist paths')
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
    cooling,cold=choices;t=(ROOT/cooling['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8');u=(ROOT/cold['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8');need('Nothing renders here. Nothing\nboils or screams or moves.' in t and '<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>' in t,'Cooling dry/inert/automatic-rest source changed');need([e['toContentId'] for e in cooling['outgoingExits']]==['TheTallowStore','TheKillingFloor'],'Cooling source destinations changed');need([e['toContentId'] for e in cold['outgoingExits']]==['TheForemansWalk'] and '<<set $coldStoreLooted to true>>' in u and 'setup.gainCoins(random(14, 20))' in u,'ColdStore return or original automatic14â€“20 loot changed');need(not any({e['fromContentId'],e['toContentId']}=={'TheCooling','TheColdStore'} for e in cat['exits']),'Invented direct Cooling/ColdStore shortcut')
    contexts=[]
    for cid in ['TheTallowStore','TheKillingFloor','TheConveyorFork','TheForemansWalk']:
        r=selected[cid];s=r['source'];need(sha(ROOT/s['snapshotPath'])==s['passageSha256'],'Original approach context changed');contexts.append(dict(contentId=cid,fullOriginalPassage=s,outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid],incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=[e for e in cat['effects'] if e['passageId'] in r['passageIds']],physicalGeometrySupplied=False,sourceEffectsImplemented=False))
    ledger=read(FIRSTSRC/'source-art-catalogue.json');aliases=[dict(contentId=e['contentId'],alias=e['alias']) for e in ledger['entries'] if e['contentId'] in CFG['chosenIndependentIds']];need(len(aliases)==2,'Physical alias evidence missing')
    return cat,selected,choices,contexts,aliases

def source_guard(handoff,choices):
    need(handoff['sourceRecords']==choices,'Original source exits/effects/line witnesses changed')
    need(handoff['measuredIndependentLocations']==2 and not handoff['physicalConnectionBetweenProfilesProved'],'Independent source scope changed')
    need([e['toContentId'] for e in handoff['sourceRecords'][1]['outgoingExits']]==['TheForemansWalk'],'ColdStore gained a reciprocal/invented exit')
def nonroute_guard(form):
    need([p['portId'] for p in form['ports']]==['port.catwalk-return'],'Only the original return has a local geometric port')
    for aid in ['landmark.closed-rear','landmark.untied-arch']:
        a=next(a for a in form['anchors'] if a['anchorId']==aid);need(a['role']=='landmark' and a['supportId'] is None,'Rear/overhead architecture became a standing route')
def records():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();need(choices==read(FIRSTSRC/'source-choice.json')['sourceRecords'],'Immutable complete source records differ')
    handoff=dict(profile='artist-l8-complete-industrial-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],fixedFirst=CFG['fixedFirst'],chosenIndependentIds=CFG['chosenIndependentIds'],sourceRecords=choices,approachContexts=contexts,chosenPhysicalAliases=aliases,measuredIndependentLocations=2,physicalConnectionBetweenProfilesProved=False,
      sourceConstraints=['ColdStore is a separate still/cool room with grey stamped blocks stacked to the roof, dim aisles and oddments; empty architecture does not select the stripped state.','Original coldStoreLooted flag and setup.gainCoins(random(14,20)) remain automatic unexecuted entry code. The one outgoing ForemansWalk return and all Fork high/low/fight/payment/steam contexts stay exact.','Cooling automatic conditional REST_TIME/hp=maxhp and its two original exits remain unchanged. No direct Cooling connection, reciprocal Fork exit, conveyor/gantry geometry or neighbour support is built.','Ward/Hooks co-location and Vat/Line shared-volume uncertainty remain unchanged in the full source/alias ledger.'],acceptedArtInterpretation=['ColdStorev1 supplies a deep grey-block storage identity and rusted iron/stone roof family. Blocks, stamps, racks, lamps and oddments are deferred empty reservations.','Cooling retains all accepted native/query/material/source/view bytes.'],newAuthoredMeasurement=P,sourceLinePolicy=read(FIRSTSRC/'source-choice.json')['sourceLinePolicy'],reuseDecision='Reuse seven unchanged module types. Do not reuse the full Cooling iron bent: its2.88m tie conflicts with high empty core volumes. New3.1m-spring/2.31m-halfspan untied frames and a solid rear cap are unique construction; no old member is modified.',limits=CFG['limits']);source_guard(handoff,choices);dump(SRC/'complete-source-handoff.json',handoff);dump(LIB/'source-choice.json',handoff)
    native=read(OUT/'production-mesh.json')['meshes'];construction=read(OUT/'construction.json');supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in construction['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
    anchors=[dict(anchorId=name,role=role,position=point,supportId='support.centre') for name,role,point in [('story.centre','story',pt(0,3.6,0)),('approach.catwalk-return','standing',pt(0,.31,0)),('standing.rear','standing',pt(0,6.55,0)),('standing.left','standing',pt(-.9,3.6,0)),('standing.right','standing',pt(.9,3.6,0))]];anchors += [dict(anchorId='landmark.closed-rear',role='landmark',position=pt(0,7.2,1.5),supportId=None),dict(anchorId='landmark.untied-arch',role='landmark',position=pt(0,3.72,4.1),supportId=None)]
    ports=[dict(portId='port.catwalk-return',kind='walk',position=pt(0,-.24,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.catwalk-return')];geometry=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',geometry)
    zones=[dict(zoneId='empty.roof-high-stock-core-'+side,role='item-reserved',bounds=dict(min=pt(x0,.6,0),max=pt(x1,6.6,P['roofHighCoreTopM'])),contents=[]) for side,x0,x1 in [('left',-1.85,-1.45),('right',1.45,1.85)]]
    form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L8'],referenceContentIds=['TheColdStore'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=zones,limits=CFG['limits']);nonroute_guard(form);dump(OUT/'archetype.json',form)
    source_exit=choices[1]['outgoingExits'][0];associations=[dict(sourceExit=source_exit,portId='port.catwalk-return',physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False)]
    author=dict(profile='artist-complete-industrial-authoring-v1',measurements=P,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheColdStore'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,sourceExitAssociations=associations,incomingSourceExits=choices[1]['incomingExits'],incomingSourceBindingStatus='Unbound: no incoming Fork or outside approach/height is measured; distinct source contexts are not extra local ports.',originalEffects=choices[1]['originalEffects'],actualSourceWitnesses=choices[1]['actualExitLineWitnesses'],actualEffectWitnesses=choices[1]['actualEffectLineWitnesses'],sourceMechanics=dict(automaticColdStoreLootedFlagRetained=True,automaticRandom14Through20CoinCodeRetained=True,optionalPickupSubstitution=False,implemented=False,emptyGeometryIsNotStrippedState=True),physicalApertures=[dict(portId='port.catwalk-return',widthM=1.6,heightM=2.7,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=ports[0]['position'],inwardApproachAnchorId='approach.catwalk-return',inwardSetbackM=.55,collarDepthM=.24,externalSupportSupplied=False)],roofHighReservations=dict(emptyCoreTopM=3.35,originalRoofHighStockRequirementRetained=True,fullCoolingBentReused=False,upperRoofFollowingStockShapeUnbuilt=True,verticalRoofWitnessesAreNotItemFitProof=True),limits=CFG['limits']);dump(OUT/'authoring.json',author)
    previous=read(ROOT/'assets/room-archetypes/catalogue-v9.json');design=copy.deepcopy(previous);design.update(libraryVersion='a5-l8-industrial-complete1',evidence=dict(kind='authored-candidate',label='Two independent industrial sources with measured fixed-component reuse; previous13 forms fixed',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheColdStore');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Dry grey industrial store with one original return, unique untied frames and solid rear; stock/loot/effects/outside arrivals remain unbuilt.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=source_exit['exitId'],portId='port.catwalk-return')]);design['unresolved']=[u for u in design['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and 'TheColdStore' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='industrial.cold-store.external-and-auto-loot',contentIds=['TheColdStore'],sourceExitIds=P['sourceExitIds'],code='UNBUILT_CATWALK_FORK_AND_AUTO_LOOT',reason='Local one-return geometry only. Original Fork incoming contexts, exterior support/elevation, source entry/automatic coin effects and all future roof-high stock shapes remain unbound.'));dump(ROOT/'assets/room-archetypes/catalogue-v10.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];entry=next(e for e in ledger['entries'] if e['contentId']=='TheColdStore');entry['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=14;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheColdStore')];ledger['l8IndustrialScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=['cooling-iron-store-v1',P['profileId']],measuredIndependentLocations=2,twoLocationComponentReuse=True,wholeFormReuseProved=False,firstCheckpointPreserved=True);ledger['limits'][1]='Fourteen empty measured individual forms. Independent Cooling/ColdStore fixed-component reuse does not prove common floor, whole-form reuse, future contents, exterior/source entry or native/provider/rendered conformance.';dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json','unique-modules.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/n for n in ['construction.json','frozen-inputs.json','complete-source-handoff.json','materials/paint-source.json']]+[LIB/n for n in ['shared-origin.json','reuse.json','source-choice.json']]+sorted((SRC/'materials').glob('*.svg'))+[Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[COOLING/'visual-manifest.json']+[ROOT/f['path'] for f in read(COOLING/'visual-manifest.json')['files']]
    dump(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=selected['TheColdStore'],visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(path) for path in dict.fromkeys(files)],runtimeVisualFiles=[ref(path) for path in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=CFG['limits']))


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

def reuse_proof(doc):
    original=read(COOLING/'production.gltf');oldmod=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);oldbuf=(ROOT/CFG['fixedFirst']['sharedBuffer']['path']).read_bytes();unique=read(OUT/'unique-modules.json');newbuf=(OUT/'production-unique.bin').read_bytes();need(len(oldbuf)==172368 and sha(ROOT/CFG['fixedFirst']['sharedBuffer']['path'])==CFG['fixedFirst']['sharedBuffer']['sha256'],'Accepted original buffer changed')
    need(doc['accessors'][:len(original['accessors'])]==original['accessors'] and doc['bufferViews'][:len(original['bufferViews'])]==original['bufferViews'],'Original shared accessor/view identities changed');oldrecords={r['partId']:r for m in oldmod['modules'] for r in m['primitiveRecords']};newrecords={r['partId']:r for m in unique['modules'] for r in m['primitiveRecords']};common=[m for m in oldmod['modules'] if m['moduleId'] in CFG['sharedModuleIds']];common_records=[r for m in common for r in m['primitiveRecords']];module_ids={m['moduleId'] for m in common};signatures={};expanded=0;unshared=0
    need(len(common)==7 and 'industrial.iron-bent' not in module_ids,'Whole old bent is not an eligible stock-compatible shared module')
    for module in unique['modules']:need(module['nativeSourceBounds']==module['nativeProductionBounds'],'Unique module changed dimensions during simplification')
    for filename,actual in [('Cooling',original),('ColdStore',doc)]:
        used=set()
        for node in actual['nodes']:
            if 'mesh' not in node:continue
            key=actual['meshes'][node['mesh']]['name'];primitive=actual['meshes'][node['mesh']]['primitives'][0];need('matrix' not in node and 'scale' not in node,'Scaled/mirrored instance');q=node.get('rotation',[0,0,0,1]);need(len(q)==4 and abs(sum(v*v for v in q)-1)<1e-10,'Invalid proper rotation')
            if key in oldrecords:
                rec=oldrecords[key];need({k:v for k,v in primitive.items() if k!='material'}==rec['primitive'],'Changed shared POSITION/NORMAL/UV/index accessor');lo,hi=rec['byteRange'];need(hashlib.sha256(oldbuf[lo:hi]).hexdigest()==rec['geometrySha256'],'Changed old primitive bytes');used.add(key)
                if filename=='ColdStore':need(node['extras']['moduleId'] in module_ids,'New profile reused the unapproved whole bent')
            else:
                need(filename=='ColdStore' and key in newrecords,'Unexpected primitive');rec=newrecords[key];expected=copy.deepcopy(rec['primitive']);expected['indices']+=len(original['accessors']);expected['attributes']={k:v+len(original['accessors']) for k,v in expected['attributes'].items()};need({k:v for k,v in primitive.items() if k!='material'}==expected,'Changed unique accessor offset');lo,hi=rec['byteRange'];need(hashlib.sha256(newbuf[lo:hi]).hexdigest()==rec['geometrySha256'],'Unique primitive bytes changed')
            if filename=='ColdStore':expanded+=1;unshared+=rec['byteRange'][1]-rec['byteRange'][0]
        signatures[filename]=used
    shared_ids={r['partId'] for r in common_records};need(shared_ids<=signatures['Cooling'] and shared_ids==signatures['ColdStore'],'Seven common modules were not actually instantiated in both exports')
    return dict(commonModuleTypes=7,commonPrimitiveSignatures=len(common_records),commonAccessorSignatures=4*len(common_records),commonRawGeometryBytes=sum(r['byteRange'][1]-r['byteRange'][0] for r in common_records),wholeOriginalSharedBufferReachableBytes=len(oldbuf),newUniqueBufferBytes=len(newbuf),expandedNewMeshNodes=expanded,unsharedNewRawGeometryBytes=unshared,twoIndependentSourceLocations=True,wholeFormReuseProved=False,sharedBufferSha256=hashlib.sha256(oldbuf).hexdigest(),uniqueBufferSha256=hashlib.sha256(newbuf).hexdigest(),scope='Exact geometry/accessor component reuse. Original complete buffer remains reachable, including unused old components. Materials/source/review costs are separate; no draw-call, actual runtime memory, CPU or phone performance claim.')
def roof_probe(meshes,x,y):
    hits=[]
    for mid,m in meshes.items():
        for triangle in m['vertices'][m['triangles']]:
            a,b,c=triangle;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-14:continue
            wa=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den;wb=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;wc=1-wa-wb
            if min(wa,wb,wc)>=-1e-12:
                h=wa*a[2]+wb*b[2]+wc*c[2]
                if h>3.35:hits.append((float(h),mid))
    need(hits,'No actual overhead surface above empty stock witness');return min(hits)
def boxes_clear(zone,blockers):
    lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max'])
    return not any(np.all(np.minimum(hi,vec(b['bounds']['max']))-np.maximum(lo,vec(b['bounds']['min']))>0) for b in blockers)
def validate():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();handoff=read(LIB/'source-choice.json');source_guard(handoff,choices);base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(len(ledger['entries'])==187 and ledger['passageDispositions']==base['passageDispositions'] and len(ledger['passageDispositions'])==245,'Complete original identities/dispositions changed')
    for key in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[key]==base[key],'Protected source relations/alias graph changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheColdStore':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Earlier source/art/proposed measurement changed')
    prev=read(ROOT/'assets/room-archetypes/catalogue-v9.json');design=read(ROOT/'assets/room-archetypes/catalogue-v10.json');need(design['archetypes'][:-1]==prev['archetypes'] and len(design['archetypes'])==14,'Thirteen accepted forms changed');need([b for b in design['contentBindings'] if b['contentId']!='TheColdStore']==[b for b in prev['contentBindings'] if b['contentId']!='TheColdStore'],'Earlier bindings changed');need(design['evidence']['kind']=='authored-candidate' and design['evidence']['authoringCommit'] is None,'Raw/null identity changed')
    report,negative,doc=profile_proof(OUT,SRC/P['profileId']);reuse=reuse_proof(doc);form=read(OUT/'archetype.json');nonroute_guard(form);
    for route in report['localDirectedPaths']:need(strict_clear(route['fromPoint'],route['toPoint'],form['reservedZones'],.501,2.401),'Declared lane crosses a high empty stock core')
    author=read(OUT/'authoring.json');need(author['sourceExitAssociations'][0]['sourceExit']==choices[1]['outgoingExits'][0] and len(author['sourceExitAssociations'])==1,'Original sole return association changed');need(author['incomingSourceExits']==choices[1]['incomingExits'] and author['originalEffects']==choices[1]['originalEffects'],'Incoming Fork/source effects changed');need(author['localFloorId']==P['localFloorId'] and author['assemblyFloorId'] is None and author['nativeProviderFloorId'] is None,'Local datum became world/native floor');need(author['sourceMechanics']==dict(automaticColdStoreLootedFlagRetained=True,automaticRandom14Through20CoinCodeRetained=True,optionalPickupSubstitution=False,implemented=False,emptyGeometryIsNotStrippedState=True),'Original auto-loot changed')
    _,actual=scene.read_scene(OUT/'production.gltf');geometry=read(OUT/'geometry.json');actual_blockers=[dict(bounds=decoded_bounds(actual[b['sourceIds'][0]]['vertices'])) for b in geometry['blockers']];cooling=read(COOLING/'geometry.json');old_ties=[b for b in cooling['blockers'] if '.bent.tie.' in b['id']];need(old_ties,'Original tie evidence missing')
    for zone in form['reservedZones']:
        need(zone['contents']==[] and zone['bounds']['max']['h']==3.35,'Empty high stock core changed');need(boxes_clear(zone,geometry['blockers']) and boxes_clear(zone,actual_blockers),'High empty stock core meets new structure');need(not boxes_clear(zone,old_ties),'Counterfactual Cooling cross-tie should obstruct the high core')
    need(not any('.cold-arch.tie' in m for m in actual),'Invented new cross-tie');probes=[]
    for x in [-1.6,1.6]:
        for y in [.72,1.92,3.12,4.32,5.52,6.72]:
            h,mid=roof_probe(actual,x,y);need(mid.startswith('roof.') and h>3.35,'Expected actual roof above the high empty stock sample');probes.append(dict(x=x,y=y,firstOverheadHeightM=h,sourceMeshId=mid,scope='Empty vertical clearance witness only; no stock shape or roof-touching fit authored.'))
    extra=[('old-cross-tie-cannot-certify-high-empty-core',lambda:need(boxes_clear(form['reservedZones'][0],old_ties),'Cooling tie obstructs the proposed high core')),('rear-wall-is-not-second-exit',lambda:need(strict_clear([0,6.55,0],[0,7.3,0],actual_blockers,.25,1.75),'Closed rear blocks standing travel')),('rear-exterior-has-no-floor',lambda:need(strict_rectangle_cover([-.5,7.15,.5,8.15],decoded_floor_rectangles(geometry['supports'],actual)),'No outside rear support'))]
    for name,fn in extra:negative.append(query.negative(name,fn))
    for name,mat in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda mat=mat:query.validate_transform(mat)))
    for index,label in [(0,'cooling-auto-rest-cannot-be-optional'),(1,'cold-store-auto-loot-cannot-be-optional')]:
        bad=copy.deepcopy(handoff);bad['sourceRecords'][index]['originalEffects'][0]['trigger']='action';negative.append(query.negative(label,lambda bad=bad:source_guard(bad,choices)))
    bad=copy.deepcopy(handoff);bad['sourceRecords'][1]['outgoingExits'].append(copy.deepcopy(choices[0]['outgoingExits'][0]));negative.append(query.negative('no-invented-reciprocal-fork-exit',lambda:source_guard(bad,choices)))
    bad=copy.deepcopy(form);next(a for a in bad['anchors'] if a['anchorId']=='landmark.untied-arch')['role']='standing';negative.append(query.negative('overhead-arch-is-not-standing',lambda:nonroute_guard(bad)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-change',lambda:query.source_catalogue_identity(lf.replace(b'TheColdStore',b'TheColdStorf',1),digest)));negative.append(query.negative('positive-support-gap',lambda:need(strict_rectangle_cover([0,0,1,1],[(0,0,.5,1),(.500000000001,0,1,1)]),'No tolerance can bridge a positive gap')))
    for svg in (SRC/'materials').glob('*.svg'):ET.parse(svg)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Manual visual authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Actually inspected picture changed')
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=564,canonicalEntries=187,passageDispositions=245,measuredIndependentLocations=2,newProfile=report,componentReuse=reuse,roofClearanceWitnesses=probes,roofClearanceIsNotFutureItemFit=True,negativeCases=negative,sourceCatalogueLfCrlfEquivalent=True,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]));print(json.dumps(dict(result='pass',frozenPaths=564,newDirectedPaths=len(report['localDirectedPaths']),negativeCases=len(negative),commonPrimitives=reuse['commonPrimitiveSignatures'],roofWitnesses=len(probes))))
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--records-only',action='store_true');parser.add_argument('--check-only',action='store_true');args=parser.parse_args()
    if not args.check_only:records()
    if not args.records_only:validate()
if __name__=='__main__':main()
