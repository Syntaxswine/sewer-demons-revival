"""Actual-export support, lane, roof, source and rigid-fixture evidence. No SDK."""
from pathlib import Path
import copy,hashlib,importlib.util,json,math,sys
from collections import Counter
import numpy as np
from build import ROOT,SRC,LIB,CFG,dump,sha,bounds,vec,rotation
from handoff import read,PORT_EXITS,PROPOSAL,rotate

OLD=ROOT/'tools/art/room-archetypes';sys.path.insert(0,str(OLD))
import check_authoring as old
spec=importlib.util.spec_from_file_location('accepted_artist_scene_decoder',OLD/'service_cells/scene_io.py')
scene=importlib.util.module_from_spec(spec);spec.loader.exec_module(scene)
need=old.require;negative=old.negative
DOC=ROOT/'docs/art/room-archetypes/l3-measured-v1'

def boxrect(b):return [b['min']['x'],b['min']['y'],b['max']['x'],b['max']['y']]
def square(p,r):return [p[0]-r,p[1]-r,p[0]+r,p[1]+r]
def artist_supports(g):return [{**s,'sourceMeshIds':s['sourceIds']} for s in g['supports']]
def transformed_box(b,q,t):
    return bounds([vec(rotate(dict(x=x,y=y,h=h),q,t)) for x in [b['min']['x'],b['max']['x']] for y in [b['min']['y'],b['max']['y']] for h in [b['min']['h'],b['max']['h']]])
def lane(a,b,triangles,blockers,r=.5,height=2.4,support=True):
    a,b=np.array(a,dtype=float),np.array(b,dtype=float)
    need(abs(a[2]-b[2])<1e-7,'Flat witness changes elevation')
    need(abs(a[0]-b[0])<1e-7 or abs(a[1]-b[1])<1e-7,'Evidence route must use explicit orthogonal segments')
    if support:need(old.full_support([min(a[0],b[0])-r,min(a[1],b[1])-r,max(a[0],b[0])+r,max(a[1],b[1])+r],triangles),'Finite mesh support missing along full corridor')
    need(old.clear_segment(a,b,blockers,radius=r,height=height),'Body/lane sweep blocked')
    need(old.clear_segment(b,a,blockers,radius=r,height=height),'Reverse body/lane sweep blocked')

