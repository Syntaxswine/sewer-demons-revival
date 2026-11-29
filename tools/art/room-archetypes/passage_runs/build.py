"""Fixed-size service-run core; new source-specific roofs/apertures. No runtime."""
from pathlib import Path
import hashlib,importlib.util,json,math,os
import numpy as np
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/passage-runs-v1';LIB=ROOT/'assets/room-archetypes/passage-run-kit-v1'
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
spec=importlib.util.spec_from_file_location('accepted_artist_geometry_tools',ROOT/'tools/art/room-archetypes/service_cells/build.py');old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
pt,vec,bounds,box,prism,rotation,dump,sha=old.pt,old.vec,old.bounds,old.box,old.prism,old.rotation,old.dump,old.sha
ROLES=['wall','floor','iron']
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def active():return [p for p in CFG['profiles'] if p['profileId'] in CFG['activeProfileIds']]
def angles(quality):
    n=CFG['curves']['sourceSegments'];m=CFG['curves']['productionSegments'];return [i*math.pi/n for i in (range(n+1) if quality=='source' else [round(j*n/m) for j in range(m+1)])]
def modules():
    return {'run.floor-strip':[box('run.floor-strip',[-1.4,-1,-.15],[1.4,1,0],'floor')],
        'run.wall-lower':[box('run.wall-lower',[-.1,-1,0],[.1,1,1.8])],
        'run.wall-coping':[box('run.wall-coping',[-.1,-1,1.8],[.1,1,2.0])]}
def transformed(m,q=0,t=(0,0,0)):
    r=rotation(q);v=np.array(m['vertices'])@r.T+np.array(t);return {**m,'vertices':v.tolist(),'normals':(np.array(m['normals'])@r.T).tolist(),'bounds':bounds(v)}
