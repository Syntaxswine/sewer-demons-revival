"""Author an independent, furnished Curdworks assembly and its reusable component finishes."""
from copy import deepcopy
from math import cos, pi, sin, sqrt, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from toolbox import (
    ASSETS, KIT, ROOT, SOURCE, make_arrangement, make_manifest, read, rebase, reference, relative, write,
)
from geom import arch_stone, bounds, box, face_mesh, join, mesh, rounded_box, transform, tube

NAME = 'curdworks-finished-v1'
WOOD = 'oak'
STONE = 'cellar-stone'
MORTAR = 'mortar'
WAX = 'red-wax'
RIND = 'gold-rind'
BLUE = 'aged-rind'
PASTE = 'cut-curd'
IRON = 'iron'
SLATE = 'wash-stone'
WATER = 'brine'
PROFILES = {
    WOOD: ((75, 44, 24), .68, 0, 271),
    STONE: ((97, 87, 75), .64, 0, 272),
    MORTAR: ((50, 40, 31), .72, 0, 273),
    WAX: ((132, 60, 41), .52, 0, 274),
    RIND: ((180, 129, 61), .58, 0, 275),
    BLUE: ((151, 153, 100), .65, 0, 276),
    PASTE: ((220, 178, 104), .78, 0, 277),
    IRON: ((66, 60, 49), .42, .59, None),
    SLATE: ((73, 70, 58), .38, 0, 278),
    WATER: ((110, 113, 86), .15, .18, None),
}


def make_textures():
    directory = ASSETS / 'curdworks/materials'
    directory.mkdir(parents=True, exist_ok=True)
    x, y = np.meshgrid(np.arange(256) / 256, np.arange(256) / 256)
    for role, (rgb, _, _, seed) in PROFILES.items():
        if seed is None:
            continue
        rng = np.random.default_rng(seed)
        coarse = np.zeros((256, 256))
        for rate, amp in ((5, .45), (12, .24), (28, .15), (67, .07)):
            low = Image.fromarray(rng.integers(0, 256, (rate, rate), dtype=np.uint8))
            coarse += amp * (np.asarray(low.resize((256, 256), Image.Resampling.BICUBIC), dtype=float) / 127.5 - 1)
        grain = np.sin(tau * (37 * y + 2 * np.sin(tau * (2 * x + y)))) * .065 if role == WOOD else 0
        strength = {STONE: 44, WOOD: 81, BLUE: 93, SLATE: 65}.get(role, 57)
        mottle = (coarse + grain) * strength
        fine = rng.normal(0, 2.0, (256, 256))
        flecks = np.maximum(coarse - .07, 0) * (140 if role in (BLUE, PASTE) else 25)
        color = np.array(rgb)[None, None, :] + (mottle + fine)[..., None]
        color -= flecks[..., None] * np.array([1.1, .48, .33])
        Image.fromarray(np.clip(color, 0, 255).astype(np.uint8)).save(directory / f'{role}.png', optimize=False)
    paving(directory)


def paving(directory):
    """Paint a four-metre flagstone atlas in the inherited metre tile UV layout."""
    size = 768
    rng = np.random.default_rng(579)
    flagstones = Image.new('RGB', (size, size), (46, 39, 32))
    relief = Image.new('L', (size, size), 84)
    color_pen, relief_pen = ImageDraw.Draw(flagstones), ImageDraw.Draw(relief)
    course = [0, 118, 211, 298, 398, 483, 586, 662, size]
    for row, (top, bottom) in enumerate(zip(course, course[1:])):
        joints = np.array([0, 92, 196, 308, 401, 526, 657, size]) + (57 if row % 2 else 0)
        joints[1:-1] += rng.integers(-16, 22, (len(joints)-2,))
        for a, b in zip(joints, joints[1:]):
            for shift in (-size, 0, size):
                l, rr = int(a + shift), int(b + shift)
                polygon = [(l+3,top+17),(l+13,top+4),(rr-12,top+3),(rr-3,top+12),
                           (rr-6,bottom-9),(rr-18,bottom-4),(l+8,bottom-3),(l+3,bottom-13)]
                gray = int(rng.integers(75, 117))
                color_pen.polygon(polygon, fill=(gray+5, gray, gray-6))
                relief_pen.polygon(polygon, fill=180)
    grain = np.zeros((size, size))
    for wave, weight in ((10, 19), (32, 11), (84, 5)):
        samples = Image.fromarray(rng.integers(0, 256, (wave, wave), dtype=np.uint8))
        grain += weight * (np.asarray(samples.resize((size, size), Image.Resampling.BICUBIC)) / 127.5 - 1)
    color = np.asarray(flagstones, dtype=float) + grain[..., None]
    x, y = np.meshgrid(np.arange(size) / size, np.arange(size) / size)
    wet = np.maximum(np.sin(tau * (3*x + y)) * np.sin(tau * (x - 2*y)) - .55, 0)
    color -= wet[..., None] * np.array([24, 19, 10])
    Image.fromarray(np.clip(color, 0, 255).astype(np.uint8)).save(directory / 'cellar-paving.png', optimize=False)
    height = np.asarray(relief.filter(ImageFilter.GaussianBlur(2.3))) / 255
    dy, dx = np.gradient(height + grain * .0007)
    normals = np.stack((-dx * 4, dy * 4, np.ones_like(height)), -1)
    normals /= np.linalg.norm(normals, axis=-1, keepdims=True)
    Image.fromarray(np.uint8(np.clip(normals*.5 + .5, 0, 1) * 255)).save(directory / 'cellar-paving-normal.png', optimize=False)


