"""Independent grown Hall with immutable shared slabs/thresholds and unique fused architecture."""
from pathlib import Path
import copy,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l9-mineral-complete-v1';LIB=ROOT/'assets/room-archetypes/mineral-grown-complete-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['newProfile'];OUT=ROOT/'assets/room-archetypes'/P['profileId'];CRUST=ROOT/'assets/room-archetypes/crust-cold-shelf-v1'
spec=importlib.util.spec_from_file_location('fixed_first_mineral',ROOT/'tools/art/room-archetypes/l9_mineral_first/build.py');first=importlib.util.module_from_spec(spec);spec.loader.exec_module(first)
pt,vec,bounds,box,rotation,dump,sha=first.pt,first.vec,first.bounds,first.box,first.rotation,first.dump,first.sha
MATERIALS=['l9-hall-grown-master','l9-hall-threshold-front','l9-hall-threshold-back','l9-hall-threshold-hoard'];SLOTS=['main','front','back','hoard']
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def closed_loft(name,a,b,role='growth'):
    n=len(a);points=np.array(a+b,float);faces=[]
    for i in range(n):j=(i+1)%n;faces.extend([[i,j,n+j],[i,n+j,n+i]])
    for i in range(1,n-1):faces.extend([[0,i+1,i],[n,n+i,n+i+1]])
    vertices=[];normals=[];uv=[];triangles=[];centre=points.mean(0)
    for face in faces:
        tri=points[face];normal=np.cross(tri[1]-tri[0],tri[2]-tri[0]);normal/=np.linalg.norm(normal)
        if np.dot(normal,tri.mean(0)-centre)<0:tri=tri[::-1];normal=-normal
        index=len(vertices);vertices.extend(tri.tolist());normals.extend([normal.tolist()]*3);uv.extend([[0.,0.]]*3);triangles.append([index,index+1,index+2])
    return dict(id=name,role=role,vertices=vertices,normals=normals,uv=uv,triangles=triangles,bounds=bounds(vertices))
def unique_modules(quality):
    n=CFG['curves']['sourceSegments' if quality=='source' else 'productionSegments'];cn=CFG['curves']['sourceCapPerSpan' if quality=='source' else 'productionCapPerSpan'];cove=[];vault=[];caps=[];side=[];column=[]
    for i in range(n):
        a,b=math.pi*i/(2*n),math.pi*(i+1)/(2*n)
        def cv(t,y,outer):r=.75 if outer else .45;return [1.95+r*math.sin(t),y,.45-r*math.cos(t)]
        cove.append(first.fixed.hexahedron(f'cove.curve-{i:03d}',[cv(t,y,o) for o in [False,True] for t,y in [(a,-.6),(b,-.6),(b,.6),(a,.6)]],'growth'))
        a,b=math.pi*i/n,math.pi*(i+1)/n
        def roof(t,y,outer):return [(2.7 if outer else 2.4)*math.cos(t),y,2.8+(2.4 if outer else 2.1)*math.sin(t)]
        vault.append(first.fixed.hexahedron(f'vault.curve-{i:03d}',[roof(t,y,o) for o in [False,True] for t,y in [(a,-.6),(b,-.6),(b,.6),(a,.6)]],'growth'))
    cove.append(box('wall.straight',[2.4,-.6,.45],[2.7,.6,2.8],'growth'))
    for span,(lo,hi) in enumerate([(-2.7,-1.),(-1.,1.),(1.,2.7)]):
        xs=np.linspace(lo,hi,cn+1)
        def upper(x):return 2.8+2.4*math.sqrt(max(0,1-(x/2.7)**2))
        def lower(x):return 2.5+.8*math.sqrt(max(0,1-x*x)) if span==1 else 0.
        for i,(x0,x1) in enumerate(zip(xs,xs[1:])):caps.append(first.fixed.hexahedron(f'endcap.curve-{span}-{i:03d}',[[x0,-.3,lower(x0)],[x1,-.3,lower(x1)],[x1,.02,lower(x1)],[x0,.02,lower(x0)],[x0,-.3,upper(x0)],[x1,-.3,upper(x1)],[x1,.02,upper(x1)],[x0,.02,upper(x0)]],'growth'))
    for span,(lo,hi) in enumerate([(-1.2,-1.),(-1.,1.),(1.,1.2)]):
        xs=np.linspace(lo,hi,cn+1)
        def bottom(x):return 2.5+.2*math.sqrt(max(0,1-x*x)) if span==1 else 0.
        for i,(x0,x1) in enumerate(zip(xs,xs[1:])):side.append(first.fixed.hexahedron(f'sidecap.curve-{span}-{i:03d}',[[x0,-.3,bottom(x0)],[x1,-.3,bottom(x1)],[x1,.02,bottom(x1)],[x0,.02,bottom(x0)],[x0,-.3,2.8],[x1,-.3,2.8],[x1,.02,2.8],[x0,.02,2.8]],'growth'))
    for i,(a,b) in enumerate(zip(P['columnRings'],P['columnRings'][1:])):
        def ring(r):return [[r['cx']+r['rx']*math.cos(2*math.pi*j/n),r['ry']*math.sin(2*math.pi*j/n),r['h']] for j in range(n)]
        column.append(closed_loft('column.frustum-'+str(i),ring(a),ring(b)))
    return {'hall.cove-wall-1200':cove,'hall.grown-vault-1200':vault,'hall.grown-end-opening':caps,'hall.grown-side-opening':side,'hall.fused-column':column}
