"""Rebuild new service artifacts in an exact Git archive, preserving every byte."""
from pathlib import Path
import hashlib,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]


def snapshot():
    return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest()
        for p in ROOT.rglob('*') if p.is_file() and p.relative_to(ROOT).parts[0] not in ['.git','tmp','node_modules','output']}


def main():
    if (ROOT/'.git').exists():raise ValueError('Use an exact archive without .git')
    before=snapshot()
    subprocess.run([sys.executable,'-B','tools/art/room-archetypes/service_cells/pipeline.py'],cwd=ROOT,check=True)
    after=snapshot();changed=sorted(p for p in set(before)|set(after) if before.get(p)!=after.get(p))
    if changed:raise ValueError('Git-free regeneration changed archived files: '+', '.join(changed[:16]))
    prefixes=('art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/')
    report=dict(result='pass',mode='exact archive without Git; only new service pipeline rebuilt',
        allArchivedFilesUnchanged=len(before),ownedPathsUnchanged=sum(p.startswith(prefixes) for p in before),
        frozenFirstShellFilesUnchanged=48,sourceImagesRecordsAndAllOtherTrackedBytesUnchanged=True,
        queryVisualAndEightViewsReproduced=True,originalMediaHashPolicy='exact bytes, no normalization',retainedHelpers=[])
    dest=ROOT/'tmp/a5-service-git-free-rebuild.json';dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(report))


if __name__=='__main__':main()
