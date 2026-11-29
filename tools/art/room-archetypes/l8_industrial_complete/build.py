"""Independent cold industrial store with immutable shared bays and a new untied frame."""
from pathlib import Path
import copy,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l8-industrial-complete-v1';LIB=ROOT/'assets/room-archetypes/industrial-store-complete-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['newProfile'];OUT=ROOT/'assets/room-archetypes'/P['profileId'];COOLING=ROOT/'assets/room-archetypes/cooling-iron-store-v1'
spec=importlib.util.spec_from_file_location('fixed_first_industrial',ROOT/'tools/art/room-archetypes/l8_industrial_first/build.py');first=importlib.util.module_from_spec(spec);spec.loader.exec_module(first)
pt,vec,bounds,box,rotation,dump,sha=first.pt,first.vec,first.bounds,first.box,first.rotation,first.dump,first.sha
ROLES=['floor','iron','wall'];MATERIALS=['l8-cold-grey-stone','l8-cold-oxide-iron','l8-cold-store-lining']
def read(path):return json.loads(path.read_text(encoding='utf-8'))
def unique_modules(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];frame=[]
    sections=[('web',-.10,.10,-.025,.025),('inner-flange',-.12,-.08,-.1125,.1125),('outer-flange',.08,.12,-.1125,.1125)]
    def ring(t,a,b,y0,y1):
        centre=np.array([P['newFrameHalfSpanM']*math.cos(t),0,P['newFrameSpringM']+P['newFrameRiseM']*math.sin(t)]);normal=np.array([P['newFrameRiseM']*math.cos(t),0,P['newFrameHalfSpanM']*math.sin(t)]);normal/=np.linalg.norm(normal)
        return [centre+normal*r+[0,y,0] for r,y in [(a,y0),(b,y0),(b,y1),(a,y1)]]
    for name,a,b,y0,y1 in sections:
        for i in range(n):frame.append(first.fixed.hexahedron(f'cold-arch.arc.{name}-{i:03d}',ring(math.pi*i/n,a,b,y0,y1)+ring(math.pi*(i+1)/n,a,b,y0,y1),'iron'))
        for side,sign in [('left',-1),('right',1)]:
            x=sign*P['newFrameHalfSpanM'];frame.append(box(f'cold-arch.column.{side}.{name}',[x+a,y0,0],[x+b,y1,P['newFrameSpringM']],'iron'))
    for side,sign in [('left',-1),('right',1)]:frame.append(first.old.prism('cold-arch.knee.'+side,[(sign*P['newFrameHalfSpanM'],2.68),(sign*P['newFrameHalfSpanM'],3.1),(sign*1.96,3.1)],-.1,.1,'iron'))
    rear=[]
    for i in range(n):
        a,b=math.pi*(1-i/n),math.pi*(1-(i+1)/n);x0,x1=2.58*math.cos(a),2.58*math.cos(b);h0,h1=3+1.32*math.sin(a),3+1.32*math.sin(b)
        rear.append(first.fixed.hexahedron(f'cold-rear.closed-{i:03d}',[[x0,-.24,0],[x1,-.24,0],[x1,0,0],[x0,0,0],[x0,-.24,h0],[x1,-.24,h1],[x1,0,h1],[x0,0,h0]],'wall'))
    return {'cold.untied-iron-frame':frame,'cold.closed-rear-cap':rear}
def geometry(quality):
    shared=first.modules(quality);unique=unique_modules(quality);instances=[];new=[]
    def put(mid,name,pos,q=0,extra=False):(new if extra else instances).append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q))
    for col,x in enumerate([-1.8,-.6,.6,1.8]):
        for row in range(6):put('industrial.floor-1200',f'floor.{col}-{row}',[x,.6+1.2*row,0])
        put('industrial.floor-collar-column',f'collar.front-{col}',[x,0,0])
    groups=[]
    for name,cols,x0,x1 in [('left',[0],-2.4,-1.2),('centre',[1,2],-1.2,1.2),('right',[3],1.2,2.4)]:groups.append(dict(id='support.'+name,rect=[x0,-.24,x1,7.2],sourceMeshIds=[f'floor.{col}-{row}.floor-1200' for col in cols for row in range(6)]+[f'collar.front-{col}.floor-collar-column' for col in cols]))
    for row in range(6):
        y=.6+1.2*row;put('industrial.roof-bay',f'roof.{row}',[0,y,0]);put('industrial.wall-bay',f'wall.right-{row}',[2.4,y,0]);put('industrial.wall-bay',f'wall.left-{row}',[-2.4,y,0],2)
        for side,x in [('left',-1.3),('right',1.3)]:put('industrial.longitudinal-angle',f'roof-angle.{side}-{row}',[x,y,3.9])
    put('industrial.rectangular-door-cap','cap.catwalk-return',[0,0,0]);put('industrial.door-frame','door.catwalk-return',[0,0,0])
    for i,y in enumerate(P['newFrameCentresY']):put('cold.untied-iron-frame',f'cold-frame.{i}',[0,y,0],extra=True)
    put('cold.closed-rear-cap','rear.solid',[0,7.2,0],2,True)
    meshes=[first.old.transformed(m,inst) for inst in instances for m in shared[inst['moduleId']]]+[first.old.transformed(m,inst) for inst in new for m in unique[inst['moduleId']]]
    return dict(instances=instances,uniqueInstances=new,meshes=meshes,floorGroups=groups)
