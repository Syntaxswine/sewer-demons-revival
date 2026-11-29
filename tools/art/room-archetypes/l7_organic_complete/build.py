"""Independent inert L7 cell; immutable Surgery modules plus new unfinished solids."""
from pathlib import Path
import copy,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l7-organic-complete-v1';LIB=ROOT/'assets/room-archetypes/organic-rib-complete-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['newProfile'];OUT=ROOT/'assets/room-archetypes'/P['profileId']
spec=importlib.util.spec_from_file_location('immutable_first_organic',ROOT/'tools/art/room-archetypes/l7_organic_first/build.py');first=importlib.util.module_from_spec(spec);spec.loader.exec_module(first)
pt,vec,bounds,box,rotation,dump,sha=first.pt,first.vec,first.bounds,first.box,first.rotation,first.dump,first.sha
ROLES=['floor','bone','membrane'];MATERIALS=['stillborn-cold-tallow','stillborn-grey-bone','stillborn-stalled-lining']
def read(p):return json.loads(p.read_text(encoding='utf-8'))

def stopped_rib(p,quality):
    n=CFG['curves']['sourcePartialRibSegments' if quality=='source' else 'productionPartialRibSegments'];radial=CFG['curves']['sourceRadialSegments' if quality=='source' else 'productionRadialSegments'];legs=CFG['curves']['sourceLegSegments' if quality=='source' else 'productionLegSegments'];left=p['side']=='left';sign=-1 if left else 1;start=math.pi if left else 0.;end=.62*math.pi if left else .30*math.pi;parts=[]
    def ring(theta):
        centre=np.array([1.72*math.cos(theta),p['centreY'],2.5+1.06*math.sin(theta)]);normal=np.array([1.06*math.cos(theta),0,1.72*math.sin(theta)]);normal/=np.linalg.norm(normal)
        return [centre+.09*math.cos(2*math.pi*j/radial)*normal+np.array([0,.09*math.sin(2*math.pi*j/radial),0]) for j in range(radial)]
    for i in range(n):parts.append(first.solid(p['id']+f'.curve-{i:03d}',ring(start+(end-start)*i/n)+ring(start+(end-start)*(i+1)/n),'bone'))
    def leg_ring(t):
        x=sign*(1.72+.10*math.sin(math.pi*t));r=.10-.01*t
        return [[x+r*math.cos(2*math.pi*j/radial),p['centreY']+.09*math.sin(2*math.pi*j/radial),2.5*t] for j in range(radial)]
    for i in range(legs):parts.append(first.solid(p['id']+f'.leg-{i:02d}',leg_ring(i/legs)+leg_ring((i+1)/legs),'bone'))
    return parts

def unique_geometry(quality):
    n=CFG['curves']['sourceAcrossSegments' if quality=='source' else 'productionAcrossSegments'];rows=CFG['curves']['roofDepthBays'];parts=[]
    def cross(t,y,outer):
        progress=math.sin(math.pi*y/P['clearLengthM'])**2;rise=(P['roofEndOuterRiseM'] if outer else P['roofEndInnerRiseM'])-P['roofMiddleDropM']*progress
        return [(1.94 if outer else 1.8)*math.cos(t),y,2.5+rise*math.sin(t)+P['roofAsymmetryM']*math.sin(2*t)*progress]
    for row in range(rows):
        y0,y1=P['clearLengthM']*row/rows,P['clearLengthM']*(row+1)/rows
        for i in range(n):
            t0,t1=math.pi*i/n,math.pi*(i+1)/n
            raw=[cross(t,y,outer) for outer in [False,True] for t,y in [(t0,y0),(t1,y0),(t1,y1),(t0,y1)]]
            parts.append(first.fixed.hexahedron(f'stalled-roof.{row}.{i:03d}',raw,'membrane'))
    for rib in P['partialRibs']:parts+=stopped_rib(rib,quality)
    v=P['valve'];rings=CFG['curves']['sourceValveRings' if quality=='source' else 'productionValveRings'];around=CFG['curves']['sourceValveAround' if quality=='source' else 'productionValveAround']
    def valve_ring(t):
        phi=.98*math.pi/2*t
        return [[v['wallX']+v['bulgeM']*math.sin(phi),v['centreY']+v['halfWidthM']*math.cos(phi)*math.cos(2*math.pi*j/around),v['centreH']+v['halfHeightM']*math.cos(phi)*math.sin(2*math.pi*j/around)] for j in range(around)]
    for i in range(rings):parts.append(first.solid(f'blind-valve.closed-{i:02d}',valve_ring(i/rings)+valve_ring((i+1)/rings),'membrane'))
    return parts

