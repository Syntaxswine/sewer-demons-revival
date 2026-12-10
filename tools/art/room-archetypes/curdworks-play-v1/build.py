"""Build a local Curdworks playtest from exact room and Nautilus Git objects."""
import argparse
from hashlib import sha1, sha256
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import shutil
from subprocess import check_output
import sys
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'tools/native-workshop'))
from paths import extended

ENGINE = 'f922c7cfd39c74c21bfb445a882fbb28f21d4c4a'
ROBE = '9af3f18c57df05fa9fb565896361049552340b3a'
ROOM = 'c5084a21b30383b1aafed44422bb8e93e6ef3cb3'
REVIVAL_READER = '8d10e4d2a18bfcef570519ace2b8a3cefecd2071'
AFT = 'vendor/aft/781246a668c723d5a4c5463e70534cc04b6a5641/dist'
OUTFIT = 'assets/goat-medieval-outfits/'
ROOM_MANIFEST = 'assets/room-archetypes/curdworks-larder-v1/joined.manifest.json'
IMPORTS = re.compile(r'''(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]''')
VENDOR_IMAGE = re.compile(r'''['"](\.\./\.\./vendor/[^'"]+\.(?:png|webp))['"]''')
CSS_URL = re.compile(r'''url\(['"]?([^'"\s)]+)''')


def digest(data):
    return sha256(data).hexdigest()


def git(repo, *args):
    return check_output(['git', '-C', str(repo), *args])


def git_objects(repo, commit):
    output = git(repo, 'ls-tree', '-rz', commit).decode()
    return {name: metadata.split()[2] for metadata, name in
            (record.split('\t', 1) for record in output.split('\0') if record)}


def safe_path(name):
    path = PurePosixPath(name)
    if path.is_absolute() or '..' in path.parts or '\\' in name or ':' in name:
        raise ValueError(f'Unsafe package resource {name}')


def build(engine, target):
    parent = git(engine, 'rev-parse', f'{ROBE}^').decode().strip()
    if parent != ENGINE:
        raise ValueError('The local robe pilot differs from the selected public Engine base.')
    target = target.resolve()
    if not target.is_relative_to(ROOT) or target.exists() or Path(str(target) + '.audit.json').exists():
        raise ValueError('Select a new output directory inside the Revival checkout.')
    target.parent.mkdir(parents=True, exist_ok=True)
    runtime = git_objects(engine, ENGINE)
    outfit = git_objects(engine, ROBE)
    room = git_objects(ROOT, ROOM)
    revision = git_objects(ROOT, REVIVAL_READER)
    placed = {}

    with TemporaryDirectory(prefix='curdworks-build-', dir=extended(target.parent)) as temporary:
        stage = Path(temporary) / 'site'
        stage.mkdir()

        def add(name, data, owner):
            safe_path(name)
            entry = {'path': name, 'bytes': len(data), 'sha256': digest(data), 'source': owner}
            if name in placed and entry != placed[name]:
                raise ValueError(f'Conflicting source for {name}')
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            placed[name] = entry
            return data

        def materialize(repo, commit, catalog, name, destination=None):
            data = git(repo, 'cat-file', 'blob', f'{commit}:{name}')
            identity = sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()
            if catalog[name] != identity:
                raise ValueError(f'Git identity mismatch for {name}')
            return add(destination or name, data, {'commit': commit, 'path': name, 'blob': identity})

        def closure(repo, seeds, choose):
            pending = list(seeds)
            while pending:
                name = pending.pop()
                if name in placed:
                    continue
                commit, catalog = choose(name)
                data = materialize(repo, commit, catalog, name)
                if name.endswith(('.js', '.mjs', '.css')):
                    source = data.decode('utf-8')
                    refs = IMPORTS.findall(source) + VENDOR_IMAGE.findall(source) + CSS_URL.findall(source)
                    for ref in refs:
                        path = posixpath.normpath(posixpath.join(posixpath.dirname(name), ref))
                        if path in runtime or path in outfit or repo == ROOT and path in revision:
                            pending.append(path)
                        elif ref.startswith('.') and ref.endswith(('.js', '.mjs', '.css', '.json', '.webp', '.png')):
                            raise ValueError(f'Missing selected source {path} referenced by {name}')

        def engine_source(name):
            if name.startswith(('packages/goat-medieval-outfit-art/', OUTFIT)):
                return ROBE, outfit
            return ENGINE, runtime

        closure(engine, [
            'packages/parts-core/index.js', 'packages/interactions/index.js', 'packages/player-setup/index.js',
            'packages/player-ui/index.js', 'packages/player-ui/style.css', 'packages/native-actors/three.js',
            'packages/native-actors/NOTICE.md', 'packages/render-effects/three.js', 'packages/goat-medieval-outfit-art/three.js',
            OUTFIT + 'cloth-robe/paint.png', OUTFIT + 'NOTICE.md', OUTFIT + 'provenance.json',
            AFT + '/tactics/goat-10k-data.json', AFT + '/assets/characters/lowpoly-proof/goat-worker-model-paint-v1.png',
            AFT + '/tactics/vendor/THREE-LICENSE.txt', 'tools/art-review-browser.mjs', 'package.json', 'NOTICE.md',
        ], engine_source)
        closure(ROOT, ['packages/native-workshop/gltf.mjs', 'packages/native-workshop/three.mjs'],
                lambda name: (REVIVAL_READER, revision))
        manifest = json.loads(add(ROOM_MANIFEST, (ROOT / ROOM_MANIFEST).read_bytes(), {'path': ROOM_MANIFEST}))
        if manifest['id'] != 'curdworks-larder-v1':
            raise ValueError('Expected the joined Curdworks and Larder manifest.')
        arrangement, = manifest['arrangements']
        refs = [*manifest['visualResources'], manifest['sourceData'], arrangement['recipe'], arrangement['document'], manifest['doorDefinition'],
                *(component['definition'] for component in manifest['components'])]
        for ref in refs:
            name = ref['path']
            safe_path(name)
            if name in room:
                data = materialize(ROOT, ROOM, room, name)
            else:
                data = add(name, (ROOT / name).read_bytes(), {'path': name})
            if ref['bytes'] != len(data) or ref['sha256'] != digest(data):
                raise ValueError(f'Room manifest mismatch {name}')
        materialize(ROOT, ROOM, room, 'art-source/room-archetypes/finished-rooms-v1/curdworks-views.json')
        for name in ('index.html', 'play.mjs', 'room.mjs', 'interactions.mjs', 'grade-walking.mjs'):
            source = ROOT / 'apps/curdworks-playtest' / name
            add(name, source.read_bytes().replace(b'\r\n', b'\n'), {'path': f'apps/curdworks-playtest/{name}'})

        files = [placed[name] for name in sorted(placed)]
        audit = {'enginePin': ENGINE, 'localRobePilot': ROBE, 'roomPin': ROOM, 'roomManifest': ROOM_MANIFEST,
                 'files': files, 'siteSHA256': digest(json.dumps(files, separators=(',', ':')).encode())}
        shutil.move(stage, extended(target))
        audit_path = extended(str(target) + '.audit.json')
        with audit_path.open('x', encoding='utf-8', newline='\n') as stream:
            json.dump(audit, stream, indent=2)
            stream.write('\n')
    print(f'{len(files)} verified local preview files. {audit["siteSHA256"]}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--engine', type=Path, required=True, help='Read-only Nautilus Git checkout with both selected commits')
    parser.add_argument('--output', type=Path, required=True)
    options = parser.parse_args()
    build(options.engine.resolve(strict=True), options.output)
