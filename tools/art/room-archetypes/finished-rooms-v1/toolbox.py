"""Compose real glTF finishes from the same metre transforms as the Toolbox document."""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
import json
import os
import sys

ROOT = Path(__file__).resolve().parents[4]
NAME = 'finished-rooms-v1'
ASSETS = ROOT / 'assets/room-archetypes' / NAME
SOURCE = ROOT / 'art-source/room-archetypes' / NAME
DOCS = ROOT / 'docs/art/room-archetypes' / NAME
KIT = ROOT / 'assets/room-archetypes/lime-vault-native-kit-v1'
KIT_SOURCE = ROOT / 'art-source/room-archetypes/lime-vault-native-kit-v1'
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'lime-vault-native-kit-v1'))


def read(path):
    return json.loads(path.read_bytes())


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + '\n'
    path.write_text(encoded, encoding='utf-8', newline='\n')


def relative(path, parent=ROOT):
    return os.path.relpath(path, parent).replace('\\', '/')


def reference(path):
    path = path.resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError(f'Resource outside the room package: {path}')
    data = path.read_bytes()
    return {'path': relative(path), 'bytes': len(data), 'sha256': sha256(data).hexdigest()}


def resource_path(asset, uri):
    if not uri or ':' in uri or '\\' in uri or uri.startswith('/'):
        raise ValueError(f'Expected a relative glTF resource: {uri}')
    path = (asset.parent / uri).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError(f'Missing or out-of-package resource: {path}')
    return path


def rebase(asset, output):
    document = read(asset)
    for kind in ('buffers', 'images'):
        for item in document.get(kind, []):
            item['uri'] = relative(resource_path(asset, item['uri']), output.parent)
    return document


def resources(entries):
    paths = set(entries)
    for entry in entries:
        gltf = read(entry)
        paths.update(resource_path(entry, item['uri'])
                     for kind in ('buffers', 'images') for item in gltf.get(kind, []))
    return [reference(path) for path in sorted(paths)]


def compose(output, recipe, components):
    """Share each referenced mesh/material/buffer while keeping editable instance IDs."""
    from visual import placement

    result = {'asset': {'version': '2.0', 'generator': 'Revival Toolbox room composition'},
              'scene': 0, 'scenes': [{'nodes': []}]}
    for key in ('nodes', 'meshes', 'accessors', 'bufferViews', 'buffers',
                'materials', 'textures', 'images', 'samplers'):
        result[key] = []
    components = {item['id']: item for item in components}
    cached = {}
    buffer_ids = {}

    def pack(asset):
        if asset in cached:
            return cached[asset]
        doc = rebase(asset, output)
        offsets = {key: len(value) for key, value in result.items() if isinstance(value, list)}
        buffer_map = []
        for item in doc['buffers']:
            uri = item['uri']
            if uri not in buffer_ids:
                buffer_ids[uri] = len(result['buffers'])
                result['buffers'].append(item)
            assert result['buffers'][buffer_ids[uri]] == item
            buffer_map.append(buffer_ids[uri])
        result['bufferViews'].extend(dict(view, buffer=buffer_map[view['buffer']])
                                     for view in doc['bufferViews'])
        result['accessors'].extend(dict(accessor, bufferView=accessor['bufferView'] + offsets['bufferViews'])
                                   for accessor in doc['accessors'])
        result['images'].extend(doc.get('images', []))
        result['samplers'].extend(doc.get('samplers', []))
        for texture in doc.get('textures', []):
            texture['source'] += offsets['images']
            if 'sampler' in texture:
                texture['sampler'] += offsets['samplers']
            result['textures'].append(texture)
        for material in doc['materials']:
            pbr = material.get('pbrMetallicRoughness', {})
            for item in (pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'),
                         material.get('normalTexture'), material.get('occlusionTexture'),
                         material.get('emissiveTexture')):
                if item is not None:
                    item['index'] += offsets['textures']
            result['materials'].append(material)
        for mesh in doc['meshes']:
            for primitive in mesh['primitives']:
                primitive['attributes'] = {name: index + offsets['accessors']
                                           for name, index in primitive['attributes'].items()}
                primitive['indices'] += offsets['accessors']
                primitive['material'] += offsets['materials']
            result['meshes'].append(mesh)
        assert doc['scenes'][doc['scene']]['nodes'] == list(range(len(doc['nodes'])))
        assert all('children' not in node and 'mesh' in node for node in doc['nodes'])
        cached[asset] = (doc['nodes'], offsets['meshes'])
        return cached[asset]

    for instance in recipe['instances']:
        component = components[instance['definition']['id']]
        assert component['contentVersion'] == instance['definition']['version']
        variant = recipe['visualSelections'][instance['id']]
        asset = ROOT / next(item['visual']['path'] for item in component['visualVariants']
                            if item['id'] == variant)
        nodes, mesh_offset = pack(asset)
        children = []
        for node in nodes:
            children.append(len(result['nodes']))
            result['nodes'].append(dict(node, name=f"{instance['id']}/{node['name']}",
                                        mesh=node['mesh'] + mesh_offset))
        result['scenes'][0]['nodes'].append(len(result['nodes']))
        result['nodes'].append({
            'name': instance['id'], 'children': children,
            'matrix': placement(instance['transform'], instance['parameters'].get('mountH', 0)),
            'extras': {'definition': instance['definition'], 'parameters': instance['parameters'],
                       'visualVariant': variant},
        })
    write(output, result)
    return reference(output)


def make_arrangement(name, recipe, document, components):
    recipe_path = SOURCE / f'{name}.recipe.json'
    parts_path = ASSETS / f'{name}.parts.json'
    scene_path = ASSETS / f'{name}.gltf'
    assert document['kind'] == 'nautilus-functional-parts'
    assert document['profileId'] == 'native-quarter-turn-parts-v1'
    assert document['world'] == recipe['world']
    assert document['instances'] == recipe['instances']
    assert len(document['instances']) <= 256
    write(recipe_path, recipe)
    write(parts_path, document)
    scene = compose(scene_path, recipe, components)
    return {'id': name, 'sourceContentId': recipe['sourceContentId'],
            'instances': len(document['instances']), 'recipe': reference(recipe_path),
            'document': reference(parts_path), 'scene': scene}


def make_manifest(name, components, arrangements, source_data):
    inherited = read(KIT / 'kit-v2.manifest.json')
    selected = {key: deepcopy(inherited[key]) for key in (
        'coreCommit', 'coreArchiveSha256', 'gridProfile', 'metresPerUnit',
        'bodyProfile', 'laneProfile', 'coordinateConversion', 'standardFloorSpacingM')}
    selected.update(schemaVersion=1, id=name, components=components,
                    arrangements=arrangements, sourceData=reference(source_data))
    visuals = sorted({ROOT / v['visual']['path'] for c in components for v in c['visualVariants']}
                     | {ROOT / row['scene']['path'] for row in arrangements})
    selected['visualResources'] = resources(visuals)
    write(ASSETS / f'{name}.manifest.json', selected)
    return selected
