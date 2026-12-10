"""Export the verified room documents, finishes and gallery as a portable ZIP."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path
import posixpath
from urllib.parse import urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from toolbox import ASSETS, DOCS, ROOT, read, reference, relative, resources


class GalleryLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        self.links.extend(value for key, value in attrs if value and key in ('href', 'src', 'poster'))


def pack(output):
    files = {}

    def add(path, *, repository_text=False):
        path = path.resolve()
        if not path.is_relative_to(ROOT):
            raise ValueError(f'Archive member is outside the checkout: {path}')
        data = path.read_bytes()
        if repository_text:
            data = data.replace(b'\r\n', b'\n')
        files[relative(path)] = data
        return {'path': relative(path), 'bytes': len(data), 'sha256': sha256(data).hexdigest()}

    def checked(ref):
        if add(ROOT / ref['path']) != ref:
            raise ValueError(f"Room resource does not match its recorded identity: {ref['path']}")

    scenes = set()
    for name in ('lime-vault-finished-v1', 'curdworks-finished-v1'):
        path = ASSETS / f'{name}.manifest.json'
        manifest = read(path)
        add(path)
        checked(manifest['sourceData'])
        visual_entries = set()
        for component in manifest['components']:
            checked(component['definition'])
            for variant in component['visualVariants']:
                checked(variant['visual'])
                visual_entries.add(ROOT / variant['visual']['path'])
        for entry in manifest['arrangements']:
            for ref in ('recipe', 'document', 'scene'):
                checked(entry[ref])
            scenes.add(entry['scene']['path'])
            visual_entries.add(ROOT / entry['scene']['path'])
        if resources(sorted(visual_entries)) != manifest['visualResources']:
            raise ValueError(f'Incomplete or stale glTF closure: {path}')
        for ref in manifest['visualResources']:
            checked(ref)

    for name in ('lime-vault', 'storage', 'storage-eye', 'curdworks',
                 'curdworks-detail', 'curdworks-cutaway'):
        path = DOCS / 'views' / f'{name}.json'
        view = read(path)
        add(path)
        if view['scene']['path'] not in scenes or view['image'] != reference(path.with_suffix('.png')):
            raise ValueError(f'View does not identify the packaged scene and image: {path}')
        checked(view['scene'])
        checked(view['image'])

    walk = ASSETS.parent / 'curdworks-walk-v1' / 'manifest.json'
    if walk.is_file():
        manifest = read(walk)
        add(walk)
        checked(manifest['trace'])
        checked(manifest['roomVisual'])
        for ref in manifest['galleryResources'].values():
            checked(ref)
        add(DOCS / 'walk/README.md', repository_text=True)
        add(ROOT / 'tools/art/room-archetypes/curdworks-walk-v1/trace.mjs', repository_text=True)

    add(ROOT / 'source/NOTICE.md', repository_text=True)
    add(Path(__file__).with_name('prove-toolbox.mjs'), repository_text=True)
    add(DOCS / 'README.md', repository_text=True)
    gallery = add(DOCS / 'index.html', repository_text=True)['path']
    links = GalleryLinks()
    links.feed(files[gallery].decode('utf-8'))
    for href in links.links:
        target = urlsplit(href)
        member = posixpath.normpath(posixpath.join(posixpath.dirname(gallery), target.path))
        if target.scheme or target.netloc or member not in files:
            raise ValueError(f'Missing packaged gallery link: {href}')

    files['index.html'] = (
        '<!doctype html>\n<html lang="en"><meta charset="utf-8">\n'
        '<title>Finished rooms for the Nautilus Toolbox</title>\n'
        f'<p><a href="{gallery}">Open the finished-room gallery</a></p>\n'
    ).encode('utf-8')
    files['inventory.json'] = (json.dumps([
        {'path': path, 'bytes': len(data), 'sha256': sha256(data).hexdigest()}
        for path, data in sorted(files.items())
    ], indent=2) + '\n').encode('utf-8')

    archive = BytesIO()
    with ZipFile(archive, 'w') as zipped:
        for path, data in sorted(files.items()):
            member = ZipInfo(path, date_time=(1980, 1, 1, 0, 0, 0))
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            zipped.writestr(member, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as zipped:
        if zipped.namelist() != sorted(files) or any(zipped.read(path) != data for path, data in files.items()):
            raise ValueError('ZIP member verification failed')

    encoded = archive.getvalue()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('xb') as target:
        target.write(encoded)
    print(f'{len(files)} files, {len(encoded)} bytes, SHA-256 {sha256(encoded).hexdigest()}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    pack(parser.parse_args().output)
