"""Complete independent organic pair: sources, query records and measured visual closure."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json,sys,xml.etree.ElementTree as ET
import numpy as np
from build import ROOT,SRC,LIB,CFG,P,OUT,pt,vec,bounds,rotation,dump,sha,read
OLD=ROOT/'tools/art/room-archetypes';DOC=ROOT/'docs/art/room-archetypes/l7-organic-complete-v1';FIRSTSRC=ROOT/'art-source/room-archetypes/l7-organic-first-v1';SURGERY=ROOT/'assets/room-archetypes/surgery-bone-cell-v1';sys.path.insert(0,str(OLD))
import check_authoring as query
from review_page import check_html
spec=importlib.util.spec_from_file_location('organic_pair_scene_reader',OLD/'service_cells/scene_io.py');scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=query.require
def ref(p):return dict(path=p.relative_to(ROOT).as_posix(),sha256=sha(p))
def decoded_bounds(points):
    values=np.asarray(points);return dict(min=dict(zip(['x','y','h'],map(float,values.min(0)))),max=dict(zip(['x','y','h'],map(float,values.max(0)))))
def frozen_check():
    files=read(SRC/'frozen-inputs.json')['files'];need(len(files)==456,'Expected456 frozen Artist files')
    for f in files:need(sha(ROOT/f['path'])==f['sha256'],'Accepted Artist bytes changed '+f['path'])

def source_data():
    cat=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json');selected={r['contentId']:r for r in selection['selected']};query.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),selection['catalogue']['sha256']);choices=[]
    for cid in CFG['chosenIndependentIds']:
        r=selected[cid];s=r['source'];original=ROOT/'source/original/twine'/s['commit']/s['path'];raw=original.read_bytes();lines=raw.splitlines(keepends=True);part=b''.join(lines[s['span']['startLine']-1:s['span']['endLine']]);need(sha(original)==s['fileSha256'] and hashlib.sha256(part).hexdigest()==s['passageSha256'] and part==(ROOT/s['snapshotPath']).read_bytes(),'Exact original file/span/snapshot changed')
        for k in ['image','record']:need(sha(ROOT/r[k]['path'])==r[k]['sha256'],'Selected original art/QA changed')
        need(r['physicalLocationId']==cid,'Independent source identity lost');exits=[e for e in cat['exits'] if e['fromContentId']==cid];effects=[e for e in cat['effects'] if e['passageId']==cid]
        def witnesses(rows,effect=False):
            result=[]
            for e in rows:
                token=('<<'+e['macro']+' '+e['source']+'>>').encode('utf-8') if effect else ('<<goto "'+e['targetPassageId']+'">>').encode('utf-8');found=[(i+1,line) for i,line in enumerate(lines) if s['span']['startLine']<=i+1<=s['span']['endLine'] and token in line];need(len(found)==1,'Unique exact original witness missing');number,line=found[0];indexed=e['line'] if effect else e['source']['line'];result.append({('sourceEffectId' if effect else 'sourceExitId'):e['effectId'] if effect else e['exitId'],**dict(actualOriginalLine=number,originalLineSha256=hashlib.sha256(line).hexdigest(),exactOriginalLine=line.decode('utf-8'),inheritedCatalogueLine=indexed,catalogueMinusActual=indexed-number)})
            return result
        choices.append(dict(contentId=cid,selectedArt=r,fullOriginalFile=ref(original),outgoingExits=exits,incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=effects,actualExitLineWitnesses=witnesses(exits),actualEffectLineWitnesses=witnesses(effects,True)))
    need(choices==read(FIRSTSRC/'source-choice.json')['sourceRecords'],'Complete inherited source records changed')
    text=(ROOT/selected['TheStillborn']['source']['snapshotPath']).read_text(encoding='utf-8');need('Nothing\nflexes or weeps or breathes' in text and 'never opened and never will' in text and '<<if $hp lt $maxhp>><<run setup.passTime(setup.REST_TIME)>><</if>><<set $hp to $maxhp>>' in text,'Dead tissue/false valve/automatic entry mechanics changed')
    need([e['toContentId'] for e in choices[1]['outgoingExits']]==['TheBoneLoom','TheCloaca'] and choices[0]['outgoingExits'][0]['precedingActionEffects']==['8'],'Distinct source routes/decline effect changed')
    need(not any(e['fromContentId']=='TheBoneLoom' and e['toContentId']=='TheStillborn' for e in cat['exits']),'Invented reciprocal BoneLoom edge');need(not any({e['fromContentId'],e['toContentId']}=={'TheSurgery','TheStillborn'} for e in cat['exits']),'Invented Surgery shortcut')
    contexts=[]
    for cid in ['TheCloaca','TheBoneLoom']:
        r=selected[cid];s=r['source'];snap=ROOT/s['snapshotPath'];need(sha(snap)==s['passageSha256'],'Approach context snapshot changed');contexts.append(dict(contentId=cid,fullOriginalPassage=s,selectedArt=r['image'],outgoingExits=[e for e in cat['exits'] if e['fromContentId']==cid],incomingExits=[e for e in cat['exits'] if e['toContentId']==cid],originalEffects=[e for e in cat['effects'] if e['passageId'] in r['passageIds']],physicalGeometrySupplied=False))
    return cat,selected,choices,contexts

def source_guard(handoff,choices):
    need(handoff['sourceRecords']==choices,'Original route/effect/witness rows changed')
    need(handoff['measuredIndependentLocations']==2 and not handoff['physicalConnectionBetweenProfilesProved'],'Independent source scope changed')

def valve_guard(form):
    need([p['portId'] for p in form['ports']]==['port.cold-arch','port.cloaca-return'],'The blind valve cannot become a third port')
    a=next(a for a in form['anchors'] if a['anchorId']=='landmark.blind-valve');need(a['role']=='landmark' and a['supportId'] is None,'Valve cannot be a standing/travel approach')

def records():
    frozen_check();cat,selected,choices,contexts=source_data();handoff=dict(profile='artist-l7-complete-organic-source-handoff-v1',assignmentCommit=CFG['assignmentCommit'],firstFixed=CFG['fixedFirst'],chosenIndependentIds=CFG['chosenIndependentIds'],sourceRecords=choices,approachContexts=contexts,measuredIndependentLocations=2,physicalConnectionBetweenProfilesProved=False,
        sourceConstraints=['Stillborn is the cold, grey, dead and inert exception: floor texture is cold tallow, wall growth stopped half-made, nothing moves/breathes/weeps.','Cold arch->BoneLoom and return->Cloaca are distinct unconditional original routes; no reciprocal BoneLoom edge, Surgery shortcut or neighbour layouts are invented.','The never-opened valve is a blind architectural feature, not a travel opening.','Original conditional REST_TIME then hp=maxhp remains automatic unexecuted entry data. Surgery decline/soothe8 and graft data remain unchanged.'],acceptedArtInterpretation=['Grey unfinished rib beginnings, stalled coved lining and closed valve family follow the selected Stillborn illustration. Exact metre layout and opposing doorway directions are new interpretation.','Surgery retains its accepted pale complete ribbed enclosure and every original skin/native/query/source byte.'],proposedMeasurements=dict(Stillborn=P,SurgeryUnchanged=ref(SURGERY/'authoring.json')),sourceLinePolicy=read(FIRSTSRC/'source-choice.json')['sourceLinePolicy'],limits=CFG['limits'])
    source_guard(handoff,choices);dump(SRC/'complete-source-handoff.json',handoff);dump(LIB/'source-choice.json',handoff)
    native=read(OUT/'production-mesh.json')['meshes'];construction=read(OUT/'construction.json');supports=[dict(id=g['id'],floorId=P['localFloorId'],surfaceH=0.,bounds=dict(min=pt(g['rect'][0],g['rect'][1],0),max=pt(g['rect'][2],g['rect'][3],0)),sourceIds=g['sourceMeshIds']) for g in construction['floorGroups']];blockers=[dict(id='blocker.'+m['id'],bounds=m['bounds'],sourceIds=[m['id']]) for m in native if m['role']!='floor']
    anchors=[dict(anchorId=n,role=r,position=p,supportId=s) for n,r,p,s in [('story.centre','story',pt(0,1.8,0),'support.centre'),('approach.cold-arch','standing',pt(0,3.29,0),'support.centre'),('approach.cloaca','standing',pt(0,.31,0),'support.centre'),('standing.left','standing',pt(-.6,1.8,0),'support.left'),('standing.right','standing',pt(.6,1.8,0),'support.right')]]
    # Side-standing lane squares use the union of finite floor columns. A named
    # support is the centre association, not a claim that one column contains it.
    anchors += [dict(anchorId='landmark.blind-valve',role='landmark',position=pt(-1.54,1.8,1.4),supportId=None)]
    ports=[dict(portId='port.cold-arch',kind='walk',position=pt(0,3.84,0),normal=dict(x=0,y=1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.cold-arch'),dict(portId='port.cloaca-return',kind='walk',position=pt(0,-.24,0),normal=dict(x=0,y=-1),clearWidthM=1.,clearHeightM=2.4,supportId='support.centre',approachAnchorId='approach.cloaca')]
    geometry=dict(schemaVersion=1,profile='room-aabb-flat-v1',units='metres',frame='x-y-horizontal-h-up',bounds=bounds([v for m in native for v in m['vertices']]),floors=[dict(floorId=P['localFloorId'],surfaceH=0.)],sourceElements=[dict(sourceId=m['id'],kind='mesh') for m in native],supports=supports,blockers=blockers);dump(OUT/'geometry.json',geometry)
    limits=CFG['limits']+['Only the two source-associated arches have geometric ports; the blind closed valve has no standing support behind it.','Opposite front/back orientation is a new local layout choice, not an adopted external route plan.','All room surfaces are static in this empty kit. Original automatic rest is retained as data but no rest/entry action is executed.']
    form=dict(archetypeId=P['archetypeId'],revision=1,levelIds=['L7'],referenceContentIds=['TheStillborn'],geometryRef=ref(OUT/'geometry.json'),allowedQuarterTurns=[0,1,2,3],materialRoles=['structure','surface'],ports=ports,anchors=anchors,reservedZones=[],limits=limits);valve_guard(form);dump(OUT/'archetype.json',form)
    associations=[dict(sourceExit=e,portId=ports[i]['portId'],physicalBindingStatus='unbound',sourceTriggerBound=False,sourceEffectsImplemented=False) for i,e in enumerate(choices[1]['outgoingExits'])]
    author=dict(profile='artist-complete-organic-authoring-v1',measurements=P,queryGeometry=form['geometryRef'],archetype=form,originalSelectedArt=selected['TheStillborn'],localFloorId=P['localFloorId'],assemblyFloorId=None,nativeProviderFloorId=None,sourceExitAssociations=associations,incomingSourceExits=choices[1]['incomingExits'],originalEffects=choices[1]['originalEffects'],actualSourceWitnesses=choices[1]['actualExitLineWitnesses'],actualEffectWitnesses=choices[1]['actualEffectLineWitnesses'],sourceMechanics=dict(automaticConditionalRestTimeRetained=True,hpEqualsMaxOnEntryRetained=True,optionalRestSubstitution=False,implemented=False,emptyGeometryIsNotAchievedRest=True),physicalApertures=[dict(portId=p['portId'],widthM=1.6,springM=2.5,crownM=2.8,guaranteedLaneWidthM=1.,guaranteedLaneHeightM=2.4,outerMatingPlane=p['position'],inwardApproachAnchorId=p['approachAnchorId'],inwardSetbackM=.55,collarDepthM=.24,externalSupportSupplied=False) for p in ports],blindValve=dict(landmarkAnchorId='landmark.blind-valve',sourceMeshIds=[m['id'] for m in native if m['id'].startswith('blind-valve.')],hasTravelPort=False,openingOrStateAnimationSupplied=False),limits=limits);dump(OUT/'authoring.json',author)
    previous=read(ROOT/'assets/room-archetypes/catalogue-v7.json');design=copy.deepcopy(previous);design.update(libraryVersion='a5-l7-organic-complete1',evidence=dict(kind='authored-candidate',label='Two independent measured organic locations with exact fixed-component reuse; previous11 forms remain fixed',authoringCommit=None));design['archetypes'].append(form);binding=next(b for b in design['contentBindings'] if b['contentId']=='TheStillborn');binding.update(archetypeId=form['archetypeId'],status='archetype',reason='Cold grey inert unfinished cell with two distinct source-associated arches and one blind nonroute valve; automatic entry rest and all exterior travel remain unimplemented.',storyAnchorId='story.centre',portBindings=[dict(sourceExitId=a['sourceExit']['exitId'],portId=a['portId']) for a in associations]);design['unresolved']=[u for u in design['unresolved'] if not (u['code']=='FORM_NOT_MEASURED' and 'TheStillborn' in u['contentIds'])];design['unresolved'].append(dict(unresolvedId='organic.stillborn.exterior-and-rest',contentIds=['TheStillborn'],sourceExitIds=P['sourceExitIds'],code='UNBUILT_CLOACA_BONE_LOOM_AND_ENTRY_REST',reason='Local arches and inward pads only; no neighbour geometry/support, reciprocal route, common floor or automatic-rest execution is supplied. Blind valve remains nonroute.'));dump(ROOT/'assets/room-archetypes/catalogue-v8.json',design)
    ledger=copy.deepcopy(read(FIRSTSRC/'source-art-catalogue.json'));ledger['assignmentCommit']=CFG['assignmentCommit'];e=next(e for e in ledger['entries'] if e['contentId']=='TheStillborn');e['proposedMeasurement'].update(status='archetype',archetypeId=form['archetypeId'],reason=binding['reason'],profileRef=ref(OUT/'authoring.json'));ledger['counts']['proposedMeasuredForms']=12;ledger['counts']['bindingStatuses']=dict(Counter(e['proposedMeasurement']['status'] for e in ledger['entries']));ledger['limits'][1]='Twelve empty individual forms; Surgery and Stillborn independently measured with fixed-size component reuse. Shared world floor, whole-form reuse and exterior/source entry remain unproved.';ledger['unresolved']=[u for u in ledger['unresolved'] if not(u['code']=='FORM_NOT_MEASURED' and u['contentId']=='TheStillborn')];ledger['l7OrganicScope']=dict(chosenIndependentIds=CFG['chosenIndependentIds'],activeProfileIds=['surgery-bone-cell-v1',P['profileId']],twoLocationComponentReuse=True,wholeFormReuseProved=False,firstCheckpointPreserved=True);dump(SRC/'source-art-catalogue.json',ledger)
    doc=read(OUT/'production.gltf');runtime=[OUT/'production.gltf']+[(OUT/e['uri']).resolve() for e in doc['buffers']+doc['images']];files=runtime+[OUT/n for n in ['production-mesh.json','production.obj','materials.mtl','complexity.json','construction.json','authoring.json','unique-primitives.json']]+[SRC/P['profileId']/n for n in ['source-mesh.json','source.obj','materials.mtl']]+[SRC/'construction.json',SRC/'frozen-inputs.json',SRC/'complete-source-handoff.json',SRC/'materials/paint-source.json',LIB/'shared-origin.json',LIB/'reuse.json',LIB/'source-choice.json']+sorted((SRC/'materials').glob('*.svg'))
    files += [Path(__file__).parent/n for n in ['build.py','paint.py','pipeline.py']]+[SURGERY/'visual-manifest.json']+[ROOT/f['path'] for f in read(SURGERY/'visual-manifest.json')['files']]
    dump(OUT/'visual-manifest.json',dict(profile='artist-query-visual-handoff-v1',archetypeId=form['archetypeId'],revision=1,queryGeometry=form['geometryRef'],selectedArt=selected['TheStillborn'],visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),files=[ref(p) for p in dict.fromkeys(files)],runtimeVisualFiles=[ref(p) for p in runtime],frame='Native(x,y,h)->glTF(x,h,-y) determinant+1 once',limits=limits))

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

def valve_attachment(meshes):
    wall=decoded_bounds(meshes['wall.left-1.sidewall-bay']['vertices']);valve=meshes['blind-valve.closed-00']['vertices'];base=valve[valve[:,0]==valve[:,0].min()]
    need(len(base)>2 and np.all(base>vec(wall['min'])+.001) and np.all(base<vec(wall['max'])-.001),'Closed valve base must be embedded in actual wall, never a floating disc')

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
    counts=read(out/'complexity.json');need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Source/production native bounds changed');need(.30<counts['productionFraction']<.36,'Real reduction not toward one-third')
    for q,path in [('source',source_dir),('production',out)]:need(sum(len(m['triangles']) for m in read(path/(q+'-mesh.json'))['meshes'])==counts[q]['triangles'],'Measured triangles disagree')
    for f in read(out/'visual-manifest.json')['files']:need(sha(ROOT/f['path'])==f['sha256'],'Complete visual input drift '+f['path'])
    centre=vec(next(a for a in form['anchors'] if a['anchorId']=='story.centre')['position']);front=ports[-1]['inside'];thin=dict(bounds=dict(min=pt(-.6,.63,2.),max=pt(.6,.6301,2.04)));need(strict_clear(front,centre,[thin],.25,1.75),'Body-clear negative control failed')
    tests=[('above-body-full-lane-blocker',lambda:need(strict_clear(front,centre,[thin],.5,2.4),'Declared2.4m lane blocked')),('exterior-plane-support',lambda:need(strict_rectangle_cover([-.5,-.74,.5,.26],rects),'Outside landing absent')),('side-exterior-support',lambda:need(strict_rectangle_cover([1.5,1.,2.5,2.],rects),'Side support absent')),('closed-left-wall',lambda:need(strict_clear(centre,[-2.3,centre[1],0],actual_blockers,.25,1.75),'Left wall/valve blocks body'))]
    for port in ports:tests.append(('arch-denies3m.'+port['portId'],lambda p=port:need(strict_clear(p['inside'],p['plane'],actual_blockers,.5,3.),'Real arch denies3m height')))
    for name,fn in tests:negative.append(dict(profileId=out.name,**query.negative(name,fn)))
    if out==OUT:
        valve_attachment(meshes);bad=dict(meshes);bad['blind-valve.closed-00']={**bad['blind-valve.closed-00'],'vertices':bad['blind-valve.closed-00']['vertices']+np.array([.05,0,0])};negative.append(query.negative('detached-blind-valve-base',lambda:valve_attachment(bad)))
    return dict(**counts,localDirectedPaths=routes,properQuarterTurns=4,portAndApproachTransformsChecked=True,sourceElements=len(meshes),supports=len(g['supports']),blockers=len(g['blockers']),decodedMeshAdmissionExtraMarginM=.001,numericFormatDeltas={k:max(e[k] for e in errors) for k in ['position','normal','uv']},formatPolicy='Format deltas do not bridge a support gap, blocker or height deficit. Admitted envelopes are strictly checked against actual mesh-backed rectangles/solids with1mm extra margin.'),negative,doc

def shared_proof(documents):
    module_doc=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);common=[m for m in module_doc['modules'] if m['moduleId'] in CFG['sharedModuleIds']];signatures={r['partId']:r for m in common for r in m['primitiveRecords']};blob=(ROOT/CFG['fixedFirst']['sharedBuffer']['path']).read_bytes();need(len(blob)==293232 and hashlib.sha256(blob).hexdigest()==CFG['fixedFirst']['sharedBuffer']['sha256'],'First buffer changed');original,new=documents;need(new['bufferViews'][:len(original['bufferViews'])]==original['bufferViews'] and new['accessors'][:len(original['accessors'])]==original['accessors'],'Original shared accessors/views changed');reports=[]
    for doc in documents:
        parts=set();placements=set();expanded=0;raw_if_unshared=0
        for node in doc['nodes']:
            mid=node.get('extras',{}).get('moduleId')
            if mid not in CFG['sharedModuleIds']:continue
            key=doc['meshes'][node['mesh']]['name'];rec=signatures[key];primitive=doc['meshes'][node['mesh']]['primitives'][0];need({k:v for k,v in primitive.items() if k!='material'}==rec['primitive'] and 'scale' not in node and 'matrix' not in node,'Common accessor/rigid placement changed');lo,hi=rec['byteRange'];need(hashlib.sha256(blob[lo:hi]).hexdigest()==rec['geometrySha256'],'Shared primitive bytes changed');parts.add(key);placements.add((mid,tuple(node.get('translation',[])),tuple(node.get('rotation',[]))));expanded+=1;raw_if_unshared+=hi-lo
        need(parts==set(signatures),'Both profiles must actually use each common primitive');reports.append(dict(commonRigidModulePlacements=len(placements),expandedCommonMeshNodes=expanded,exactPrimitiveSignatures=len(parts),exactAccessorSignatures=4*len(parts),expandedCommonRawGeometryBytes=raw_if_unshared))
    need(len(new['buffers'])==2 and new['buffers'][0]['byteLength']==293232,'Unique/first buffer boundary changed');need(all(n.get('extras',{}).get('moduleId') in [None,*CFG['sharedModuleIds']] for n in new['nodes']),'Unexpected whole-shell reuse')
    return dict(commonModuleTypes=len(common),commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveSignatures=len(signatures),commonAccessorSignatures=4*len(signatures),commonRawGeometryBytes=sum(r['byteRange'][1]-r['byteRange'][0] for r in signatures.values()),originalReachableBufferBytes=len(blob),originalSharedBufferSha256=hashlib.sha256(blob).hexdigest(),profiles=reports,newUniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size,wholeFormReuseProved=False,performanceProved=False,scope='Exact raw POSITION/NORMAL/UV/index accessor bytes only. Whole first buffer remains reachable. Distinct closures/roof/valve/skins, no draw-call/memory/FPS claim.')

def validate():
    frozen_check();cat,selected,choices,contexts=source_data();base=read(FIRSTSRC/'source-art-catalogue.json');ledger=read(SRC/'source-art-catalogue.json');need(ledger['passageDispositions']==base['passageDispositions'] and len(ledger['entries'])==187 and len(ledger['passageDispositions'])==245,'Source coverage changed')
    for k in ['directAliasDeclarations','relations','realmProfiles','formFamilies']:need(ledger[k]==base[k],'Protected aliases/relations/realms/families changed')
    for a,b in zip(base['entries'],ledger['entries']):
        if a['contentId']=='TheStillborn':a,b=copy.deepcopy(a),copy.deepcopy(b);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Original source/art/QA or other measurement changed')
    design=read(ROOT/'assets/room-archetypes/catalogue-v8.json');previous=read(ROOT/'assets/room-archetypes/catalogue-v7.json');need(len(design['archetypes'])==12 and design['archetypes'][:-1]==previous['archetypes'],'Eleven prior forms changed');need([b for b in design['contentBindings'] if b['contentId']!='TheStillborn']==[b for b in previous['contentBindings'] if b['contentId']!='TheStillborn'],'Other186 bindings changed');binding=next(b for b in design['contentBindings'] if b['contentId']=='TheStillborn');need(binding['portBindings']==[dict(sourceExitId=e,portId=p) for e,p in zip(P['sourceExitIds'],['port.cold-arch','port.cloaca-return'])],'Distinct source destinations merged')
    reports=[];negative=[];docs=[]
    for out,src in [(SURGERY,FIRSTSRC/'surgery-bone-cell-v1'),(OUT,SRC/P['profileId'])]:report,neg,doc=profile_proof(out,src);reports.append(report);negative+=neg;docs.append(doc)
    reuse=shared_proof(docs)
    for name,r in [('mirror',np.diag([-1,1,1])),('scale',np.diag([1.1,1,1]))]:negative.append(query.negative(name,lambda r=r:query.validate_transform(r)))
    lf=(ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n');digest=read(ROOT/'source/room-art-selection.json')['catalogue']['sha256'];query.source_catalogue_identity(lf,digest);query.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest);negative.append(query.negative('real-source-content-mutation',lambda:query.source_catalogue_identity(lf.replace(b'TheStillborn',b'TheStillborx',1),digest)))
    bad=copy.deepcopy(docs);node=next(n for n in bad[1]['nodes'] if n.get('extras',{}).get('moduleId') in CFG['sharedModuleIds']);bad[1]['meshes'][node['mesh']]['primitives'][0]['attributes']['POSITION']+=1;negative.append(query.negative('changed-common-accessor',lambda:shared_proof(bad)))
    handoff=read(LIB/'source-choice.json');source_guard(handoff,choices);bad=copy.deepcopy(handoff);bad['sourceRecords'][1]['originalEffects'][0]['trigger']='action';negative.append(query.negative('automatic-rest-cannot-be-optionalized',lambda:source_guard(bad,choices)));bad=copy.deepcopy(handoff);bad['sourceRecords'][0]['outgoingExits'][0]['precedingActionEffects']=[];negative.append(query.negative('decline-cannot-lose-soothe8',lambda:source_guard(bad,choices)))
    form=read(OUT/'archetype.json');valve_guard(form);bad=copy.deepcopy(form);bad['ports'].append({**bad['ports'][0],'portId':'port.valve'});negative.append(query.negative('blind-valve-is-not-travel',lambda:valve_guard(bad)))
    negative.append(query.negative('positive-finite-support-gap',lambda:need(strict_rectangle_cover([0,0,1,1],[(0,0,.5,1),(.500000000001,0,1,1)]),'A positive support gap must refuse even below format-comparison allowance')))
    author=read(OUT/'authoring.json');need([a['sourceExit'] for a in author['sourceExitAssociations']]==choices[1]['outgoingExits'] and all(a['physicalBindingStatus']=='unbound' and not a['sourceTriggerBound'] and not a['sourceEffectsImplemented'] for a in author['sourceExitAssociations']),'Source boundaries changed');need(not author['sourceMechanics']['implemented'] and not author['sourceMechanics']['optionalRestSubstitution'] and author['sourceMechanics']['automaticConditionalRestTimeRetained'],'Entry mechanic changed');need(author['localFloorId']==P['localFloorId'] and author['assemblyFloorId'] is None and author['nativeProviderFloorId'] is None,'Local floor became a shared/SDK floor')
    need(any(n['id'].startswith('blind-valve.') for n in read(OUT/'production-mesh.json')['meshes']) and not author['blindValve']['hasTravelPort'],'Blind architecture feature missing/turned into opening')
    for p in (SRC/'materials').glob('*.svg'):ET.parse(p)
    manual=read(DOC/'artist-visual-review.json');need(manual['result']=='ready-for-independent-review' and not manual['independentArchitectAcceptance'] and not manual['finalHumanArtApproval'],'Review authority changed')
    for f in manual['inspectedImages']:need(sha(ROOT/f['path'])==f['sha256'],'Manually reviewed picture changed '+f['path'])
    dump(DOC/'headless-evidence.json',dict(result='pass',frozenEarlierPaths=456,canonicalEntries=187,dispositions=245,measuredIndependentLocations=2,profiles=reports,negativeCases=negative,componentReuse=reuse,sourceCatalogueLfCrlfEquivalent=True,twoLocationComponentReuseProved=True,wholeFormReuseProved=False,physicalConnectionBetweenProfilesProved=False,nativeProviderProved=False,campaignBindingProved=False,retainedHelpers=[]));print(json.dumps(dict(result='pass',profiles=2,frozenPaths=456,directedPaths=sum(len(r['localDirectedPaths']) for r in reports),negativeCases=len(negative),sharedPrimitives=reuse['commonPrimitiveSignatures'])))

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--records-only',action='store_true');parser.add_argument('--check-only',action='store_true');args=parser.parse_args()
    if not args.check_only:records()
    if not args.records_only:validate()
if __name__=='__main__':main()
