"""First L8 industrial shell: genuine I-section bents, ties and dry finite panels."""
from pathlib import Path
import importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l8-industrial-first-v1';LIB=ROOT/'assets/room-archetypes/industrial-store-kit-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['profiles'][0];OUT=ROOT/'assets/room-archetypes'/P['profileId']
spec=importlib.util.spec_from_file_location('fixed_convex_artist_solids',ROOT/'tools/art/room-archetypes/l6_frontages/build.py');fixed=importlib.util.module_from_spec(spec);spec.loader.exec_module(fixed);old=fixed.old
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','iron','wall'];MATERIALS=['l8-dry-worn-stone','l8-rust-neutral-iron','l8-dark-industrial-lining']
def read(p):return json.loads(p.read_text(encoding='utf-8'))

def iron_bent(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];parts=[]
    # Three connected convex bars form a real I section. Flanges meet the web
    # with positive overlap; no detached decorative strips or rivet geometry.
    sections=[('web',-.10,.10,-.025,.025),('inner-flange',-.12,-.08,-.1125,.1125),('outer-flange',.08,.12,-.1125,.1125)]
    def ring(theta,a,b,y0,y1):
        centre=np.array([P['bentHalfSpanM']*math.cos(theta),0,3+P['bentRiseM']*math.sin(theta)]);normal=np.array([P['bentRiseM']*math.cos(theta),0,P['bentHalfSpanM']*math.sin(theta)]);normal/=np.linalg.norm(normal)
        return [centre+normal*r+[0,y,0] for r,y in [(a,y0),(b,y0),(b,y1),(a,y1)]]
    for name,a,b,y0,y1 in sections:
        for i in range(n):parts.append(fixed.hexahedron(f'bent.arc.{name}-{i:03d}',ring(math.pi*i/n,a,b,y0,y1)+ring(math.pi*(i+1)/n,a,b,y0,y1),'iron'))
        for side,x in [('left',-2.3),('right',2.3)]:parts.append(box(f'bent.column.{side}.{name}',[x+a,y0,0],[x+b,y1,3],'iron'))
        parts.append(box('bent.tie.'+name,[-2.3,y0,3+a],[2.3,y1,3+b],'iron'))
    for side,sign in [('left',-1),('right',1)]:parts.append(old.prism('bent.gusset.'+side,[(sign*2.3,2.55),(sign*2.3,3.0),(sign*1.95,3.0)],-.1,.1,'iron'))
    return parts

def roof(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];result=[]
    for i in range(n):
        def vertex(t,y,outer):return [(2.58 if outer else 2.4)*math.cos(t),y,3+(1.32 if outer else 1.1)*math.sin(t)]
        a,b=math.pi*i/n,math.pi*(i+1)/n;raw=[vertex(t,y,outer) for outer in [False,True] for t,y in [(a,-.6),(b,-.6),(b,.6),(a,.6)]];result.append(fixed.hexahedron(f'roof.skin-{i:03d}',raw,'wall'))
    return result

def door_cap(quality):
    n=CFG['curves']['sourceCapPerSpan' if quality=='source' else 'productionCapPerSpan'];result=[]
    for span,(a,b) in enumerate([(-2.58,-.8),(-.8,.8),(.8,2.58)]):
        if span==1:xs=np.linspace(a,b,n+1).tolist()
        else:
            t0,t1=math.acos(a/2.58),math.acos(b/2.58);xs=[2.58*math.cos(t0+(t1-t0)*i/n) for i in range(n+1)]
        def top(x):return 3+1.32*math.sqrt(max(0,1-(x/2.58)**2))
        for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
            h=2.7 if span==1 else 0.;raw=[[x0,-.24,h],[x1,-.24,h],[x1,0,h],[x0,0,h],[x0,-.24,top(x0)],[x1,-.24,top(x1)],[x1,0,top(x1)],[x0,0,top(x0)]];result.append(fixed.hexahedron(f'cap.panel-{span}-{i:03d}',raw,'wall'))
    return result

def modules(quality):
    tile=box('floor-1200',[-.6,-.6,-.18],[.6,.6,0],'floor');tile['uv']=[[(v[0]+.6)/1.2,(v[1]+.6)/1.2] if abs(n[2])>.5 else uv for v,n,uv in zip(tile['vertices'],tile['normals'],tile['uv'])]
    return {'industrial.floor-1200':[tile],'industrial.floor-collar-column':[box('floor-collar-column',[-.6,-.24,-.18],[.6,0,0],'floor')],
        'industrial.wall-bay':[box('wall-bay',[0,-.6,0],[.18,.6,3.0],'wall')],
        'industrial.iron-bent':iron_bent(quality),'industrial.roof-bay':roof(quality),'industrial.rectangular-door-cap':door_cap(quality),
        'industrial.door-frame':[box('door.jamb-left',[-.93,-.24,0],[-.8,.025,2.83],'iron'),box('door.jamb-right',[.8,-.24,0],[.93,.025,2.83],'iron'),box('door.lintel',[-.93,-.24,2.7],[.93,.025,2.83],'iron')],
        'industrial.longitudinal-angle':[box('angle.horizontal',[-.07,-.6,0],[.07,.6,.025],'iron'),box('angle.vertical',[-.07,-.6,-.1],[-.045,.6,.025],'iron')]}

