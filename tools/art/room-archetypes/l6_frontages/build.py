"""L6 frontage pilot: fixed-size timber/step/canvas, one measured closed-front example."""
from pathlib import Path
import importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l6-frontages-v1';LIB=ROOT/'assets/room-archetypes/frontage-canopy-kit-v1'
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));ROLES=['floor','wood','shutter','cloth'];MATERIALS=['l6-dusty-step','l6-frame-timber','l6-closed-shutter','l6-quiet-canvas']
spec=importlib.util.spec_from_file_location('fixed_artist_solid_tools',ROOT/'tools/art/room-archetypes/service_cells/build.py');old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def active():return [p for p in CFG['profiles'] if p['profileId'] in CFG['activeProfileIds']]

def hexahedron(name,raw,role):
    """Closed curved-cloth cell, with exact outward flat triangle normals."""
    raw=np.asarray(raw,dtype=float);centre=raw.mean(0);faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
    positions=[];normals=[];uv=[];triangles=[]
    for face in faces:
        poly=raw[face]
        for j in [1,2]:
            tri=poly[[0,j,j+1]].copy();n=np.cross(tri[1]-tri[0],tri[2]-tri[0])
            if np.dot(n,tri.mean(0)-centre)<0:tri=tri[::-1];n=-n
            n/=np.linalg.norm(n);k=len(positions);positions.extend(tri.tolist());normals.extend([n.tolist()]*3)
            axis=int(np.argmax(np.abs(n)));axes={0:(1,2),1:(0,2),2:(0,1)}[axis];uv.extend((tri[:,axes]/2).tolist());triangles.append([k,k+1,k+2])
    return dict(id=name,role=role,vertices=positions,normals=normals,uv=uv,triangles=triangles,bounds=bounds(raw))

def canopy(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];rows=CFG['curves']['depthSegments'];thick=CFG['curves']['verticalClothThicknessM'];result=[]
    def top(u,v):return 2.78+.32*v+.04*math.sin(math.pi*v)-.06*math.sin(math.pi*u)**2
    def cell(name,u0,u1,v0,v1,bottom,upper):
        corners=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
        raw=[[.9*(u-.5),1.4*(v-.5),f(u,v)] for f in [bottom,upper] for u,v in corners]
        return hexahedron(name,raw,'cloth')
    for i in range(n):
        u0,u1=i/n,(i+1)/n
        for j in range(rows):result.append(cell(f'awning.roof-{i:03d}-{j}',u0,u1,j/rows,(j+1)/rows,lambda u,v:top(u,v)-thick,top))
        # The hem meets the actual first roof-cell underside. Its narrow top is
        # interpolated on that planar cell, without a fictitious thick roof box.
        def hem_top(u,v):return top(u,0)-thick+(top(u,1/rows)-top(u,0))*v*rows
        result.append(cell(f'awning.hem-{i:03d}',u0,u1,0,CFG['curves']['hemDepthM']/1.4,lambda u,v:2.55-.08*math.sin(math.pi*u)**2,hem_top))
    return result

def modules(quality):
    return {'frontage.step-tile':[box('frontage.step-tile',[-.45,-.7,-.18],[.45,.7,0],'floor')],
        'frontage.post':[box('frontage.post',[-.08,-.08,0],[.08,.08,2.65],'wood')],
        'frontage.front-beam':[box('frontage.front-beam',[-1.8,-.07,0],[1.8,.07,.12],'wood')],
        'frontage.back-panel':[box('frontage.back-panel',[-.45,0,-.18],[.45,.12,3.12],'shutter')],
        'frontage.awning-bay':canopy(quality)}

def geometry(p,quality):
    instances=[]
    def place(module,name,t,q=0):instances.append(dict(instanceId=name,moduleId=module,position=pt(*t),quarterTurn=q))
    for i,x in enumerate([-1.35,-.45,.45,1.35]):
        place('frontage.step-tile',f'step.{i}',[x,-.7,0]);place('frontage.back-panel',f'closed-face.{i}',[x,0,0]);place('frontage.awning-bay',f'awning.{i}',[x,-.7,0])
    for side,x in [('left',-1.72),('right',1.72)]:place('frontage.post','post.'+side,[x,-1.26,0])
    place('frontage.front-beam','front-beam',[0,-1.26,2.65])
    parts=modules(quality);meshes=[old.transformed(m,inst) for inst in instances for m in parts[inst['moduleId']]]
    return dict(instances=instances,meshes=meshes,floorGroups=[
        dict(id='support.step.left',rect=[-1.8,-1.4,-.9,0],sourceMeshIds=['step.0.frontage.step-tile']),
        dict(id='support.step.centre',rect=[-.9,-1.4,.9,0],sourceMeshIds=['step.1.frontage.step-tile','step.2.frontage.step-tile']),
        dict(id='support.step.right',rect=[.9,-1.4,1.8,0],sourceMeshIds=['step.3.frontage.step-tile'])])