def geometry(quality):
    shared=first.modules(quality);new=unique_modules(quality);instances=[];unique=[]
    def put(mid,name,pos,q=0,slot='main',extra=False):(unique if extra else instances).append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q,materialSlot=slot))
    for i,y in enumerate([2.4,7.2]):put('mineral.basal-slab-4800','floor.core-'+str(i),[0,y,0])
    for name,pos,q,slot in [('castle-gate',[0,0,0],0,'front'),('court',[0,9.6,0],2,'back'),('sulphur-hoard',[2.4,4.8,0],1,'hoard')]:put('mineral.threshold-strip-2400','collar.'+name,pos,q,slot)
    for row in range(8):
        y=.6+1.2*row;put('hall.grown-vault-1200','vault.'+str(row),[0,y,0],extra=True);put('hall.cove-wall-1200','cove.left-'+str(row),[0,y,0],2,extra=True)
        if row not in [3,4]:put('hall.cove-wall-1200','cove.right-'+str(row),[0,y,0],extra=True)
    put('hall.grown-end-opening','cap.castle-gate',[0,0,0],extra=True);put('hall.grown-end-opening','cap.court',[0,9.6,0],2,extra=True);put('hall.grown-side-opening','cap.sulphur-hoard',[2.4,4.8,0],1,extra=True)
    for side,q in [('right',0),('left',2)]:
        for i,y in enumerate(P['columnCentresY']):put('hall.fused-column',f'column.{side}-{i}',[0,y,0],q,extra=True)
    common=[];unique_meshes=[]
    for inst in instances:
        for m in shared[inst['moduleId']]:part=first.old.transformed(m,inst);part['materialSlot']=inst['materialSlot'];common.append(part)
    for inst in unique:
        for m in new[inst['moduleId']]:
            part=first.old.transformed(m,inst);part['materialSlot']='main';part['uv']=[[(v[0]+2.4)/4.8+.4*v[2]/5.2,v[1]/4.8+.9*v[2]/5.2] for v in part['vertices']];unique_meshes.append(part)
    core=['floor.core-0.basal-slab-4800','floor.core-1.basal-slab-4800'];groups=[]
    for name,rect,ids in [('longitudinal',[-1,-.3,1,9.9],core+['collar.castle-gate.threshold-strip-2400','collar.court.threshold-strip-2400']),('left',[-2.4,0,-1,9.6],core),('right-near',[1,0,2.4,3.6],core),('hoard-side',[1,3.6,2.7,6],core+['collar.sulphur-hoard.threshold-strip-2400']),('right-far',[1,6,2.4,9.6],core)]:groups.append(dict(id='support.'+name,rect=rect,sourceMeshIds=ids))
    return dict(instances=instances,uniqueTemplateInstances=unique,uniqueMeshes=unique_meshes,meshes=common+unique_meshes,floorGroups=groups)
