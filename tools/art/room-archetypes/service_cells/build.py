"""Shared fixed-size service-cell construction and two distinct measured profiles.

Native x,y,h metres. No instance scaling, renderer/game/engine dependency or
source-effect execution. Dense curved source is retained; flat solids not padded.
"""
from pathlib import Path
import hashlib,json,math,os
import numpy as np
from PIL import Image,ImageDraw

ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/service-cells-v1'
LIB=ROOT/'assets/room-archetypes/service-cell-modules-v1'
CFG=json.loads((SRC/'construction.json').read_text(encoding='utf-8'))
ROLES=['wall','floor','hatch']


def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def pt(*p):return dict(zip(['x','y','h'],[round(float(v),9) for v in p]))
def bounds(p):
    p=np.asarray(p);return {'min':pt(*p.min(0)),'max':pt(*p.max(0))}
def vec(p):return np.array([p[k] for k in ['x','y','h']],dtype=float)
def rotation(q):
    c,s=[(1,0),(0,1),(-1,0),(0,-1)][q]
    return np.array([[c,-s,0],[s,c,0],[0,0,1]],dtype=float)


def prism(name,poly,y0,y1,role='wall'):
    """Extrude a convex x,h polygon, removing repeated tip vertices."""
    clean=[]
    for p in poly:
        if not clean or np.linalg.norm(np.array(p)-clean[-1])>1e-10:clean.append(np.array(p,dtype=float))
    if np.linalg.norm(clean[0]-clean[-1])<1e-10:clean.pop()
    n=len(clean);assert n>=3
    raw=np.array([[x,y0,h] for x,h in clean]+[[x,y1,h] for x,h in clean]);centre=raw.mean(0)
    faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)]
    positions=[];normals=[];uv=[];triangles=[]
    for face in faces:
        p=raw[face];normal=np.cross(p[1]-p[0],p[2]-p[0])
        assert np.linalg.norm(normal)>1e-12,(name,face)
        if np.dot(normal,p.mean(0)-centre)<0:p=p[::-1];normal=-normal
        normal/=np.linalg.norm(normal);start=len(positions)
        positions.extend(p.tolist());normals.extend([normal.tolist()]*len(p))
        axis=int(np.argmax(np.abs(normal)));axes={0:(1,2),1:(0,2),2:(0,1)}[axis]
        uv.extend((p[:,axes]/2).tolist())
        triangles.extend([[start,start+i,start+i+1] for i in range(1,len(p)-1)])
    return dict(id=name,role=role,vertices=positions,normals=normals,uv=uv,triangles=triangles,bounds=bounds(raw))


def box(name,lo,hi,role='wall'):
    x0,y0,h0=lo;x1,y1,h1=hi
    return prism(name,[(x0,h0),(x1,h0),(x1,h1),(x0,h1)],y0,y1,role)


def modules(quality):
    m={}
    m['floor.tile']=[box('floor.tile',[-.5,-.5,-.15],[.5,.5,0],'floor')]
    m['floor.front-side']=[box('floor.front-side',[-.4,-.5,-.15],[.4,.5,0],'floor')]
    m['floor.front-centre']=[box('floor.front-centre',[-.7,-.05,-.15],[.7,.05,0],'floor')]
    m['floor.collar']=[box('floor.collar',[-.7,-.55,-.15],[.7,.55,0],'floor')]
    m['wall.panel']=[box('wall.panel',[-.5,-.1,0],[.5,.1,2.2])]
    m['wall.corner']=[box('wall.corner',[-.1,-.1,0],[.1,.1,2.2])]
    n=CFG['moduleDimensions']['sourcePortalSegments' if quality=='source' else 'productionPortalSegments']
    xs=sorted(set([round(.7*math.cos(i*math.pi/n),12) for i in range(n+1)]+[-1.,1.]))
    portal=[]
    for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
        def low(x):return 1.9+.3*math.sqrt(max(0,1-(x/.7)**2)) if abs((x0+x1)/2)<.7 else 0
        h0,h1=low(x0),low(x1)
        portal.append(prism(f'portal.strip-{i:03d}',[(x0,h0),(x1,h1),(x1,2.35),(x0,2.35)],-.1,.1))
    m['entry.portal']=portal
    return m


def place(instances,module,name,position,quarter=0):
    instances.append(dict(instanceId=name,moduleId=module,position=pt(*position),quarterTurn=quarter))


def transformed(mesh,instance):
    r=rotation(instance['quarterTurn']);t=vec(instance['position'])
    p=np.asarray(mesh['vertices'])@r.T+t;n=np.asarray(mesh['normals'])@r.T
    return {**mesh,'id':instance['instanceId']+'.'+mesh['id'],'moduleId':instance['moduleId'],
            'vertices':p.tolist(),'normals':n.tolist(),'bounds':bounds(p)}