def geometry(quality):
    parts=first.modules(quality);instances=[];groups=[]
    def put(mid,name,pos,q=0):instances.append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q))
    for col,x in enumerate([-1.5,-.9,-.3,.3,.9,1.5]):
        for row in range(6):put('organic.floor-600',f'floor.{col}-{row}',[x,.3+.6*row,0])
    for i,x in enumerate([-1.2,0,1.2]):
        for end,y,q in [('front',0,0),('back',3.6,2)]:put('organic.floor-collar-column',f'collar.{end}-{i}',[x,y,0],q)
        groups.append(dict(id=['support.left','support.centre','support.right'][i],rect=[x-.6,-.24,x+.6,3.84],sourceMeshIds=[f'floor.{col}-{row}.floor-600' for col in [2*i,2*i+1] for row in range(6)]+[f'collar.{end}-{i}.floor-collar-column' for end in ['front','back']]))
    for row in range(3):
        y=.6+1.2*row;put('organic.sidewall-bay',f'wall.right-{row}',[1.8,y,0]);put('organic.sidewall-bay',f'wall.left-{row}',[-1.8,y,0],2)
    put('organic.rib-frame','cold-arch.rib',[0,P['completeRibCentreY'],0])
    for end,y,q in [('cloaca',0,0),('bone-loom',3.6,2)]:put('organic.entry-arch','entry.'+end,[0,y,0],q)
    for end,y,q in [('cloaca',P['entryLipCentresY'][0],0),('bone-loom',P['entryLipCentresY'][1],2)]:put('organic.entry-bone-lip','entry.'+end+'.rib-lip',[0,y,0],q)
    extra=unique_geometry(quality);meshes=[first.old.transformed(m,inst) for inst in instances for m in parts[inst['moduleId']]]+extra
    return dict(instances=instances,extra=extra,meshes=meshes,floorGroups=groups)

def export(g):
    original=read(ROOT/'assets/room-archetypes/surgery-bone-cell-v1/production.gltf');module_doc=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);records={r['partId']:r for m in module_doc['modules'] for r in m['primitiveRecords']}
    blob,views,accessors,unique=first.old.packed(g['extra']);(OUT/'production-unique.bin').write_bytes(blob);ao=len(original['accessors']);vo=len(original['bufferViews'])
    doc=dict(asset={'version':'2.0','generator':'SDR A5 complete organic pair'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../organic-rib-kit-v1/production.bin',byteLength=(ROOT/CFG['fixedFirst']['sharedBuffer']['path']).stat().st_size),dict(uri='production-unique.bin',byteLength=len(blob))],bufferViews=copy.deepcopy(original['bufferViews'])+[{**v,'buffer':1} for v in views],accessors=copy.deepcopy(original['accessors'])+[{**a,'bufferView':a['bufferView']+vo} for a in accessors],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../organic-rib-complete-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(len(MATERIALS))],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.96)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',sourceContentId='TheStillborn',firstSharedArtistCommit=CFG['fixedFirst']['producer'],scope='Independent cold inert unfinished architecture; blind valve nonroute; no source effects or exterior support'))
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
    dump(OUT/'production.gltf',doc);dump(OUT/'unique-primitives.json',dict(buffer=dict(path=(OUT/'production-unique.bin').relative_to(ROOT).as_posix(),sha256=sha(OUT/'production-unique.bin'),byteLength=len(blob)),primitiveRecords=[dict(partId=m['id'],**unique[m['id']]) for m in g['extra']]))

def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();versions={}
    for q in ['source','production']:
        g=geometry(q);versions[q]=g;target=SRC/P['profileId'] if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));first.old.export_obj(target/(q+'.obj'),g['meshes']);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    prod=versions['production'];export(prod);dump(OUT/'construction.json',dict(profile=P,sharedOrigin=CFG['fixedFirst'],sharedInstances=prod['instances'],uniqueMeshIds=[m['id'] for m in prod['extra']],floorGroups=prod['floorGroups'],externalSupportSupplied=False,movingTissueSupplied=False,blindValveHasRoute=False))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};report=dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],method='Fixed original rib/vault/cap source curves retained. New asymmetric lining across60->24, six real longitudinal bays unchanged; stopped ribs30->12 and radial12->8/legs10->4; blind closed-valve rings8->4 and around60->24. Flat floors/walls/collars unpadded. Analytic resampling, not a vertex-subset assertion.',dimensionsAreNewAuthoredInterpretation=True);dump(OUT/'complexity.json',report)
    surgery=read(ROOT/'assets/room-archetypes/surgery-bone-cell-v1/construction.json');module_doc=read(ROOT/CFG['fixedFirst']['moduleRecords']['path']);common=[m for m in module_doc['modules'] if m['moduleId'] in CFG['sharedModuleIds']]
    dump(LIB/'shared-origin.json',CFG['fixedFirst']);dump(LIB/'reuse.json',dict(profile='artist-two-source-organic-component-reuse-v1',originalSharedBuffer=CFG['fixedFirst']['sharedBuffer'],originalModuleRecords=CFG['fixedFirst']['moduleRecords'],commonModuleIds=CFG['sharedModuleIds'],commonPrimitiveRecords=[r for m in common for r in m['primitiveRecords']],profiles=[dict(profileId='surgery-bone-cell-v1',contentId='TheSurgery',sourceArtistCommit=CFG['fixedFirst']['producer'],sharedInstances=surgery['sharedInstances']),dict(profileId=P['profileId'],contentId=P['contentId'],sourceArtistCommit=None,sharedInstances=prod['instances'])],sameRawVertexNormalUvIndexData=True,materialsMayDiffer=True,wholeFormReuseProved=False,scope='Component reuse across two independent original source locations; no shared scene/world floor, route shortcut, runtime or performance adoption'))
    print(json.dumps(dict(profile=P['profileId'],source=counts['source']['triangles'],production=counts['production']['triangles'],fraction=report['productionFraction'],uniqueBufferBytes=(OUT/'production-unique.bin').stat().st_size)))
if __name__=='__main__':build()