def export(g):
    original=read(CRUST/'production.gltf');md=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);shared={r['partId']:r for m in md['modules'] for r in m['primitiveRecords']};blob,views,accessors,unique=first.old.packed(g['uniqueMeshes']);(OUT/'production-unique.bin').write_bytes(blob);ao,vo=len(original['accessors']),len(original['bufferViews'])
    doc=dict(asset={'version':'2.0','generator':'SDR complete independent mineral pair'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../mineral-crust-kit-v1/production.bin',byteLength=157344),dict(uri='production-unique.bin',byteLength=len(blob))],bufferViews=copy.deepcopy(original['bufferViews'])+[{**v,'buffer':1} for v in views],accessors=copy.deepcopy(original['accessors'])+[{**a,'bufferView':a['bufferView']+vo} for a in accessors],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../mineral-grown-complete-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(4)],materials=[dict(name=k,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.93)) for i,k in enumerate(SLOTS)],extras=dict(nativeToGltf='(x,h,-y) determinant+1 once',sourceContentId='TheYellowHall',scope='Empty grown architecture; independent Crust, all exteriors/contents/effects unbound',uvPolicy='Old shared UVs exact. New Hall-only phase skins align collars; unique world-projected grown surfaces continue the same paint at floor contact.'))
    cache={}
    for inst in g['instances']:
        for m in first.modules('production')[inst['moduleId']]:
            rec=shared[m['id']];key=(m['id'],inst['materialSlot'])
            if key not in cache:primitive={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':SLOTS.index(inst['materialSlot'])};cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=m['id']+'.'+inst['materialSlot'],primitives=[primitive]))
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node=dict(name=inst['instanceId']+'.'+m['id'],mesh=cache[key],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=inst['instanceId']+'.'+m['id'],moduleId=inst['moduleId'],sharedPartId=m['id'],geometrySha256=rec['geometrySha256'],fixedFirstBuffer=True));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    for m in g['uniqueMeshes']:
        rec=unique[m['id']];primitive={**rec['primitive'],'attributes':{k:v+ao for k,v in rec['primitive']['attributes'].items()},'indices':rec['primitive']['indices']+ao,'material':0};mi=len(doc['meshes']);doc['meshes'].append(dict(name=m['id'],primitives=[primitive]));node=dict(name=m['id'],mesh=mi,extras=dict(sourceElementId=m['id'],geometrySha256=rec['geometrySha256'],fixedFirstBuffer=False));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(OUT/'production.gltf',doc);dump(OUT/'unique-geometry.json',dict(profile='hall-world-authored-grown-geometry-v1',buffer=dict(path=(OUT/'production-unique.bin').relative_to(ROOT).as_posix(),sha256=sha(OUT/'production-unique.bin'),byteLength=len(blob)),records=[dict(partId=k,**v) for k,v in unique.items()],policy='New Hall geometry has unique world-projected UVs. Repeated construction templates are not claimed as exported-buffer instancing.'))
def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();versions={}
    for q in ['source','production']:
        g=geometry(q);versions[q]=g;target=SRC/P['profileId'] if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));objmeshes=copy.deepcopy(g['meshes'])
        for m in objmeshes:m['role']=m['materialSlot']
        first.old.export_obj(target/(q+'.obj'),objmeshes);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(SLOTS,MATERIALS)),encoding='utf-8',newline='\n')
    export(versions['production']);dump(OUT/'construction.json',dict(profile=P,sharedOrigin=CFG['fixedFirst'],sharedInstances=versions['production']['instances'],uniqueTemplateInstances=versions['production']['uniqueTemplateInstances'],floorGroups=versions['production']['floorGroups'],uniqueExportHasWorldGeometry=True,outsideSupportSupplied=False))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};flat={q:sum(len(m['triangles']) for m in g['meshes'] if m['role']=='floor' or m['id'].endswith('.wall.straight')) for q,g in versions.items()};curved={q:counts[q]['triangles']-flat[q] for q in versions};dump(OUT/'complexity.json',dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],curvedTriangles=curved,unchangedFlatTriangles=flat,curvedProductionFraction=curved['production']/curved['source'],method='True cove/vault/column curves72->24; curved opening spans24->8. Convex column caps use efficient n-2 triangulation, not quota subdivision. Flat shared slabs/collars and vertical wall solids unchanged; all physical bounds fixed.',dimensionsAreNewAuthoredInterpretation=True));common=[m for m in read(ROOT/CFG['fixedFirst']['moduleRecords']['path'])['modules'] if m['moduleId'] in CFG['sharedModuleIds']];dump(LIB/'shared-origin.json',CFG['fixedFirst']);dump(LIB/'reuse.json',dict(profile='artist-independent-mineral-component-pair-v1',originalSharedBuffer=CFG['fixedFirst']['sharedBuffer'],originalModuleRecords=CFG['fixedFirst']['moduleRecords'],commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveRecords=[r for m in common for r in m['primitiveRecords']],profiles=[dict(profileId='crust-cold-shelf-v1',contentId='TheCrust',sharedInstances=read(CRUST/'construction.json')['sharedInstances']),dict(profileId=P['profileId'],contentId='TheYellowHall',sharedInstances=versions['production']['instances'],uniqueWorldMeshCount=len(versions['production']['uniqueMeshes']))],wholeFormReuseProved=False,scope='Exact basal/threshold component bytes/accessors across two independent source locations. Hall-only material phases do not edit the first geometry, UVs or skins. New grown geometry is unique; construction-template repetition is not extra buffer reuse. No shared floor, shortcut, native/runtime/performance or whole-form adoption.'));print(json.dumps(dict(source=counts['source']['triangles'],production=counts['production']['triangles'],fraction=counts['production']['triangles']/counts['source']['triangles'],flat=flat,commonTypes=2,uniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size)))
if __name__=='__main__':build()