def profile_geometry(profile,quality):
    """Shared modules plus only the enclosure-specific caps/roof/window/recess."""
    L=profile['clearLengthM'];f=profile['floorH'];front=-L/2;back=L/2
    instances=[];extra=[]
    # Entire collar is inside the dry enclosure/wall opening; no exterior apron.
    place(instances,'floor.collar','floor.return-collar',[0,front+.35,f])
    for side,x in [('left',-1.1),('right',1.1)]:place(instances,'floor.front-side','floor.front-'+side,[x,front+.5,f])
    place(instances,'floor.front-centre','floor.front-centre',[0,front+.95,f])
    for row in range(int(L)-1):
        for col in range(3):place(instances,'floor.tile',f'floor.tile-{row}-{col}',[col-1,front+1.5+row,f])
    place(instances,'entry.portal','entry.portal',[0,front-.1,f])
    for side,x in [('left',-1.6),('right',1.6)]:
        for end,y in [('front',front-.1),('back',back+.1)]:place(instances,'wall.corner',f'corner.{side}.{end}',[x,y,f])
        for row in range(int(L)):
            y=front+.5+row
            if side=='left' and profile['roof']=='flat' and abs(y)<1:continue
            place(instances,'wall.panel',f'wall.{side}.{row}',[x,y,f],1)
    # Front wings beside the common central arch panel.
    for side,x0,x1 in [('left',-1.5,-1),('right',1,1.5)]:
        extra.append(box('entry.wing.'+side,[x0,front-.2,f],[x1,front,f+2.2]))
    if profile['roof']=='flat':
        extra.append(box('roof.flat',[-1.7,front-.2,f+2.6],[1.7,back+.2,f+2.75],'ceiling'))
        extra.append(box('wall.right.upper',[1.5,front,f+2.2],[1.7,back,f+2.6]))
        for end,y0,y1 in [('near',front,-1),('far',1,back)]:
            extra.append(box('wall.left.upper.'+end,[-1.7,y0,f+2.2],[-1.5,y1,f+2.6]))
        # High slot is a real visual opening only. It never receives a port.
        for name,y0,y1 in [('near',-1,-.8),('far',.8,1)]:
            extra.append(box('slot.post.'+name,[-1.7,y0,f],[-1.5,y1,f+2.6]))
        extra.append(box('slot.sill-wall',[-1.7,-.8,f],[-1.5,.8,f+2.05]))
        extra.append(box('slot.header',[-1.7,-.8,f+2.4],[-1.5,.8,f+2.6]))
        for x0,x1 in [(-1.7,-1.5),(1.5,1.7)]:
            for y0,y1 in [(front-.2,front),(back,back+.2)]:extra.append(box(f'corner.upper.{x0}.{y0}',[x0,y0,f+2.2],[x1,y1,f+2.6]))
        extra.append(box('entry.upper.central',[-1,front-.2,f+2.35],[1,front,f+2.6]))
        for x0,x1 in [(-1.5,-1),(1,1.5)]:extra.append(box('entry.upper.'+str(x0),[x0,front-.2,f+2.2],[x1,front,f+2.6]))
        # A provisional blind recess, not a source lock or standing passage.
        for name,x0,x1 in [('left',-1.5,-.55),('right',.55,1.5)]:extra.append(box('hatch.jamb.'+name,[x0,back,f],[x1,back+.2,f+2.6]))
        extra.append(box('hatch.sill',[-.55,back,f],[.55,back+.2,f+.2]))
        extra.append(box('hatch.header',[-.55,back,f+2.3],[.55,back+.2,f+2.6]))
        extra.append(box('hatch.provisional-cap',[-.55,back+.12,f+.2],[.55,back+.2,f+2.3],'hatch'))
    else:
        for col in range(3):place(instances,'wall.panel',f'wall.back.{col}',[col-1,back+.1,f])
        n=profile['sourceRoofSegments' if quality=='source' else 'productionRoofSegments']
        bays=[(front-.2,-.5),(-.5,.5),(.5,back+.2)]
        for b,(y0,y1) in enumerate(bays):
            for i in range(n):
                a,c=i*math.pi/n,(i+1)*math.pi/n
                inner=lambda t:(1.5*math.cos(t),f+2.2+.8*math.sin(t))
                outer=lambda t:(1.7*math.cos(t),f+2.2+1.0*math.sin(t))
                extra.append(prism(f'roof.bay-{b}.segment-{i:03d}',[inner(a),inner(c),outer(c),outer(a)],y0,y1))
        xs=sorted(set([round(1.5*math.cos(i*math.pi/n),12) for i in range(n+1)]+[-1.,1.]))
        for end,y0,y1 in [('front',front-.2,front),('back',back,back+.2)]:
            for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
                bottom=f+(2.35 if end=='front' and abs((x0+x1)/2)<1 else 2.2)
                high=lambda x:f+2.2+.8*math.sqrt(max(0,1-(x/1.5)**2))
                extra.append(prism(f'roof-cap.{end}.{i:03d}',[(x0,bottom),(x1,bottom),(x1,high(x1)),(x0,high(x0))],y0,y1))
    local=modules(quality)
    meshes=[transformed(m,inst) for inst in instances for m in local[inst['moduleId']]]
    meshes+=extra
    return dict(profile=profile,instances=instances,extra=extra,meshes=meshes)


