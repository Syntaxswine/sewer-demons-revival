"""Build the joined curing cellar and lower Larder as editable Toolbox parts."""
from copy import deepcopy
from math import cos, pi, sin
from pathlib import Path
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'finished-rooms-v1'))
from toolbox import ASSETS as ORIGINAL, ROOT, compose, read, rebase, reference, relative, resources, write
from curdworks import cap, component, wheel
from geom import box, chipped_stone, face_mesh, mesh, sheet, transform
from masonry import SKINS, painted_masonry, skin_structure

NAME = 'curdworks-larder-v1'
ASSETS = ORIGINAL.parent / NAME
SOURCE = ROOT / 'art-source/room-archetypes' / NAME
GUIDE = f'docs/art/room-archetypes/{NAME}/README.md'
NAMESPACE = 'larder-kit'
RISE = .48
JOIN_Y = 6
GRADE_TOP, GRADE_BOTTOM = 4.49, 2.58
TOP_PAD, LOW_PAD = 5.507, 2.48
MATERIALS = {
    'damp-stone': ((65, 64, 54), .50, 0, 154),
    'stained-oak': ((68, 44, 26), .78, 0, 541),
    'rind': ((135, 96, 49), .47, 0, 722),
    'wax': ((113, 62, 42), .44, 0, 742),
    'blue': ((121, 119, 69), .61, 0, 754),
    'paste': ((162, 139, 89), .53, 0, 771),
    'wrap': ((135, 143, 133), .24, .12, 912),
}


def paint():
    path = ASSETS / 'materials'
    path.mkdir(parents=True, exist_ok=True)
    size = 320
    v, u = np.meshgrid(np.arange(size) / size, np.arange(size) / size, indexing='ij')
    for role, (base, _, _, seed) in MATERIALS.items():
        rng = np.random.default_rng(seed)
        noise = rng.random((size, size)) - .5
        stain = np.sin(2*pi*(3*u+2*v) + 1.8*np.sin(2*pi*(2*v-u)))
        stain += .62*np.cos(2*pi*(7*u-3*v) + np.sin(2*pi*7*v))
        pin = (noise + .5) ** 24
        colour = np.array(base) + (stain*13 + noise*20 - pin*40)[..., None]
        relief = stain*.18 + noise*.19 - pin
        if role in {'rind', 'wax', 'blue', 'paste'}:
            mould = np.clip((stain + .24*np.sin(2*pi*(23*u+19*v)) - .60)*1.38, 0, 1)
            bloom = np.clip((stain + noise*.58 - .12)*.73, 0, .70) * (1 - mould)
            green = np.array((37, 53, 37) if role in {'blue', 'paste'} else (46, 60, 38))
            colour = colour*(1-mould[..., None]) + green*mould[..., None]
            colour = colour*(1-bloom[..., None]) + np.array((174, 159, 116))*bloom[..., None]
            colour -= (pin*52)[..., None]
            relief += mould*.54 - pin*.9
        elif role == 'stained-oak':
            grain = np.sin(2*pi*(41*u + .58*np.sin(2*pi*(v+u))) + .7*stain)
            colour += (grain*11 - 28*np.maximum(0, grain)**12)[..., None]
            relief += grain*.16
        elif role == 'wrap':
            streak = np.abs(np.sin(2*pi*(12*u+3*v)+2*stain))**13
            colour += (streak*63 - pin*19)[..., None]
            relief = streak*.75
        Image.fromarray(np.uint8(colour.clip(0, 255))).save(path / f'{role}.png')
        norm = np.stack([np.roll(relief, 1, 1)-np.roll(relief, -1, 1),
                         np.roll(relief, -1, 0)-np.roll(relief, 1, 0), np.full_like(relief, 1.8)], axis=-1)
        norm /= np.linalg.norm(norm, axis=-1, keepdims=True)
        Image.fromarray(np.uint8((norm*.5 + .5)*255)).save(path / f'{role}-normal.png')

    original = ORIGINAL / 'curdworks/materials/cellar-paving.png'
    with Image.open(original) as image:
        paving = np.asarray(image.convert('RGB'), dtype=float)
    v, u = np.meshgrid(np.arange(paving.shape[0])/paving.shape[0], np.arange(paving.shape[1])/paving.shape[1], indexing='ij')
    wet = .60 + .11*np.cos(2*pi*(3*u+v)+1.5*np.sin(2*pi*(u-3*v))) + .045*np.cos(2*pi*(31*u-21*v))
    paving = paving * wet[..., None] * np.array([.85, .87, .85])
    Image.fromarray(np.uint8(paving.clip(0, 255))).save(path / 'wet-paving.png')
    painted_masonry(path)