def geometry(p,quality):
    L=p['bays']*2.;a=angles(quality);instances=[];extra=[];floors=[]
    def place(module,name,t):instances.append(dict(instanceId=name,moduleId=module,position=pt(*t),quarterTurn=0))
    for i in range(p['bays']):
        y=-L/2+1+2*i;place('run.floor-strip',f'base.floor.{i}',[0,y,0]);floors.append(dict(id=f'support.floor.{i}',rect=[-1.4,y-1,1.4,y+1],sourceMeshIds=[f'base.floor.{i}.run.floor-strip']))
        for side,x in [('left',-1.3),('right',1.3)]:
            if p['roof']=='horizontal-grates' and side=='right' and abs(y)<2:
                # Authored opening-specific pieces, not runtime cutting/scaling.
                lo,hi=y-1,y+1
                pieces=[(lo,min(hi,-.8)),(max(lo,.8),hi)]
                for j,(u,v) in enumerate(pieces):
                    if v-u>1e-8:extra.append(box(f'side.wall.{i}.{j}',[1.2,u,0],[1.4,v,2.]))
            else:
                for module in ['run.wall-lower','run.wall-coping']:place(module,f'base.wall.{side}.{i}.{module}',[x,y,0])
    if p['roof']=='sealed-barrel':
        for bay in range(p['bays']):
            y0=-L/2+2*bay;y1=y0+2
            for i,(u,v) in enumerate(zip(a,a[1:])):
                inner=lambda t:(1.2*math.cos(t),p['roofSpringM']+(p['innerCrownM']-p['roofSpringM'])*math.sin(t))
                outer=lambda t:(1.4*math.cos(t),p['roofSpringM']+(p['outerCrownM']-p['roofSpringM'])*math.sin(t))
                extra.append(prism(f'roof.bay-{bay}.strip-{i:03d}',[inner(u),inner(v),outer(v),outer(u)],y0,y1))
        for d in p['doors']:
            xs=sorted(set([round(1.4*math.cos(t),12) for t in a]+[-1.2,-.8,.8,1.2]))
            def high(x):return 2.+math.sqrt(max(0,1-(x/1.4)**2))
            for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
                middle=(x0+x1)/2
                def low(x):return 2. if abs(middle)>=1.2 else d['springM']+d['riseM']*math.sqrt(max(0,1-(x/.8)**2)) if abs(middle)<.8 else 0.
                extra.append(transformed(prism(f'cap.{d["id"]}.strip-{i:03d}',[(x0,low(x0)),(x1,low(x1)),(x1,high(x1)),(x0,high(x0))],-.1,.1),0,[0,d['coordinate']-.1*d['outwardSign'],0]))
    elif p['roof']=='horizontal-grates':
        # The central side-door pad spans two actual2m floor pieces. One named
        # nonoverlapping support union owns both, rather than overlapping AABBs.
        middle=[f for f in floors if f['id'] in ['support.floor.2','support.floor.3']]
        floors=[f for f in floors if f not in middle]+[dict(id='support.floor.middle-pair',rect=[-1.4,-2.,1.4,2.],sourceMeshIds=[m for f in middle for m in f['sourceMeshIds']])]
        extra.append(box('side.header.street-stair',[1.2,-.8,1.95],[1.4,.8,2.05]))
        for side,x0,x1 in [('left',-1.4,-1.2),('right',1.2,1.4)]:
            for i in range(p['bays']):
                y0=-L/2+2*i;extra.append(box(f'roof.stringer.{side}.{i}',[x0,y0,2.0],[x1,y0+2,2.2],'iron'))
        def underside(y):return p['normalGrateUndersideM'] if y<=4 else p['normalGrateUndersideM']-(p['normalGrateUndersideM']-p['lowEndpointUndersideM'])*(y-4)/2
        n=16 if quality=='source' else 4;radius=.012;half=.04;poly=[]
        for cx,ch,start in [(half-radius,half-radius,0),(-half+radius,half-radius,90),(-half+radius,-half+radius,180),(half-radius,-half+radius,270)]:
            for theta in np.linspace(math.radians(start),math.radians(start+90),n+1):poly.append((cx+radius*math.cos(theta),ch+radius*math.sin(theta)))
        for i,y in enumerate(np.arange(-L/2+.075,L/2,.15)):
            extra.append(transformed(prism(f'roof.grate.bar-{i:03d}',poly,-1.2,1.2,'iron'),1,[0,y,underside(y)+.04]))
        for i,y in enumerate(np.arange(-L/2,L/2+.1,2)):
            bottom=p['normalBeamUndersideM'] if y<6 else p['lowEndpointUndersideM'];lo,hi=max(-L/2,y-.075),min(L/2,y+.075)
            extra.append(box(f'roof.beam-{i}',[-1.4,lo,bottom],[1.4,hi,bottom+.15],'iron'))
    else:raise ValueError('No unreviewed source profile roof supplied')
    m=modules();meshes=[old.transformed(part,inst) for inst in instances for part in m[inst['moduleId']]]+extra
    return dict(instances=instances,extra=extra,meshes=meshes,floorGroups=floors)

def paint():
    from paint import build as paint_build
    paint_build()

def material_names(p):return ['l1-municipal-wall','l1-wet-floor','l1-rust-iron'] if p['levelId']=='L1' else ['l2-oxblood-wall','l2-silt-floor']

def export(p,g,packet):
    out=ROOT/'assets/room-archetypes'/p['profileId'];blob,views,acc,records=packet;eb,ev,ea,er=old.packed(g['extra']);(out/'production-extra.bin').write_bytes(eb);offset=len(acc)
    names=material_names(p);roles=ROLES[:len(names)]
    doc=dict(asset={'version':'2.0','generator':'SDR A5 passage/service run'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':p['profileId'],'children':[]}],meshes=[],
      buffers=[dict(uri='../passage-run-kit-v1/production.bin',byteLength=len(blob)),dict(uri='production-extra.bin',byteLength=len(eb))],
      bufferViews=views+[{**x,'buffer':1} for x in ev],accessors=acc+[{**x,'bufferView':x['bufferView']+len(views)} for x in ea],
      samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[dict(uri='../passage-run-kit-v1/materials/'+n+'.png') for n in names],textures=[dict(source=i,sampler=0) for i in range(len(names))],
      materials=[dict(name=r,pbrMetallicRoughness=dict(baseColorTexture={'index':i},metallicFactor=.35 if r=='iron' else 0,roughnessFactor=.8 if r=='iron' else .96)) for i,r in enumerate(roles)],extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId=p['contentId'],scope='empty measured authoring candidate'))
    cache={}
    def add(name,r,inst=None):
        key=('shared.' if inst else 'unique.')+r['key']
        if key not in cache:
            prim={**r['primitive'],'attributes':dict(r['primitive']['attributes'])}
            if not inst:prim['indices']+=offset;prim['attributes']={k:v+offset for k,v in prim['attributes'].items()}
            prim['material']=roles.index(r['role']);cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=r['key'],primitives=[prim]))
        node=dict(name=name,mesh=cache[key],extras=dict(sourceElementId=name,moduleId=inst['moduleId'] if inst else None,geometrySha256=r['geometrySha256']))
        if inst:
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node.update(translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)])
        doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    for inst in g['instances']:
        for part in modules()[inst['moduleId']]:add(inst['instanceId']+'.'+part['id'],{**records[part['id']],'key':part['id']},inst)
    for part in g['extra']:add(part['id'],{**er[part['id']],'key':part['id']})
    dump(out/'production.gltf',doc)

