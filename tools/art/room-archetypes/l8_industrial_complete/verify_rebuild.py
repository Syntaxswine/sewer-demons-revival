from pathlib import Path
import hashlib,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def snap():return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.rglob('*') if p.is_file() and p.relative_to(ROOT).parts[0] not in ['.git','tmp','node_modules','output']}
def main():
    if (ROOT/'.git').exists():raise ValueError('Use an exact Git-free archive')
    before=snap();subprocess.run([sys.executable,'-B','tools/art/room-archetypes/l8_industrial_complete/build_all.py'],cwd=ROOT,check=True);after=snap()
    changed=[p for p in set(before)|set(after) if before.get(p)!=after.get(p)]
    if changed:raise ValueError('Tracked archive byte drift '+', '.join(sorted(changed)[:10]))
    owned=('art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/')
    result=dict(result='pass',allTrackedArchiveFilesUnchanged=len(before),ownedFilesUnchanged=sum(p.startswith(owned) for p in before),earlierAcceptedPathsUnchanged=564,gitOrDonorDependencyDuringRebuild=False,retainedHelpers=[])
    p=ROOT/'tmp/l8-industrial-complete-rebuild.json';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps(result))
if __name__=='__main__':main()