def export_obj(path,meshes,mtl='materials.mtl'):
    lines=['# A5 native x y h metres; closed individual construction components','mtllib '+mtl];offset=1
    for m in meshes:
        lines+=['o '+m['id'],'usemtl '+m['role']]
        for tag,values in [('v',m['vertices']),('vt',m['uv']),('vn',m['normals'])]:lines+= [tag+' '+' '.join(f'{x:.9f}' for x in a) for a in values]
        lines+=['f '+' '.join(f'{offset+i}/{offset+i}/{offset+i}' for i in face) for face in m['triangles']]
        offset+=len(m['vertices'])
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text('\n'.join(lines)+'\n',encoding='utf-8',newline='\n')


def packed(meshes):
    blob=bytearray();views=[];accessors=[];records={}
    def add(array,kind,dtype):
        while len(blob)%4:blob.append(0)
        a=np.asarray(array,dtype=dtype);offset=len(blob);blob.extend(a.tobytes())
        vi=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=a.nbytes))
        item=dict(bufferView=vi,componentType=5126 if dtype=='<f4' else 5125,count=len(a),type=kind)
        if kind=='VEC3':item.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        accessors.append(item);return len(accessors)-1
    for m in meshes:
        before=len(blob)
        p=np.asarray(m['vertices'])[:,[0,2,1]]*[1,1,-1];n=np.asarray(m['normals'])[:,[0,2,1]]*[1,1,-1]
        primitive=dict(attributes={'POSITION':add(p,'VEC3','<f4'),'NORMAL':add(n,'VEC3','<f4'),'TEXCOORD_0':add(m['uv'],'VEC2','<f4')},
                       indices=add(np.asarray(m['triangles']).reshape(-1),'SCALAR','<u4'))
        records[m['id']]=dict(primitive=primitive,geometrySha256=hashlib.sha256(blob[before:]).hexdigest(),
                              role=m['role'],byteRange=[before,len(blob)])
    return blob,views,accessors,records


