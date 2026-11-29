"""Three empty L3 profiles. Fixed-size construction reuse; source bytes stay frozen."""
from pathlib import Path
import hashlib,importlib.util,json,math,os
import numpy as np
from PIL import Image,ImageDraw

ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/l3-measured-v1'
LIB=ROOT/'assets/room-archetypes/l3-measured-v1'
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
spec=importlib.util.spec_from_file_location('accepted_artist_service_geometry',ROOT/'tools/art/room-archetypes/service_cells/build.py')
shared=importlib.util.module_from_spec(spec);spec.loader.exec_module(shared)
pt,vec,bounds,box,prism,rotation,dump,sha=shared.pt,shared.vec,shared.bounds,shared.box,shared.prism,shared.rotation,shared.dump,shared.sha
ROLES=['wall','floor']


def angles(quality):
    n=CFG['curves']['sourceSegments'];m=CFG['curves']['productionSegments']
    indices=range(n+1) if quality=='source' else [round(i*n/m) for i in range(m+1)]
    return [i*math.pi/n for i in indices]


def transformed(m,q=0,t=(0,0,0)):
    r=rotation(q);p=np.asarray(m['vertices'])@r.T+np.asarray(t);normal=np.asarray(m['normals'])@r.T
    return {**m,'vertices':p.tolist(),'normals':normal.tolist(),'bounds':bounds(p)}


def subtract(rect,cut):
    x0,y0,x1,y1=rect;a,b,c,d=cut;ix0,iy0,ix1,iy1=max(x0,a),max(y0,b),min(x1,c),min(y1,d)
    if ix0>=ix1-1e-9 or iy0>=iy1-1e-9:return [rect]
    pieces=[(x0,y0,ix0,y1),(ix1,y0,x1,y1),(ix0,y0,ix1,iy0),(ix0,iy1,ix1,y1)]
    return [r for r in pieces if r[2]-r[0]>1e-8 and r[3]-r[1]>1e-8]


