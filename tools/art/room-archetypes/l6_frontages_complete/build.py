"""Complete L6 frontage: unchanged shared accessors plus one unique counter/hood buffer."""
from pathlib import Path
import copy,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l6-frontages-complete-v1';LIB=ROOT/'assets/room-archetypes/frontage-canopy-complete-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['newProfile'];OUT=ROOT/'assets/room-archetypes'/P['profileId']
spec=importlib.util.spec_from_file_location('immutable_first_frontage',ROOT/'tools/art/room-archetypes/l6_frontages/build.py');first=importlib.util.module_from_spec(spec);spec.loader.exec_module(first)
pt,vec,bounds,box,rotation,dump,sha=first.pt,first.vec,first.bounds,first.box,first.rotation,first.dump,first.sha
ROLES=['floor','wood','cloth','counter'];MATERIALS=['laf-customer-pad','laf-warm-timber','laf-worn-canvas','laf-counter-wood']
def read(p):return json.loads(p.read_text(encoding='utf-8'))

def unique_geometry(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];rows=CFG['curves']['depthSegments'];thick=CFG['curves']['clothThicknessM'];meshes=[]
    def top(u,v):return 3.1-.2*v+.03*math.sin(math.pi*v)-.06*math.sin(math.pi*u)**2
    for bay,x in enumerate([-.9,0,.9]):
        def cell(name,u0,u1,v0,v1,lower,upper,role):
            corners=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)];raw=[[x+.9*(u-.5),1.5*v,f(u,v)] for f in [lower,upper] for u,v in corners]
            return first.hexahedron(name,raw,role)
        for i in range(n):
            u0,u1=i/n,(i+1)/n
            for j in range(rows):meshes.append(cell(f'unique.hood-{bay}.{i:03d}-{j}',u0,u1,j/rows,(j+1)/rows,lambda u,v:top(u,v)-thick,top,'cloth'))
            def back_top(u,v):return top(u,.75)+(top(u,1)-top(u,.75))*(v-.75)/.25-thick
            meshes.append(cell(f'unique.back-{bay}.{i:03d}',u0,u1,1.38/1.5,1.,lambda u,v:0.,back_top,'wood'))
    meshes += [box('unique.front-beam-2.7',[-1.35,-1.33,2.65],[1.35,-1.19,2.77],'wood'),
        box('unique.counter-apron',[-1.35,0,0],[1.35,.12,.91],'counter'),box('unique.counter-top',[-1.35,-.06,.91],[1.35,.6,.97],'counter'),
        box('unique.end-screen.left',[-1.35,.12,0],[-1.23,1.5,1.25],'wood'),box('unique.end-screen.right',[1.23,.12,0],[1.35,1.5,1.25],'wood')]
    return meshes

def geometry(quality):
    parts=first.modules(quality);instances=[]
    for i,x in enumerate([-.9,0,.9]):
        for mid,prefix in [('frontage.step-tile','step'),('frontage.awning-bay','awning')]:instances.append(dict(instanceId=f'{prefix}.{i}',moduleId=mid,position=pt(x,-.7,0),quarterTurn=0))
    for side,x in [('left',-1.27),('right',1.27)]:instances.append(dict(instanceId='post.'+side,moduleId='frontage.post',position=pt(x,-1.26,0),quarterTurn=0))
    extra=unique_geometry(quality);meshes=[first.old.transformed(m,inst) for inst in instances for m in parts[inst['moduleId']]]+extra
    return dict(instances=instances,extra=extra,meshes=meshes,floorGroups=[dict(id='support.customer-pad',rect=[-1.35,-1.4,1.35,0],sourceMeshIds=[f'step.{i}.frontage.step-tile' for i in range(3)])])