def verify_sources(arrangement,ledger,design):
    frozen=read(SRC/'frozen-inputs.json')
    paths=frozen.get('files',frozen.get('frozenPaths',[]))
    if isinstance(paths,dict):paths=[dict(path=k,sha256=v) for k,v in paths.items()]
    need(len(paths)==134,'Expected123 accepted native plus11 proposal paths')
    for r in paths:need(sha(ROOT/r['path'])==r['sha256'],'Frozen accepted path changed: '+r['path'])
    previous=read(ROOT/'art-source/room-archetypes/service-cells-v1/source-art-catalogue.json')
    need(len(ledger['entries'])==187 and ledger['passageDispositions']==previous['passageDispositions'] and len(ledger['passageDispositions'])==245,'187/245 ledger changed')
    for key in ['formFamilies','realmProfiles','directAliasDeclarations','relations','unresolvedDynamicExits']:
        need(ledger[key]==previous[key],'Original classification/relations/aliases changed: '+key)
    for before,after in zip(previous['entries'],ledger['entries']):
        a,b=copy.deepcopy(before),copy.deepcopy(after);a.pop('proposedMeasurement');b.pop('proposedMeasurement')
        need(a==b,'Source/art/QA/disposition changed: '+before['contentId'])
        if before['contentId'] not in PORT_EXITS:need(before==after,'Unassigned measurement changed')
    previous_design=read(ROOT/'assets/room-archetypes/catalogue-v2.json')
    need(design['relations']==previous_design['relations'],'Protected shared relationships changed')
    need(design['archetypes'][:3]==previous_design['archetypes'],'Accepted archetype changed')
    need(len(design['archetypes'])==6 and len(design['contentBindings'])==187 and len(design['materialProfiles'])==9,'Combined coverage changed')
    for a,b in zip(previous_design['contentBindings'],design['contentBindings']):
        if a['contentId'] not in PORT_EXITS:need(a==b,'Unassigned binding changed')
    cat=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json')
    old.source_catalogue_identity((ROOT/'source/catalogue.json').read_bytes(),ledger['catalogueByteIdentity']['sha256'])
    old.protected_source_checks(ledger,cat,{e['contentId']:e for e in selection['selected']})
    proposal=read(PROPOSAL)
    for key in ['sourceReferences','sourceAssociations','sourceStateEvidence']:
        need(arrangement[key]==proposal[key],'Accepted source evidence changed: '+key)
    need(len(arrangement['sourceReferences'])==9 and len(arrangement['sourceAssociations'])==15,'L3 source context/exit count')
    primary={'TheChokedArch','TheCounterweight','TheLimeVault','TheDeadLetterDrain'}
    actual=[e for e in cat['exits'] if e['fromContentId'] in primary or e['toContentId'] in primary]
    need({e['exitId']:e for e in actual}=={e['sourceExit']['exitId']:e['sourceExit'] for e in arrangement['sourceAssociations']},'Directed source exit/condition/effect ledger changed')
    originals={}
    for s in arrangement['sourceReferences']:
        raw=(ROOT/s['originalPath']).read_bytes();need(hashlib.sha256(raw).hexdigest()==s['originalFileSha256'],'Original file changed')
        part=b''.join(raw.splitlines(keepends=True)[s['startLine']-1:s['endLine']]);need(hashlib.sha256(part).hexdigest()==s['exactPassageSliceSha256'],'Source span changed')
        originals[s['passage']['passageId']]=raw
        if 'selectedArt' in s:
            art=s['selectedArt']
            for r in ['image','record']:need(sha(ROOT/art[r]['path'])==art[r]['sha256'],'Original selected '+r+' changed')
            need(sha(ROOT/art['source']['snapshotPath'])==art['source']['passageSha256'],'Passage snapshot changed')
    for s in arrangement['sourceStateEvidence']:
        raw=originals[s['passageId']];need(raw.decode().splitlines()[s['source']['line']-1]==s['rawLine'],'Original state/action line changed')
    forced=next(e for e in actual if e['exitId']=='TheChokedArch:exit:2')
    need(forced['conditions']==['not ($archCleared)'] and forced['precedingActionEffects']==['"head" "filth" 12'],'Forced squeeze corruption/condition lost')
    need(next(e for e in actual if e['exitId']=='TheCorkscrew:exit:1')['conditions']==[],'Invented reverse arch gate')
    need(not any(e['fromContentId']=='TheDeadLetterDrain' and e['toContentId']=='TheCrawl' for e in actual),'Invented reverse Crawl exit')
    return dict(frozenPaths=len(paths),canonicalEntries=187,dispositions=245,aliasDeclarations=15,sourceContexts=9,incidentExits=15,protectedRelations=len(design['relations']))

def module_evidence():
    base=read(ROOT/'assets/room-archetypes/gauge-house-service-cell-v1/production.gltf');common=(ROOT/CFG['sharedConstruction']['buffer']).read_bytes()
    def signature(doc,primitive):
        result={}
        for role,index in {**primitive['attributes'],'indices':primitive['indices']}.items():
            a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']];need(v['buffer']==0,'Shared primitive moved to unique buffer')
            size={5126:4,5125:4}[a['componentType']]*{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]*a['count'];start=v.get('byteOffset',0)+a.get('byteOffset',0)
            result[role]=dict(componentType=a['componentType'],type=a['type'],count=a['count'],byteOffset=start,byteLength=size,sha256=hashlib.sha256(common[start:start+size]).hexdigest())
        return result
    expected={m['name']:signature(base,m['primitives'][0]) for m in base['meshes'] if m['name'] in ['floor.tile','wall.panel']};instances=[]
    need(set(expected)=={'floor.tile','wall.panel'},'Original common construction not found')
    for p in CFG['profiles']:
        doc=read(ROOT/'assets/room-archetypes'/p['profileId']/'production.gltf');counts=Counter()
        for n in doc['nodes']:
            mid=n.get('extras',{}).get('moduleId')
            if mid is None:continue
            need(mid in expected,'Unsupported/scaled service entry instantiated')
            need(signature(doc,doc['meshes'][n['mesh']]['primitives'][0])==expected[mid],'POSITION/NORMAL/UV/index ranges differ')
            need('scale' not in n and 'matrix' not in n,'Shared module scaled/mirrored');counts[mid]+=1
        instances.append(dict(profileId=p['profileId'],sharedInstanceCounts=dict(counts)))
    return dict(sharedBufferSha256=hashlib.sha256(common).hexdigest(),coldBufferBytes=len(common),usedFixedModuleTypes=2,verifiedAccessorSignatures=8,
        actualSharedPrimitiveSignatures=expected,instances=instances,serviceEntryInstances=0,
        limits='The unchanged cold packet also retains unbound old module bytes; only these two fixed-size primitives are instantiated. This is component reuse, not whole-room interchangeability.')