def geometry(p,quality):
    instances=[];extra=[];floor_groups=[];a=angles(quality);roof=p['roof'];spring=roof['springM']
    def place(module,name,t,q=0):instances.append(dict(moduleId=module,instanceId=name,position=pt(*t),quarterTurn=q))
    def tiled_floor(rect,prefix):
        ids=[];x0,y0,x1,y1=rect;ys=np.arange(y0,y1-1e-8,1.)
        for row,yy in enumerate(ys):
            for col,xx in enumerate(np.arange(x0,x1-1e-8,1.)):
                right,top=min(xx+1,x1),min(yy+1,y1);name=f'floor.{prefix}.{row}.{col}'
                if abs(right-xx-1)<1e-8 and abs(top-yy-1)<1e-8:
                    place('floor.tile',name,[(xx+right)/2,(yy+top)/2,0]);ids.append(name+'.floor.tile')
                else:extra.append(box(name,[xx,yy,-.15],[right,top,0],'floor'));ids.append(name)
        return ids
    if p.get('sharedMarginSupport'):
        ids=tiled_floor(p['floorRect'],'finite-margin');floor_groups.append(dict(id='support.finite-margin',rect=p['floorRect'],sourceMeshIds=ids))
    else:
        remaining=[p['floorRect']]
        for door in p['doors']:
            r=door['collar'];name='floor.collar.'+door['id'];extra.append(box(name,[r[0],r[1],-.15],[r[2],r[3],0],'floor'))
            floor_groups.append(dict(id='support.collar.'+door['id'],rect=r,sourceMeshIds=[name]))
            remaining=[piece for old in remaining for piece in subtract(old,r)]
        for i,r in enumerate(remaining):
            ids=tiled_floor(r,'field-'+str(i));floor_groups.append(dict(id='support.field-'+str(i),rect=r,sourceMeshIds=ids))
    def face(name,poly,axis,coordinate,sign):
        m=prism(name,poly,-.1,.1)
        q=0 if axis=='y' else 1;t=(0,coordinate-.1*sign,0) if axis=='y' else (coordinate-.1*sign,0,0)
        extra.append(transformed(m,q,t))
    def flat_wall(name,axis,coordinate,sign,lo,hi,bottom,top):
        for col,start in enumerate(np.arange(lo,hi-1e-8,1.)):
            stop=min(start+1,hi)
            for row,base in enumerate(np.arange(bottom,top-1e-8,2.2)):
                cap=min(base+2.2,top);mid=(start+stop)/2;key=f'wall.{name}.{row}.{col}'
                if abs(stop-start-1)<1e-8 and abs(cap-base-2.2)<1e-8:
                    t=[mid,coordinate-.1*sign,base] if axis=='y' else [coordinate-.1*sign,mid,base]
                    place('wall.panel',key,t,0 if axis=='y' else 1)
                else:face(key,[(start,base),(stop,base),(stop,cap),(start,cap)],axis,coordinate,sign)
    def wall(name,axis,coordinate,sign,lo,hi,door=None,bottom=0):
        if door is None:return flat_wall(name,axis,coordinate,sign,lo,hi,bottom,spring)
        left=door['centre']-door['physicalWidthM']/2;right=door['centre']+door['physicalWidthM']/2
        assert lo<=left<right<=hi,(name,lo,left,right,hi)
        flat_wall(name+'.left',axis,coordinate,sign,lo,left,bottom,spring);flat_wall(name+'.right',axis,coordinate,sign,right,hi,bottom,spring)
        xs=sorted(set(round(door['centre']+door['physicalWidthM']/2*math.cos(t),12) for t in a)) if door['riseM'] else [left,right]
        def low(u):return door['springM']+door['riseM']*math.sqrt(max(0,1-((u-door['centre'])/(door['physicalWidthM']/2))**2))
        for i,(u,v) in enumerate(zip(xs,xs[1:])):face(f'header.{name}.{i:03d}',[(u,low(u)),(v,low(v)),(v,spring),(u,spring)],axis,coordinate,sign)
    def gable(name,coordinate,sign,door=None,bottom=0):
        R=roof['outerHalfWidthM'];xs=[round(R*math.cos(t),12) for t in a]
        if door:xs += [door['centre']-door['physicalWidthM']/2,door['centre']+door['physicalWidthM']/2]
        xs=sorted(set(xs));upper=lambda u:spring+(roof['outerCrownM']-spring)*math.sqrt(max(0,1-(u/R)**2))
        for i,(u,v) in enumerate(zip(xs,xs[1:])):
            inside=door and abs((u+v)/2-door['centre'])<door['physicalWidthM']/2
            def low(x):return door['springM']+door['riseM']*math.sqrt(max(0,1-((x-door['centre'])/(door['physicalWidthM']/2))**2)) if inside else bottom
            face(f'gable.{name}.{i:03d}',[(u,low(u)),(v,low(v)),(v,upper(v)),(u,upper(u))],roof['axis'],coordinate,sign)
    doors={d['id']:d for d in p['doors']}
    if p['contentId']=='TheChokedArch':
        wall('west','x',-2.5,-1,-2.3,2,doors['counterweight']);wall('east','x',2.5,1,-2.3,2,doors['lime-return'])
        gable('south',-2.5,-1,doors['great-sink'])
        low={**p['lowBoundary'],'centre':0.0};gable('low-fall',2.2,1,low)
        # Structural fall fragments, never a unique item or a standing route.
        extra.append(prism('fall.left-rubble',[(-1.1,0),(-.55,0),(-.72,.42),(-1.1,.65)],2.0,2.7))
        extra.append(prism('fall.right-rubble',[(.62,0),(1.1,0),(1.1,.52),(.8,.30)],2.0,2.6))
    elif p['contentId']=='TheCounterweight':
        wall('north','y',1,1,-1.55,1.55);wall('south','y',-1,-1,-1.55,1.55)
        gable('back',-1.75,-1);gable('return',1.75,1,doors['return'])
    else:
        wall('north','y',1.5,1,.2,5.8,bottom=-.5);wall('south','y',-1.5,-1,.2,5.8,doors['cistern'],bottom=-.5)
        gable('lime-far',0,-1,doors['lime-far']);gable('terminal',6,1,bottom=-.5)
    R,r=roof['outerHalfWidthM'],roof['innerHalfWidthM'];ends=np.linspace(*roof['range'],roof['bays']+1)
    for bay,(lo,hi) in enumerate(zip(ends,ends[1:])):
        for i,(u,v) in enumerate(zip(a,a[1:])):
            inner=lambda t:(r*math.cos(t),spring+(roof['innerCrownM']-spring)*math.sin(t))
            outer=lambda t:(R*math.cos(t),spring+(roof['outerCrownM']-spring)*math.sin(t))
            m=prism(f'roof.bay-{bay}.strip-{i:03d}',[inner(u),inner(v),outer(v),outer(u)],lo,hi)
            extra.append(transformed(m,0 if roof['axis']=='y' else 3))
    modules=shared.modules(quality)
    meshes=[shared.transformed(m,inst) for inst in instances for m in modules[inst['moduleId']]]+extra
    return dict(instances=instances,extra=extra,meshes=meshes,floorGroups=floor_groups)