def authored(key, label, meshes, *, mount=False):
    return component(key, label, meshes, mount=mount, directory=ASSETS, namespace=NAMESPACE,
                     profiles={**MATERIALS, **SKINS}, normal_maps=MATERIALS, guide=GUIDE)


def spoiled(role, radius, height, phase, cut):
    meshes = []
    for part in wheel(role, radius, height, phase, cut):
        x, y, h = np.array(part['vertices']).T
        angle = np.arctan2(y, x)
        crown = h / height
        # Keep each load's original base plane. Slumped shoulders and torn edges are real geometry.
        edge = 1 + crown * (.055*np.sin(3*angle+phase) + .035*np.cos(13*angle+phase))
        slump = (0.91 + .09*np.sin(2*angle+.8*phase) + .055*np.cos(7*angle+phase))*h
        dent = np.clip(np.hypot(x+.15*radius, y-.34*radius)/(radius*.75), 0, 1)
        slump -= .083*h*crown*(1-dent)
        points = np.column_stack([x*edge + .08*radius*crown, y*edge, slump])
        material = 'paste' if part['material'] == 'cut-curd' else role
        result = mesh(part['id'], points, part['triangles'], material, part['uv'])
        result['queryPartId'] = 'wheel'
        meshes.append(result)
    return meshes


def pallet():
    pieces = []
    for x in [-.83, -.06, .77]:
        pieces.append(box(f'pallet.runner.{x}', (x-.075,-.91,0), (x+.075,.83,.18), 'stained-oak'))
    for j, y in enumerate([-.80,-.57,-.32,-.055,.22,.45,.72]):
        # Alternating snapped ends and skewed boards expose the loading slats.
        board = box(f'pallet.board.{j}', (-1.07+(.35 if j in {1,5} else 0), y-.094, .164),
                    (1.03-(.26 if j in {0,4} else 0),y+.097,.228), 'stained-oak')
        pieces.append(transform(board, yaw=.034*sin(j*7)))
    loads = [(-.65,-.41,.228,.34,.40,'wax'),(-.12,-.50,.228,.33,.36,'rind'),(.48,-.44,.228,.37,.37,'rind'),
             (-.72,.21,.228,.35,.47,'rind'),(-.13,.18,.228,.40,.53,'blue'),(.53,.25,.228,.37,.45,'wax'),
             (.73,.03,.60,.29,.31,'paste'),(-.43,.27,.63,.31,.37,'paste'),(.08,.28,.715,.35,.389,'rind'),
             (-.11,.33,1.04,.27,.29,'wax'),(.55,.38,.64,.34,.33,'blue'),(.13,-.59,.48,.21,.24,'paste'),
             (-.83,-.77,.02,.17,.21,'blue'),(.82,-.66,.06,.20,.22,'rind'),(-.89,.30,.57,.17,.24,'paste')]
    for i, (x,y,h,r,z,role) in enumerate(loads):
        for part in spoiled(role,r,z,2.03*i, i%2==0 or role=='paste'):
            pieces.append(transform(part,(x,y,h),i*.67,f'load.{i}.{part["id"]}'))
    for i in range(23):
        x = sin(i*8.23) * .95
        y = -.83 + .80*((i*7)%23)/23
        size = .035 + .013*(i%4)
        part = chipped_stone(f'crumb.{i}',(size, .084, .026+.009*(i%3)),.006,'paste',variant=i)
        pieces.append(transform(part,(x,y,.227 if i%4 else 0),i))
    def wrap(u,v):
        x=-1.03+1.13*u+.053*sin(28*u+7*v)*sin(pi*v)
        y=-.95+1.34*v+.07*sin(9*u)*v
        h=.071+(.82+.159*sin(5*u)+.085*cos(13*u))*v+.039*sin(43*u+18*v)*sin(pi*v)
        return x,y,h
    pieces.append(sheet('burst-shrink-wrap',wrap,30,19,'wrap',
                        lambda u,v:(u>.29 and v>.22+.55*u) or (v<.40 and sin(29*u+9*v)>.86)))
    for part in pieces:
        part['queryPartId'] = 'heap'
    built = authored('fouled-pallet','Broken pallet and one solid mass of spoiled cheese',pieces)
    path = ROOT / built['visual']['path']
    gltf = read(path)
    for material in gltf['materials']:
        if material['name'] == f'{NAMESPACE}:wrap':
            material.update(alphaMode='BLEND',doubleSided=True)
            material['pbrMetallicRoughness']['baseColorFactor'][3] = .42
    write(path,gltf)
    built['visual'] = built['visualVariants'][0]['visual'] = reference(path)
    return built


