"""A5 editable empty vault. Native x,y,h metres; no game/engine dependency.

Dense curved construction is made before the production sample. Flat faces are
not subdivided to improve the reported ratio. Every export is deterministic.
"""
from pathlib import Path
import hashlib
import json
import math
import struct
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'art-source/room-archetypes'
OUT = ROOT / 'assets/room-archetypes/dry-masonry-vaulted-bay-v1'
CFG = json.loads((SRC / 'lime-vault.json').read_text(encoding='utf-8'))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')


def pt(x, y, h):
    return dict(x=round(float(x), 8), y=round(float(y), 8), h=round(float(h), 8))


def bounds(vertices):
    a = np.asarray(vertices)
    return dict(min=pt(*a.min(axis=0)), max=pt(*a.max(axis=0)))


def solid(name, vertices, material, construction):
    """Closed convex eight-corner prism, with outward faces and editable UVs."""
    vertices = np.array(vertices, dtype=float)
    center = vertices.mean(axis=0)
    faces = [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1],
             [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]
    pos, normal, uv, indices = [], [], [], []
    for face in faces:
        p = vertices[face]
        n = np.cross(p[1]-p[0], p[2]-p[0])
        if np.dot(n, p.mean(axis=0)-center) < 0:
            p = p[::-1]
            n = -n
        n /= np.linalg.norm(n)
        offset = len(pos)
        pos.extend(p.tolist())
        normal.extend([n.tolist()] * 4)
        # World-space two-metre brush tile. Normals choose a stable planar UV.
        axis = int(np.argmax(np.abs(n)))
        axes = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[axis]
        if construction.startswith(('roof.','rib.')):
            angle=np.arctan2((p[:,2]-CFG['springHeightM'])/1.2,p[:,0]/2)
            uv.extend(np.column_stack([angle*1.7/2,p[:,1]/2]).tolist())
        else:
            uv.extend((p[:, axes] / 2).tolist())
        indices.extend([[offset, offset+1, offset+2], [offset, offset+2, offset+3]])
    return dict(id=name, constructionId=construction, material=material,
                vertices=pos, normals=normal, uv=uv, triangles=indices,
                bounds=bounds(vertices))


def box(name, lo, hi, material):
    x0, y0, h0 = lo
    x1, y1, h1 = hi
    return solid(name, [[x0,y0,h0], [x1,y0,h0], [x1,y0,h1], [x0,y0,h1],
                        [x0,y1,h0], [x1,y1,h0], [x1,y1,h1], [x0,y1,h1]], material, name)


def arch_points(theta, inner=False, rib=False):
    r = CFG['clearWidthM']/2
    rise = CFG['crownHeightM']-CFG['springHeightM']
    if inner:
        r -= .06 if rib else 0
        rise -= .06 if rib else 0
    else:
        r += CFG['wallThicknessM']
        rise += CFG['wallThicknessM']
    return r*math.cos(theta), CFG['springHeightM']+rise*math.sin(theta)


