"""Check the exported room meshes against the finite support and clearance they advertise."""
from collections import defaultdict

import numpy as np

from toolbox import ASSETS, KIT, ROOT, read, reference, write
from check_bay import clear, top_triangles
from geom import bounds
from support_exact import full_support
from visual import decoded

LIME = 'lime-vault-finished-v1'
STORAGE = 'neutral-storage-finished-v1'
CURDWORKS = 'curdworks-finished-v1'


def stock_contacts(meshes, recipe):
    parts = defaultdict(list)
    for mesh in meshes:
        instance, _ = mesh['id'].split('/', 1)
        parts[instance].append(mesh)
    checked = 0
    for contact in recipe['contacts']:
        load = parts[contact['instanceId']]
        closed_sack = any(m['id'].endswith('/weighted-closed.body') for m in load)
        if recipe['id'] in (LIME, STORAGE) and not closed_sack:
            continue
        support_id = contact['supportInstanceId'] + '/' + contact['boardNode']
        support = next(m for m in parts[contact['supportInstanceId']] if m['id'] == support_id)
        plane = float(support['vertices'][:, 2].max())
        assert plane == contact['planeDecodedM'], contact
        points = np.concatenate([m['vertices'] for m in load])
        assert points[:, 2].min() == plane, contact
        # The bag repair leaves every point in its previously verified full
        # footprint. For the new wheels measure the physical bottom face.
        base = points if closed_sack else points[points[:, 2] == plane]
        extent = [*base.min(0)[:2], *base.max(0)[:2]]
        assert full_support(extent, top_triangles(support, plane)), contact
        checked += 1
    return checked


def compared_closed_sacks(row, meshes, old_entry, expected):
    former = defaultdict(list)
    current = defaultdict(list)
    for mesh in decoded(KIT / 'visual-v2' / f'{old_entry}.gltf'):
        former[mesh['id']].append(mesh)
    for mesh in meshes:
        current[mesh['id']].append(mesh)
    assert set(former) == set(current)
    patched = 0
    for name, old in former.items():
        new = current[name]
        for a, b in zip(old, new[:len(old)]):
            for field in ['vertices', 'normals', 'uv', 'triangles']:
                assert np.array_equal(a[field], b[field]), (row['id'], name, field)
        if len(new) != len(old):
            assert name.endswith('/weighted-closed.body') and len(new) == len(old) + 1
            patch = new[-1]
            assert len(patch['triangles']) == 120
            assert np.all(patch['vertices'].min(0) >= old[0]['vertices'].min(0))
            assert np.all(patch['vertices'].max(0) <= old[0]['vertices'].max(0))
            patched += 1
    assert patched == expected
    return {'closedSackPlacements': patched, 'addedTriangles': patched * 120,
            'originalMeshPrimitivesExact': True, 'closedBagMovementM': 0}


def geometry(row):
    recipe = read(ROOT / row['recipe']['path'])
    meshes = decoded(ROOT / row['scene']['path'])
    support, solids = [], []
    floor_tiles = 0
    triangles = 0
    for mesh in meshes:
        a, b, c = mesh['vertices'][mesh['triangles']].transpose((1, 0, 2))
        assert np.all(np.linalg.norm(np.cross(b-a, c-a), axis=1) > 0), mesh['id']
        triangles += len(mesh['triangles'])
        if mesh['extras']['queryPartId'] == 'deck':
            support.extend(top_triangles(mesh, 0))
            floor_tiles += 1
        else:
            solids.append(bounds(mesh['vertices']))
    route = recipe['ordinaryAndLaneRoute']
    layout = recipe['localFootprint']
    assert floor_tiles == layout['widthM'] * layout['lengthM']
    swept = 0
    for radius, h in ((.25, 1.75), (.5, 2.4)):
        for direction in (route, list(reversed(route))):
            assert clear(direction, solids, support, radius, h), (row['id'], radius, h)
            swept += 1
        for pad in recipe['pads']:
            assert clear([pad['point'], pad['point']], solids, support, radius, h), pad
    centre = route[0][0]
    origin_y = layout['origin'][1]
    assert not clear([route[0], [centre, origin_y - .1, 0]], solids, support, .25, 1.75)
    x, y, _ = route[0]
    thin = {'min': {'x': x-.01, 'y': y+.61, 'h': 0}, 'max': {'x': x+.01, 'y': y+.610000001, 'h': 1}}
    assert not clear(route, solids + [thin], support, .25, 1.75)
    if recipe.get('ordinaryRestRoute'):
        assert clear(recipe['ordinaryRestRoute'], solids, support, .25, 1.75)
    checked = {'room': row['id'], 'standingTiles': floor_tiles, 'nativeInstances': row['instances'],
               'meshPrimitives': len(meshes), 'drawnTrianglesBeforeCulling': triangles,
               'directedAisleSweeps': swept, 'fullLaneM': [1, 2.4],
               'ordinaryBodyM': {'radius': .25, 'height': 1.75},
               'pads': len(recipe['pads']), 'stockContactChecks': stock_contacts(meshes, recipe),
               'exteriorSupportRefused': True, 'thinObstructionRefused': True}
    if row['id'] in (LIME, STORAGE):
        old_entry = 'lime-vault-v2' if row['id'] == LIME else 'neutral-storage-v2'
        checked.update(compared_closed_sacks(row, meshes, old_entry, 21 if row['id'] == LIME else 5))
    else:
        assert row['id'] == CURDWORKS
        assert len(recipe['sourceAssociations']) == 1
        assert recipe['sourceAssociations'][0]['sourceExitId'] == 'TheCurdworks:exit:0'
    return checked


if __name__ == '__main__':
    results = []
    for manifest_id in (LIME, CURDWORKS):
        path = ASSETS / f'{manifest_id}.manifest.json'
        kit = read(path)
        for ref in kit['visualResources']:
            assert reference(ROOT / ref['path']) == ref
        results.extend(geometry(a) for a in kit['arrangements'])
    write(ROOT / 'tmp/finished-room-tools/geometry-report.json', {'rooms': results})
    for result in results:
        print(result)