def pt(values):
    return dict(zip(('x', 'y', 'h'), values))


def component(key, label, meshes, *, mount=False, directory=ASSETS / 'curdworks',
              namespace='curdworks-kit', profiles=PROFILES, normal_maps=(),
              guide='docs/art/room-archetypes/finished-rooms-v1/README.md', visual_only=False):
    """Write original continuous-scale meshes and conservative native solids."""
    model = directory / 'components' / f'{key}.gltf'
    model.parent.mkdir(parents=True, exist_ok=True)
    path = directory / 'definitions' / f'{key}.json'
    group = f'{namespace}:{key}'
    material_names = sorted({m['material'] for m in meshes})
    document = {
        'asset': {'version': '2.0', 'generator': 'Revival original Curdworks parts'}, 'scene': 0,
        'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [],
        'buffers': [], 'materials': [], 'images': [], 'textures': [],
    }
    binary = bytearray()

    for mat in material_names:
        rgb, roughness, metal, seed = profiles[mat]
        pbr = {'baseColorFactor': [1, 1, 1, 1], 'roughnessFactor': roughness, 'metallicFactor': metal}
        if seed is None:
            pbr['baseColorFactor'] = [*(value / 255 for value in rgb), 1]
        else:
            texture = directory / 'materials' / f'{mat}.png'
            pbr['baseColorTexture'] = {'index': len(document['textures'])}
            document['textures'].append({'source': len(document['images'])})
            document['images'].append({'uri': relative(texture, model.parent)})
        material = {'name': f'{namespace}:{mat}', 'pbrMetallicRoughness': pbr}
        if mat in normal_maps:
            material['normalTexture'] = {'index': len(document['textures']), 'scale': .75}
            document['textures'].append({'source': len(document['images'])})
            document['images'].append({'uri': relative(directory / 'materials' / f'{mat}-normal.png', model.parent)})
        document['materials'].append(material)

    def accessor(array, kind, index=False):
        a = np.asarray(array, dtype='<u4' if index else '<f4')
        data = a.tobytes()
        view = {'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(data)}
        item = {'bufferView': len(document['bufferViews']), 'componentType': 5125 if index else 5126,
                'count': len(a), 'type': kind}
        if kind == 'VEC3':
            item.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        i = len(document['accessors'])
        document['accessors'].append(item)
        document['bufferViews'].append(view)
        binary.extend(data)
        return i

    groups = {}
    visual_query_map = []
    vertices = []
    for part in meshes:
        qid = part.get('queryPartId', part['id'])
        local = np.asarray(part['vertices'], dtype='<f4')
        vertices.extend(local.tolist())
        groups.setdefault(qid, [part.get('queryMaterial', part['material']), []])[1].extend(local.tolist())
        p = accessor(local[:, [0, 2, 1]], 'VEC3')
        n = accessor(np.asarray(part['normals'])[:, [0, 2, 1]], 'VEC3')
        u = accessor(part['uv'], 'VEC2')
        i = accessor(np.asarray(part['triangles'])[:, [0, 2, 1]].reshape(-1), 'SCALAR', True)
        index = len(document['meshes'])
        document['meshes'].append({'name': part['id'], 'primitives': [{
            'attributes': {'POSITION': p, 'NORMAL': n, 'TEXCOORD_0': u}, 'indices': i,
            'material': material_names.index(part['material']),
        }]})
        document['nodes'].append({'name': part['id'], 'mesh': index,
                                  'extras': {'componentId': key, 'visualVariant': key, 'queryPartId': qid}})
        document['scenes'][0]['nodes'].append(index)
        visual_query_map.append({'node': part['id'], 'partId': qid})

    binary_path = model.with_suffix('.bin')
    binary_path.write_bytes(binary)
    document['buffers'].append({'uri': binary_path.name, 'byteLength': len(binary)})
    write(model, document)
    if visual_only:
        return {'id': key, 'visual': reference(model)}
    solids = []
    for qid, (material, points) in groups.items():
        query = bounds(points)
        if mount:
            for side in query.values():
                side['h'] = {'parameter': 'mountH', 'scale': 1, 'offset': side['h']}
        solids.append({'id': qid, 'type': 'solid', 'floorId': 'local',
                       'material': namespace + ':' + material, 'bounds': query})
    definition = {
        'kind': 'nautilus-part-definition', 'version': 1, 'id': group, 'contentVersion': '1.0.0',
        'label': label, 'profileId': 'native-aabb-parts-v1', 'floors': [{'id': 'local', 'elevationM': 0}],
        'parameters': ([{'id': 'mountH', 'type': 'number', 'default': 0, 'min': 0, 'max': 3,
                         'unit': 'metres'}] if mount else []),
        'parts': solids,
        'source': {'project': 'Sewer Demons Revival', 'commit': None, 'path': relative(path),
                   'notice': 'source/NOTICE.md', 'guide': guide},
    }
    write(path, definition)
    visual = reference(model)
    return {'id': group, 'contentVersion': '1.0.0', 'family': key, 'definition': reference(path),
            'visual': visual, 'visualVariants': [{'id': key, 'visual': visual}],
            'nativePivot': pt([0, 0, 0]), 'decodedVisualBounds': bounds(vertices),
            'visualQueryMap': visual_query_map, 'mountParameter': 'mountH' if mount else None,
            'productionTriangles': sum(len(m['triangles']) for m in meshes), 'standingSupport': False}


def recolor(source, variant, tint, roughness):
    """Reuse the underlying native geometry and UVs under a named cellar finish."""
    target = ASSETS / 'curdworks/components' / f'{variant}.gltf'
    values = rebase(ROOT / source['visual']['path'], target)
    for material in values['materials']:
        finish = material['pbrMetallicRoughness']
        finish['baseColorFactor'] = [*tint, 1]
        finish['roughnessFactor'] = roughness
    if variant.startswith('cellar-floor-'):
        material = values['materials'][0]
        pbr = material['pbrMetallicRoughness']
        material['name'] = 'curdworks-kit:flagstone'
        pbr['baseColorFactor'] = [1, 1, 1, 1]
        material['normalTexture']['scale'] = .64
        for image, filename in zip(values['images'], ['cellar-paving.png', 'cellar-paving-normal.png'], strict=True):
            image['uri'] = relative(ASSETS / 'curdworks/materials' / filename, target.parent)
    for node in values['nodes']:
        node['extras']['visualVariant'] = variant
    write(target, values)
    return {'id': variant, 'visual': reference(target)}


def vault():
    """A one-metre run of a newly measured six-metre barrel vault."""
    pieces = []
    for j in range(16):
        start, end = j * pi / 16, (j + 1) * pi / 16
        pieces.append(arch_stone(f'vault.mortar.{j}', 0, 1, start, end,
                                 3.07, 2.97, 1.75, .18, MORTAR, 3))
        for k, (a, b) in enumerate(((.018, .485), (.504, .982))):
            offset = (.005 if (j + k) % 3 == 0 else -.003)
            pieces.append(arch_stone(f'vault.stone.{j}.{k}', a, b, start + .003, end - .003,
                                     3.012 + offset, 2.97, 1.68 + offset, .052, STONE, 3))
        pieces.append(arch_stone(f'vault.rib.{j}', .06, .211, start + .0015, end - .0015,
                                 2.971, 2.955, 1.6, .083, STONE, 3))
    for part in pieces:
        part['queryPartId'] = 'ceiling'
    return pieces


def rising_block(name, a, b, floor, top_a, top_b, near, far, material):
    points = [(a,near,floor),(b,near,floor),(b,near,top_b),(a,near,top_a),
              (a,far,floor),(b,far,floor),(b,far,top_b),(a,far,top_a)]
    faces = [[points[v] for v in face] for face in ([0,1,2,3], [5,4,7,6], [4,0,3,7],
                                                       [1,5,6,2], [0,4,5,1], [3,2,6,7])]
    block = face_mesh(name, faces, material)
    block['queryPartId'] = 'cap.gable'
    return block


def cap(front):
    """Close the rear and leave a high, single front doorway within the roof line."""
    parts = []
    sides = [(-3.08, -1.02), (1.02, 3.08)] if front else [(-3.08, 3.08)]
    for side, (lo, hi) in enumerate(sides):
        parts.append(box(f'cap.mortar.{side}', (lo, -.084, 0), (hi, .069, 3), MORTAR))
        for j in range(7):
            h = j * 3 / 7
            width = hi - lo
            divisions = 3 if front else 8
            edges = [lo, *(lo + width * (i + (.27 if j % 2 else 0)) / divisions
                              for i in range(1, divisions)), hi]
            for i, (a, b) in enumerate(zip(edges, edges[1:])):
                face = box(f'cap.block.{side}.{j}.{i}', (a + .013, -.097, h + .013),
                           (b - .013, .098 + .012 * sin(i * 13 + j * 31), h + 3 / 7 - .011), STONE)
                face['queryPartId'] = f'cap.mortar.{side}'
                parts.append(face)
    if front:
        parts.append(box('door.lintel', (-1.035, -.09, 2.73), (1.035, .10, 3.015), STONE))
        for i in range(11):
            arc = arch_stone(f'door.voussoir.{i}', -.136, .119, i*pi/11 + .004, (i+1)*pi/11 - .004,
                             1.025, 2.44, .30, .195, STONE, 3)
            parts.append(arc)
        for side in [-1, 1]:
            for i in range(4):
                x = side * 1.105
                parts.append(box(f'door.jamb.{int(side > 0)}.{i}', (x-.095, -.137, i*.61),
                                 (x+.095, .117, (i+1)*.61-.009), STONE))
    # Backed, staggered masonry courses follow the true crown.
    def roof(x):
        return 2.985 + 1.79 * sqrt(max(0, 1 - (x / 3.08)**2))
    for i in range(16):
        a = -3.08 + i * 6.16 / 16
        b = a + 6.16 / 16
        parts.append(rising_block(f'cap.gable.backing.{i}', a, b, 2.998,
                                  max(roof(a), 3.01), max(roof(b), 3.01), -.062, .067, MORTAR))
    for j in range(5):
        floor = 3.01 + .342*j
        radius = 3.08 * sqrt(1 - ((floor + .035 - 2.985) / 1.79)**2)
        for i in range(13):
            lo = -.55 * 6 + .55 * (i - (j%2)*.48)
            a, b = max(-radius, lo)+.008, min(radius, lo+.55)-.008
            if b-a < .055:
                continue
            top = floor + .329
            parts.append(rising_block(f'cap.gable.stone.{j}.{i}', a, b, floor,
                                      min(top, roof(a)-.003), min(top, roof(b)-.003), -.088, .094, STONE))
    return parts


def lathe(name, profile, role, count=36, start=0, end=tau, phase=0):
    """An irregular bevel with distinct matte end faces and a continuous UV strip."""
    vertices, uv, indices = [], [], []
    for level, (r, z) in enumerate(profile):
        for j in range(count + 1):
            t = start + (end - start) * j / count
            wobble = 1 + .013*sin(5*t+phase) + .008*cos(9*t+phase*.3)
            vertices.append((cos(t) * r * wobble, sin(t) * r * wobble, z))
            uv.append((j / count * 1.73 + phase * .12, z * 1.7 + level * .042))
    for k in range(len(profile) - 1):
        for j in range(count):
            a = k*(count+1) + j
            b = a + count + 1
            indices.extend(((a, a+1, b+1), (a, b+1, b)))
    pieces = [mesh(name+'.skin', vertices, indices, role, uv)]
    for level, upward in [(0, False), (len(profile)-1, True)]:
        ring = vertices[level*(count+1):(level+1)*(count+1)]
        floor = [(0, 0, profile[level][1]), *ring]
        triangles = [(0, j+1, j+2) if upward else (0, j+2, j+1) for j in range(count)]
        uv = [(.5 + x*.96, .5 + y*.96) for x, y, _ in floor]
        pieces.append(mesh(name+('.top' if upward else '.bottom'), floor, triangles, role, uv))
    return pieces


def wheel(role, radius, height, phase, cut=False):
    shape = [(radius*.89, 0), (radius*.984, .037), (radius, height-.048),
             (radius*.96, height-.014), (radius*.885, height)]
    start, end = (.30, 5.56) if cut else (0, tau)
    pieces = lathe('wheel', shape, role, start=start, end=end, phase=phase)
    if cut:
        for i, t in enumerate((start, end)):
            edge = [(cos(t)*r*(1+.013*sin(5*t+phase)+.008*cos(9*t+phase*.3)),
                     sin(t)*r*(1+.013*sin(5*t+phase)+.008*cos(9*t+phase*.3)), z) for r, z in shape]
            face = [(0, 0, 0), *edge, (0, 0, height)]
            if i == 1:
                face.reverse()
            pieces.append(face_mesh(f'wheel.cut.{i}', [face], PASTE, 1.58))
    for piece in pieces:
        piece['queryPartId'] = 'wheel'
    return pieces


def bench():
    limbs = [transform(rounded_box('bench.top', (1.73, .84, .11), .021, WOOD), (0, 0, .82))]
    for i, (x, y) in enumerate(((-.72,-.33), (-.72,.33), (.72,-.33), (.72,.33))):
        limbs.append(transform(rounded_box(f'bench.leg.{i}', (.13, .13, .83), .012, WOOD), (x, y, 0)))
    limbs.append(box('bench.stretcher', (-.77, -.08, .31), (.77, .08, .42), WOOD))
    limbs.append(transform(rounded_box('bench.cut-board', (.70, .66, .043), .013, WOOD), (-.28, -.035, .93)))
    return limbs


def barrel():
    shape = [(.285, 0), (.31, .045), (.347, .24), (.352, .46), (.339, .67), (.307, .80), (.293, .815)]
    parts = lathe('barrel', shape, WOOD, 28, phase=.44)
    for j, (z, rad) in enumerate(((.105,.331), (.356,.361), (.669,.348), (.769,.323))):
        parts.extend(lathe(f'barrel.hoop.{j}', [(rad, z), (rad, z+.034)], IRON, 28, phase=.44)[:1])
    for part in parts:
        part['queryPartId'] = 'barrel'
    return parts


def wash():
    parts = [box('wash.base', (-.85,-.47,0), (.85,.47,.58), SLATE),
             box('wash.front', (-.9,-.52,.57), (.9,-.34,.86), STONE),
             box('wash.back', (-.9,.33,.57), (.9,.51,.86), STONE),
             box('wash.left', (-.9,-.34,.57), (-.73,.33,.86), STONE),
             box('wash.right', (.73,-.34,.57), (.9,.33,.86), STONE),
             box('wash.brine', (-.727,-.337,.749), (.727,.327,.753), WATER)]
    parts.append(tube('wash.spout', [(-.41,.47,.89),(-.41,.41,1.05),(-.41,.24,1.05),(-.41,.17,.99)], .031, IRON))
    return parts


def lamp():
    parts = [box('lamp.mount', (-.13,-.04,-.11), (.13,.04,.10), IRON),
             box('lamp.arm', (-.028,-.22,-.026), (.028,.04,.025), IRON),
             box('lamp.bottom', (-.095,-.32,-.195), (.095,-.12,-.155), IRON),
             box('lamp.top', (-.103,-.326,.088), (.103,-.114,.112), IRON)]
    parts.append(box('lamp.ember', (-.069,-.294,-.148), (.069,-.146,.081), RIND))
    # The ground is still the instance floor. Use part-local height, not an upper-floor transform.
    parts = [transform(piece, (0, 0, 2.47)) for piece in parts]
    for x in (-.095,.085):
        for y in (-.32,-.12):
            parts.append(box(f'lamp.rail.{x}.{y}', (x,y,2.281), (x+.012,y+.012,2.568), IRON))
    return parts


def make_parts():
    inherited = read(KIT / 'kit-v2.manifest.json')['components']
    parts = []
    for key in ['floor', 'wall', 'wall-upper', 'shelf', 'shelf-tall']:
        part = deepcopy(next(item for item in inherited if item['id'] == f'lime-kit:{key}'))
        finishes = []
        if key == 'floor':
            for original in part['visualVariants']:
                finishes.append(recolor(original, 'cellar-'+original['id'], (1,1,1), .37))
        else:
            tint = (.65,.56,.49) if key.startswith('wall') else (.56,.43,.33)
            finishes.append(recolor(part['visualVariants'][0], 'cellar-'+key, tint, .67 if key.startswith('wall') else .64))
        part.update(visual=finishes[0]['visual'], visualVariants=finishes)
        parts.append(part)
    return parts + [
        component('vault-6m', 'One metre bay of the six metre cellar vault', vault()),
        component('entrance', 'Cellar end wall and return arch', cap(True)),
        component('back-wall', 'Closed masonry cellar end', cap(False)),
        component('gold-wheel', 'Warm aged cheese wheel', wheel(RIND, .325, .265, .9), mount=True),
        component('wax-wheel', 'Copper red waxed cheese wheel', wheel(WAX, .342, .233, 2.1), mount=True),
        component('blue-wheel', 'Mottled cellar cheese wheel', wheel(BLUE, .31, .26, 4.2), mount=True),
        component('cut-wheel', 'Cut and rested gold wheel', wheel(RIND, .29, .226, 2.8, True), mount=True),
        component('bench', 'Oak pressing and cutting bench', bench()),
        component('barrel', 'Hooped curing barrel', barrel()),
        component('wash-trough', 'Stone wash trough with a still brine surface', wash()),
        component('caged-light', 'Bracket and warm lantern glass', lamp()),
    ]


def layout(parts):
    source = read(ROOT / 'art-source/room-archetypes/standing-shortlist-v1/source-contexts.json')
    original = next(row for row in source['contexts'] if row['passage']['contentId'] == 'TheCurdworks')
    (return_exit,) = original['allIndexedExits']
    assert return_exit['toContentId'] == 'TheLarder'
    source_path = SOURCE / 'curdworks-source.json'
    write(source_path, {
        'contentId': 'TheCurdworks', 'levelId': 'L1', 'source': original['passage']['source'],
        'sourceExitId': return_exit['exitId'], 'targetContentId': return_exit['toContentId'],
        'effectReferences': [row['effectId'] for row in original['allIndexedEffects']],
        'sourceLedger': 'art-source/room-archetypes/standing-shortlist-v1/source-contexts.json',
        'design': 'New warm vaulted cheese workroom with filled racks, a cutting station, a brine trough and casks.',
    })
    by_id = {part['id']: part for part in parts}
    instances, selections, contacts = [], {}, []

    def place(id, definition, x, y, q=0, *, variant=None, mount=None):
        part = by_id[definition]
        instances.append({'id': id, 'definition': {'id': definition, 'version': part['contentVersion']},
                          'transform': {'x': x, 'y': y, 'h': 0, 'quarterTurns': q},
                          'parameters': {} if mount is None else {'mountH': mount},
                          'initial': [], 'mode': 'functional', 'children': []})
        selections[id] = variant or part['visualVariants'][0]['id']
        return id

    for j in range(12):
        for i in range(6):
            place(f'tile-{i}-{j}', 'lime-kit:floor', 4+i, 4+j, variant=f'cellar-floor-{i%4}-{j%4}')
        for x, side in [(4, 'west'), (10, 'east')]:
            place(f'wall-{side}-{j}', 'lime-kit:wall', x, 4+j, 1)
            place(f'upper-{side}-{j}', 'lime-kit:wall-upper', x, 4+j, 1)
        place(f'roof-{j}', 'curdworks-kit:vault-6m', 7, 4+j)
    place('entry-arch', 'curdworks-kit:entrance', 7, 4)
    place('rear-stonework', 'curdworks-kit:back-wall', 7, 16)

    # Stagger the racks to leave two actual work bays and a continuous centre aisle.
    shelves = [
        ('steep', 5.12, 1, 4.99, False), ('steep', 7.23, 1, 5.25, True),
        ('steep', 9.45, 1, 5.25, True), ('steep', 12.13, 1, 5.25, True),
        ('deep', 15.47, 3, 8.75, True), ('deep', 13.17, 3, 8.75, True),
        ('deep', 10.87, 3, 8.75, True), ('deep', 8.13, 3, 9.01, False),
    ]
    flavours = ['gold-wheel', 'wax-wheel', 'gold-wheel', 'blue-wheel', 'wax-wheel', 'gold-wheel']
    heights = [0.20000000298023224, 1.2000000476837158, 2.200000047683716]
    for i, (side, y, q, x, tall) in enumerate(shelves):
        rack = 'shelf-tall' if tall else 'shelf'
        shelf = place(f'rack-{side}-{i}', 'lime-kit:'+rack, x, y, q)
        # Taller shelves are set inward, where their stocked upper boards clear the curved ceiling.
        for j, top in enumerate(heights + ([3.0] if tall else [])):
            start = .57 + (.05 if (i+j)%3==0 else 0)
            end = 1.42 - (.07 if (i+j)%3==1 else 0)
            for k, distance in enumerate([start, end]):
                if (j == 3 and k == i % 2) or (i, j, k) in {(1,0,0), (2,1,1), (4,0,0), (7,0,1)}:
                    continue
                tag = flavours[(i*3 + j*2 + k + (j%2)) % len(flavours)]
                along = distance if q == 1 else -distance
                lateral = -.416 if q == 1 else .416
                load = place(f'wheel-{i}-{j}-{k}', 'curdworks-kit:'+tag, x+lateral, y+along,
                             (i+j*2+k)%4, mount=top)
                contacts.append({'instanceId': load, 'supportInstanceId': shelf,
                                 'boardNode': f'{rack}.board.{j}', 'planeDecodedM': top})
    table = place('cutting-bench', 'curdworks-kit:bench', 5.91, 7.73, 1)
    table_top = float(np.float32(.93))
    cutting_board = float(np.float32(.973))
    # Use the measured native pose of each support face, including float32 export rounding.
    for name, style, x, y, z, surface, q in [
        ('work-cut', 'cut-wheel', 5.941, 7.449, cutting_board, 'bench.cut-board', 0),
        ('work-wheel', 'gold-wheel', 5.89, 8.144, table_top, 'bench.top', 1),
    ]:
        place(name, 'curdworks-kit:'+style, x, y, q, mount=z)
        contacts.append({'instanceId': name, 'supportInstanceId': table,
                         'boardNode': surface, 'planeDecodedM': z})
    place('wash-station', 'curdworks-kit:wash-trough', 8.57, 5.20, 3)
    for i, (x, y, q) in enumerate([(5.84,5.27,1), (8.42,8.82,2), (5.62,12.16,3), (8.12,14.15,1)]):
        place(f'cask-{i}', 'curdworks-kit:barrel', x, y, q)
    for i, (x, y, q) in enumerate([(4.18,7.98,1), (9.82,5.17,3), (9.82,10.28,3), (4.18,13.54,1)]):
        place(f'light-{i}', 'curdworks-kit:caged-light', x, y, q)

    world = deepcopy(read(KIT / 'lime-vault-v2.parts.json')['world'])
    world.update(id=NAME, name='Curdworks')
    route = [[7, 4.78, 0], [7, 15.20, 0]]
    recipe = {
        'id': NAME, 'sourceContentId': 'TheCurdworks', 'world': world, 'instances': instances,
        'connections': [], 'visualSelections': selections, 'contacts': contacts,
        'bodyProfile': {'radiusM': .25, 'heightM': 1.75}, 'laneProfile': {'widthM': 1, 'heightM': 2.4},
        'localFootprint': {'origin': [4, 4, 0], 'widthM': 6, 'lengthM': 12}, 'standingFloorId': 'floor-0',
        'ordinaryAndLaneRoute': route,
        'pads': [{'id': 'larder-return-inward', 'point': route[0]}, {'id': 'rear-work-pad', 'point': route[-1]}],
        'sourceAssociations': [{'sourceExitId': return_exit['exitId'], 'targetContentId': 'TheLarder',
                                'plane': {'y': 4}, 'inwardPad': 'larder-return-inward', 'exteriorSupport': None}],
        'sourceEffectsImplemented': False, 'exteriorSupport': None,
    }
    doc = {'kind': 'nautilus-functional-parts', 'version': 1, 'profileId': 'native-quarter-turn-parts-v1',
           'revision': 0, 'world': world, 'instances': instances, 'connections': []}
    return recipe, doc, source_path


def build():
    make_textures()
    parts = make_parts()
    recipe, document, source_path = layout(parts)
    arrangement = make_arrangement(NAME, recipe, document, parts)
    return make_manifest(NAME, parts, [arrangement], source_path)


if __name__ == '__main__':
    kit = build()
    print(f"Built Curdworks with {kit['arrangements'][0]['instances']} placements and {len(kit['components'])} parts.")