def mesh_profile(p):
    out=ROOT/'assets/room-archetypes'/p['profileId'];g=read(out/'geometry.json');a=read(out/'archetype.json');author=read(out/'authoring.json')
    doc,actual=scene.read_scene(out/'production.gltf');native=read(out/'production-mesh.json')['meshes'];dense=read(SRC/p['profileId']/'source-mesh.json')['meshes']
    need(set(actual)=={m['id'] for m in native}=={s['sourceId'] for s in g['sourceElements']},'Actual export/query source IDs differ')
    all_vertices=[];tri_count=0
    for m in native:
        x=actual[m['id']];v=np.array(m['vertices']);idx=np.array(m['triangles'])
        need(np.max(abs(x['vertices']-v))<2e-6 and np.array_equal(x['triangles'],idx),'Mesh triangles/position mismatch')
        need(np.max(abs(x['normals']-m['normals']))<2e-6 and np.max(abs(x['uv']-m['uv']))<2e-6,'UV/normal mismatch')
        tris=x['vertices'][x['triangles']];cross=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);area=np.linalg.norm(cross,axis=1)
        need(np.min(area)>1e-10,'Degenerate exported triangle')
        n=x['normals'][x['triangles'][:,0]];need(np.min(np.einsum('ij,ij->i',cross,n)/area)>.99999,'Inward/incorrect normals')
        edges=Counter()
        for f in tris:
            for u,w in zip(f,np.roll(f,-1,axis=0)):
                edges[tuple(sorted((tuple(np.round(u,6)),tuple(np.round(w,6)))))]+=1
        need(all(c==2 for c in edges.values()),'Individual structural solid not closed: '+m['id'])
        volume=float(np.sum(np.einsum('ij,ij->i',tris[:,0],np.cross(tris[:,1],tris[:,2])))/6)
        need(volume>1e-10,'Nonpositive solid volume')
        all_vertices.extend(x['vertices']);tri_count+=len(idx)
    actual_bounds=bounds(all_vertices)
    need(np.max(abs(vec(actual_bounds['min'])-vec(g['bounds']['min'])))<2e-6 and np.max(abs(vec(actual_bounds['max'])-vec(g['bounds']['max'])))<2e-6,'Query bounds are not actual mesh bounds')
    for b in g['blockers']:
        m=actual[b['sourceIds'][0]];bb=bounds(m['vertices'])
        need(len(b['sourceIds'])==1 and np.max(abs(vec(bb['min'])-vec(b['bounds']['min'])))<2e-6 and np.max(abs(vec(bb['max'])-vec(b['bounds']['max'])))<2e-6,'Proxy not conservative exact mesh AABB')
    need({b['sourceIds'][0] for b in g['blockers']}=={m['id'] for m in native if m['role']!='floor'},'Missing/fabricated blocker')
    triangles=old.flat_triangles(artist_supports(g),actual)
    for anchor in a['anchors']:
        if anchor['role'] not in ['standing','story']:continue
        pos=vec(anchor['position']);need(old.full_support(square(pos,.5),triangles),'Anchor full1m pad unsupported')
        need(old.clear_segment(pos,pos,g['blockers'],radius=.5,height=2.4),'Anchor lane-height envelope blocked: '+p['profileId']+' / '+anchor['anchorId']+' / '+str([b['id'] for b in g['blockers'] if not old.clear_segment(pos,pos,[b],radius=.5,height=2.4)]))
    centre=vec(next(x for x in a['anchors'] if x['anchorId']=='standing.centre')['position']);local_routes=[]
    for anchor in a['anchors']:
        if anchor['role']!='standing' or anchor['anchorId']=='standing.centre':continue
        start=vec(anchor['position']);middle=np.array([centre[0],start[1],0.])
        # The drain route turns within its finite margin, rather than crossing a corner diagonally.
        points=[start,middle,centre]
        for first,last in zip(points,points[1:]):
            lane(first,last,triangles,g['blockers']);lane(first,last,triangles,g['blockers'],.25,1.75)
        local_routes.append(dict(fromAnchorId=anchor['anchorId'],toAnchorId='standing.centre',points=[dict(zip(['x','y','h'],q.tolist())) for q in points]))
    for port in a['ports']:
        pos=vec(port['position']);anchor=vec(next(x for x in a['anchors'] if x['anchorId']==port['approachAnchorId'])['position'])
        support=next(s for s in g['supports'] if s['id']==port['supportId']);own=old.flat_triangles(artist_supports(dict(supports=[support])),actual)
        need(old.full_support(square(anchor,.5),own),'Inward pad not wholly on named support')
        need(not old.full_support(square(pos,.5),triangles),'Outer plane falsely treated as isolated landing')
        lane(anchor,pos,triangles,g['blockers'],support=False)
        need(abs(np.linalg.norm(anchor[:2]-pos[:2])-.55)<1e-6,'Wrong inward setback')
    counts=read(out/'complexity.json')
    need(tri_count==counts['production']['triangles'] and sum(len(m['triangles']) for m in dense)==counts['source']['triangles'],'Complexity counts changed')
    need(counts['source']['bounds']==counts['production']['bounds']==g['bounds'],'Simplification changed physical dimensions')
    need(.30<counts['productionFraction']<.37,'Production not toward one third')
    # Measure dense analytical arch samples against the retained production chord chain.
    n=CFG['curves']['sourceSegments'];angles=np.arange(n+1)*math.pi/n;retain=counts['retentionSourceIndices'];deviations=[]
    r=p['roof']
    for half,crown in [(r['innerHalfWidthM'],r['innerCrownM']),(r['outerHalfWidthM'],r['outerCrownM'])]:
        points=np.column_stack([half*np.cos(angles),r['springM']+(crown-r['springM'])*np.sin(angles)]);coarse=points[retain]
        errors=[]
        for point in points:
            ab=coarse[1:]-coarse[:-1];t=np.clip(np.einsum('ij,ij->i',point-coarse[:-1],ab)/np.einsum('ij,ij->i',ab,ab),0,1)
            errors.append(float(np.min(np.linalg.norm(point-(coarse[:-1]+t[:,None]*ab),axis=1))))
        deviations.append(max(errors))
    need(max(deviations)<.02,'Roof curve deviation exceeded2cm')
    manifest=read(out/'visual-manifest.json')
    for f in manifest['files']:need(sha(ROOT/f['path'])==f['sha256'],'Visual/authoring closure changed: '+f['path'])
    expected={(out/'production.gltf').relative_to(ROOT).as_posix()}|{(out/e['uri']).resolve().relative_to(ROOT).as_posix() for e in doc['buffers']+doc['images']}
    need(expected=={e['path'] for e in manifest['runtimeVisualFiles']},'Incomplete reachable visual closure')
    need(all(m.get('moduleId')!='entry.portal' for m in actual.values()),'Lower service entry reused/scaled')
    need(all(z['contents']==[] for z in a['reservedZones']),'Reserved contents supplied')
    report=dict(profileId=p['profileId'],sourceTriangles=counts['source']['triangles'],productionTriangles=tri_count,productionFraction=counts['productionFraction'],
        exactNativeBounds=g['bounds'],roofDenseSampleToProductionChordMaxM=max(deviations),sourceElements=len(actual),supports=len(g['supports']),blockers=len(g['blockers']),
        localRoutes=local_routes,ports=len(a['ports']),laneEnvelope=dict(widthM=1.,heightM=2.4),bodyEnvelope=dict(radiusM=.25,heightM=1.75),visualRuntimeResources=len(expected))
    return g,a,actual,triangles,report

