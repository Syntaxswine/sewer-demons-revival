"""Deterministic twelve-file first report ZIP; CRC/bytes checked, no extraction/server."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,sys
root=Path(__file__).resolve().parents[2]
assert sys.argv[1:] in [[],['--check']],'Use zip-bindings-report.py [--check].'
pack=root/'docs/ui/room-review/bindings-report-first-v1'
assert pack.resolve()==pack and not pack.is_symlink()
reference=json.loads((pack/'report.json').read_text(encoding='utf-8'))
expected=sorted([f['path'] for f in reference['resources']]+['report.json'])
assert len(expected)==len(set(expected))==12
assert sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==expected
for p in pack.rglob('*'):
 assert not p.is_symlink() and p.resolve().is_relative_to(pack.resolve())
 if p.is_file():assert p.stat().st_nlink==1
for ref in reference['resources']:
 raw=(pack/ref['path']).read_bytes();assert len(raw)==ref['bytes'] and sha256(raw).hexdigest()==ref['sha256']
receipt=json.loads((pack.parent/(pack.name+'.receipt.json')).read_text(encoding='utf-8'))
for ref in receipt['resources']:
 raw=(pack/ref['path']).read_bytes();assert len(raw)==ref['bytes'] and sha256(raw).hexdigest()==ref['sha256']
contents={p:(pack/p).read_bytes() for p in expected};out=BytesIO();prefix='sewer-demons-shared-binding-first-v1/'
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for name,data in contents.items():
  entry=ZipInfo(prefix+name,date_time=(1980,1,1,0,0,0));entry.create_system=3;entry.external_attr=0o100644<<16
  z.writestr(entry,data,compress_type=ZIP_DEFLATED,compresslevel=9)
archive=out.getvalue()
with ZipFile(BytesIO(archive)) as z:
 assert z.testzip() is None and len(z.namelist())==12
 for name,data in contents.items():assert z.read(prefix+name)==data
folder=root/'tmp';assert not folder.is_symlink();folder.mkdir(exist_ok=True);assert folder.resolve()==folder
target=folder/'u411-shared-binding-first-v1.zip';assert not target.is_symlink() and target.resolve().is_relative_to(root.resolve())
if target.exists():assert target.is_file() and target.stat().st_nlink==1 and target.read_bytes()==archive,'Different prior ZIP preserved.'
else:
 assert not sys.argv[1:],'ZIP missing.'
 with target.open('xb') as stream:stream.write(archive)
print(json.dumps({'path':str(target),'files':len(contents),'bytes':len(archive),'sha256':sha256(archive).hexdigest(),'crcAndBytesVerified':True,'check':bool(sys.argv[1:])},sort_keys=True))