def paint():
    """Original editable translucent brush strokes; no reference pixels sampled."""
    palettes={'gauge-wall':[(120,76,54),(159,107,76),(180,139,103)],
              'gauge-floor':[(132,127,111),(163,154,131),(186,176,150)],
              'gauge-hatch':[(76,83,76),(111,111,91),(147,113,77)],
              'gauge-ceiling':[(160,160,146),(185,181,160),(202,194,173)],
              'sump-wall':[(102,105,96),(139,139,122),(168,165,145)],
              'sump-floor':[(124,124,110),(155,151,130),(180,171,146)]}
    rng=np.random.default_rng(51643);records=[]
    for name,colors in palettes.items():
        im=Image.new('RGB',(512,512),colors[0]);d=ImageDraw.Draw(im,'RGBA')
        svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb{colors[0]}"/>']
        for _ in range(650):
            x,y=[int(a) for a in rng.integers(0,512,2)];w,h=int(rng.integers(5,95)),int(rng.integers(2,15));alpha=int(rng.integers(25,75))
            c=colors[int(rng.integers(0,3))]
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    points=[(x+dx,y+dy),(x+dx+w,y+dy-2),(x+dx+w-4,y+dy+h),(x+dx+3,y+dy+h)]
                    d.polygon(points,fill=(*c,alpha));s=' '.join(f'{a},{b}' for a,b in points)
                    svg.append(f'<polygon points="{s}" fill="rgb{c}" opacity="{alpha/255:.8f}"/>')
        if name.endswith('wall'):
            rowh=32 if name.startswith('gauge') else 128
            brickw=96 if name.startswith('gauge') else 164
            for row in range(512//rowh+1):
                y=row*rowh
                for col in range(-1,512//brickw+2):
                    x=col*brickw+(brickw//2 if row%2 else 0)
                    for points in [[(x,y),(x+brickw,y-2),(x+brickw,y+3),(x,y+4)],[(x,y),(x+3,y),(x+4,y+rowh),(x+1,y+rowh)]]:
                        d.polygon(points,fill=(49,49,43,100));s=' '.join(f'{a},{b}' for a,b in points)
                        svg.append(f'<polygon points="{s}" fill="rgb(49,49,43)" opacity="{100/255:.8f}"/>')
        svg.append('</svg>');sp=SRC/'materials'/f'{name}.svg';sp.parent.mkdir(parents=True,exist_ok=True)
        sp.write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n')
        pp=LIB/'materials'/f'{name}.png';pp.parent.mkdir(parents=True,exist_ok=True);im.save(pp)
        records.append(dict(name=name,svg=sp.relative_to(ROOT).as_posix(),png=pp.relative_to(ROOT).as_posix(),sha256=sha(pp)))
    dump(SRC/'materials/paint-source.json',dict(seed=51643,originalProceduralPaint=True,photographInputs=[],A3PixelInputs=[],materials=records))


def export_scene(profile,instances,extra,shared_pack,shared_parts):
    out=ROOT/'assets/room-archetypes'/profile['profileId'];out.mkdir(parents=True,exist_ok=True)
    shared_blob,sv,sa,srecords=shared_pack
    eb,ev,ea,erecords=packed(extra);(out/'production-extra.bin').write_bytes(eb)
    view_offset=len(sv);accessor_offset=len(sa)
    ev=[{**v,'buffer':1} for v in ev];ea=[{**a,'bufferView':a['bufferView']+view_offset} for a in ea]
    prefix='gauge' if profile['levelId']=='L1' else 'sump'
    profile_roles=['wall','floor','hatch','ceiling'] if prefix=='gauge' else ['wall','floor']
    doc=dict(asset={'version':'2.0','generator':'SDR A5 fixed-size service-cell modules'},scene=0,
             scenes=[{'nodes':[0]}],nodes=[{'name':profile['profileId'],'children':[]}],meshes=[],
             buffers=[{'uri':'../service-cell-modules-v1/production.bin','byteLength':len(shared_blob)}, {'uri':'production-extra.bin','byteLength':len(eb)}],
             bufferViews=sv+ev,accessors=sa+ea,
             samplers=[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9729}],
             images=[{'uri':f'../service-cell-modules-v1/materials/{prefix}-{r}.png'} for r in profile_roles],
             textures=[{'source':i,'sampler':0} for i in range(len(profile_roles))],
             materials=[{'name':r,'pbrMetallicRoughness':{'baseColorTexture':{'index':i},'roughnessFactor':.96,'metallicFactor':0}} for i,r in enumerate(profile_roles)],
             extras={'nativeFrame':'x,y,h metres','nativeToGltf':'(x,h,-y), determinant+1 once','instancePolicy':'translation/quarter turns only; no scaling','contentId':profile['contentId']})
    cache={}
    def add(name,record,position=None,quarter=0,module=None):
        key=('module:' if module else 'extra:')+record['key']
        if key not in cache:
            pr=dict(record['primitive']);pr['attributes']=dict(pr['attributes'])
            if not module:
                pr['indices']+=accessor_offset;pr['attributes']={k:v+accessor_offset for k,v in pr['attributes'].items()}
            pr['material']=profile_roles.index(record['role'])
            cache[key]=len(doc['meshes']);doc['meshes'].append({'name':record['key'],'primitives':[pr]})
        node={'name':name,'mesh':cache[key],'extras':{'sourceElementId':name,'moduleId':module,'geometrySha256':record['geometrySha256']}}
        if position is not None:
            x,y,h=vec(position);node['translation']=[x,h,-y]
            node['rotation']=[0,math.sin(quarter*math.pi/4),0,math.cos(quarter*math.pi/4)]
        doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append(node)
    for inst in instances:
        for part in shared_parts[inst['moduleId']]:
            rec=srecords[part['id']];add(inst['instanceId']+'.'+part['id'],{**rec,'key':part['id']},inst['position'],inst['quarterTurn'],inst['moduleId'])
    for part in extra:add(part['id'],{**erecords[part['id']],'key':part['id']})
    dump(out/'production.gltf',doc)


def build():
    LIB.mkdir(parents=True,exist_ok=True);paint()
    shared={q:modules(q) for q in ['source','production']}
    shared_meshes=[m for group in shared['production'].values() for m in group]
    packet=packed(shared_meshes);(LIB/'production.bin').write_bytes(packet[0])
    dump(LIB/'modules.json',dict(schemaVersion=1,frame='native x,y,h metres',
        modules=[dict(moduleId=k,source=shared['source'][k],production=shared['production'][k]) for k in shared['production']],
        instancesRequireProperRigidTransform=True,scaleAllowed=False))
    reuse=[];measurements=[]
    for p in CFG['profiles']:
        out=ROOT/'assets/room-archetypes'/p['profileId'];source=SRC/p['profileId']
        output={}
        for quality in ['source','production']:
            g=profile_geometry(p,quality);output[quality]=g
            target=source if quality=='source' else out
            dump(target/(quality+'-mesh.json'),dict(schemaVersion=1,frame='native x,y,h metres',meshes=g['meshes']))
            export_obj(target/(quality+'.obj'),g['meshes'])
            prefix='gauge' if p['levelId']=='L1' else 'sump'
            material_roles=['wall','floor','hatch','ceiling'] if prefix=='gauge' else ['wall','floor']
            mtl=[]
            for r in material_roles:
                texture=LIB/'materials'/f'{prefix}-{r}.png'
                mtl.append('newmtl '+r+'\nKd 1 1 1\nNs 2\nillum 2\nmap_Kd '+os.path.relpath(texture,target).replace('\\','/')+'\n')
            (target/'materials.mtl').write_text('\n'.join(mtl),encoding='utf-8',newline='\n')
        production=output['production'];export_scene(p,production['instances'],production['extra'],packet,shared['production'])
        dump(out/'construction.json',dict(schemaVersion=1,profile=p,sharedInstances=production['instances'],
             sharedModuleCatalogue={'path':(LIB/'modules.json').relative_to(ROOT).as_posix(),'sha256':sha(LIB/'modules.json')},
             sharedBuffer={'path':(LIB/'production.bin').relative_to(ROOT).as_posix(),'sha256':sha(LIB/'production.bin')},
             uniqueExtraMeshIds=[m['id'] for m in production['extra']]))
        counts={q:dict(triangles=sum(len(m['triangles']) for m in output[q]['meshes']),
                        meshes=len(output[q]['meshes']),vertices=sum(len(m['vertices']) for m in output[q]['meshes']),
                        bounds=bounds([v for m in output[q]['meshes'] for v in m['vertices']])) for q in output}
        report=dict(profileId=p['profileId'],contentId=p['contentId'],**counts,
                    productionFraction=counts['production']['triangles']/counts['source']['triangles'],
                    method='Dense curved source retained; flat solids not artificially subdivided. Exact shared modules use proper rigid placements.',
                    geometryStatus='Artist proposed native metres; not recovered image dimensions or SDK proof')
        dump(out/'complexity.json',report);measurements.append(report)
        reuse.append(dict(profileId=p['profileId'],contentId=p['contentId'],instances=production['instances']))
    common=sorted(set(i['moduleId'] for i in reuse[0]['instances'])&set(i['moduleId'] for i in reuse[1]['instances']))
    extra_bytes=sum((ROOT/'assets/room-archetypes'/p['profileId']/'production-extra.bin').stat().st_size for p in CFG['profiles'])
    dump(LIB/'reuse.json',dict(schemaVersion=1,commonModuleIds=common,profiles=reuse,
         binarySha256=sha(LIB/'production.bin'),modulesSha256=sha(LIB/'modules.json'),
         bufferMetrics={'sharedBufferBytes':len(packet[0]),'uniqueProfileExtraBufferBytes':extra_bytes,
                        'uniqueCombinedGeometryBufferBytes':len(packet[0])+extra_bytes,
                        'avoidedExtraCopyOfSharedBufferBytes':len(packet[0]),
                        'scope':'Raw uncompressed geometry buffers only; not texture/review/editable-source size, transfer timing or phone performance.'},
         policy='The same fixed-size vertex/normal/UV/index buffer ranges are referenced by both profile glTFs; no scale. Unique enclosure is separately measured.',
         commonGeometry=[dict(moduleId=k,parts=[dict(meshId=m['id'],geometrySha256=packet[3][m['id']]['geometrySha256'],byteRange=packet[3][m['id']]['byteRange']) for m in shared['production'][k]]) for k in common]))
    print(json.dumps({'profiles':[{'id':r['profileId'],'triangles':[r['source']['triangles'],r['production']['triangles']], 'fraction':r['productionFraction']} for r in measurements],
                      'genuinelySharedModuleTypes':len(common),'sharedBufferBytes':len(packet[0])}))


if __name__=='__main__':build()