def fixture(arrangement,loaded):
    combined_tri=[];combined_blockers=[];placed={}
    for inst in arrangement['instances']:
        pid=inst['instanceId'];q=inst['quarterTurns'];t=inst['translation'];g,a,meshes,tris,_=loaded[pid]
        old.validate_transform(rotation(q));need(inst['assemblyFloorId'] is None and inst['nativeProviderFloorId'] is None,'Invented assembly/native floor mapping')
        need(inst['localFloorId']==g['floors'][0]['floorId'] and inst['evidenceFloorId']=='evidence.l3-flat-h0','Wrong local/evidence floor mapping')
        need(abs(g['floors'][0]['surfaceH']+t['h'])<1e-7,'Evidence floor elevation mismatch')
        moved=[np.column_stack([tri,np.zeros(3)])@rotation(q).T+vec(t) for tri in tris]
        combined_tri += [tri[:,:2] for tri in moved]
        blockers=[dict(id=pid+'::'+b['id'],bounds=transformed_box(b['bounds'],q,t)) for b in g['blockers']];combined_blockers+=blockers
        ports={p['portId']:{**p,'position':rotate(p['position'],q,t),'normal':rotate(dict(**p['normal'],h=0),q)} for p in a['ports']}
        anchors={x['anchorId']:rotate(x['position'],q,t) for x in a['anchors']}
        placed[pid]=dict(ports=ports,anchors=anchors,bounds=transformed_box(g['bounds'],q,t))
    # Every scene solid stays on its own side of a seam: no trim/cap deletion.
    for i,aa in enumerate(arrangement['instances']):
        ga,_,ma,_,_=loaded[aa['instanceId']]
        for bb in arrangement['instances'][i+1:]:
            _,_,mb,_,_=loaded[bb['instanceId']]
            whole_a=placed[aa['instanceId']]['bounds'];whole_b=placed[bb['instanceId']]['bounds']
            if not np.all(np.minimum(vec(whole_a['max']),vec(whole_b['max']))-np.maximum(vec(whole_a['min']),vec(whole_b['min']))>2e-6):continue
            for m in ma.values():
                ba=transformed_box(bounds(m['vertices']),aa['quarterTurns'],aa['translation']);la,ha=vec(ba['min']),vec(ba['max'])
                for n in mb.values():
                    bn=transformed_box(bounds(n['vertices']),bb['quarterTurns'],bb['translation'])
                    need(not np.all(np.minimum(ha,vec(bn['max']))-np.maximum(la,vec(bn['min']))>2e-6),'Cross-instance positive-volume visual/proxy overlap')
    records=[]
    for mate in arrangement['mates']:
        ia,ib=mate['a'],mate['b'];aa,bb=placed[ia['instanceId']],placed[ib['instanceId']]
        pa,pb=aa['ports'][ia['portId']],bb['ports'][ib['portId']]
        need(pa['clearWidthM']==pb['clearWidthM']==1. and pa['clearHeightM']==pb['clearHeightM']==2.4,'Mate lane mismatch')
        need(np.max(abs(vec(pa['position'])-vec(pb['position'])))<1e-6,'Outer planes do not meet')
        need(np.max(abs(vec(pa['normal'])+vec(pb['normal'])))<1e-6,'Mate normals not opposed')
        start=vec(aa['anchors'][pa['approachAnchorId']]);end=vec(bb['anchors'][pb['approachAnchorId']])
        lane(start,end,combined_tri,combined_blockers);lane(start,end,combined_tri,combined_blockers,.25,1.75)
        records.append(dict(mateId=mate['mateId'],plane=pa['position'],fromInwardAnchor=start.tolist(),toInwardAnchor=end.tolist(),evidenceFloorId='evidence.l3-flat-h0',bothDirections=True,fullLaneWidthM=1.,fullLaneHeightM=2.4))
    turns=[]
    for q in range(4):
        rot=rotation(q);t=np.array([13.,-7.,2.]);old.validate_transform(rot)
        triangles=[(np.column_stack([tri,np.zeros(3)])@rot.T+t)[:,:2] for tri in combined_tri]
        blockers=[dict(bounds=transformed_box(b['bounds'],q,dict(zip(['x','y','h'],t)))) for b in combined_blockers]
        for r in records:
            start=np.array(r['fromInwardAnchor'])@rot.T+t;end=np.array(r['toInwardAnchor'])@rot.T+t
            lane(start,end,triangles,blockers);lane(start,end,triangles,blockers,.25,1.75)
        turns.append(dict(quarterTurns=q,translation=t.tolist(),evidenceFloorH=2.,laneSweepsBothDirections=6,bodySweepsBothDirections=6))
    return records,turns,combined_tri,combined_blockers,placed

