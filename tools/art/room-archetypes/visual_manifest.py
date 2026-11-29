"""Bind actual visual bytes separately from the strict query-geometry schema."""
import json
from build_shell import ROOT,SRC,OUT,dump,sha
from build_catalogue import ART_COMMIT


def build():
    selected=next(e for e in json.loads((ROOT/'source/room-art-selection.json').read_text(encoding='utf-8'))['selected'] if e['contentId']=='TheLimeVault')
    gltf=json.loads((OUT/'production.gltf').read_text(encoding='utf-8'))
    refs=[]
    def ref(path,role):
        refs.append(dict(path=path.relative_to(ROOT).as_posix(),sha256=sha(path),role=role))
    ref(OUT/'production.gltf','visual-scene-entry')
    for entry in gltf['buffers']:ref(OUT/entry['uri'],'reachable-gltf-buffer')
    for entry in gltf['images']:ref(OUT/entry['uri'],'reachable-gltf-image')
    for path,role in [
        (OUT/'production-mesh.json','production-native-vertices-triangles-uv-normals'),
        (OUT/'production.obj','production-editable-native-obj'),
        (SRC/'source-mesh.json','dense-native-vertices-triangles-uv-normals'),
        (SRC/'source.obj','dense-editable-native-obj'),
        (SRC/'lime-vault.json','editable-construction-parameters'),
        (SRC/'materials/paint-source.json','original-paint-recipe'),
        (SRC/'schema-and-material-binding.json','schema-frame-and-material-role-binding'),
        (OUT/'authoring.json','mesh-support-blocker-port-and-source-mapping'),
        (ROOT/'tools/art/room-archetypes/build_shell.py','editable-construction-and-paint-builder'),
    ]:ref(path,role)
    for role in ['old-stone','dry-floor','rib-stone']:ref(SRC/'materials'/f'{role}.svg','editable-painterly-skin-source')
    manifest=dict(schemaVersion=1,profile='artist-query-visual-handoff-v1',
        archetypeId='dry-masonry-vaulted-bay',revision=1,
        queryGeometry={'path':(OUT/'geometry.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/'geometry.json'),
                       'meaning':'Exact room-aabb-flat-v1 query sidecar bytes, not a glTF or mesh hash'},
        selectedArt={'artSelectionCommit':ART_COMMIT,'contentId':'TheLimeVault','levelId':'L3',
                     'image':selected['image'],'record':selected['record'],'originalSource':selected['source']},
        visualEntry=(OUT/'production.gltf').relative_to(ROOT).as_posix(),
        sourceElements='Every geometry.sourceElements sourceId equals the corresponding production glTF node/mesh name. Bounds/proxy/UV/triangle correspondence is checked separately.',
        files=refs,
        frame='native x,y,h metres; glTF(x,h,-y), determinant+1 exactly once',
        dependencies={'python':['numpy==2.3.5','Pillow==13.0.0'],'noBlenderOrServer':True},
        limits=['Query geometry identity and visual identity are deliberately separate at this closed C6 schema boundary.',
                'A later library/renderer claiming exact visual reproduction must bind this full manifest and every reachable buffer/image, not only queryGeometry.sha256.',
                'All production scene/buffer/texture files are listed. No photograph, A3 pixel reuse, unique item/cast or runtime adoption.',
                'Authoring geometry/proxy evidence is not public SDK motion or provider conformance.'])
    dump(OUT/'visual-manifest.json',manifest)
    print(json.dumps({'visualFiles':len(refs),'queryGeometrySha256':manifest['queryGeometry']['sha256']}))


if __name__=='__main__':build()
