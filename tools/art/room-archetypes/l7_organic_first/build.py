"""L7 first example: grown rib/vault solids, fixed modules and honest curve resampling."""
from pathlib import Path
import importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l7-organic-first-v1';LIB=ROOT/'assets/room-archetypes/organic-rib-kit-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['profiles'][0]
spec=importlib.util.spec_from_file_location('fixed_artist_solid_tools',ROOT/'tools/art/room-archetypes/l6_frontages/build.py');fixed=importlib.util.module_from_spec(spec);spec.loader.exec_module(fixed);old=fixed.old
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','bone','membrane'];MATERIALS=['l7-surgery-floor','l7-grown-rib','l7-pale-lining']
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def active():return CFG['profiles']

def solid(name,rings,role):
    raw=np.array(rings,dtype=float);n=len(raw)//2;centre=raw.mean(0);faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)];positions=[];normals=[];uv=[];triangles=[]
    for face in faces:
        poly=raw[face]
        for i in range(1,len(poly)-1):
            tri=poly[[0,i,i+1]].copy();normal=np.cross(tri[1]-tri[0],tri[2]-tri[0])
            if np.dot(normal,tri.mean(0)-centre)<0:tri=tri[::-1];normal=-normal
            length=np.linalg.norm(normal)
            if length<1e-12:raise ValueError('Degenerate authored solid '+name)
            normal/=length;k=len(positions);positions.extend(tri.tolist());normals.extend([normal.tolist()]*3);axes={0:(1,2),1:(0,2),2:(0,1)}[int(np.argmax(abs(normal)))];uv.extend((tri[:,axes]/2).tolist());triangles.append([k,k+1,k+2])
    return dict(id=name,role=role,vertices=positions,normals=normals,uv=uv,triangles=triangles,bounds=bounds(raw))

def hexa(name,lower,upper,y0,y1,role):
    x0,h0=lower[0];x1,h1=lower[1];u0,k0=upper[0];u1,k1=upper[1]
    return fixed.hexahedron(name,[[x0,y0,h0],[x1,y0,h1],[x1,y1,h1],[x0,y1,h0],[u0,y0,k0],[u1,y0,k1],[u1,y1,k1],[u0,y1,k0]],role)

def rib(quality,small=False):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];radial=CFG['curves']['sourceRadialSegments' if quality=='source' else 'productionRadialSegments'];parts=[]
    radius_x=.88 if small else 1.72;rise=.38 if small else 1.06;tube=.08 if small else .09;depth=.065 if small else .09;prefix='entry-bone' if small else 'rib'
    def ring(theta):
        centre=np.array([radius_x*math.cos(theta),0.,2.5+rise*math.sin(theta)]);normal=np.array([rise*math.cos(theta),0.,radius_x*math.sin(theta)]);normal/=np.linalg.norm(normal)
        return [centre+tube*math.cos(2*math.pi*j/radial)*normal+np.array([0,depth*math.sin(2*math.pi*j/radial),0]) for j in range(radial)]
    for i in range(n):parts.append(solid(f'{prefix}.curve-{i:03d}',ring(math.pi*i/n)+ring(math.pi*(i+1)/n),'bone'))
    leg_count=CFG['curves']['sourceLegSegments' if quality=='source' else 'productionLegSegments'];bow=P['entryLipLegOutwardBowM'] if small else P['ribLegOutwardBowM']
    for side,sign in [('left',-1),('right',1)]:
        def leg_ring(t):
            x=sign*(radius_x+bow*math.sin(math.pi*t));r=tube if small else .10-.01*t
            return [[x+r*math.cos(2*math.pi*j/radial),depth*math.sin(2*math.pi*j/radial),2.5*t] for j in range(radial)]
        for j in range(leg_count):parts.append(solid(f'{prefix}.leg-{side}-{j:02d}',leg_ring(j/leg_count)+leg_ring((j+1)/leg_count),'bone'))
    return parts