def check():
    DOC.mkdir(parents=True,exist_ok=True);arr=read(LIB/'authoring-arrangement.json');ledger=read(SRC/'source-art-catalogue.json');design=read(ROOT/'assets/room-archetypes/catalogue-v3.json')
    source=verify_sources(arr,ledger,design);modules=module_evidence();loaded={};reports=[]
    for p in CFG['profiles']:
        loaded[p['profileId']]=mesh_profile(p);reports.append(loaded[p['profileId']][-1])
    pid='dry-masonry-vaulted-bay-v1';out=ROOT/'assets/room-archetypes'/pid;g=read(out/'geometry.json');a=read(ROOT/'assets/room-archetypes/catalogue-v2.json')['archetypes'][0]
    meshes=old.read_gltf(out/'production.gltf');tris=old.flat_triangles(artist_supports(g),meshes);loaded[pid]=(g,a,meshes,tris,None)
    mates,turns,combined_tri,combined_blockers,placed=fixture(arr,loaded)
    negatives=[];hub=loaded[CFG['profiles'][0]['profileId']];counter=loaded[CFG['profiles'][1]['profileId']];drain=loaded[CFG['profiles'][2]['profileId']]
    ga,aa,ma,ta,_=hub;gd,ad,md,td,_=drain
    for state in ['$archCleared','not ($archCleared)']:
        negatives.append(negative('low-choke-standing-refused:'+state,lambda:lane([0,1.45,0],[0,2.5,0],ta,ga['blockers'],.25,1.75,support=False)))
    start=[0,0,0];end=[0,1,0];ceiling=dict(bounds=dict(min=dict(x=-.6,y=.451,h=2.),max=dict(x=.6,y=.4511,h=2.1)))
    need(old.clear_segment(start,end,[ceiling],radius=.25,height=1.75),'Negative fixture ordinary body unexpectedly blocked')
    negatives.append(negative('body-clear-but-full2.4m-lane-blocked',lambda:lane(start,end,ta,[ceiling])))
    thin=dict(bounds=dict(min=dict(x=-.6,y=.451,h=0.),max=dict(x=.6,y=.451001,h=1.8)))
    negatives.append(negative('continuous-thin-wall-sweep',lambda:lane(start,end,ta,[thin],.25,1.75)))
    for q in [np.diag([-1,1,1]),np.diag([1.1,1,1])]:negatives.append(negative('mirror-refused' if q[0,0]<0 else 'scale-refused',lambda q=q:old.validate_transform(q)))
    negatives.append(negative('missing-seam-floor',lambda:need(old.full_support([2.,-.5,3.,.5],ta),'Missing neighbor collar')))
    negatives.append(negative('stagnant-water-not-floor',lambda:need(old.full_support([2.,-.5,3.,.5],td),'Wet region has no floor')))
    negatives.append(negative('beyond-finite-margin',lambda:lane([.85,0,0],[1.4,0,0],td,gd['blockers'],.25,1.75)))
    negatives.append(negative('unbuilt-Cistern-endpoint',lambda:lane([.85,-.95,0],[.85,-1.8,0],td,gd['blockers'])))
    negatives.append(negative('corner-cannot-be-shortcut',lambda:lane([.55,0,0],[.25,-.95,0],td,gd['blockers'])))
    # Distinguish continuous clearance from the previous diagonally sampled/centre-only mistake.
    negatives.append(negative('real-front-jamb-blocks-too-far-left',lambda:lane([.25,0,0],[.25,-.95,0],td,gd['blockers'],support=False)))
    negatives.append(negative('tall-room-reservation-not-machinery',lambda:need(counter[1]['reservedZones'][0]['contents']==['machine'],'Empty reservation only')))
    negatives.append(negative('low-boundary-is-not-a-typed-port',lambda:need(any(p['portId']=='port.low-squeeze' for p in aa['ports']),'No standing low port')))
    negatives.append(negative('terminal-face-is-not-a-port',lambda:need(any(p['position']['x']==6. for p in ad['ports']),'Closed terminal wall')))
    negatives.append(negative('unknown-Crawl-inlet-not-placed',lambda:need(any('crawl' in p['portId'] for p in ad['ports']),'No invented inlet')))
    # The actual roof must stop a tall vertical envelope; absence of a source roof is not accepted.
    negatives.append(negative('actual-hub-roof-blocks5m-envelope',lambda:lane([0,0,0],[0,1,0],ta,ga['blockers'],.5,5.)))
    # Source constraints refuse semantic changes even when every ID remains valid.
    altered=copy.deepcopy(arr);altered['sourceAssociations'][0]['sourceExit']['conditions']=['$archCleared']
    negatives.append(negative('unconditional-return-not-gated',lambda:verify_sources(altered,ledger,design)))
    altered=copy.deepcopy(arr);next(x for x in altered['sourceAssociations'] if x['sourceExit']['exitId']=='TheChokedArch:exit:2')['sourceExit']['precedingActionEffects']=[]
    negatives.append(negative('forced-corruption-not-erased',lambda:verify_sources(altered,ledger,design)))
    negatives.append(negative('old2m-entry-cannot-mate-as2.4m',lambda:need(read(ROOT/'assets/room-archetypes/gauge-house-service-cell-v1/archetype.json')['ports'][0]['clearHeightM']==2.4,'Incompatible old2m entry')))
    # Exercise the real arrangement validator with material port/floor mutations.
    altered=copy.deepcopy(arr);altered['instances'][0]['localFloorId']='floor.invented'
    negatives.append(negative('wrong-local-to-evidence-floor-map',lambda:fixture(altered,loaded)))
    altered=copy.deepcopy(arr);altered['instances'][3]['translation']['x']+=.1
    negatives.append(negative('outer-planes-do-not-meet',lambda:fixture(altered,loaded)))
    wrong=copy.deepcopy(loaded);wrong[CFG['profiles'][1]['profileId']][1]['ports'][0]['normal']={'x':-1,'y':0}
    negatives.append(negative('same-facing-mate-normals',lambda:fixture(arr,wrong)))
    wrong=copy.deepcopy(loaded);wrong[CFG['profiles'][1]['profileId']][1]['ports'][0]['clearHeightM']=2.
    negatives.append(negative('actual-mate-height-mismatch',lambda:fixture(arr,wrong)))
    raw=(ROOT/'source/catalogue.json').read_bytes();lf=raw.replace(b'\r\n',b'\n');digest=ledger['catalogueByteIdentity']['sha256']
    old.source_catalogue_identity(lf,digest);old.source_catalogue_identity(lf.replace(b'\n',b'\r\n'),digest)
    changed=lf.replace(b'TheChokedArch',b'TheChokedArcy',1);need(changed!=lf,'No actual content mutation')
    negatives.append(negative('real-catalogue-content-change',lambda:old.source_catalogue_identity(changed,digest)))
    need(all(not v for v in arr['guarantees'].values()),'Runtime/campaign/effects overclaim')
    result=dict(schemaVersion=1,profile='artist-l3-measured-headless-evidence-v1',result='pass',source=source,profiles=reports,sharedConstruction=modules,
        generatedCatalogueIdentity=dict(policy='generated-catalogue-crlf-to-lf-v1',lfAndCrlfPass=True,realContentChangeRefused=True,sha256=digest),
        authoringMates=mates,properWholeFixtureTransforms=turns,negativeCases=negatives,
        commonEvidenceFloor=dict(id='evidence.l3-flat-h0',h=0.,localFloorIds=[i['localFloorId'] for i in arr['instances']],assemblyFloorId=None,nativeProviderFloorId=None),
        limits=['Continuous conservative AABB body/full-lane sweeps and exact flat triangle area; not an installed SDK motion proof.',
                'Full declared1m by2.4m lane checked separately from actor1.75m. Unmated outer seams do not provide isolated body support.',
                'Only three internal source-faithful authoring mates; external/low/state/action/story bindings remain unbound.'])
    dump(DOC/'headless-evidence.json',result)
    print(json.dumps(dict(result='pass',**source,profiles=len(reports),internalMates=len(mates),properTransforms=len(turns),negativeCases=len(negatives))))

if __name__=='__main__':check()