def sidewall():
    wall = box('masonry',(0,-.127,0),(2,.115,3.04),'brick-skin')
    return authored('damp-wall-2m','Two metre damp brick wall',
                    [skin_structure(wall,'brick-skin','damp-stone')])


def point(x,y,h):
    return {'x':x,'y':y,'h':h}


def foundation():
    footing=box('footing',(0,-.104,0),(2,.144,RISE),'brick-skin')
    return authored('retaining-foot','Retaining masonry below the curing-room wall',
                    [skin_structure(footing,'brick-skin','damp-stone')])


def grade():
    pieces = []
    def height(y):
        return RISE * min(1, max(0,(y-GRADE_BOTTOM)/(GRADE_TOP-GRADE_BOTTOM)))
    for section,(a,b) in enumerate(zip([GRADE_BOTTOM,3.06,3.54,4.01,GRADE_TOP], [3.06,3.54,4.01,GRADE_TOP,5])):
        for i in range(4):
            x = -1+i*.5
            pieces.append(face_mesh(f'grade.flag.{section}.{i}',
                                    [[(x,a,height(a)),(x+.5,a,height(a)),(x+.5,b,height(b)),(x,b,height(b))]],
                                    'damp-stone',1.62))
    for p in pieces:
        p['queryPartId']='grade'
    for side,(x1,x2) in enumerate([(-1.01,-.89),(.89,1.01)]):
        cuts=np.linspace(GRADE_BOTTOM,5,10)
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            p=box(f'grade.guard.{side}.{i}',(x1,a,0),(x2,b,max(height(a),height(b))+.21),'brick')
            p['queryPartId']=f'grade.guard.{side}'
            pieces.append(skin_structure(p,'brick-skin','brick'))
    part = authored('sloped-run','Broad sloped stone run',pieces)
    path = ROOT / part['definition']['path']
    definition = read(path)
    definition['floors'].append({'id':'upper','elevationM':RISE})
    definition['parts'] = [solid for solid in definition['parts'] if solid['id'] != 'grade']
    definition['parts'].append({
        'id':'grade','type':'stairs','floorId':'local','material':f'{NAMESPACE}:damp-stone',
        'from':{'floorId':'upper','surfaceId':None,'position':point(0,TOP_PAD,RISE)},
        'to':{'floorId':'local','surfaceId':None,'position':point(0,LOW_PAD,0)},
        'path':[point(0,TOP_PAD,RISE),point(0,GRADE_TOP,RISE),point(0,GRADE_BOTTOM,0),point(0,LOW_PAD,0)],
        'widthM':1.0,'clearanceM':2.45,'bidirectional':True,'reachM':.68,
    })
    write(path,definition)
    part['definition']=reference(path)
    return part


def wet_variant(part, old, id, paving=False):
    output=ASSETS/'components'/f'{id}.gltf'
    values=rebase(ROOT/old['visual']['path'],output)
    for material in values['materials']:
        pbr=material['pbrMetallicRoughness']
        pbr['baseColorFactor']=[.64,.59,.50,1] if not paving else [1,1,1,1]
        pbr['roughnessFactor']=.49 if not paving else .29
        pbr['metallicFactor']=.02 if not paving else .10
    if paving:
        for image in values['images']:
            if image['uri'].endswith('/cellar-paving.png'):
                image['uri']=relative(ASSETS/'materials/wet-paving.png',output.parent)
    for node in values['nodes']:
        node['extras']['visualVariant']=id
    write(output,values)
    part['visualVariants'].append({'id':id,'visual':reference(output)})


def painted_finish(part, id, structure, role):
    variant=component(id,id,[skin_structure(p,role) for p in structure],directory=ASSETS,
                      namespace=NAMESPACE,profiles=SKINS,visual_only=True)
    part['visualVariants'].append(variant)


def painted_walls(parts):
    wall=parts['lime-kit:wall']
    painted_finish(wall,'painted-cellar-wall',[box('panel',(0,-.08,0),(1,.08,2),'curing-skin')],'curing-skin')
    upper=parts['lime-kit:wall-upper']
    painted_finish(upper,'painted-cellar-wall-upper',[box('p0',(0,-.07816,2),(1,.078994,3),'curing-skin')],'curing-skin')
    # The door surrounds and gable backing give the room its shape. Decorative
    # blocks on their faces are represented by the shared color skin.
    def structure(front):
        return [p for p in cap(front) if not p['id'].startswith(('cap.block.','cap.gable.stone.'))]
    rear=parts['curdworks-kit:back-wall']
    painted_finish(rear,'painted-curing-end',structure(False),'curing-skin')
    painted_finish(rear,'damp-back-wall',structure(False),'brick-skin')
    painted_finish(parts['curdworks-kit:entrance'],'painted-return-arch',structure(True),'curing-skin')


