"""First mineral architecture: finite grown slab, scalloped rim and low crust ridge."""
from pathlib import Path
import importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l9-mineral-first-v1';LIB=ROOT/'assets/room-archetypes/mineral-crust-kit-v1';CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'));P=CFG['profiles'][0];OUT=ROOT/'assets/room-archetypes'/P['profileId']
spec=importlib.util.spec_from_file_location('fixed_convex_artist_solids',ROOT/'tools/art/room-archetypes/l6_frontages/build.py');fixed=importlib.util.module_from_spec(spec);spec.loader.exec_module(fixed);old=fixed.old
pt,vec,bounds,box,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.rotation,old.dump,old.sha
ROLES=['floor','growth','edge'];MATERIALS=['l9-cold-worn-sulphur','l9-ochre-violet-growth','l9-cool-broken-rind']
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def modules(quality):
    n=CFG['curves']['sourceSegments' if quality=='source' else 'productionSegments'];rim=[];ridge=[]
    for i in range(n):
        y0,y1=-.6+1.2*i/n,-.6+1.2*(i+1)/n
        def edge(y):return .24+.06*math.sin(2*math.pi*(y+.6)/1.2)
        raw=[[x,y,h] for h in [-.24,0] for x,y in [(0,y0),(edge(y0),y0),(edge(y1),y1),(0,y1)]]
        rim.append(fixed.hexahedron(f'rim.cell-{i:03d}',raw,'edge'))
    bays=CFG['curves']['fixedLongitudinalRidgeBays']
    for j in range(bays):
        y0,y1=-.6+1.2*j/bays,-.6+1.2*(j+1)/bays
        def centre(y):return .05*math.sin(2*math.pi*(y+.6)/1.2)
        for i in range(n):
            a,b=math.pi*i/n,math.pi*(i+1)/n;x0,x1=.22*math.cos(b),.22*math.cos(a);h0,h1=.65*math.sin(b),.65*math.sin(a)
            raw=[[x0+centre(y0),y0,-.04],[x1+centre(y0),y0,-.04],[x1+centre(y1),y1,-.04],[x0+centre(y1),y1,-.04],[x0+centre(y0),y0,h0],[x1+centre(y0),y0,h1],[x1+centre(y1),y1,h1],[x0+centre(y1),y1,h0]]
            ridge.append(fixed.hexahedron(f'ridge.bay-{j}.cell-{i:03d}',raw,'growth'))
    tile=box('basal-slab-4800',[-2.4,-2.4,-.24],[2.4,2.4,0],'floor');collar=box('threshold-strip-2400',[-1.2,-.3,-.24],[1.2,0,0],'floor')
    # Periodic original skin crosses the invisible component segmentation. No
    # mortar/joint geometry or painted municipal block grid is introduced.
    tile['uv']=[[(v[0]+2.4)/4.8,(v[1]+2.4)/4.8] if abs(nm[2])>.5 else [(v[0]+2.4)/4.8,(v[2]+.24)/1.2] for v,nm in zip(tile['vertices'],tile['normals'])]
    collar['uv']=[[(v[0]+1.2)/4.8,(v[1]+.3)/4.8] if abs(nm[2])>.5 else [(v[0]+1.2)/2.4,(v[2]+.24)/1.2] for v,nm in zip(collar['vertices'],collar['normals'])]
    for group in [rim,ridge]:
        for m in group:
            m['uv']=[[(v[1]+.6)/1.2,(v[2]+.24)/1.2] if abs(nm[0])>.3 else [(v[0]+.6)/1.2,(v[1]+.6)/1.2] if abs(nm[2])>.3 else [(v[0]+.6)/1.2,(v[2]+.24)/1.2] for v,nm in zip(m['vertices'],m['normals'])]
    return {'mineral.basal-slab-4800':[tile],'mineral.threshold-strip-2400':[collar],'mineral.scalloped-rim-1200':rim,'mineral.low-crust-ridge-1200':ridge}
def geometry(p,quality):
    parts=modules(quality);instances=[]
    def put(mid,name,pos,q=0):instances.append(dict(instanceId=name,moduleId=mid,position=pt(*pos),quarterTurn=q))
    put('mineral.basal-slab-4800','floor.core',[0,2.4,0])
    for end,y,q in [('near',0,0),('far',4.8,2)]:put('mineral.threshold-strip-2400','collar.'+end,[0,y,0],q)
    for row in range(4):
        put('mineral.scalloped-rim-1200',f'rim.right-{row}',[2.4,.6+1.2*row,0]);put('mineral.scalloped-rim-1200',f'rim.left-{row}',[-2.4,.6+1.2*row,0],2)
    for i,y in enumerate(p['ridgeCentresY']):put('mineral.low-crust-ridge-1200',f'crust-ridge.{i}',[p['ridgeCentreX'],y,0])
    groups=[]
    for name,cols,x0,x1,y0,y1 in [('left',[0],-2.4,-1.2,0,4.8),('centre',[1,2],-1.2,1.2,-.3,5.1),('right',[3],1.2,2.4,0,4.8)]:
        ids=['floor.core.basal-slab-4800']
        if name=='centre':ids += [f'collar.{end}.threshold-strip-2400' for end in ['near','far']]
        groups.append(dict(id='support.'+name,rect=[x0,y0,x1,y1],sourceMeshIds=ids))
    return dict(instances=instances,meshes=[old.transformed(m,i) for i in instances for m in parts[i['moduleId']]],floorGroups=groups)