def geometry(p,quality):
    parts=modules(quality);instances=[]
    def put(mid,name,pos,q=0):instances.append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q))
    for col,x in enumerate([-1.8,-.6,.6,1.8]):
        for row in range(5):put('industrial.floor-1200',f'floor.{col}-{row}',[x,.6+1.2*row,0])
        for end,y,q in [('front',0,0),('back',6,2)]:put('industrial.floor-collar-column',f'collar.{end}-{col}',[x,y,0],q)
    groups=[]
    for name,cols,x0,x1 in [('left',[0],-2.4,-1.2),('centre',[1,2],-1.2,1.2),('right',[3],1.2,2.4)]:groups.append(dict(id='support.'+name,rect=[x0,-.24,x1,6.24],sourceMeshIds=[f'floor.{col}-{row}.floor-1200' for col in cols for row in range(5)]+[f'collar.{end}-{col}.floor-collar-column' for col in cols for end in ['front','back']]))
    for row in range(5):
        y=.6+1.2*row;put('industrial.roof-bay',f'roof.{row}',[0,y,0]);put('industrial.wall-bay',f'wall.right-{row}',[2.4,y,0]);put('industrial.wall-bay',f'wall.left-{row}',[-2.4,y,0],2)
        for side,x in [('left',-1.3),('right',1.3)]:put('industrial.longitudinal-angle',f'roof-angle.{side}-{row}',[x,y,3.9])
    for i,y in enumerate(p['bentCentresY']):put('industrial.iron-bent',f'bent.{i}',[0,y,0])
    for end,y,q in [('floor-return',0,0),('tallow-store',6,2)]:put('industrial.rectangular-door-cap','cap.'+end,[0,y,0],q);put('industrial.door-frame','door.'+end,[0,y,0],q)
    return dict(instances=instances,meshes=[old.transformed(m,inst) for inst in instances for m in parts[inst['moduleId']]],floorGroups=groups)

def export(g,packet,parts):
    blob,views,acc,records=packet;doc=dict(asset={'version':'2.0','generator':'SDR A5 first industrial storage authoring'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../industrial-store-kit-v1/production.bin',byteLength=len(blob))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../industrial-store-kit-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=.65 if r=='iron' else 0,roughnessFactor=.86 if r=='iron' else .94)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId='TheCooling',scope='Empty dry industrial shell only; stock/racks/lamps/source effects unbuilt; independent ColdStore proposal-only'))
    cache={}
    for inst in g['instances']:
        for part in parts[inst['moduleId']]:
            rec=records[part['id']]
            if part['id'] not in cache:primitive={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':ROLES.index(part['role'])};cache[part['id']]=len(doc['meshes']);doc['meshes'].append(dict(name=part['id'],primitives=[primitive]))
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node=dict(name=inst['instanceId']+'.'+part['id'],mesh=cache[part['id']],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=inst['instanceId']+'.'+part['id'],moduleId=inst['moduleId'],geometrySha256=rec['geometrySha256']));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(OUT/'production.gltf',doc)

def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();parts={q:modules(q) for q in ['source','production']}
    for q,groups in parts.items():
        ids=[m['id'] for group in groups.values() for m in group]
        if len(ids)!=len(set(ids)):raise ValueError('Unique primitive IDs required')
    packet=old.packed([m for group in parts['production'].values() for m in group]);(LIB/'production.bin').write_bytes(packet[0]);dump(LIB/'modules.json',dict(profile='artist-fixed-industrial-store-modules-v1',assignmentCommit=CFG['assignmentCommit'],sharedBufferSha256=sha(LIB/'production.bin'),modules=[dict(moduleId=mid,sourceTriangles=sum(len(m['triangles']) for m in parts['source'][mid]),productionTriangles=sum(len(m['triangles']) for m in group),nativeSourceBounds=bounds([v for m in parts['source'][mid] for v in m['vertices']]),nativeProductionBounds=bounds([v for m in group for v in m['vertices']]),primitiveRecords=[dict(partId=m['id'],**packet[3][m['id']]) for m in group]) for mid,group in parts['production'].items()],policy='Fixed-size proper rigid industrial construction. Only Cooling measured; two-location reuse is pending.'))
    versions={}
    for q in ['source','production']:
        g=geometry(P,q);versions[q]=g;target=SRC/P['profileId'] if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));old.export_obj(target/(q+'.obj'),g['meshes']);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    export(versions['production'],packet,parts['production']);dump(OUT/'construction.json',dict(profile=P,sharedInstances=versions['production']['instances'],floorGroups=versions['production']['floorGroups'],uniqueMeshIds=[],sharedBufferSha256=sha(LIB/'production.bin')))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};curved={q:sum(len(m['triangles']) for m in g['meshes'] if any(prefix in m['id'] for prefix in ['.bent.arc.','.roof.skin-','.cap.panel-'])) for q,g in versions.items()};flat={q:counts[q]['triangles']-curved[q] for q in versions};dump(OUT/'complexity.json',dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],curvedTriangles=curved,unchangedFlatTriangles=flat,curvedProductionFraction=curved['production']/curved['source'],method='Actual curved I-section arch/roof72->24 samples and curved cap24->8 per span; flat I columns/ties, real gusset plates, floor/wall panels, collars and door frames retained without subdivision. Overall ratio includes this genuine fixed flat-geometry cost.',dimensionsAreNewAuthoredInterpretation=True));dump(LIB/'reuse.json',dict(sharedBufferSha256=sha(LIB/'production.bin'),profiles=[dict(profileId=P['profileId'],instances=versions['production']['instances'])],measuredIndependentSourceLocations=1,proposedIndependentSourceLocations=2,twoLocationReuseProved=False,wholeFormReuseProved=False));print(json.dumps(dict(counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],curvedTriangles=curved,flatTriangles=flat,sharedBufferBytes=len(packet[0]))))
if __name__=='__main__':build()