def paint():
    material_dir=LIB/'materials';source_dir=SRC/'materials';material_dir.mkdir(parents=True,exist_ok=True);source_dir.mkdir(parents=True,exist_ok=True)
    palettes={
      'brick-wall':[(98,92,86),(139,104,78),(108,96,111),(104,114,99)],
      'stone-wall':[(99,101,94),(132,125,105),(112,103,118),(111,123,115)],
      'mud-floor':[(88,89,80),(119,101,82),(101,91,108),(96,108,91)],
      'stone-floor':[(106,108,99),(136,127,108),(118,108,126),(116,130,113)]}
    records=[]
    for index,(name,colours) in enumerate(palettes.items()):
        rng=np.random.default_rng(74101+index);im=Image.new('RGB',(512,512),colours[0]);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb{colours[0]}"/>'.replace('rgb(','rgb(')];marks=[]
        for i in range(28):
            x,y=rng.uniform(0,512,2);length=float(rng.uniform(190,430) if i<9 else rng.uniform(34,210));width=float(rng.uniform(45,160) if i<9 else rng.uniform(9,78));angle=float(rng.uniform(-math.pi,math.pi));c,s=math.cos(angle),math.sin(angle)
            # Independent broken edges and a bent pull, rather than repeated polygons.
            points=[];bend=float(rng.uniform(-.18,.18));upper=[];lower=[]
            for u in np.linspace(-.5,.5,17):
                pressure=.34+.66*math.sin(math.pi*(u+.5))**.7
                centre=bend*math.sin(math.pi*(u+.5))*width
                upper.append((u*length,centre+width*pressure*rng.uniform(.22,.58)))
                lower.append((u*length,centre-width*pressure*rng.uniform(.16,.48)))
            for u,v in upper+list(reversed(lower)):points.append((x+u*c-v*s,y+u*s+v*c))
            colour=colours[1+i%3];alpha=float(rng.uniform(.16,.48));layer=Image.new('RGBA',im.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    pts=[(u+dx,v+dy) for u,v in points];draw.polygon(pts,fill=(*colour,round(alpha*255)))
                    svg.append('<polygon points="'+' '.join(f'{u:.3f},{v:.3f}' for u,v in pts)+'" fill="rgb'+str(colour)+'" opacity="'+f'{alpha:.6f}'+'"/>')
            im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB')
            # A few interrupted long bristle gaps reveal the common neutral ground.
            # These follow the broad pull; they are not uniform multicolour noise.
            grooves=[];layer=Image.new('RGBA',im.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for j in range(int(rng.integers(3,8))):
                u0=float(rng.uniform(-.45,-.05)*length);u1=float(rng.uniform(.02,.45)*length);v=float(rng.uniform(-.24,.24)*width)
                pp=[(x+u*c-v*s,y+u*s+v*c) for u in [u0,u1]];ww=int(rng.integers(1,4));opacity=float(rng.uniform(.12,.30))
                for dx in [-512,0,512]:
                    for dy in [-512,0,512]:
                        pts=[(u+dx,vv+dy) for u,vv in pp];draw.line(pts,fill=(*colours[0],round(opacity*255)),width=ww)
                        svg.append('<path d="M'+' L'.join(f'{u:.3f},{vv:.3f}' for u,vv in pts)+'" fill="none" stroke="rgb'+str(colours[0])+'" stroke-opacity="'+f'{opacity:.6f}'+'" stroke-width="'+str(ww)+'"/>')
                grooves.append(dict(points=pp,widthPixels=ww,opacity=opacity))
            im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB');marks.append(dict(points=points,colour=colour,opacity=alpha,lengthPixels=length,widthPixels=width,angleRadians=angle,groundRevealingBristleGaps=grooves))
        # Sparse shallow joints are paint, not geometry or all-over colour noise.
        if name.endswith('wall'):
            layer=Image.new('RGBA',im.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for row in range(5):
                yy=row*102;shadow=tuple(round(v*.63) for v in colours[0]);draw.line([(0,yy),(512,yy+2)],fill=(*shadow,165),width=3)
                svg.append(f'<path d="M0 {yy} L512 {yy+2}" fill="none" stroke="rgb{shadow}" stroke-opacity="0.647059" stroke-width="3"/>')
                for col in range(5):
                    xx=(col*128+(row%2)*64)%512;draw.line([(xx,yy),(xx+2,min(yy+102,512))],fill=(*shadow,145),width=2)
                    svg.append(f'<path d="M{xx} {yy} L{xx+2} {min(yy+102,512)}" fill="none" stroke="rgb{shadow}" stroke-opacity="0.568627" stroke-width="2"/>')
            im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB')
        im.save(material_dir/(name+'.png'));(source_dir/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
        records.append(dict(name=name,neutralGround=colours[0],broadAsymmetricalMarks=marks,pngSha256=sha(material_dir/(name+'.png')),svgSha256=sha(source_dir/(name+'.svg'))))
    dump(source_dir/'paint-source.json',dict(seedBase=74101,originalProceduralPaint=True,photographInputs=[],privateReferenceInputs=[],imageGenInputs=[],
        note='Shared neutral ground with large asymmetrical varied strokes; broken edge/shadow mixtures. Digital paint, not a physical oil-paint recipe.',materials=records))


def export_scene(p,g,packet,modules):
    out=ROOT/'assets/room-archetypes'/p['profileId'];blob,views,accessors,records=packet
    eb,ev,ea,er=shared.packed(g['extra']);(out/'production-extra.bin').write_bytes(eb)
    av=len(accessors);vv=len(views);ev=[{**v,'buffer':1} for v in ev];ea=[{**a,'bufferView':a['bufferView']+vv} for a in ea]
    wall='brick-wall' if p['materialStyle']=='old-brick-and-mud' else 'stone-wall';floor='stone-floor' if p['materialStyle']=='old-stone' else 'mud-floor';names=[wall,floor]
    doc=dict(asset={'version':'2.0','generator':'SDR A5 measured L3 authoring'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':p['profileId'],'children':[]}],meshes=[],
        buffers=[{'uri':'../service-cell-modules-v1/production.bin','byteLength':len(blob)},{'uri':'production-extra.bin','byteLength':len(eb)}],bufferViews=views+ev,accessors=accessors+ea,
        samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9729)],images=[{'uri':'../l3-measured-v1/materials/'+n+'.png'} for n in names],textures=[dict(source=i,sampler=0) for i in range(2)],
        materials=[dict(name=role,pbrMetallicRoughness=dict(baseColorTexture={'index':i},roughnessFactor=.95,metallicFactor=0)) for i,role in enumerate(ROLES)],
        extras=dict(nativeToGltf='(x,h,-y), determinant+1 once',contentId=p['contentId'],noServiceEntryInstances=True,boundedStandingSubsetOnly=True))
    cache={}
    def add(mid,record,module=None,inst=None):
        key=('shared:' if module else 'unique:')+record['key']
        if key not in cache:
            primitive=copy_primitive(record['primitive'])
            if not module:primitive['indices']+=av;primitive['attributes']={k:v+av for k,v in primitive['attributes'].items()}
            primitive['material']=ROLES.index(record['role']);cache[key]=len(doc['meshes']);doc['meshes'].append(dict(name=record['key'],primitives=[primitive]))
        node=dict(name=mid,mesh=cache[key],extras=dict(sourceElementId=mid,moduleId=module,geometrySha256=record['geometrySha256']))
        if inst:
            x,y,h=vec(inst['position']);q=inst['quarterTurn'];node.update(translation=[x,h,-y],rotation=[0,math.sin(q*math.pi/4),0,math.cos(q*math.pi/4)])
        doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    for inst in g['instances']:
        for part in modules[inst['moduleId']]:add(inst['instanceId']+'.'+part['id'],{**records[part['id']],'key':part['id']},inst['moduleId'],inst)
    for part in g['extra']:add(part['id'],{**er[part['id']],'key':part['id']})
    dump(out/'production.gltf',doc)


def copy_primitive(p):return {**p,'attributes':dict(p['attributes'])}


def build():
    LIB.mkdir(parents=True,exist_ok=True);paint();common=shared.modules('production');packet=shared.packed([m for group in common.values() for m in group])
    assert bytes(packet[0])==(ROOT/CFG['sharedConstruction']['buffer']).read_bytes(),'Accepted shared buffer must reproduce exactly'
    reports=[];reuse=[]
    for p in CFG['profiles']:
        out=ROOT/'assets/room-archetypes'/p['profileId'];source=SRC/p['profileId'];out.mkdir(parents=True,exist_ok=True);source.mkdir(parents=True,exist_ok=True);versions={}
        for quality in ['source','production']:
            g=geometry(p,quality);versions[quality]=g;target=source if quality=='source' else out
            dump(target/(quality+'-mesh.json'),dict(schemaVersion=1,frame='native x,y,h metres',meshes=g['meshes']));shared.export_obj(target/(quality+'.obj'),g['meshes'])
            names=['brick-wall' if p['materialStyle']=='old-brick-and-mud' else 'stone-wall','stone-floor' if p['materialStyle']=='old-stone' else 'mud-floor']
            text=[]
            for role,name in zip(ROLES,names):text.append('newmtl '+role+'\nKd 1 1 1\nNs 2\nillum 2\nmap_Kd '+os.path.relpath(LIB/'materials'/(name+'.png'),target).replace('\\','/')+'\n')
            (target/'materials.mtl').write_text('\n'.join(text),encoding='utf-8',newline='\n')
        prod=versions['production'];export_scene(p,prod,packet,common)
        dump(out/'construction.json',dict(schemaVersion=1,profile=p,sharedInstances=prod['instances'],floorGroups=prod['floorGroups'],
             acceptedSharedConstruction=CFG['sharedConstruction'],sharedBufferSha256=sha(ROOT/CFG['sharedConstruction']['buffer']),uniqueMeshIds=[m['id'] for m in prod['extra']]))
        counts={q:dict(triangles=sum(len(m['triangles']) for m in g['meshes']),meshes=len(g['meshes']),vertices=sum(len(m['vertices']) for m in g['meshes']),bounds=bounds([v for m in g['meshes'] for v in m['vertices']])) for q,g in versions.items()}
        report=dict(profileId=p['profileId'],**counts,productionFraction=counts['production']['triangles']/counts['source']['triangles'],
            sourceCurveSegments=CFG['curves']['sourceSegments'],productionCurveSegments=CFG['curves']['productionSegments'],retentionSourceIndices=[round(i*CFG['curves']['sourceSegments']/CFG['curves']['productionSegments']) for i in range(CFG['curves']['productionSegments']+1)],
            method='Retained curved source samples and exact opening splits; fixed flat construction stays unchanged. No model scale/mirror.',measurementAuthority=CFG['measurementAuthority'])
        dump(out/'complexity.json',report);reports.append(report);reuse.append(dict(profileId=p['profileId'],instances=prod['instances']))
    dump(LIB/'reuse.json',dict(schemaVersion=1,acceptedSharedConstruction=CFG['sharedConstruction'],sharedBufferSha256=sha(ROOT/CFG['sharedConstruction']['buffer']),profiles=reuse,
        usedCommonModuleIds=sorted(set(i['moduleId'] for r in reuse for i in r['instances'])),serviceEntryInstances=0,
        note='Exact old floor/wall buffer ranges reused by proper rigid nodes. Cold buffer also contains unbound old module bytes; no old entry is instantiated or scaled.'))
    print(json.dumps(dict(profiles=[dict(id=r['profileId'],source=r['source']['triangles'],production=r['production']['triangles'],fraction=r['productionFraction']) for r in reports],oldSharedBufferUnchanged=True,serviceEntryInstances=0)))


if __name__=='__main__':build()