def vault(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];parts=[]
    for i in range(n):
        t0,t1=math.pi*i/n,math.pi*(i+1)/n
        inside=[(1.8*math.cos(t),2.5+1.15*math.sin(t)) for t in [t0,t1]];outside=[(1.94*math.cos(t),2.5+1.29*math.sin(t)) for t in [t0,t1]]
        parts.append(hexa(f'vault.skin-{i:03d}',inside,outside,-.6,.6,'membrane'))
    return parts

def cap(quality,front):
    n=CFG['curves']['sourceCapPerSpan' if quality=='source' else 'productionCapPerSpan'];parts=[];y0,y1=(-.24,0) if front else (0,.18)
    def top(x):return 2.5+1.29*math.sqrt(max(0,1-(x/1.94)**2))
    spans=[(-1.94,-.8),(-.8,.8),(.8,1.94)] if front else [(-1.94,1.94)]
    for span,(a,b) in enumerate(spans):
        segments=n if front else 3*n
        if front and span==1:xs=[-.8*math.cos(math.pi*j/segments) for j in range(segments+1)]
        else:
            ta,tb=math.acos(a/1.94),math.acos(b/1.94);xs=[1.94*math.cos(ta+(tb-ta)*j/segments) for j in range(segments+1)]
        for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
            low=lambda x:2.5+.3*math.sqrt(max(0,1-(x/.8)**2)) if front and span==1 else 0.
            parts.append(hexa(('entry' if front else 'back')+f'.skin-{span}-{i:03d}',[(x0,low(x0)),(x1,low(x1))],[(x0,top(x0)),(x1,top(x1))],y0,y1,'membrane'))
    for side,(a,b) in [('left',(-1.98,-1.94)),('right',(1.94,1.98))]:parts.append(box(('entry' if front else 'back')+'.edge-'+side,[a,y0,0],[b,y1,2.5],'membrane'))
    return parts

def modules(quality):
    tile=box('floor-600',[-.3,-.3,-.18],[.3,.3,0],'floor')
    tile['uv']=[[(v[0]+.3)/.6,(v[1]+.3)/.6] if abs(n[2])>.5 else uv for v,n,uv in zip(tile['vertices'],tile['normals'],tile['uv'])]
    return {'organic.floor-600':[tile],
        'organic.floor-collar-column':[box('floor-collar-column',[-.6,-.24,-.18],[.6,0,0],'floor')],
        'organic.sidewall-bay':[box('sidewall-bay',[0,-.6,0],[.18,.6,2.5],'membrane')],
        'organic.vault-bay':vault(quality),'organic.rib-frame':rib(quality),'organic.entry-arch':cap(quality,True),'organic.entry-bone-lip':rib(quality,True),'organic.closed-back':cap(quality,False)}

def geometry(p,quality):
    parts=modules(quality);instances=[];groups=[]
    def put(mid,name,pos,q=0):instances.append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q))
    for col,x in enumerate([-1.5,-.9,-.3,.3,.9,1.5]):
        for row in range(8):put('organic.floor-600',f'floor.{col}-{row}',[x,.3+.6*row,0])
    for i,x in enumerate([-1.2,0,1.2]):
        put('organic.floor-collar-column',f'collar.{i}',[x,0,0]);groups.append(dict(id=['support.left','support.centre','support.right'][i],rect=[x-.6,-.24,x+.6,4.8],sourceMeshIds=[f'floor.{col}-{row}.floor-600' for col in [2*i,2*i+1] for row in range(8)]+[f'collar.{i}.floor-collar-column']))
    for row in range(4):
        y=.6+1.2*row;put('organic.vault-bay',f'vault.{row}',[0,y,0]);put('organic.sidewall-bay',f'wall.right-{row}',[1.8,y,0]);put('organic.sidewall-bay',f'wall.left-{row}',[-1.8,y,0],2)
    for i,y in enumerate(p['ribCentresY']):put('organic.rib-frame',f'rib.{i}',[0,y,0])
    put('organic.entry-arch','entry',[0,0,0]);put('organic.entry-bone-lip','entry.rib-lip',[0,P['entryLipCentreY'],0]);put('organic.closed-back','back',[0,4.8,0])
    return dict(instances=instances,meshes=[old.transformed(m,inst) for inst in instances for m in parts[inst['moduleId']]],floorGroups=groups)

