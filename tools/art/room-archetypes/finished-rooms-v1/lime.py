"""Promote the reviewed geometry patch into the finished LimeVault and reuse scene."""
from copy import deepcopy
from toolbox import ASSETS, KIT, KIT_SOURCE, ROOT, make_arrangement, make_manifest, read, rebase, reference, relative, write

BAG = 'lime-kit:weighted-closed'
VERSION = '1.1.0'
FINISH = 'weighted-closed-sewn-1'
VARIANTS = ROOT / 'assets/room-archetypes/mesh-seam-fill-v1/candidate-v1'
SOURCE_DOC = ROOT / 'art-source/room-archetypes/mesh-seam-fill-v1/application-v1/candidate-policy.json'


def build():
    old = read(KIT / 'kit-v2.manifest.json')
    components = deepcopy(old['components'])
    component = next(part for part in components if part['id'] == BAG)
    original = read(ROOT / component['definition']['path'])
    assert original['contentVersion'] == '1.0.0'
    definition = deepcopy(original)
    definition.update(contentVersion=VERSION, label='Weighted closed sack with stitched corners')
    definition_path = ASSETS / 'definitions/weighted-closed-sewn.json'
    definition['source']['path'] = relative(definition_path)
    definition['source']['guide'] = 'docs/art/room-archetypes/finished-rooms-v1/README.md'
    write(definition_path, definition)

    target = ASSETS / 'components/weighted-closed-sewn.gltf'
    mesh = rebase(VARIANTS / 'bag-decoded.gltf', target)
    assert mesh['extras']['candidateId'] == 'mesh-seam:bag-decoded@candidate-1'
    assert len(mesh['meshes'][0]['primitives']) == 2
    assert mesh['buffers'][-1]['byteLength'] == 12960
    del mesh['extras']
    for node in mesh['nodes']:
        node['extras']['visualVariant'] = FINISH
    mesh['asset']['generator'] = 'Revival finished kit, reviewed selected seams'
    write(target, mesh)
    old_variant = component['visualVariants'][0]
    sewn = reference(target)
    component.update(contentVersion=VERSION, definition=reference(definition_path),
                     visual=sewn, visualVariants=[dict(old_variant, id=FINISH, visual=sewn)],
                     productionTriangles=component['productionTriangles'] + 120,
                     physicalChange='Selected visual corner strips; the native solid retains its dimensions')

    arrangements = []
    for name, origin, bag_count in [
        ('lime-vault-finished-v1', 'lime-vault-v2', 21),
        ('neutral-storage-finished-v1', 'neutral-storage-v2', 5),
    ]:
        recipe = read(KIT_SOURCE / 'visual-v2' / f'{origin}.recipe.json')
        document = read(KIT / f'{origin}.parts.json')
        recipe.update(id=name, phase='finished-seam-revision-v1')
        document['world']['id'] = name
        recipe['world'] = deepcopy(document['world'])
        count = 0
        for instance in document['instances']:
            if instance['definition']['id'] != BAG:
                continue
            instance['definition']['version'] = VERSION
            recipe['visualSelections'][instance['id']] = FINISH
            count += 1
        assert count == bag_count
        recipe['instances'] = deepcopy(document['instances'])
        arrangements.append(make_arrangement(name, recipe, document, components))
    return make_manifest('lime-vault-finished-v1', components, arrangements, SOURCE_DOC)


if __name__ == '__main__':
    kit = build()
    print(f"Finished {len(kit['arrangements'])} assemblies from {len(kit['components'])} versioned parts.")