def build():
    LIB.mkdir(parents=True,exist_ok=True);paint();core=modules();packet=old.packed([part for group in core.values() for part in group]);(LIB/'production.bin').write_bytes(packet[0])
    dump(LIB/'modules.json',dict(schemaVersion=1,profile='artist-fixed-passage-core-v1',dimensions=CFG['core'],modules=[dict(moduleId=k,sourceMeshIds=[m['id'] for m in v],triangles=sum(len(m['triangles']) for m in v),primitiveRecords=[dict(partId=m['id'],**packet[3][m['id']]) for m in v]) for k,v in core.items()],sharedBufferSha256=sha(LIB/'production.bin'),placement='Proper rigid translation/quarter turn only; no scale/mirror or runtime cutting',wholeFormInterchangeability=False))
    reports=[];reuse=[]
    for p in active():
        out=ROOT/'assets/room-archetypes'/p['profileId'];source=SRC/p['profileId'];versions={}
        for quality in ['source','production']:
            g=geometry(p,quality);versions[quality]=g;target=source if quality=='source' else out;target.mkdir(parents=True,exist_ok=True)
            dump(target/(quality+'-mesh.json'),dict(schemaVersion=1,frame='native x,y,h metres',meshes=g['meshes']));old.export_obj(target/(quality+'.obj'),g['meshes'])
            text=[]
            for role,name in zip(ROLES,material_names(p)):text.append('newmtl '+role+'\nKd 1 1 1\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(name+'.png'),target).replace('\\','/')+'\n')
            (target/'materials.mtl').write_text('\n'.join(text),encoding='utf-8',newline='\n')
        prod=versions['production'];export(p,prod,packet)
        dump(out/'construction.json',dict(profile=p,sharedInstances=prod['instances'],floorGroups=prod['floorGroups'],uniqueMeshIds=[m['id'] for m in prod['extra']],sharedBufferSha256=sha(LIB/'production.bin')))
        counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()}
        report=dict(profileId=p['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],retentionSourceIndices=[round(i*84/24) for i in range(25)] if p['roof']=='sealed-barrel' else [0,4,8,12,16],
            method='Dense retained barrel/arch source:84->24 retained3/4 intervals.' if p['roof']=='sealed-barrel' else 'Real rounded structural grate-bar corners:16->4 retained samples per quarter. Flat core and beams unchanged.',
            dimensionsAndSilhouetteRetained=True,noQuotaSubdivisions=True)
        dump(out/'complexity.json',report);reports.append(report);reuse.append(dict(profileId=p['profileId'],instances=prod['instances']))
    dump(LIB/'reuse.json',dict(profile='artist-component-reuse-evidence-input-v1',sharedModules=list(core),sharedBufferSha256=sha(LIB/'production.bin'),profiles=reuse,wholeFormReuseProved=False))
    print(json.dumps(dict(profiles=[dict(id=r['profileId'],source=r['source']['triangles'],production=r['production']['triangles'],fraction=r['productionFraction']) for r in reports],sharedModuleTypes=len(core))))
if __name__=='__main__':build()