def export(g):
    original=read(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/production.gltf');module_doc=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);records={r['partId']:r for m in module_doc['modules'] for r in m['primitiveRecords']}
    blob,views,accessors,unique=first.old.packed(g['extra']);(OUT/'production-unique.bin').write_bytes(blob);ao=len(original['accessors']);vo=len(original['bufferViews'])
    doc=dict(asset={'version':'2.0','generator':'SDR A5 complete L6 frontage'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],
        buffers=[dict(uri='../frontage-canopy-kit-v1/production.bin',byteLength=81408),dict(uri='production-unique.bin',byteLength=len(blob))],
        bufferViews=copy.deepcopy(original['bufferViews'])+[{**v,'buffer':1} for v in views],accessors=copy.deepcopy(original['accessors'])+[{**a,'bufferView':a['bufferView']+vo} for a in accessors],
        samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../frontage-canopy-complete-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(len(MATERIALS))],
        materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.78 if r=='counter' else .97)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheLostAndFound',firstSharedArtistCommit=CFG['assignmentCommit'],scope='Empty measured service frontage; no staff floor/source effect/campaign authority'))
    cache={}
    def add(name,key,record,inst=None):
        if key not in cache:
            primitive={**record['primitive'],'attributes':dict(record['primitive']['attributes'])}
            if inst is None:primitive['indices']+=ao;primitive['attributes']={k:v+ao for k,v in primitive['attributes'].items()}
            primitive['material']=ROLES.index(record['role']);cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=key,primitives=[primitive]))
        node=dict(name=name,mesh=cache[key],extras=dict(sourceElementId=name,moduleId=None if inst is None else inst['moduleId'],geometrySha256=record['geometrySha256']))
        if inst is not None:
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node.update(translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)])
        doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    for inst in g['instances']:
        for part in first.modules('production')[inst['moduleId']]:add(inst['instanceId']+'.'+part['id'],part['id'],records[part['id']],inst)
    for part in g['extra']:add(part['id'],part['id'],unique[part['id']])
    dump(OUT/'production.gltf',doc)

def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();versions={}
    for q in ['source','production']:
        g=geometry(q);versions[q]=g;target=SRC/P['profileId'] if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));first.old.export_obj(target/(q+'.obj'),g['meshes'])
        (target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    prod=versions['production'];export(prod)
    dump(OUT/'construction.json',dict(profile=P,sharedOrigin=CFG['fixedFirst'],sharedInstances=prod['instances'],uniqueMeshIds=[m['id'] for m in prod['extra']],floorGroups=prod['floorGroups'],staffFloorSupplied=False))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()}
    report=dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],retainedAcrossSourceIndices=list(range(0,37,3)),method='Original curved canopy plus new rear hood/back-top36->12 retained across samples; four genuine depth spans unchanged. Flat counter/short beam/screens unpadded.',dimensionsAreNewAuthoredInterpretation=True)
    dump(OUT/'complexity.json',report);dump(LIB/'shared-origin.json',CFG['fixedFirst'])
    quiet=read(ROOT/'assets/room-archetypes/quiet-booth-frontage-v1/construction.json');module_doc=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);common=[m for m in module_doc['modules'] if m['moduleId'] in CFG['sharedModuleIds']]
    dump(LIB/'reuse.json',dict(profile='artist-two-source-frontage-reuse-input-v1',originalSharedBuffer=CFG['fixedFirst']['sharedBuffer'],originalModuleRecords=CFG['fixedFirst']['moduleRecords'],
        commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveRecords=[r for m in common for r in m['primitiveRecords']],profiles=[dict(profileId='quiet-booth-frontage-v1',contentId='TheQuietBooth',sourceArtistCommit=CFG['assignmentCommit'],sharedInstances=quiet['sharedInstances']),dict(profileId=P['profileId'],contentId=P['contentId'],sourceArtistCommit=None,sharedInstances=prod['instances'])],
        sameRawVertexNormalUvIndexData=True,materialsMayDiffer=True,wholeFormReuseProved=False,scope='Two independent source profiles, not a joined scene or source shortcut; validation result is recorded separately'))
    print(json.dumps(dict(profile=P['profileId'],source=counts['source']['triangles'],production=counts['production']['triangles'],fraction=report['productionFraction'],uniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size)))
if __name__=='__main__':build()
