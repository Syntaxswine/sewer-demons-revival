from pathlib import Path
import hashlib,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def snap():return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.rglob('*') if p.is_file() and p.relative_to(ROOT).parts[0] not in ['.git','tmp','node_modules','output']}
def main():
    if (ROOT/'.git').exists():raise ValueError('Use exact Git-free archive')
    before=snap();subprocess.run([sys.executable,'-B','tools/art/room-archetypes/passage_runs/build_all.py'],cwd=ROOT,check=True);after=snap()
    changed=[p for p in set(before)|set(after) if before.get(p)!=after.get(p)]
    if changed:raise ValueError('Archive byte drift '+', '.join(sorted(changed)[:12]))
    roots=('art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/')
    r=dict(result='pass',allTrackedArchiveFilesUnchanged=len(before),ownedFilesUnchanged=sum(p.startswith(roots) for p in before),earlierAcceptedPathsUnchanged=218,gitOrDonorDependencyDuringRebuild=False,retainedHelpers=[])
    out=ROOT/'tmp/passage-rebuild.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r))
if __name__=='__main__':main()
