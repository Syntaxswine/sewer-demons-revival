"""Exact deterministic90-file ZIP, reading one bounded resource at a time."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,sys
root=Path(__file__).resolve().parents[2]
assert sys.argv[1:] in [[],['--check']],'Use zip-catalogue-complete.py [--check].'
pack=root/'docs/ui/room-review/catalogue-report-complete-v1'
receipt=json.loads(pack.with_suffix('.receipt.json').read_text(encoding='utf-8'))
refs=receipt['files'];expected=[r['path'] for r in refs]
assert len(expected)==len(set(expected))==90 and expected==sorted(expected)
assert sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==expected
out=BytesIO();prefix='sewer-demons-catalogue-complete-v1/'
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for r in refs:
  path=pack/r['path'];assert not path.is_symlink() and path.resolve().is_relative_to(pack.resolve()) and path.stat().st_nlink==1
  data=path.read_bytes();assert len(data)==r['bytes'] and sha256(data).hexdigest()==r['sha256'] and len(data)<=2_000_000
  info=ZipInfo(prefix+r['path'],date_time=(1980,1,1,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
  z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
archive=out.getvalue()
with ZipFile(BytesIO(archive)) as z:
 assert z.testzip() is None and len(z.namelist())==90
 for r in refs:assert z.read(prefix+r['path'])==(pack/r['path']).read_bytes()
folder=root/'tmp';assert not folder.is_symlink();folder.mkdir(exist_ok=True)
target=folder/'u48-catalogue-complete-v1.zip';assert not target.is_symlink() and target.resolve().is_relative_to(root.resolve())
if target.exists():assert target.is_file() and target.stat().st_nlink==1 and target.read_bytes()==archive,'Different ZIP preserved.'
else:
 assert not sys.argv[1:],'Missing ZIP.'
 with target.open('xb') as f:f.write(archive)
print(json.dumps({'path':str(target),'files':90,'resourceBytes':receipt['totalBytes'],'zipBytes':len(archive),'sha256':sha256(archive).hexdigest(),'crcAndBytesVerified':True,'resourcesReadSequentially':True,'check':bool(sys.argv[1:])},sort_keys=True))