def export(g,groups):
    original=read(COOLING/'production.gltf');modules=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);shared={r['partId']:r for m in modules['modules'] for r in m['primitiveRecords']};blob,views,accessors,unique=first.old.packed([m for group in groups.values() for m in group]);(OUT/'production-unique.bin').write_bytes(blob);ao,vo=len(original['accessors']),len(original['bufferViews'])
    doc=dict(asset={'version':'2.0','generator':'SDR A5 complete independent industrial pair'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../industrial-store-kit-v1/production.bin',byteLength=172368),dict(uri='production-unique.bin',byteLength=len(blob))],bufferViews=copy.deepcopy(original['bufferViews'])+[{**v,'buffer':1} for v in views],accessors=copy.deepcopy(original['accessors'])+[{**a,'bufferView':a['bufferView']+vo} for a in accessors],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../industrial-store-complete-v1/materials/'+name+'.png') for name in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=role,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=.65 if role=='iron' else 0,roughnessFactor=.86 if role=='iron' else .94)) for i,role in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheColdStore',scope='Empty dry independent one-return architecture; original loot and incoming routes unexecuted, all exterior support unbuilt'))
    cache={}
    for collection,part_groups,records,is_unique in [(g['instances'],first.modules('production'),shared,False),(g['uniqueInstances'],groups,unique,True)]:
        for inst in collection:
            for part in part_groups[inst['moduleId']]:
                rec=records[part['id']];key=part['id']
                if key not in cache:
                    primitive={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':ROLES.index(part['role'])}
                    if is_unique:primitive['indices']+=ao;primitive['attributes']={k:v+ao for k,v in primitive['attributes'].items()}
                    cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[primitive]))
                x,y,h=vec(inst['position']);q=inst['quarterTurn'];name=inst['instanceId']+'.'+part['id'];node=dict(name=name,mesh=cache[key],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=name,moduleId=inst['moduleId'],geometrySha256=rec['geometrySha256'],fixedFirstBuffer=not is_unique));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(OUT/'production.gltf',doc);dump(OUT/'unique-modules.json',dict(profile='cold-store-new-untied-structure-v1',buffer=dict(path=(OUT/'production-unique.bin').relative_to(ROOT).as_posix(),sha256=sha(OUT/'production-unique.bin'),byteLength=len(blob)),modules=[dict(moduleId=mid,sourceTriangles=sum(len(m['triangles']) for m in unique_modules('source')[mid]),productionTriangles=sum(len(m['triangles']) for m in group),nativeSourceBounds=bounds([v for m in unique_modules('source')[mid] for v in m['vertices']]),nativeProductionBounds=bounds([v for m in group for v in m['vertices']]),primitiveRecords=[dict(partId=m['id'],**unique[m['id']]) for m in group]) for mid,group in groups.items()]))
def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();versions={}
    for quality in ['source','production']:
        g=geometry(quality);versions[quality]=g;target=SRC/P['profileId'] if quality=='source' else OUT;dump(target/(quality+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));first.old.export_obj(target/(quality+'.obj'),g['meshes']);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    export(versions['production'],unique_modules('production'));dump(OUT/'construction.json',dict(profile=P,sharedOrigin=CFG['fixedFirst'],sharedInstances=versions['production']['instances'],uniqueInstances=versions['production']['uniqueInstances'],floorGroups=versions['production']['floorGroups'],outsideSupportSupplied=False))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};curved={q:sum(len(m['triangles']) for m in g['meshes'] if any(t in m['id'] for t in ['.roof.skin-','.cap.panel-','.cold-arch.arc.','.cold-rear.closed-'])) for q,g in versions.items()};flat={q:counts[q]['triangles']-curved[q] for q in counts};dump(OUT/'complexity.json',dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],curvedTriangles=curved,unchangedFlatTriangles=flat,curvedProductionFraction=curved['production']/curved['source'],method='Shared old roof72->24 and doorway cap24->8 retained; new untied frame and solid rear arc72->24. Genuine flat panels/columns/knees unchanged. No quota subdivision or old-module scaling/trimming.',dimensionsAreNewAuthoredInterpretation=True))
    source_modules=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);common=[m for m in source_modules['modules'] if m['moduleId'] in CFG['sharedModuleIds']];dump(LIB/'shared-origin.json',CFG['fixedFirst']);dump(LIB/'reuse.json',dict(profile='artist-two-source-industrial-component-reuse-v1',originalSharedBuffer=CFG['fixedFirst']['sharedBuffer'],originalModuleRecords=CFG['fixedFirst']['moduleRecords'],commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveRecords=[r for m in common for r in m['primitiveRecords']],profiles=[dict(profileId='cooling-iron-store-v1',contentId='TheCooling',sharedInstances=read(COOLING/'construction.json')['sharedInstances']),dict(profileId=P['profileId'],contentId=P['contentId'],sharedInstances=versions['production']['instances'],uniqueInstances=versions['production']['uniqueInstances'])],wholeFormReuseProved=False,scope='Fixed component reuse across independent source locations, not adjacent rooms. Full Cooling bent is deliberately not reused. New frame is separately authored at3.1m spring/2.31m half span, with no cross tie. No shared floor, stock/item fit, runtime or performance adoption.'));print(json.dumps(dict(profile=P['profileId'],source=counts['source']['triangles'],production=counts['production']['triangles'],fraction=counts['production']['triangles']/counts['source']['triangles'],sharedModuleTypes=len(common),uniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size)))
if __name__=='__main__':build()