def meshes(quality):
    n = CFG[quality+'ArchSegments']
    prod_n = CFG['productionArchSegments']
    pieces = []
    # Five finite panels partition the actual floor; collars do not overlap it.
    panels = [('floor.central', [-.8,-2.8,-.15], [.8,2.8,0]),
              ('floor.left', [-2,-3,-.15], [-.8,3,0]),
              ('floor.right', [.8,-3,-.15], [2,3,0]),
              ('floor.return-collar', [-.8,-4,-.15], [.8,-2.8,0]),
              ('floor.far-collar', [-.8,2.8,-.15], [.8,4,0])]
    pieces.extend(box(name, lo, hi, 'dry-floor') for name,lo,hi in panels)
    bays = [(-3.25,-1), (-1,1), (1,3.25)]
    for b,(y0,y1) in enumerate(bays):
        pieces += [box(f'wall.left.bay-{b}', [-2.25,y0,0], [-2,y1,2.2], 'old-stone'),
                   box(f'wall.right.bay-{b}', [2,y0,0], [2.25,y1,2.2], 'old-stone')]
    rings = [(f'roof.bay-{b}', y0,y1,False) for b,(y0,y1) in enumerate(bays)]
    rings += [(f'rib.{b}', y-.08,y+.08,True) for b,y in enumerate([-1,1])]
    for stem,y0,y1,rib in rings:
        for i in range(n):
            a,b = i*math.pi/n,(i+1)*math.pi/n
            x0,h0 = arch_points(a, True, rib)
            x1,h1 = arch_points(b, True, rib)
            x2,h2 = arch_points(b)
            x3,h3 = arch_points(a)
            # Production grouping stays stable across the dense source mesh.
            group = min(prod_n-1, i*prod_n//n)
            construction = f'{stem}.segment-{group:02d}'
            name = construction if quality == 'production' else f'{construction}.dense-{i:03d}'
            pieces.append(solid(name, [[x0,y0,h0],[x1,y0,h1],[x2,y0,h2],[x3,y0,h3],
                                       [x0,y1,h0],[x1,y1,h1],[x2,y1,h2],[x3,y1,h3]],
                                'rib-stone' if rib else 'old-stone', construction))
    # Door-wall strips follow the exact inner arch. No ceiling/floor AABB fills
    # the vault. The opening stays 1.6 x 2.4m; the lane is separately 1.0m wide.
    xs = sorted(set([round(2*math.cos(i*math.pi/n),12) for i in range(n+1)] + [-.8,.8]))
    for end,y0,y1 in [('return',-3.25,-3), ('far',3,3.25)]:
        for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
            bottom = 2.4 if -.8 < (x0+x1)/2 < .8 else 0
            h0 = 2.2+1.2*math.sqrt(max(0,1-(x0/2)**2))
            h1 = 2.2+1.2*math.sqrt(max(0,1-(x1/2)**2))
            name = f'end.{end}.strip-{i:03d}'
            pieces.append(solid(name, [[x0,y0,bottom],[x1,y0,bottom],[x1,y0,h1],[x0,y0,h0],
                                       [x0,y1,bottom],[x1,y1,bottom],[x1,y1,h1],[x0,y1,h0]],
                                'old-stone', name))
    return pieces


def paint():
    """Original editable brush shapes, not an A3 image or supplied photograph."""
    palettes = {'old-stone': [(150,143,125),(176,168,145),(201,192,163)],
                'dry-floor': [(174,166,141),(198,189,160),(222,212,184)],
                'rib-stone': [(145,138,118),(171,161,138),(196,185,158)]}
    rng = np.random.default_rng(47219)
    files = []
    for role,colors in palettes.items():
        size = 512
        canvas = Image.new('RGB',(size,size),colors[0])
        draw = ImageDraw.Draw(canvas,'RGBA')
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">',
               f'<rect width="512" height="512" fill="rgb{colors[0]}"/>']
        # Broad uneven scumble strokes are deliberately shallow skin detail.
        for _ in range(750):
            x,y = rng.integers(0,size,2)
            w,h = rng.integers(4,82),rng.integers(2,14)
            base = colors[int(rng.integers(0,len(colors)))]
            c = tuple(int(np.clip(v+rng.integers(-13,14),0,255)) for v in base)
            alpha=int(rng.integers(22,59))
            for dx in (-size,0,size):
                for dy in (-size,0,size):
                    xy = [(int(x+dx),int(y+dy)),(int(x+dx+w),int(y+dy-2)),
                          (int(x+dx+w-4),int(y+dy+h)),(int(x+dx+3),int(y+dy+h-1))]
                    draw.polygon(xy,fill=(*c,alpha))
                    pts = ' '.join(f'{a},{b}' for a,b in xy)
                    svg.append(f'<polygon points="{pts}" fill="rgb{c}" opacity="{alpha/255:.8f}"/>')
        if role != 'dry-floor':
            # Wavering mortar lines live in the UV skin, not hundreds of bricks.
            for row in range(5):
                y = row*128
                for col in range(-1,5):
                    x = col*164+(82 if row%2 else 0)
                    for a,b in [([(x,y+2),(x+164,y),(x+164,y+5),(x,y+7)],(75,73,64)),
                                ([(x,y),(x+4,y),(x+7,y+128),(x+2,y+128)],(79,77,67))]:
                        draw.polygon(a,fill=(*b,115))
                        svg.append(f'<polygon points="{" ".join(f"{u},{v}" for u,v in a)}" fill="rgb{b}" opacity="{115/255:.8f}"/>')
        # Fine dry chalk, a painterly finish rather than flat albedo.
        for _ in range(1800):
            x,y = [int(v) for v in rng.integers(0,size,2)]
            c = tuple(min(255,v+12) for v in colors[2])
            draw.point((x,y),fill=(*c,80))
            svg.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="rgb{c}" opacity="{80/255:.8f}"/>')
        svg.append('</svg>')
        p = SRC/'materials'/f'{role}.svg'
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n')
        png = OUT/'materials'/f'{role}.png'
        png.parent.mkdir(parents=True,exist_ok=True)
        canvas.save(png,optimize=False)
        files += [dict(role=role,editableSvg=str(p.relative_to(ROOT)).replace('\\','/'),
                       texture=str(png.relative_to(ROOT)).replace('\\','/'),sha256=sha(png))]
    dump(SRC/'materials/paint-source.json',dict(policy='original-seeded-brush-shapes-v1',seed=47219,
         imagesDerivedFromA3=False,photographInputs=[],roles=files,uvTileSizeM=2))
    return files


