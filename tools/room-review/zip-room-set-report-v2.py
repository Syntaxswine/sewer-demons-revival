"""Exact deterministic fourteen-resource v2 ZIP; no server/extraction/network."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,sys
root=Path(__file__).resolve().parents[2]
args=sys.argv[1:]
assert args in [[],['--check'],['--check-archived']],'Use zip-room-set-report-v2.py [--check|--check-archived].'
archived=args==['--check-archived']
pack=root/('docs/ui/room-review/six-form-comparison-v2' if archived else 'docs/ui/room-review/six-form-comparison-v2-r2')
prefix='sewer-demons-six-form-v2/' if archived else 'sewer-demons-six-form-v2-r2/'
expected=sorted(['.gitattributes','NOTICE.txt','geometry.json','index.html','layout.json','local-evidence.json','provenance.json','source-ledger.json']+[f'plans/form-{i:02d}.svg' for i in range(1,7)])
closure=json.loads((pack/'provenance.json').read_text())['portableClosure']
assert closure['fileCount']==14 and sorted([x['path'] for x in closure['outputs']]+[closure['self']])==expected
assert sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==expected
for p in pack.rglob('*'):
 assert not p.is_symlink() and p.resolve().is_relative_to(pack.resolve())
 if p.is_file():assert p.stat().st_nlink==1
for f in closure['outputs']:
 b=(pack/f['path']).read_bytes();assert len(b)==f['bytes'] and sha256(b).hexdigest()==f['sha256']
contents={p:(pack/p).read_bytes() for p in expected}
out=BytesIO()
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for name,data in contents.items():
  info=ZipInfo(prefix+name,date_time=(1980,1,1,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
  z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
archive=out.getvalue()
with ZipFile(BytesIO(archive)) as z:
 assert z.testzip() is None and len(z.namelist())==14
 for name,data in contents.items():assert z.read(prefix+name)==data
if archived:
 assert len(archive)==362759 and sha256(archive).hexdigest()=='b82f3c412ba595715192889f1ca6abc1b15ef0f2f0a9648cd705a6fad14fa411'
 print(json.dumps({'archived':True,'files':14,'bytes':len(archive),'sha256':sha256(archive).hexdigest(),'crcAndBytesVerified':True,'writes':False},sort_keys=True));raise SystemExit(0)
folder=root/'tmp';assert not folder.is_symlink()
target=folder/'u45-six-form-report-v2-r2.zip'
assert target.resolve().is_relative_to(root.resolve()) and not target.is_symlink()
if target.exists():assert target.is_file() and target.stat().st_nlink==1 and target.read_bytes()==archive,'Existing v2 ZIP differs; preserved.'
else:
 assert not sys.argv[1:],'Archive missing.'
 folder.mkdir(exist_ok=True)
 with target.open('xb') as f:f.write(archive)
print(json.dumps({'path':target.relative_to(root).as_posix(),'files':14,'bytes':len(archive),'sha256':sha256(archive).hexdigest(),'crcAndBytesVerified':True,'check':bool(sys.argv[1:])},sort_keys=True))