def export(g,packet,parts):
    blob,views,acc,records=packet;doc=dict(asset={'version':'2.0','generator':'SDR first mineral finite-shelf authoring'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':P['profileId'],'children':[]}],meshes=[],buffers=[dict(uri='../mineral-crust-kit-v1/production.bin',byteLength=len(blob))],bufferViews=views,accessors=acc,samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../mineral-crust-kit-v1/materials/'+n+'.png') for n in MATERIALS],textures=[dict(source=i,sampler=0) for i in range(3)],materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=0,roughnessFactor=.93)) for i,r in enumerate(ROLES)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId='TheCrust',scope='Finite hard cold shelf and low ridge only. No ceiling, exterior floor, cliff, atmosphere/chemistry, source effects or second native profile.'))
    cache={}
    for inst in g['instances']:
        for m in parts[inst['moduleId']]:
            rec=records[m['id']]
            if m['id'] not in cache:primitive={**rec['primitive'],'attributes':dict(rec['primitive']['attributes']),'material':ROLES.index(m['role'])};cache[m['id']]=len(doc['meshes']);doc['meshes'].append(dict(name=m['id'],primitives=[primitive]))
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node=dict(name=inst['instanceId']+'.'+m['id'],mesh=cache[m['id']],translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)],extras=dict(sourceElementId=inst['instanceId']+'.'+m['id'],moduleId=inst['moduleId'],geometrySha256=rec['geometrySha256']));doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    dump(OUT/'production.gltf',doc)
def build():
    from paint import build as paint_build
    LIB.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);paint_build();parts={q:modules(q) for q in ['source','production']}
    packet=old.packed([m for group in parts['production'].values() for m in group]);(LIB/'production.bin').write_bytes(packet[0]);dump(LIB/'modules.json',dict(profile='artist-fixed-mineral-crust-modules-v1',assignmentCommit=CFG['assignmentCommit'],sharedBufferSha256=sha(LIB/'production.bin'),modules=[dict(moduleId=mid,sourceTriangles=sum(len(m['triangles']) for m in parts['source'][mid]),productionTriangles=sum(len(m['triangles']) for m in group),nativeSourceBounds=bounds([v for m in parts['source'][mid] for v in m['vertices']]),nativeProductionBounds=bounds([v for m in group for v in m['vertices']]),primitiveRecords=[dict(partId=m['id'],**packet[3][m['id']]) for m in group]) for mid,group in parts['production'].items()],policy='Fixed-size native mineral construction. Only TheCrust measured; independent partner reuse pending.'))
    versions={}
    for q in ['source','production']:
        g=geometry(P,q);versions[q]=g;target=SRC/P['profileId'] if q=='source' else OUT;dump(target/(q+'-mesh.json'),dict(frame='native x,y,h metres',meshes=g['meshes']));old.export_obj(target/(q+'.obj'),g['meshes']);(target/'materials.mtl').write_text('\n'.join('newmtl '+r+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(n+'.png'),target).replace('\\','/')+'\n' for r,n in zip(ROLES,MATERIALS)),encoding='utf-8',newline='\n')
    export(versions['production'],packet,parts['production']);dump(OUT/'construction.json',dict(profile=P,sharedInstances=versions['production']['instances'],floorGroups=versions['production']['floorGroups'],uniqueMeshIds=[],sharedBufferSha256=sha(LIB/'production.bin'),nonSupportRoles=['edge','growth']))
    counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()};curved={q:sum(len(m['triangles']) for m in g['meshes'] if m['role']!='floor') for q,g in versions.items()};flat={q:counts[q]['triangles']-curved[q] for q in versions};dump(OUT/'complexity.json',dict(profileId=P['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],curvedTriangles=curved,unchangedFlatTriangles=flat,curvedProductionFraction=curved['production']/curved['source'],method='Real sinusoidal rim curvature and elliptical low ridge72->24 samples. Fixed four longitudinal ridge bays and all flat slab/collar solids unchanged; no flat quota padding. Physical footprint/bounds fixed.',dimensionsAreNewAuthoredInterpretation=True));dump(LIB/'reuse.json',dict(sharedBufferSha256=sha(LIB/'production.bin'),profiles=[dict(profileId=P['profileId'],instances=versions['production']['instances'])],measuredIndependentSourceLocations=1,proposedIndependentSourceLocations=2,twoLocationReuseProved=False,wholeFormReuseProved=False));print(json.dumps(dict(counts=counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],sharedBufferBytes=len(packet[0]))))
if __name__=='__main__':build()