def export_obj(pieces,path):
    lines = ['# A5 native x y h metres. Every component is closed; not a boolean union.']
    offset = 1
    for m in pieces:
        lines.append('o '+m['id'])
        lines.extend('v '+' '.join(f'{v:.9f}' for v in p) for p in m['vertices'])
        lines.extend('vt '+' '.join(f'{v:.9f}' for v in p) for p in m['uv'])
        lines.extend('vn '+' '.join(f'{v:.9f}' for v in p) for p in m['normals'])
        for tri in m['triangles']:
            lines.append('f '+' '.join(f'{offset+i}/{offset+i}/{offset+i}' for i in tri))
        offset += len(m['vertices'])
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text('\n'.join(lines)+'\n',encoding='utf-8',newline='\n')


def export_gltf(pieces,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    blob = bytearray()
    roles = ['old-stone','dry-floor','rib-stone']
    doc = dict(asset={'version':'2.0','generator':'Sewer Demons Revival A5 editable shell'},
               scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'empty-dry-masonry-vaulted-bay','children':[]}],
               meshes=[],buffers=[],bufferViews=[],accessors=[],
               samplers=[{'magFilter':9729,'minFilter':9729,'wrapS':10497,'wrapT':10497}],
               images=[{'uri':f'materials/{r}.png'} for r in roles],
               textures=[{'source':i,'sampler':0} for i in range(3)],
               materials=[{'name':r,'pbrMetallicRoughness':{'baseColorTexture':{'index':i},'metallicFactor':0,'roughnessFactor':.96}} for i,r in enumerate(roles)],
               extras={'nativeFrame':'x,y,h metres','nativeToGltf':'(x,h,-y), determinant +1, once',
                       'sourceConfig':'art-source/room-archetypes/lime-vault.json','items':'none'})
    def accessor(data,typ,component):
        while len(blob)%4: blob.append(0)
        a = np.asarray(data,dtype='<f4' if component==5126 else '<u4')
        offset = len(blob)
        blob.extend(a.tobytes())
        v = len(doc['bufferViews'])
        doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=a.nbytes))
        rec = dict(bufferView=v,componentType=component,count=len(a),type=typ)
        if typ == 'VEC3': rec.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        doc['accessors'].append(rec)
        return len(doc['accessors'])-1
    for m in pieces:
        p = np.asarray(m['vertices'])[:,[0,2,1]]*np.array([1,1,-1])
        n = np.asarray(m['normals'])[:,[0,2,1]]*np.array([1,1,-1])
        pr = dict(attributes={'POSITION':accessor(p,'VEC3',5126),'NORMAL':accessor(n,'VEC3',5126),
                              'TEXCOORD_0':accessor(m['uv'],'VEC2',5126)},
                  indices=accessor(np.array(m['triangles']).reshape(-1),'SCALAR',5125),material=roles.index(m['material']))
        doc['meshes'].append(dict(name=m['id'],primitives=[pr]))
        doc['nodes'][0]['children'].append(len(doc['nodes']))
        doc['nodes'].append(dict(name=m['id'],mesh=len(doc['meshes'])-1,
                                 extras={'constructionId':m['constructionId'],'boundsNative':m['bounds']}))
    binary = path.with_suffix('.bin')
    binary.write_bytes(blob)
    doc['buffers'] = [dict(uri=binary.name,byteLength=len(blob))]
    dump(path,doc)


