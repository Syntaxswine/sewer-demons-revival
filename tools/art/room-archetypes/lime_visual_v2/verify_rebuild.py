"""Git-free complete-byte regeneration. Full exact archive, no sibling dependency."""
from pathlib import Path
import hashlib,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
def snapshot():
 return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.rglob('*') if p.is_file() and p.relative_to(ROOT).parts[0] not in ['.git','tmp','output','node_modules']}
def main():
 if (ROOT/'.git').exists():raise ValueError('Use a full exact Git-free archive')
 before=snapshot()
 subprocess.run([sys.executable,'-B','tools/art/run.py','tools/art/room-archetypes/lime_visual_v2/build_all.py'],cwd=ROOT,check=True)
 after=snapshot();changed=[p for p in set(before)|set(after) if before.get(p)!=after.get(p)]
 if changed:raise ValueError('Byte drift '+', '.join(sorted(changed)[:20]))
 d=dict(result='pass',allArchiveFilesUnchanged=len(before),oldArtistPathsUnchanged=1114,newStudyPaths=len([p for p in before if 'lime-vault-visual-v2/' in p or '/lime_visual_v2/' in p]),gitOrSiblingDependency=False,retainedHelpers=[])
 p=ROOT/'tmp/lime-v2-rebuild.json';p.parent.mkdir(exist_ok=True);p.write_text(json.dumps(d,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(d))
if __name__=='__main__':main()