def export(p,g,packet,parts):
    out=ROOT/'assets/room-archetypes'/p['profileId'];blob,views,acc,records=packet;doc=dict(asset={'version':'2.0','generator':'SDR A5 L7 organic first example'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':p['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../organic-rib-kit-v1/production.bin',byteLength=len(blob))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../organic-rib-kit-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(len(MATERIALS))],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.77 if r=='floor' else .91)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId=p['contentId'],scope='Empty Surgery architecture only; independent Stillborn proposal, no biology/source effects'))
    cache={}
    for inst in g['instances']:
        for part in parts[inst['moduleId']]:
            rec=records[part['id']]
            if part['id'] not in cache:prim={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':ROLES.index(part['role'])};cache[part['id']]=len(doc['meshes']);doc['meshes'].append(dict(name=part['id'],primitives=[prim]))
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];name=inst['instanceId']+'.'+part['id'];node=dict(name=name,mesh=cache[part['id']],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=name,moduleId=inst['moduleId'],geometrySha256=rec['geometrySha256']))
            doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(out/'production.gltf',doc)

def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);paint_build();parts={q:modules(q) for q in ['source','production']}
    for q,groups in parts.items():
        ids=[m['id'] for group in groups.values() for m in group]
        if len(ids)!=len(set(ids)):raise ValueError('Primitive IDs must be globally unique within the shared buffer')
    packet=old.packed([m for group in parts['production'].values() for m in group]);(LIB/'production.bin').write_bytes(packet[0]);dump(LIB/'modules.json',dict(profile='artist-fixed-organic-rib-modules-v1',assignmentCommit=CFG['assignmentCommit'],sharedBufferSha256=sha(LIB/'production.bin'),modules=[dict(moduleId=mid,sourceTriangles=sum(len(m['triangles']) for m in parts['source'][mid]),productionTriangles=sum(len(m['triangles']) for m in group),nativeSourceBounds=bounds([v for m in parts['source'][mid] for v in m['vertices']]),nativeProductionBounds=bounds([v for m in group for v in m['vertices']]),primitiveRecords=[dict(partId=m['id'],**packet[3][m['id']]) for m in group]) for mid,group in parts['production'].items()],policy='Fixed-size proper rigid components. One measured profile only; no two-source or whole-form reuse yet.'))
    p=P;out=ROOT/'assets/room-archetypes'/p['profileId'];versions={}
    for q in ['source','production']:
        g=geometry(p,q);versions[q]=g;target=SRC/p['profileId'] if q=='source' else out;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));old.export_obj(target/(q+'.obj'),g['meshes']);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    export(p,versions['production'],packet,parts['production']);dump(out/'construction.json',dict(profile=p,sharedInstances=versions['production']['instances'],floorGroups=versions['production']['floorGroups'],uniqueMeshIds=[],sharedBufferSha256=sha(LIB/'production.bin')))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};dump(out/'complexity.json',dict(profileId=p['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],method='Real curved rib/vault centreline60->24, radial section12->8, bowed legs10->4, cap spans20->8. Flat floor/collar/wall solids unchanged without quota subdivision. Analytic source retained; production resampling is not claimed to retain every third vertex.',dimensionsAreNewAuthoredInterpretation=True))
    dump(LIB/'reuse.json',dict(sharedBufferSha256=sha(LIB/'production.bin'),profiles=[dict(profileId=p['profileId'],instances=versions['production']['instances'])],measuredIndependentSourceLocations=1,proposedIndependentSourceLocations=2,twoLocationReuseProved=False,wholeFormReuseProved=False));print(json.dumps(dict(activeProfiles=1,counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'])))
if __name__=='__main__':build()