def export(p,g,packet,parts):
    out=ROOT/'assets/room-archetypes'/p['profileId'];blob,views,acc,records=packet
    doc=dict(asset={'version':'2.0','generator':'SDR A5 L6 frontage first example'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':p['profileId'],'children':[]}],meshes=[],
        buffers=[dict(uri='../frontage-canopy-kit-v1/production.bin',byteLength=len(blob))],bufferViews=views,accessors=acc,
        samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../frontage-canopy-kit-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(len(MATERIALS))],
        materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.97)) for i,r in enumerate(ROLES)],
        extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId=p['contentId'],scope='One empty measured authoring example; LostAndFound proposal only'))
    cache={}
    for inst in g['instances']:
        for part in parts[inst['moduleId']]:
            rec=records[part['id']]
            if part['id'] not in cache:
                prim={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':ROLES.index(part['role'])};cache[part['id']]=len(doc['meshes']);doc['meshes'].append(dict(name=part['id'],primitives=[prim]))
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];name=inst['instanceId']+'.'+part['id']
            node=dict(name=name,mesh=cache[part['id']],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=name,moduleId=inst['moduleId'],geometrySha256=rec['geometrySha256']))
            doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(out/'production.gltf',doc)

def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);paint_build();parts={q:modules(q) for q in ['source','production']};packet=old.packed([m for group in parts['production'].values() for m in group]);(LIB/'production.bin').write_bytes(packet[0])
    dump(LIB/'modules.json',dict(profile='artist-fixed-frontage-modules-v1',assignmentCommit=CFG['assignmentCommit'],sharedBufferSha256=sha(LIB/'production.bin'),
        modules=[dict(moduleId=mid,sourceTriangles=sum(len(m['triangles']) for m in parts['source'][mid]),productionTriangles=sum(len(m['triangles']) for m in group),primitiveRecords=[dict(partId=m['id'],**packet[3][m['id']]) for m in group]) for mid,group in parts['production'].items()],
        policy='Exact fixed-size components; proper rigid placements only. First example proves within-profile instancing, not two-location reuse.'))
    reports=[];reuse=[]
    for p in active():
        out=ROOT/'assets/room-archetypes'/p['profileId'];src=SRC/p['profileId'];versions={}
        for q in ['source','production']:
            g=geometry(p,q);versions[q]=g;target=src if q=='source' else out;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));old.export_obj(target/(q+'.obj'),g['meshes'])
            (target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
        export(p,versions['production'],packet,parts['production'])
        dump(out/'construction.json',dict(profile=p,sharedInstances=versions['production']['instances'],floorGroups=versions['production']['floorGroups'],uniqueMeshIds=[],sharedBufferSha256=sha(LIB/'production.bin')))
        counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()}
        report=dict(profileId=p['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],retainedAcrossSourceIndices=list(range(0,37,3)),
            method='Real curved canopy/hem36->12 retained across samples; four genuine depth curve spans retained. Flat step/frame/closed boards unchanged, without quota subdivision.',dimensionsAreNewAuthoredInterpretation=True)
        dump(out/'complexity.json',report);reports.append(report);reuse.append(dict(profileId=p['profileId'],instances=versions['production']['instances']))
    dump(LIB/'reuse.json',dict(sharedBufferSha256=sha(LIB/'production.bin'),profiles=reuse,measuredIndependentSourceLocations=1,proposedIndependentSourceLocations=2,twoLocationReuseProved=False,wholeFormReuseProved=False))
    print(json.dumps(dict(activeProfiles=1,triangles=[reports[0]['source']['triangles'],reports[0]['production']['triangles']],fraction=reports[0]['productionFraction'])))
if __name__=='__main__':build()
