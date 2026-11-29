"""Deterministic exact ten-resource closure. No network, extraction or server."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json,sys
root=Path(__file__).resolve().parents[2]
assert sys.argv[1:] in [[],['--check']], 'Use zip-catalogue-report.py [--check].'
pack=root/'docs/ui/room-review/catalogue-report-first-laf-v1'
ledger=json.loads((pack/'provenance.json').read_text(encoding='utf-8'))
expected=sorted([f['path'] for f in ledger['resources']]+['provenance.json'])
assert len(expected)==10 and len(set(expected))==10
assert sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==expected
for p in pack.rglob('*'):
 assert not p.is_symlink() and p.resolve().is_relative_to(pack.resolve())
 if p.is_file():assert p.stat().st_nlink==1
for f in ledger['resources']:
 b=(pack/f['path']).read_bytes();assert len(b)==f['bytes'] and sha256(b).hexdigest()==f['sha256']
contents={p:(pack/p).read_bytes() for p in expected}
out=BytesIO();prefix='sewer-demons-catalogue-first-laf-v1/'
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for name,data in contents.items():
  i=ZipInfo(prefix+name,date_time=(1980,1,1,0,0,0));i.create_system=3;i.external_attr=0o100644<<16
  z.writestr(i,data,compress_type=ZIP_DEFLATED,compresslevel=9)
archive=out.getvalue()
with ZipFile(BytesIO(archive)) as z:
 assert z.testzip() is None and len(z.namelist())==10
 for name,data in contents.items():assert z.read(prefix+name)==data
folder=root/'tmp';assert not folder.is_symlink();folder.mkdir(exist_ok=True)
target=folder/'u47-catalogue-first-laf-v1.zip';assert not target.is_symlink() and target.resolve().is_relative_to(root.resolve())
if target.exists():assert target.is_file() and target.stat().st_nlink==1 and target.read_bytes()==archive,'Different ZIP preserved.'
else:
 assert not sys.argv[1:],'ZIP missing.'
 with target.open('xb') as f:f.write(archive)
print(json.dumps({'path':str(target),'files':10,'bytes':len(archive),'sha256':sha256(archive).hexdigest(),'crcAndBytesVerified':True,'check':bool(sys.argv[1:])},sort_keys=True))