def build():
    paint()
    base=read(ORIGINAL/'curdworks-finished-v1.manifest.json')
    recipe=read(ROOT/base['arrangements'][0]['recipe']['path'])
    doc=read(ROOT/base['arrangements'][0]['document']['path'])
    original_parts = {p['id']:p for p in deepcopy(base['components'])}
    kinds = {'gold-wheel':('rind',.325,.265,.9,False),'wax-wheel':('wax',.342,.233,2.1,False),
             'blue-wheel':('blue',.31,.26,4.2,True),'cut-wheel':('rind',.29,.226,2.8,True)}
    spoiled_parts = {f'curdworks-kit:{key}':authored('spoiled-'+key,'Spoiled '+key.replace('-',' '),spoiled(*args),mount=True)
                     for key,args in kinds.items()}
    floor = original_parts['lime-kit:floor']
    for variant in floor['visualVariants'][:]:
        wet_variant(floor,variant,'damp-'+variant['id'],paving=True)
    vault=original_parts['curdworks-kit:vault-6m']
    wet_variant(vault,vault['visualVariants'][0],'damp-vault-6m')
    painted_walls(original_parts)
    new_parts = [*spoiled_parts.values(),sidewall(),foundation(),grade(),pallet()]
    parts={**original_parts,**{p['id']:p for p in new_parts}}
    selections=deepcopy(recipe['visualSelections'])
    instances=doc['instances']
    wall_finishes={'lime-kit:wall':'painted-cellar-wall','lime-kit:wall-upper':'painted-cellar-wall-upper',
                   'curdworks-kit:back-wall':'painted-curing-end','curdworks-kit:entrance':'painted-return-arch'}
    for entry in instances:
        entry['transform']['y']+=2
        entry['transform']['h']+=RISE
        id=entry['definition']['id']
        if id in spoiled_parts:
            part=spoiled_parts[id]
            entry['definition']={'id':part['id'],'version':part['contentVersion']}
            selections[entry['id']]=part['visualVariants'][0]['id']
        elif id=='lime-kit:floor':
            selections[entry['id']]='damp-'+selections[entry['id']]
        elif id in wall_finishes:
            selections[entry['id']]=wall_finishes[id]

    def place(id, key, x,y,h,q=0,variant=None):
        part=parts[key]
        instances.append({'id':id,'definition':{'id':key,'version':part['contentVersion']},
                          'transform':{**point(x,y,h),'quarterTurns':q},'parameters':{},'initial':[],
                          'mode':'functional','children':[]})
        selections[id]=variant or part['visualVariants'][0]['id']

    for j in range(3):
        for i in range(6):
            place(f'larder-tile-{i}-{j}','lime-kit:floor',4+i,j,0,variant=f'damp-cellar-floor-{i%4}-{j}')
    for j in range(3,6):
        for i in [0,1,4,5]:
            place(f'larder-tile-{i}-{j}','lime-kit:floor',4+i,j,0,variant=f'damp-cellar-floor-{i%4}-{j%3}')
    for j in range(3):
        place(f'larder-wall-west-{j}',f'{NAMESPACE}:damp-wall-2m',4,j*2,0,1)
        place(f'larder-wall-east-{j}',f'{NAMESPACE}:damp-wall-2m',10,j*2,0,1)
    for j in range(6):
        place(f'larder-roof-{j}','curdworks-kit:vault-6m',7,j,0,variant='damp-vault-6m')
    place('larder-end','curdworks-kit:back-wall',7,.16,0,variant='damp-back-wall')
    place('larder-foot-west',f'{NAMESPACE}:retaining-foot',4,5.88,0)
    place('larder-foot-east',f'{NAMESPACE}:retaining-foot',8,5.88,0)
    place('landing-tile-2-0','lime-kit:floor',6,5,RISE,variant='damp-cellar-floor-2-0')
    place('landing-tile-3-0','lime-kit:floor',7,5,RISE,variant='damp-cellar-floor-3-0')
    place('larder-grade',f'{NAMESPACE}:sloped-run',7,0,0)
    place('larder-pallet',f'{NAMESPACE}:fouled-pallet',8.65,1.48,0)
    assert len(instances)+1<=256
    connections=[{'id':'grade-'+kind,'kind':'stair-'+kind,'from':{'instanceId':'larder-grade','partId':'grade'},
                  'to':{'instanceId':tile,'partId':'deck'}} for kind,tile in
                 [('from','landing-tile-2-0'),('to','larder-tile-3-2')]]
    doc['world']['id']=NAME
    doc['world']['name']='Larder and Curdworks'
    upper=doc['world']['floors'][0]
    upper.update(index=1,elevationM=RISE,label='Curdworks')
    doc['world']['floors'].insert(0,{'id':'larder-floor','index':0,'label':'Larder','elevationM':0})
    doc['connections']=connections
    doc['revision']=1
    selected_ids={i['definition']['id'] for i in instances}
    active_parts=[]
    for id in sorted(selected_ids):
        active=parts[id]
        chosen={selections[i['id']] for i in instances if i['definition']['id']==id}
        active=deepcopy(active)
        active['visualVariants']=[v for v in active['visualVariants'] if v['id'] in chosen]
        active['visual']=active['visualVariants'][0]['visual']
        active_parts.append(active)
    ASSETS.mkdir(parents=True,exist_ok=True)
    recipe_path=SOURCE/'joined.recipe.json'
    selected_original=ROOT/'source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer1-storm-drains.twee'
    source_path=SOURCE/'source.json'
    text=selected_original.read_text(encoding='utf-8').splitlines()
    exits=[('TheLarder:exit:0','TheCurdworks',642,'larder-return'),('TheLarder:exit:1','TheCulvertRun',643,None),
           ('TheCurdworks:exit:0','TheLarder',705,'larder-return')]
    for _,destination,line,_ in exits:
        assert f'<<goto "{destination}">>' in text[line-1]
    write(source_path,{'original':reference(selected_original),
                       'passages':[{'id':'TheLarder','lines':[555,643]}, {'id':'TheCurdworks','lines':[652,705]}],
                       'selectedArt':[reference(ROOT/f'assets/illustrations/rooms/L1/{id}.png')
                                      for id in ['TheLarder-v2','TheCurdworks-v1']],
                       'exits':[{'id':id,'target':to,'originalLine':n,'sharedDoorInstance':door} for id,to,n,door in exits],
                       'effectsEvaluated':False})
    visible_recipe={'id':NAME,'world':doc['world'],'instances':instances,'visualSelections':selections,
                    'connections':connections,'sourceData':reference(source_path),
                    'poses':{'spawn':point(7,14.8,RISE),'curdworksDoorPad':point(7,6.68,RISE),
                             'larderUpperPad':point(7,TOP_PAD,RISE),'larderLowerPad':point(7,LOW_PAD,0),
                             'palletLook':point(7,1.50,0)},
                    'roomEnvelope':{'minX':4,'maxX':10,'minY':.16,'maxY':18,'joinY':JOIN_Y},
                    'curdworksOffset':point(0,2,RISE),'grade':{'topY':GRADE_TOP,'bottomY':GRADE_BOTTOM,'riseM':RISE}}
    write(recipe_path,visible_recipe)
    scene=compose(ASSETS/'joined.gltf',visible_recipe,active_parts)
    door_path=ROOT/'apps/curdworks-playtest/larder-door.json'
    door_definition=read(door_path)
    door=deepcopy(next(i for i in instances if i['id']=='entry-arch'))
    door.update(id='larder-return',definition={'id':door_definition['id'],'version':door_definition['contentVersion']})
    doc['instances']=[*instances,door]
    document=ASSETS/'joined.parts.json'
    write(document,doc)
    entries = sorted({ROOT/scene['path'], *(ROOT/v['visual']['path'] for p in active_parts for v in p['visualVariants'])})
    manifest={key:base[key] for key in ['schemaVersion','coreCommit','coreArchiveSha256','gridProfile','metresPerUnit',
                                       'bodyProfile','laneProfile','coordinateConversion','standardFloorSpacingM']}
    manifest.update(id=NAME, components=active_parts, doorDefinition=reference(door_path), sourceData=reference(source_path),
                    arrangements=[{'id':NAME,'recipe':reference(recipe_path),'document':reference(document),
                                   'scene':scene,'instances':len(doc['instances'])}], visualResources=resources(entries))
    write(ASSETS/'joined.manifest.json',manifest)
    print(f'{len(doc["instances"])} Toolbox instances, {len(active_parts)+1} selected definitions')


if __name__=='__main__':
    build()
