"""First L9 source/finite-mineral authoring and strict actual-buffer evidence."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,pt,vec,bounds,rotation,dump,sha,read,modules as build_modules
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l9-mineral-first-v1';FIRSTSRC=ROOT/'art-source/room-archetypes/l8-industrial-complete-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('mineral_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require


def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def frozen_check():
    files=read(SRC/'frozen-inputs.json')['files'];need(len(files)==619,'Expected619 fixed earlier Artist paths')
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
    crust,hall=choices;t=(ROOT/crust['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8');u=(ROOT/hall['selectedArt']['source']['snapshotPath']).read_text(encoding='utf-8')
    need('the crust holds your weight' in t and 'gone cold' in t and 'set hard as sandstone' in t and '<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>' in t,'TheCrust hard/cold/support/automatic-rest source changed')
    need([e['toContentId'] for e in crust['outgoingExits']]==['TheGypsumWalk','TheVentField'],'TheCrust distinct source directions changed')
    need([e['toContentId'] for e in hall['outgoingExits']]==['TheCastleGate','TheSulphurHoard','TheCourt'] and 'no seam anywhere' in u and 'never held a flame' in u,'YellowHall source identities/enclosure changed')
    need(not any({e['fromContentId'],e['toContentId']}=={'TheCrust','TheYellowHall'} for e in cat['exits']),'Invented direct partner shortcut')
    for cid,phrase in [('TheVentField','Nine vents roar in a rough ring'),('TheFumarole','stands apart from the nine — a lesser vent'),('TheCastleGate','crustBridge'),('TheCinderfall','There is no way on here.')]:
        text=(ROOT/selected[cid]['source']['snapshotPath']).read_text(encoding='utf-8');need(phrase in text,'Original protected L9 relation changed '+cid)
    contexts=[]
    for cid,r in selected.items():
        if r['levelId']!='L9' or cid in CFG['chosenIndependentIds']:continue
        s=r['source'];need(sha(ROOT/s['snapshotPath'])==s['passageSha256'],'L9 full original context changed');contexts.append(dict(contentId=cid,fullOriginalPassage=s,outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid],incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=[e for e in cat['effects'] if e['passageId'] in r['passageIds']],physicalGeometrySupplied=False,sourceEffectsImplemented=False))
    ledger=read(FIRSTSRC/'source-art-catalogue.json');aliases=[dict(contentId=e['contentId'],alias=e['alias']) for e in ledger['entries'] if e['contentId'] in CFG['chosenIndependentIds']];need(len(aliases)==2,'Independent alias evidence missing')
    return cat,selected,choices,contexts,aliases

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
            counts=Counter(tuple(sorted((tuple(a),tuple(b)))) for tri in top for a,b in zip(tri[:,:2],np.roll(tri[:,:2],-1,axis=0)));need(sorted(counts.values())==[1,1,1,1,2],'Floor triangles do not cover one quad');a,b=vec(support['bounds']['min']),vec(support['bounds']['max']);clipped=[max(lo[0],a[0]),max(lo[1],a[1]),min(hi[0],b[0]),min(hi[1],b[1])];rectangles.append(clipped) if clipped[0]<clipped[2] and clipped[1]<clipped[3] else None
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
    counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==read(out/'authoring.json')['physicalMeshBounds'],'Source/production native bounds changed');need(.30<counts['productionFraction']<.40,'Actual curved reduction plus retained flat-member cost outside declared bound')
    for q,path in [('source',source_dir),('production',out)]:need(sum(len(m['triangles']) for m in read(path/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Measured triangles disagree')
    for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual input drift '+f['path'])
    author=read(out/'authoring.json');need(g['bounds']['max']['h']==3 and author['physicalMeshBounds']['max']['h']==.65,'Physical low ridge/query-air boundary changed')
    need(all(m['role']!='floor' or max(v[2] for v in m['vertices'])==0 for m in native),'High air acquired a mesh floor')
    centre=vec(next(a for a in form['anchors'] if a['anchorId']=='story.centre')['position']);front=ports[-1]['inside'];thin=dict(bounds=dict(min=pt(-.6,.63,2.),max=pt(.6,.6301,2.04)));need(strict_clear(front,centre,[thin],.25,1.75),'Body-clear negative control failed')
    need(strict_clear(front,centre,actual_blockers,.5,2.4),'Empty above-mesh air became a solid')
    tests=[('above-body-full-lane-blocker',lambda:need(strict_clear(front,centre,[thin],.5,2.4),'Declared2.4m lane blocked')),('unmatched-outer-plane',lambda:need(strict_rectangle_cover([-.5,-.8,.5,.2],rects),'Outside landing absent')),('unsupported-side-edge',lambda:need(strict_rectangle_cover([2.2,1.,3.2,2.],rects),'Beyond physical shelf support absent')),('fringe-not-a-query-support',lambda:need(strict_rectangle_cover([2.42,1.,2.48,1.1],query_rects),'Scalloped fringe is intentionally not an admitted standing support')),('low-ridge-blocks-crossing',lambda:need(strict_clear(centre,[1.7,2.4,0],actual_blockers,.25,1.75),'Low ridge blocks ordinary body')),('thin-low-solid-continuous-crossing',lambda:need(strict_clear(front,centre,[dict(bounds=dict(min=pt(-.6,1.13,.01),max=pt(.6,1.13001,.02)))],.25,1.75),'Thin low solid must not tunnel')),('high-air-is-not-a-floor',lambda:need(any(s['surfaceH']==1 for s in g['supports']),'No support in empty air'))]
    for name,fn in tests:negative.append(dict(profileId=out.name,**query.negative(name,fn)))
    return dict(**counts,physicalMeshBounds=author['physicalMeshBounds'],queryAirEnvelope=g['bounds'],queryAirContainsNoGeometryAboveM=.65,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,sourceElements=len(meshes),supports=len(g['supports']),blockers=len(g['blockers']),decodedMeshAdmissionExtraMarginM=.001,numericFormatDeltas={k:max(e[k] for e in errors) for k in ['position','normal','uv']},formatPolicy='Format deltas do not bridge support gaps or clearance deficits. Actual decoded mesh admits all body/full-lane envelopes with1mm extra margin. Query air is containment only, not support/ceiling.'),negative,doc

def source_guard(proposal,choices):
    need(proposal['sourceRecords']==choices,'Original source/effect/witness rows changed')
    need(proposal['firstMeasuredContentId']=='TheCrust' and proposal['proposalOnly']['contentId']=='TheYellowHall' and proposal['proposalOnly']['profileId'] is None,'First-only measured boundary changed')
    need(proposal['protectedL9']['majorVentCount']==9 and proposal['protectedL9']['separateLesserFumarole'] and proposal['protectedL9']['cinderfallTerminalWall'] and not proposal['protectedL9']['directPartnerSourceEdge'],'L9 source constraints conflated')

def nonroute_guard(form):
    need([p['portId'] for p in form['ports']]==['port.gypsum-walk','port.vent-field'],'Original two edge associations changed')
    for name in ['landmark.crust-ridge','landmark.open-fringe']:
        a=next(a for a in form['anchors'] if a['anchorId']==name);need(a['role']=='landmark' and a['supportId'] is None,'Nonroute growth/fringe became standing support')

def records():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();proposal=dict(profile='artist-l9-first-mineral-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],priorAcceptedIndustrial=dict(producer=CFG['priorArtistProducer'],acceptance=CFG['priorAcceptance']),chosenIndependentIds=CFG['chosenIndependentIds'],firstMeasuredContentId='TheCrust',sourceRecords=choices,approachContexts=contexts,chosenPhysicalAliases=aliases,proposalOnly=CFG['proposalOnly'],protectedL9=dict(majorVentCount=9,separateLesserFumarole=True,ventAliasViews=['TheVentField','TheNineVents','TheVentMouth'],fireGateAndConditionalColdSeamPreserved=True,cinderfallTerminalWall=True,cinderfallFarTreeIsReturnSideView=True,directPartnerSourceEdge=False,sourceEffectsImplemented=False),sourceConstraints=['TheCrust is explicitly hard, cold and weight-bearing, with worn resting smoothness, shallow scuffs and dust in a low crust-ridge lee. Its two source directions are GypsumWalk and VentField. Conditional REST_TIME then hp=maxhp is automatic, exact and unexecuted.','YellowHall is a genuinely independent grown chamber with continuous floor/wall/vault and three distinct source directions. Its chandeliers have never held a flame; no chemistry, light dynamics or moving mineral is implemented.','Exactly nine major vents and the separate lesser Fumarole, alias chains, fire gate/cold seam, soft GypsumWalk, yielding ThinCrust/CanaryCrust and terminal Cinderfall remain distinct source constraints.'],acceptedArtInterpretation=['Exact TheCrustv1 gives pale worn shelf, low irregular ridge and readable finite fore-edge. Distant haze/terrain and cavern ceiling are NOT included as geometry or support.','Exact YellowHallv2 gives a continuous dry grown floor, fused columns/vault and flameless chandelier identity. Only source proposal; none of its geometry is built.'],proposedMeasurement=dict(TheCrust=P,TheYellowHall=CFG['proposalOnly']['newProposedInteriorM']),sourceLinePolicy='Canonical rows/line locations remain unchanged; exact original byte/line witnesses are separate.',reuse=dict(plannedComponentIds=CFG['proposalOnly']['plannedSharedModules'],measuredIndependentLocations=1,twoLocationReuseProved=False,wholeFormReuseProved=False),limits=CFG['limits']);source_guard(proposal,choices);dump(SRC/'source-choice.json',proposal);dump(LIB/'source-choice.json',proposal)
    native=read(OUT/'production-mesh.json')['meshes'];construction=read(OUT/'construction.json');physical=bounds([v for m in native for v in m['vertices']]);supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in construction['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']=='growth'];anchors=[dict(anchorId=n,role=r,position=p,supportId='support.centre') for n,r,p in [('story.centre','story',pt(0,2.4,0)),('approach.gypsum-walk','standing',pt(0,4.55,0)),('approach.vent-field','standing',pt(0,.25,0)),('standing.left','standing',pt(-.6,2.4,0)),('standing.right','standing',pt(.6,2.4,0))]];anchors.extend([dict(anchorId='landmark.crust-ridge',role='landmark',position=pt(1.7,2.4,.65),supportId=None),dict(anchorId='landmark.open-fringe',role='landmark',position=pt(2.64,.6,0),supportId=None)])
    ports=[dict(portId='port.gypsum-walk',kind='walk',position=pt(0,5.1,0),normal=dict(x=0,y=1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.gypsum-walk'),dict(portId='port.vent-field',kind='walk',position=pt(0,-.3,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.vent-field')]
    envelope=copy.deepcopy(physical);envelope['max']['h']=P['queryAirTopM'];geometry=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=envelope,floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',geometry)
    limits=CFG['limits']+['Two source-associated edge seams, not doors/walls; no outside support or source trigger. Other open edges and the visual fringe remain unsupported.','Empty above-mesh query air has no standing surface or ceiling; max.h3 bounds body queries only.'];form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L9'],referenceContentIds=['TheCrust'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=[dict(zoneId='empty.ridge-lee-drift',role='item-reserved',bounds=dict(min=pt(1.15,1.4,0),max=pt(1.32,3.4,.12)),contents=[])],limits=limits);nonroute_guard(form);dump(OUT/'archetype.json',form)
    author=dict(profile='artist-l9-first-mineral-authoring-v1',measurements=P,physicalMeshBounds=physical,queryAirEnvelope=envelope,queryAirPolicy='Only explicit supports/blockers have material meaning. Query max.h3 is bounded empty-air body containment; no ceiling or extra support.',queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheCrust'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,sourceExitAssociations=[dict(sourceExit=e,portId=ports[i]['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for i,e in enumerate(choices[0]['outgoingExits'])],incomingSourceExits=choices[0]['incomingExits'],originalEffects=choices[0]['originalEffects'],actualSourceWitnesses=choices[0]['actualExitLineWitnesses'],actualEffectWitnesses=choices[0]['actualEffectLineWitnesses'],sourceMechanics=dict(automaticConditionalRestTimeRetained=True,hpEqualsMaxOnEntryRetained=True,optionalRestSubstitution=False,implemented=False,emptyGeometryIsNotRestedLootedOrCleared=True),openEdgeRegions=[dict(portId=p['portId'],collarWidthM=2.4,collarDepthM=.3,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=p['position'],inwardApproachAnchorId=p['approachAnchorId'],inwardSetbackM=.55,externalSupportSupplied=False,doorOrWallSupplied=False) for p in ports],nonrouteGeometryRoles=['growth','edge'],limits=limits);dump(OUT/'authoring.json',author)
    previous=read(ROOT/'assets/room-archetypes/catalogue-v10.json');design=copy.deepcopy(previous);design.update(libraryVersion='a5-l9-mineral-first1',evidence=dict(kind='authored-candidate',label='One measured hard cold finite shelf; independent YellowHall proposal-only; all14 previous forms fixed',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheCrust');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Finite hard cold shelf, low blocking crust ridge and two distinct source-associated open edge lanes. Query air is not a roof/support. Automatic rest and all external counterparts remain unexecuted/unbuilt.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=e,portId=p['portId']) for e,p in zip(P['sourceExitIds'],ports)]);design['unresolved']=[u for u in design['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and 'TheCrust' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='mineral.crust.exterior-and-rest',contentIds=['TheCrust'],sourceExitIds=P['sourceExitIds'],code='UNBUILT_GYPSUM_WALK_VENT_FIELD_AND_REST',reason='Finite local shelf only. No external counterpart/footing, original entry rest, source entry, ridge climb, loose dust, chemistry/heat/air effect or provider.'));dump(ROOT/'assets/room-archetypes/catalogue-v11.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];entry=next(e for e in ledger['entries'] if e['contentId']=='TheCrust');entry['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=15;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Fifteen empty individual forms; TheCrust is the sole measured mineral pilot. YellowHall is proposal-only; no two-location or whole-form reuse proof.';ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheCrust')];ledger['l9MineralScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=CFG['activeProfileIds'],twoLocationReuseProved=False,wholeFormReuseProved=False);dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/'construction.json',SRC/'frozen-inputs.json',SRC/'source-choice.json',SRC/'materials/paint-source.json',LIB/'modules.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))+[Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'l6_frontages/build.py',OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json'];dump(OUT/'visual-manifest.json',dict(profile='artist-mineral-visual-closure-v1',queryGeometry=form['geometryRef'],physicalMeshBounds=physical,queryAirEnvelope=envelope,entry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))

def module_proof(doc):
    md=read(LIB/'modules.json');records={r['partId']:r for m in md['modules'] for r in m['primitiveRecords']};blob=(LIB/'production.bin').read_bytes();need(hashlib.sha256(blob).hexdigest()==md['sharedBufferSha256'],'Module buffer drift');expanded=0;unshared=0
    for m in md['modules']:need(m['nativeSourceBounds']==m['nativeProductionBounds'],'Simplification changed module bounds')
    for n in doc['nodes']:
        if 'mesh' not in n:continue
        rec=records[doc['meshes'][n['mesh']]['name']];primitive=doc['meshes'][n['mesh']]['primitives'][0];need({k:v for k,v in primitive.items() if k!='material'}==rec['primitive'] and 'scale' not in n and 'matrix' not in n,'Fixed accessor/proper instance changed');lo,hi=rec['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==rec['geometrySha256'],'Shared primitive bytes differ');expanded+=1;unshared+=hi-lo
    return dict(moduleTypes=len(md['modules']),rigidModuleInstances=len(read(OUT/'construction.json')['sharedInstances']),primitiveSignatures=len(records),accessorSignatures=4*len(records),expandedMeshNodes=expanded,sharedBufferBytes=len(blob),unsharedRawGeometryBytes=unshared,sharedBufferSha256=hashlib.sha256(blob).hexdigest(),scope='Within TheCrust only. Exact POSITION/NORMAL/UV/index signatures; second-location, whole-form, runtime memory/draw-call/FPS proof remains absent.')

def validate():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245 and ledger['passageDispositions']==base['passageDispositions'],'Coverage/source dispositions changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected aliases/relations/realms/families changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheCrust':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Original source/art/QA or older measurement changed')
    previous=read(ROOT/'assets/room-archetypes/catalogue-v10.json');design=read(ROOT/'assets/room-archetypes/catalogue-v11.json');need(design['archetypes'][:-1]==previous['archetypes'] and len(design['archetypes'])==15,'Fourteen earlier forms changed');need([b for b in design['contentBindings'] if b['contentId']!='TheCrust']==[b for b in previous['contentBindings'] if b['contentId']!='TheCrust'],'Other186 bindings changed');need(next(b for b in design['contentBindings'] if b['contentId']=='TheYellowHall')['archetypeId'] is None,'Proposal became second measured form')
    report,negative,doc=profile_proof(OUT,SRC/P['profileId']);instancing=module_proof(doc);form=read(OUT/'archetype.json');nonroute_guard(form);author=read(OUT/'authoring.json');need([a['sourceExit'] for a in author['sourceExitAssociations']]==choices[0]['outgoingExits'] and all(a['physicalBindingStatus']=='unbound' and not a['sourceTriggerBound'] and not a['sourceEffectsImplemented'] for a in author['sourceExitAssociations']),'Source route execution or association changed');need(author['localFloorId']==P['localFloorId'] and author['assemblyFloorId'] is None and author['nativeProviderFloorId'] is None,'Local floor became global/native');need(author['sourceMechanics']['automaticConditionalRestTimeRetained'] and not author['sourceMechanics']['optionalRestSubstitution'] and not author['sourceMechanics']['implemented'],'Automatic entry rest was optionalized or executed')
    _,actual=scene.read_scene(OUT/'production.gltf');geometry=read(OUT/'geometry.json')
    for zone in form['reservedZones']:
        need(zone['contents']==[],'Reservation populated');lo,hi=vec(zone['bounds']['min']),vec(zone['bounds']['max'])
        for b in geometry['blockers']:
            bb=decoded_bounds(actual[b['sourceIds'][0]]['vertices']);need(not np.all(np.minimum(hi,vec(bb['max']))-np.maximum(lo,vec(bb['min']))>0),'Empty reservation intersects actual structure')
    complexity=read(OUT/'complexity.json');need(complexity['curvedTriangles']=={'source':13824,'production':4608} and complexity['unchangedFlatTriangles']=={'source':36,'production':36},'Real curve/unchanged flat simplification account drift')
    for name,mat in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda mat=mat:query.validate_transform(mat)))
    proposal=read(LIB/'source-choice.json');source_guard(proposal,choices)
    for name,change in [('automatic-rest-not-optional',lambda x:x['sourceRecords'][0]['originalEffects'][0].update(trigger='action')),('yellow-hall-remains-proposal-only',lambda x:x['proposalOnly'].update(profileId='invented-native')),('nine-major-vents-not-ten',lambda x:x['protectedL9'].update(majorVentCount=10)),('no-terminal-wall-opening',lambda x:x['protectedL9'].update(cinderfallTerminalWall=False)),('no-partner-shortcut',lambda x:x['protectedL9'].update(directPartnerSourceEdge=True))]:
        bad=copy.deepcopy(proposal);change(bad);negative.append(query.negative(name,lambda bad=bad:source_guard(bad,choices)))
    bad=copy.deepcopy(form);next(a for a in bad['anchors'] if a['anchorId']=='landmark.crust-ridge')['role']='standing';negative.append(query.negative('ridge-landmark-not-standing',lambda:nonroute_guard(bad)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-change',lambda:query.source_catalogue_identity(lf.replace(b'TheCrust',b'TheCrusx',1),digest)));negative.append(query.negative('positive-support-gap',lambda:need(strict_rectangle_cover([0,0,1,1],[(0,0,.5,1),(.500000000001,0,1,1)]),'Positive gap must refuse')))
    for svg in (SRC/'materials').glob('*.svg'):ET.parse(svg)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Manual authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Actually inspected image changed')
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=619,canonicalEntries=187,passageDispositions=245,measuredIndependentLocations=1,proposalOnlyIndependentLocations=1,chosenIndependentSourceLocations=2,profile=report,withinProfileInstancing=instancing,negativeCases=negative,sourceCatalogueLfCrlfEquivalent=True,twoLocationReuseProved=False,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]));print(json.dumps(dict(result='pass',firstProfile='TheCrust',frozenPaths=619,directedPaths=len(report['localDirectedPaths']),negativeCases=len(negative),primitiveSignatures=instancing['primitiveSignatures'])))

def main():
    p=argparse.ArgumentParser();p.add_argument('--records-only',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args()
    if not a.check_only:records()
    if not a.records_only:validate()
if __name__=='__main__':main()