def build():
    OUT.mkdir(parents=True,exist_ok=True)
    paint()
    measured = {}
    for quality in ['source','production']:
        pieces = meshes(quality)
        target = SRC if quality=='source' else OUT
        dump(target/f'{quality}-mesh.json',dict(schemaVersion=1,frame='native x,y,h metres',
             meshes=pieces,limits=['Closed individual construction components; not a boolean union or fabrication file.']))
        export_obj(pieces,target/f'{quality}.obj')
        if quality=='production': export_gltf(pieces,OUT/'production.gltf')
        measured[quality] = dict(meshes=len(pieces),vertices=sum(len(m['vertices']) for m in pieces),
                                triangles=sum(len(m['triangles']) for m in pieces),
                                bounds=bounds([v for m in pieces for v in m['vertices']]))
    ratio = measured['production']['triangles']/measured['source']['triangles']
    # Densely sample the actual ellipse against production inner roof chords.
    error = 0
    for i in range(CFG['productionArchSegments']):
        a,b = i*math.pi/24,(i+1)*math.pi/24
        p0=np.array(arch_points(a,True));p1=np.array(arch_points(b,True));d=p1-p0
        for t in np.linspace(a,b,21):
            p=np.array(arch_points(float(t),True));u=np.clip(np.dot(p-p0,d)/np.dot(d,d),0,1)
            error=max(error,float(np.linalg.norm(p-(p0+u*d))))
    report = dict(schemaVersion=1,designId=CFG['designId'],source=measured['source'],
                  production=measured['production'],productionTriangleRatio=ratio,
                  curveChordDeviationMaxM=round(error,8),
                  method='Retain every third analytic arch sample; keep flat solids, extrema, origin, apertures and collars.',
                  measurementStatus='proposed artist native geometry; no installed SDK proof',
                  fixedDimensionsM={'clearWidth':4,'clearLength':6,'spring':2.2,'crown':3.4,
                                    'doorWidth':1.6,'doorHeight':2.4,'queryLaneWidth':1,'collarSeamsY':[-4,4]},
                  artifacts=[dict(path=str(p.relative_to(ROOT)).replace('\\','/'),sha256=sha(p))
                             for p in [SRC/'source-mesh.json',SRC/'source.obj',OUT/'production-mesh.json',OUT/'production.obj',OUT/'production.gltf',OUT/'production.bin']],
                  limits=['Source is a dense editable architectural construction, not a unique item sculpt.',
                          'Source prose rest, loot, cast, gates and other effects are not implemented.',
                          'Mesh bounds are not collision/support by themselves. Sidecar authoring and independent public SDK proof remain separate.'])
    dump(OUT/'complexity.json',report)
    print(json.dumps({'sourceTriangles':measured['source']['triangles'],
                      'productionTriangles':measured['production']['triangles'],'ratio':round(ratio,6)}))


if __name__=='__main__': build()
