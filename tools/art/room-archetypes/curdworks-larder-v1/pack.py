"""Export the editable two-room Toolbox data and its relative visual resources."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from build import ASSETS, GUIDE, ROOT, read, reference, relative


def pack(output):
    manifest_path = ASSETS / 'joined.manifest.json'
    manifest = read(manifest_path)
    entry, = manifest['arrangements']
    refs = [reference(manifest_path), manifest['sourceData'], manifest['doorDefinition'],
            entry['recipe'], entry['document'], entry['scene'], *manifest['visualResources'],
            *(c['definition'] for c in manifest['components'])]
    files = {}
    for ref in refs:
        path = ROOT / ref['path']
        if reference(path) != ref:
            raise ValueError(f'Changed Toolbox resource: {ref["path"]}')
        files[ref['path']] = path.read_bytes()
    for path in [ROOT / GUIDE, ROOT / 'apps/curdworks-playtest/README.md', ROOT / 'source/NOTICE.md',
                 Path(__file__).with_name('prove.mjs')]:
        files[relative(path)] = path.read_bytes().replace(b'\r\n', b'\n')
    files['inventory.json'] = (json.dumps([
        {'path': path, 'bytes': len(data), 'sha256': sha256(data).hexdigest()}
        for path, data in sorted(files.items())], indent=2) + '\n').encode('utf-8')
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, 'x') as archive:
        for path, data in sorted(files.items()):
            member = ZipInfo(path, date_time=(1980, 1, 1, 0, 0, 0))
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            archive.writestr(member, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as archive:
        if archive.testzip() or archive.namelist() != sorted(files) or any(archive.read(p) != b for p,b in files.items()):
            raise ValueError('The Toolbox ZIP did not reproduce the selected resources.')
    print(f'{len(files)} files, {output.stat().st_size} bytes, SHA-256 {sha256(output.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    pack(parser.parse_args().output)
