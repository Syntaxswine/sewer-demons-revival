"""Bind the checked motion, character and review media to the room gallery."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'finished-rooms-v1'))
from toolbox import DOCS, ROOT, read, reference, write


def deliver():
    work = ROOT / 'tmp/curdworks-walk-v1'
    report = read(work / 'clip-report.json')
    checked_media = read(work / 'media-verification.json')
    assert checked_media['decodedVideoFrames'] == report['characterPoseCheck']['frames']
    assert checked_media['resolution'] == report['resolution']
    for field in ('trace', 'roomVisual'):
        assert reference(ROOT / report[field]['path']) == report[field]
    by_name = {Path(item['path']).name: item for item in report['outputs']}
    output = ROOT / 'assets/room-archetypes/curdworks-walk-v1'
    gallery = DOCS / 'walk'
    paths = {
        'character': output / 'robed-traveller.glb',
        'walk': gallery / 'curdworks-walk.mp4',
        'poster': gallery / 'curdworks-walk.png',
        'reverseView': gallery / 'curdworks-walk-rear.png',
    }
    exported = {}
    for role, path in paths.items():
        ref = by_name[path.name]
        source = ROOT / ref['path']
        assert source.parent == work and reference(source) == ref
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            assert path.read_bytes() == source.read_bytes(), path
        else:
            with path.open('xb') as stream:
                stream.write(source.read_bytes())
        exported[role] = reference(path)
    write(output / 'manifest.json', {
        'schemaVersion': 1, 'id': 'curdworks-robed-walk-v1', 'trace': report['trace'],
        'roomVisual': report['roomVisual'], 'renderer': report['renderer'], 'fps': report['fps'],
        'cameraCutFrame': report['cameraCutFrame'], 'roomTriangles': report['roomTriangles'],
        'characterPoseCheck': report['characterPoseCheck'], 'mediaVerification': checked_media,
        'galleryResources': exported,
    })


if __name__ == '__main__':
    deliver()
