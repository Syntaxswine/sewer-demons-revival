"""Complete independent mineral pair: exact source, mesh and public-boundary authoring proofs."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,CRUST,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l9-mineral-complete-v1';FIRSTSRC=ROOT/'art-source/room-archetypes/l9-mineral-first-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('mineral_pair_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require


def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))

def frozen_check():
    files=read(SRC/'frozen-inputs.json')['files'];need(len(files)==673,'Expected673 fixed earlier Artist paths')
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
    g=read(out/'geometry.json');form=read(out/'archetype.json');doc,meshes=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes'];negative=[];errors=[];setbacks={p['portId']:p['inwardSetbackM'] for p in P['portMeasurements']};need(set(meshes)=={m['id'] for m in native}=={m['sourceId'] for m in g['sourceElements']},'Actual/native/source IDs differ')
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
    hub=vec(next(a for a in form['anchors'] if a['anchorId']=='story.centre')['position'])
    for f in standing:
        for t in standing:
            u,v=vec(f['position']),vec(t['position']);points=[u,v] if u[0]==v[0] or u[1]==v[1] else [u,hub,v]
            for a,b in zip(points,points[1:]):
                for r,h in [(.25,1.75),(.5,2.4)]:
                    corridor(a,b,r,h,g['blockers'],query_rects);corridor(a,b,r,h);corridor(a,b,r,h,margin=.001)
            if f['anchorId']!=t['anchorId']:routes.append(dict(fromAnchorId=f['anchorId'],toAnchorId=t['anchorId'],fromPoint=u.tolist(),toPoint=v.tolist(),pathPoints=[p.tolist() for p in points],ordinaryBodyHeightM=1.75,laneWidthM=1.,laneHeightM=2.4,scope='Within Hall only; axis-aligned measured paths through its own central standing region, not a new source junction or external route.'))
    ports=[]
    for port in form['ports']:
        anchor=next(a for a in form['anchors'] if a['anchorId']==port['approachAnchorId']);inside=vec(anchor['position']);plane=vec(port['position']);normal=np.array([port['normal']['x'],port['normal']['y'],0]);need(abs(np.dot(plane-inside,normal)-setbacks[port['portId']])<1e-9 and np.linalg.norm(np.cross(plane-inside,normal))<1e-9,'Port plane/normal/inward setback differs');named=decoded_floor_rectangles([s for s in g['supports'] if s['id']==port['supportId']],meshes);need(strict_rectangle_cover([inside[0]-.501,inside[1]-.501,inside[0]+.501,inside[1]+.501],named),'Full lane is not inside its named pad');need(not strict_rectangle_cover([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],rects),'Unmatched plane gained support')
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
            points=[np.array(p)@r.T+translation for p in route['pathPoints']]
            for u,v in zip(points,points[1:]):
                for rr,hh in [(.25,1.75),(.5,2.4)]:corridor(u,v,rr,hh,blockers,moved,.001)
        for port in ports:
            inside=port['inside']@r.T+translation;plane=port['plane']@r.T+translation;normal=port['normal']@r.T;need(abs(np.dot(plane-inside,normal)-setbacks[port['portId']])<1e-9,'Transformed port/setback changed');need(not strict_rectangle_cover([plane[0]-.5,plane[1]-.5,plane[0]+.5,plane[1]+.5],moved),'Transformed unmatched plane gained support')
            for rr,hh in [(.25,1.75),(.5,2.4)]:need(strict_clear(inside,plane,blockers,rr+.001,hh+.001) and strict_clear(plane,inside,blockers,rr+.001,hh+.001),'Transformed own-side envelope blocked')
    counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==read(out/'authoring.json')['physicalMeshBounds'],'Source/production native bounds changed');need(.30<counts['productionFraction']<.40,'Actual curved reduction plus retained flat-member cost outside declared bound')
    for q,path in [('source',source_dir),('production',out)]:need(sum(len(m['triangles']) for m in read(path/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Measured triangles disagree')
    for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual input drift '+f['path'])
    centre=hub;front=vec(next(a for a in form['anchors'] if a['anchorId']=='approach.castle-gate')['position']);thin=dict(bounds=dict(min=pt(-.6,.63,2.),max=pt(.6,.6301,2.04)));need(strict_clear(front,centre,[thin],.25,1.75),'Ordinary body control failed')
    tests=[('above-body-full-lane-blocker',lambda:need(strict_clear(front,centre,[thin],.5,2.4),'Full declared lane must refuse high thin solid')),('unmatched-front-plane',lambda:need(strict_rectangle_cover([-.5,-.8,.5,.2],rects),'No outside footing')),('unbuilt-hoard-counterpart',lambda:need(strict_rectangle_cover([2.2,4.3,3.2,5.3],rects),'No side exterior support')),('closed-left-grown-wall',lambda:need(strict_clear(centre,[-2.3,4.8,0],actual_blockers,.25,1.75),'Grown wall/cove blocks body')),('roof-is-not-standing-support',lambda:need(any(s['surfaceH']==4.9 for s in g['supports']),'No standing support on roof'))]
    for port in ports:
        height=2.8 if port['portId']=='port.sulphur-hoard' else 3.4;tests.append(('aperture-refuses-taller-envelope.'+port['portId'],lambda p=port,h=height:need(strict_clear(p['inside'],p['plane'],actual_blockers,.5,h),'Measured opening denies taller envelope')))
    for name,fn in tests:negative.append(dict(profileId=out.name,**query.negative(name,fn)))
    return dict(**counts,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,sourceElements=len(meshes),supports=len(g['supports']),blockers=len(g['blockers']),decodedMeshAdmissionExtraMarginM=.001,numericFormatDeltas={k:max(e[k] for e in errors) for k in ['position','normal','uv']},formatPolicy='Reported format deltas do not bridge a support gap, blocker or headroom deficit. All admissions also pass actual decoded mesh with1mm extra margin.'),negative,doc


def incoming_passage_evidence(cat,selected):
    original=ROOT/'source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer9-sulphur-deep.twee';lines=original.read_bytes().splitlines(keepends=True);starts=[(i,line.split()[1].decode('utf-8')) for i,line in enumerate(lines) if line.startswith(b':: ')];blocks={cid:(i,starts[j+1][0] if j+1<len(starts) else len(lines)) for j,(i,cid) in enumerate(starts)};incoming=[e for e in cat['exits'] if e['toContentId']=='TheYellowHall'];result=[]
    for cid in dict.fromkeys(e['passageId'] for e in incoming):
        a,b=blocks[cid];raw=b''.join(lines[a:b]);passage=next(p for p in cat['passages'] if p['passageId']==cid);exits=[e for e in cat['exits'] if e['passageId']==cid];effects=[e for e in cat['effects'] if e['passageId']==cid];witnesses=[];effectWitnesses=[]
        for e in exits:
            token=('<<goto "'+e['targetPassageId']+'">>').encode();hits=[(i+1,l) for i,l in enumerate(lines) if a<=i<b and token in l];same=[row for row in exits if row['targetPassageId']==e['targetPassageId']];need(len(hits)==len(same),'Original duplicate goto count differs');number,line=hits[same.index(e)];need(e['source']['line']-number==1,'Observed incoming C1 body-line offset changed');witnesses.append(dict(sourceExitId=e['exitId'],actualOriginalLine=number,exactOriginalLine=line.decode('utf-8'),originalLineSha256=hashlib.sha256(line).hexdigest(),inheritedCatalogueLine=e['source']['line'],catalogueMinusActual=e['source']['line']-number))
        for e in effects:
            token=('<<'+e['macro']+' '+e['source']+'>>').encode('utf-8');hits=[(i+1,l) for i,l in enumerate(lines) if a<=i<b and token in l];same=[row for row in effects if row['macro']==e['macro'] and row['source']==e['source']];need(len(hits)==len(same),'Original duplicate effect count differs');number,line=hits[same.index(e)];need(e['line']-number==1,'Observed incoming C1 effect-line offset changed');effectWitnesses.append(dict(sourceEffectId=e['effectId'],actualOriginalLine=number,exactOriginalLine=line.decode('utf-8'),originalLineSha256=hashlib.sha256(line).hexdigest(),inheritedCatalogueLine=e['line'],catalogueMinusActual=e['line']-number))
        result.append(dict(passageId=cid,classification=passage['classification'],sourceFile=ref(original),span=dict(startLine=a+1,endLine=b),spanSha256=hashlib.sha256(raw).hexdigest(),fullOriginalText=raw.decode('utf-8'),sourceExits=exits,sourceEffects=effects,exitLineWitnesses=witnesses,effectLineWitnesses=effectWitnesses,sourceEffectsImplemented=False,physicalCounterpartSupplied=False))
    need({r['passageId'] for r in result}=={'TheCastleGate','TheSulphurHoard','TheCourt','TheCourtCleared'},'Hall incoming passage/state identities changed');return result
def source_guard(proposal,choices,cat,selected):
    need(proposal['sourceRecords']==choices and proposal['incomingHallPassageEvidence']==incoming_passage_evidence(cat,selected),'Original source/effects/conditions/witnesses changed')
    need(proposal['measuredIndependentIds']==['TheCrust','TheYellowHall'] and proposal['protectedL9']['majorVentCount']==9 and proposal['protectedL9']['separateLesserFumarole'] and proposal['protectedL9']['cinderfallTerminalWall'] and not proposal['protectedL9']['directPartnerSourceEdge'],'Independent source or protected L9 relation changed')
def nonroute_guard(form):
    need([p['portId'] for p in form['ports']]==[p['portId'] for p in P['portMeasurements']],'Original three source associations changed')
    for cid in ['landmark.grown-vault','landmark.fused-column']:
        a=next(a for a in form['anchors'] if a['anchorId']==cid);need(a['role']=='landmark' and a['supportId'] is None,'High growth became standing source support')
def records():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();original=read(FIRSTSRC/'source-choice.json');proposal=copy.deepcopy(original);proposal.update(profile='artist-complete-independent-mineral-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],priorAcceptance=CFG['priorAcceptance'],measuredIndependentIds=CFG['chosenIndependentIds'],sourceRecords=choices,approachContexts=contexts,chosenPhysicalAliases=aliases,incomingHallPassageEvidence=incoming_passage_evidence(cat,selected));proposal.pop('proposalOnly',None);proposal.pop('firstMeasuredContentId',None);proposal['acceptedArtInterpretation']=['Exact Crustv1 and its accepted native shelf remain unchanged. Physical low shelf/query-air h3 distinction stays intact.','Exact YellowHallv2 supports continuous grown floor/wall/vault and fused columns; its furniture/chandeliers/fine ornament remain unbuilt. New9.6m Hall dimensions and3 opening orientations are authored interpretation.'];proposal['proposedMeasurement']=dict(TheCrust=read(CRUST/'authoring.json')['measurements'],TheYellowHall=P);proposal['reuse']=dict(commonModuleIds=CFG['sharedModuleIds'],measuredIndependentLocations=2,wholeFormReuseProved=False,scope='Actual shared basal/threshold accessor proof follows separately. No adjacency or shared world floor.');proposal['limits']=CFG['limits'];source_guard(proposal,choices,cat,selected);dump(SRC/'source-choice.json',proposal);dump(LIB/'source-choice.json',proposal)
    native=read(OUT/'production-mesh.json')['meshes'];construction=read(OUT/'construction.json');physical=bounds([v for m in native for v in m['vertices']]);supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in construction['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor'];anchors=[dict(anchorId='story.centre',role='story',position=pt(0,4.8,0),supportId='support.longitudinal')]+[dict(anchorId=p['anchorId'],role='standing',position=p['approach'],supportId=p['supportId']) for p in P['portMeasurements']]+[dict(anchorId='standing.'+side,role='standing',position=pt(x,4.8,0),supportId='support.longitudinal') for side,x in [('left',-.4),('right',.4)]];anchors.extend([dict(anchorId='landmark.grown-vault',role='landmark',position=pt(0,4.8,4.9),supportId=None),dict(anchorId='landmark.fused-column',role='landmark',position=pt(2.3,2.6,3.5),supportId=None)])
    ports=[dict(portId=p['portId'],kind='walk',position=p['position'],normal=p['normal'],clearWidthM=1.,clearHeightM=2.4,supportId=p['supportId'],approachAnchorId=p['anchorId']) for p in P['portMeasurements']];g=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=physical,floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',g)
    zones=[dict(zoneId='empty.furniture',role='item-reserved',bounds=dict(min=pt(-1.7,3.8,0),max=pt(-1.25,5.8,1.1)),contents=[])]+[dict(zoneId='empty.chandelier-'+str(i),role='item-reserved',bounds=dict(min=pt(-.45,y-.4,3.3),max=pt(.45,y+.4,4.3)),contents=[]) for i,y in enumerate([2.4,7.2])];form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L9'],referenceContentIds=['TheYellowHall'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=zones,limits=CFG['limits']);nonroute_guard(form);dump(OUT/'archetype.json',form)
    author=dict(profile='artist-complete-mineral-hall-authoring-v1',measurements=P,physicalMeshBounds=physical,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheYellowHall'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,sourceExitAssociations=[dict(sourceExit=e,portId=ports[i]['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for i,e in enumerate(choices[1]['outgoingExits'])],incomingSourceExits=choices[1]['incomingExits'],incomingPassageEvidence=proposal['incomingHallPassageEvidence'],originalEffects=choices[1]['originalEffects'],actualSourceWitnesses=choices[1]['actualExitLineWitnesses'],actualEffectWitnesses=choices[1]['actualEffectLineWitnesses'],sourceMechanics=dict(implemented=False,firstShelfAutomaticRestPreserved=True,restNotCarriedToHall=True,emptyArchitectureIsNotSourceStateOutcome=True),physicalApertures=[dict(portId=p['portId'],physicalWidthM=2.,physicalSpringM=2.5,physicalCrownM=2.7 if p['portId']=='port.sulphur-hoard' else 3.3,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=p['position'],inwardApproachAnchorId=p['anchorId'],inwardSetbackM=p['inwardSetbackM'],collarDepthM=.3,externalSupportSupplied=False) for p in P['portMeasurements']],supportPolicy='Finite mesh-backed core/central collar and side-approach regions. Unused.2m wings of the front/back physical collars are conservatively not admitted as query support; no missing art/floor is implied.',grownContinuity='Fused overlapping cove/columns/wall/vault solids with one coherent world-projected original master skin. New Hall-only phase skins preserve unchanged old shared UVs at threshold contacts; no brick/mortar joints or copied shelf ridge.',limits=CFG['limits']);dump(OUT/'authoring.json',author)
    previous=read(ROOT/'assets/room-archetypes/catalogue-v11.json');design=copy.deepcopy(previous);design.update(libraryVersion='a5-l9-mineral-complete1',evidence=dict(kind='authored-candidate',label='Two independent mineral sources with measured basal/threshold reuse; all15 earlier forms immutable',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheYellowHall');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Independent continuous grown Hall, three source-associated local approaches and immutable basal/threshold component reuse. All exteriors, source entry/effects, furniture/chandeliers and chemistry remain unbound.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=e,portId=p['portId']) for e,p in zip(P['sourceExitIds'],ports)]);design['unresolved']=[u for u in design['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and 'TheYellowHall' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='mineral.hall.exteriors-and-contents',contentIds=['TheYellowHall'],sourceExitIds=P['sourceExitIds'],code='UNBUILT_GATE_HOARD_COURT_AND_CONTENTS',reason='Only local measured Hall openings/approaches. No fire permission, reciprocal/external support, direct Crust route, source state, furnishings/cast, heat/chemistry/light or native provider.'));dump(ROOT/'assets/room-archetypes/catalogue-v12.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];entry=next(e for e in ledger['entries'] if e['contentId']=='TheYellowHall');entry['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=16;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Sixteen empty individual forms; independent Crust/YellowHall component reuse is measured, not a whole-form, native/renderer or source-entry adoption.';ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheYellowHall')];ledger['scopeHistoryPolicy']='Inherited earlier Scope records describe their fixed historical checkpoints; current addition is l9CompleteScope.';ledger['l9CompleteScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=CFG['activeProfileIds'],wholeFormReuseProved=False);dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[CRUST/'production.gltf',ROOT/CFG['fixedFirst']['moduleRecords']['path']]+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json','unique-geometry.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/'construction.json',SRC/'frozen-inputs.json',SRC/'source-choice.json',SRC/'materials/paint-source.json',LIB/'shared-origin.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))+[Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[OLD/'l9_mineral_first/build.py',ROOT/'art-source/room-archetypes/l9-mineral-first-v1/construction.json',OLD/'l6_frontages/build.py',OLD/'service_cells/build.py',OLD/'service_cells/scene_io.py',ROOT/'art-source/room-archetypes/l6-frontages-v1/construction.json',ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json'];dump(OUT/'visual-manifest.json',dict(profile='artist-complete-mineral-visual-closure-v1',queryGeometry=form['geometryRef'],physicalMeshBounds=physical,entry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=CFG['limits']))

def reuse_proof(doc):
    origin=CFG['fixedFirst'];md=read(ROOT/origin['moduleRecords']['path']);records={r['partId']:r for m in md['modules'] for r in m['primitiveRecords']};common={r['partId']:r for m in md['modules'] if m['moduleId'] in CFG['sharedModuleIds'] for r in m['primitiveRecords']};oldblob=(ROOT/origin['sharedBuffer']['path']).read_bytes();need(hashlib.sha256(oldblob).hexdigest()==origin['sharedBuffer']['sha256'],'Original buffer changed');oldDoc,oldScene=scene.read_scene(CRUST/'production.gltf');need(doc['bufferViews'][:len(oldDoc['bufferViews'])]==oldDoc['bufferViews'] and doc['accessors'][:len(oldDoc['accessors'])]==oldDoc['accessors'],'Old accessor/view records edited');used=set();expanded=0;nodes=0
    for node in doc['nodes']:
        if 'mesh' not in node or not node['extras']['fixedFirstBuffer']:continue
        part=node['extras']['sharedPartId'];rec=common[part];primitive=doc['meshes'][node['mesh']]['primitives'][0];need({k:v for k,v in primitive.items() if k!='material'}==rec['primitive'] and 'scale' not in node and 'matrix' not in node,'Shared P/N/UV/index or rigid placement changed');lo,hi=rec['byteRange'];need(hashlib.sha256(oldblob[lo:hi]).hexdigest()==rec['geometrySha256']==node['extras']['geometrySha256'],'Shared record bytes differ');used.add(part);expanded+=hi-lo;nodes+=1
    need(used==set(common) and len(common)==2 and nodes==5,'Actual common module use differs');oldused=set()
    for node in oldDoc['nodes']:
        if 'mesh' not in node:continue
        part=oldDoc['meshes'][node['mesh']]['name']
        if part in common:need({k:v for k,v in oldDoc['meshes'][node['mesh']]['primitives'][0].items() if k!='material'}==common[part]['primitive'],'First export differs from common signature');oldused.add(part)
    need(oldused==used,'No actual two-source shared signatures');unique=read(OUT/'unique-geometry.json');blob=(OUT/'production-unique.bin').read_bytes();need(hashlib.sha256(blob).hexdigest()==unique['buffer']['sha256'],'Unique buffer drift');uniqueNodes=[n for n in doc['nodes'] if 'mesh' in n and not n['extras']['fixedFirstBuffer']];ur={r['partId']:r for r in unique['records']};need({n['name'] for n in uniqueNodes}==set(ur),'Unreachable unique geometry');ao=len(oldDoc['accessors'])
    for n in uniqueNodes:
        rec=ur[n['name']];p=doc['meshes'][n['mesh']]['primitives'][0];need(p['indices']==rec['primitive']['indices']+ao and p['attributes']=={k:v+ao for k,v in rec['primitive']['attributes'].items()},'Unique accessor mapping differs');lo,hi=rec['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==rec['geometrySha256'],'Unique geometry bytes differ');need(not any(k in n for k in ['scale','matrix','rotation','translation']),'World-authored unique node has extra transform')
    commonBytes=sum(r['byteRange'][1]-r['byteRange'][0] for r in common.values());need(sum(r['byteRange'][1]-r['byteRange'][0] for r in ur.values())==len(blob),'Unused unique bytes');return dict(twoSourceComponentReuseProved=True,commonModuleTypes=2,commonPrimitiveSignatures=2,commonAccessorSignatures=8,actualCommonGeometryBytes=commonBytes,wholeReachableOriginalBufferBytes=len(oldblob),originalBufferBytesUnusedByHall=len(oldblob)-commonBytes,uniqueHallBufferBytes=len(blob),uniqueHallPrimitiveRecords=len(ur),sharedHallMeshNodes=nodes,expandedSharedHallGeometryBytes=expanded,totalHallReachableBufferBytes=len(oldblob)+len(blob),expandedHallRawGeometryBytes=expanded+len(blob),newUniqueWorldProjectedUvs=True,wholeFormReuseProved=False,performanceProved=False,scope='Direct exact original-buffer/accessor reuse across independent sources. All new grown geometry is unique world-space data, even where construction templates repeat. Reachable old unused bytes are a real cost, not hidden savings.')

def material_phase_proof(doc):
    from PIL import Image
    _,meshes=scene.read_scene(OUT/'production.gltf');textures=[np.array(Image.open((OUT/i['uri']).resolve()).convert('RGB')) for i in doc['images']];master=textures[0];samples=[];weights=[[.173,.281,.546],[.307,.129,.564],[.421,.257,.322],[.109,.688,.203],[.229,.437,.334],[.587,.191,.222]]
    def pixel(texture,uv):return texture[int(np.floor((uv[1]%1)*512))%512,int(np.floor((uv[0]%1)*512))%512]
    for mid,m in meshes.items():
        if not mid.startswith(('floor.','collar.')):continue
        texture=textures[doc['textures'][doc['materials'][m['materialIndex']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
        for face in m['triangles']:
            if not np.all(m['vertices'][face,2]==0) or np.cross(m['vertices'][face[1]]-m['vertices'][face[0]],m['vertices'][face[2]]-m['vertices'][face[0]])[2]<=0:continue
            for weight in weights:
                uv=np.array(weight)@m['uv'][face];p=np.array(weight)@m['vertices'][face];world=np.array([(p[0]+2.4)/4.8+.4*p[2]/5.2,p[1]/4.8+.9*p[2]/5.2]);need(np.array_equal(pixel(texture,uv),pixel(master,world)),'Actual shared floor/threshold material phase differs '+mid);samples.append(dict(meshId=mid,actualUv=uv.tolist(),masterWorldUv=world.tolist()))
    need(len(samples)==60,'Expected60 actual top-face phase samples');return dict(result='pass',actualDecodedTopFaceSamples=60,allSharedFloorThresholdSampleColoursMatchOneWorldMaster=True,oldGeometryAndUvBuffersUnchanged=True,policy='Hall-only original phase skins preserve exact old UV accessors. Nearest periodic512px sample evidence, not final filtering/tiling or renderer conformance.',samples=samples)


def growth_fusion_proof():
    counts=read(OUT/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds'],'Fusion source/production physical bounds differ')
    reports=[];production_roof=None
    def union_checker(candidates):
        data=[]
        for mesh in candidates:
            vertices=np.asarray(mesh['vertices']);tri=vertices[np.asarray(mesh['triangles'])];n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n/=np.linalg.norm(n,axis=1)[:,None];data.append((vertices.min(0),vertices.max(0),tri[:,0],n))
        lo=np.array([d[0] for d in data]);hi=np.array([d[1] for d in data])
        def contains(p):
            indices=np.flatnonzero(np.all((p>lo)&(p<hi),axis=1))
            return any(np.all(np.einsum('ij,ij->i',p-data[i][2],data[i][3])<0) for i in indices)
        return contains
    for quality in ['source','production']:
        if quality=='source':meshes={m['id']:m for m in read(SRC/P['profileId']/'source-mesh.json')['meshes']}
        else:_,meshes=scene.read_scene(OUT/'production.gltf')
        roof=union_checker([m for name,m in meshes.items() if name.startswith('vault.')]);floor=union_checker([m for name,m in meshes.items() if name.startswith(('floor.','cove.'))]);counts=dict(rootCapPoints=0,headCapPoints=0)
        for name,mesh in meshes.items():
            if not name.startswith('column.'):continue
            vertices=np.asarray(mesh['vertices']);kind='rootCapPoints' if name.endswith('.column.frustum-0') else 'headCapPoints' if name.endswith('.column.frustum-6') else None
            if kind is None:continue
            h=vertices[:,2].min() if kind=='rootCapPoints' else vertices[:,2].max();points=np.unique(vertices[vertices[:,2]==h],axis=0);check=floor if kind=='rootCapPoints' else roof
            for point in points:need(check(point),'Column cap is not strictly embedded in actual floor/cove or vault '+name)
            counts[kind]+=len(points)
        reports.append(dict(quality=quality,**counts,allCapVerticesStrictlyInsideActualConvexSolidUnion=True))
        if quality=='production':production_roof=roof
    negative=query.negative('old-exposed-column-head-refused',lambda:need(production_roof(np.array([1.85,2.6,3.7])),'Old flat head point is outside actual roof volume'))
    return dict(result='pass',qualities=reports,sourceAndProductionBoundsUnchanged=True,method='Every top/bottom ring vertex strictly inside actual convex floor/cove or vault union; zero positive epsilon. This proves sampled cap burial, not whole-form manifold/structural/provider conformance.'),negative


def validate():
    frozen_check();cat,selected,choices,contexts,aliases=source_data();base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245 and ledger['passageDispositions']==base['passageDispositions'],'Original coverage/dispositions changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected source/art classification changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheYellowHall':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Original source/art/previous measurement changed')
    previous=read(ROOT/'assets/room-archetypes/catalogue-v11.json');design=read(ROOT/'assets/room-archetypes/catalogue-v12.json');need(design['archetypes'][:-1]==previous['archetypes'] and len(design['archetypes'])==16,'Fifteen previous form bodies changed');need([b for b in design['contentBindings'] if b['contentId']!='TheYellowHall']==[b for b in previous['contentBindings'] if b['contentId']!='TheYellowHall'],'Other186 bindings changed');report,negative,doc=profile_proof(OUT,SRC/P['profileId']);reuse=reuse_proof(doc);paint=material_phase_proof(doc);fusion,fusionNegative=growth_fusion_proof();negative.append(fusionNegative);form=read(OUT/'archetype.json');nonroute_guard(form);author=read(OUT/'authoring.json');need(author['localFloorId']==P['localFloorId'] and author['assemblyFloorId'] is None and author['nativeProviderFloorId'] is None,'Local floor became shared/native');need([a['sourceExit'] for a in author['sourceExitAssociations']]==choices[1]['outgoingExits'] and all(a['physicalBindingStatus']=='unbound' and not a['sourceTriggerBound'] and not a['sourceEffectsImplemented'] for a in author['sourceExitAssociations']),'Source association or authority changed')
    _,actual=scene.read_scene(OUT/'production.gltf');g=read(OUT/'geometry.json')
    for z in form['reservedZones']:
        need(z['contents']==[],'Contents instantiated');lo,hi=vec(z['bounds']['min']),vec(z['bounds']['max'])
        for b in g['blockers']:
            bb=decoded_bounds(actual[b['sourceIds'][0]]['vertices']);need(not np.all(np.minimum(hi,vec(bb['max']))-np.maximum(lo,vec(bb['min']))>0),'Empty reservation intersects actual solid')
    complexity=read(OUT/'complexity.json');need(complexity['source']['triangles']==37732 and complexity['production']['triangles']==12580 and complexity['unchangedFlatTriangles']=={'source':228,'production':228},'Honest reduction account changed')
    for name,mat in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda mat=mat:query.validate_transform(mat)))
    proposal=read(LIB/'source-choice.json');source_guard(proposal,choices,cat,selected)
    for name,change in [('original-shelf-rest-not-optional',lambda x:x['sourceRecords'][0]['originalEffects'][0].update(trigger='action')),('court-cleared-not-a-second-room',lambda x:next(p for p in x['incomingHallPassageEvidence'] if p['passageId']=='TheCourtCleared').update(classification='place')),('court-original-gate-not-erased',lambda x:next(p for p in x['incomingHallPassageEvidence'] if p['passageId']=='TheCourt')['sourceExits'][0].update(conditions=[])),('major-vents-remain-nine',lambda x:x['protectedL9'].update(majorVentCount=10)),('no-direct-crust-shortcut',lambda x:x['protectedL9'].update(directPartnerSourceEdge=True))]:
        bad=copy.deepcopy(proposal);change(bad);negative.append(query.negative(name,lambda bad=bad:source_guard(bad,choices,cat,selected)))
    bad=copy.deepcopy(form);next(a for a in bad['anchors'] if a['anchorId']=='landmark.grown-vault')['role']='standing';negative.append(query.negative('vault-is-not-standing-floor',lambda:nonroute_guard(bad)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-change',lambda:query.source_catalogue_identity(lf.replace(b'TheYellowHall',b'TheYellowHalm',1),digest)));negative.append(query.negative('positive-support-gap',lambda:need(strict_rectangle_cover([0,0,1,1],[(0,0,.5,1),(.500000000001,0,1,1)]),'Positive gap must refuse')))
    for p in (SRC/'materials').glob('*.svg'):ET.parse(p)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Visual review authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Actually inspected image changed')
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=673,canonicalEntries=187,passageDispositions=245,measuredIndependentLocations=2,newHall=report,actualComponentReuse=reuse,materialPhaseEvidence=paint,growthFusionEvidence=fusion,negativeCases=negative,sourceCatalogueLfCrlfEquivalent=True,wholeFormReuseProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]));print(json.dumps(dict(result='pass',frozenPaths=673,directedHallPaths=len(report['localDirectedPaths']),negativeCases=len(negative),reuse=reuse)))
def main():
    p=argparse.ArgumentParser();p.add_argument('--records-only',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args()
    if not a.check_only:records()
    if not a.records_only:validate()
if __name__=='__main__':main()
