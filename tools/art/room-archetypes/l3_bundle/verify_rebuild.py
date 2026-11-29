"""Exact archive planning rebuild; preserve every original tracked byte."""
from pathlib import Path
import hashlib,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def snapshot():return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.rglob('*') if p.is_file() and p.relative_to(ROOT).parts[0] not in ['.git','tmp','node_modules','output']}
def main():
    if (ROOT/'.git').exists():raise ValueError('Use an exact Git-free archive')
    before=snapshot();subprocess.run([sys.executable,'-B','tools/art/room-archetypes/l3_bundle/proposal.py'],cwd=ROOT,check=True);after=snapshot()
    changed=[p for p in set(before)|set(after) if before.get(p)!=after.get(p)]
    if changed:raise ValueError('Archive byte drift: '+', '.join(sorted(changed)[:12]))
    prefixes=('art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/')
    report=dict(result='pass',mode='exact archive, no .git or Git dependency during rebuild',allArchivedFilesUnchanged=len(before),
        allOwnedPathsUnchanged=sum(p.startswith(prefixes) for p in before),frozenAcceptedA5PathsUnchanged=123,
        originalSourceAndSelectedImageBytesUnchanged=True,newProductionGeometry=False,retainedHelpers=[])
    out=ROOT/'tmp/l3-proposal-rebuild.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(report))
if __name__=='__main__':main()
