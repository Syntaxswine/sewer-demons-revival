"""Deterministic portable ZIP of the fixed thirteen report files; no extraction/server."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import sys

root=Path(__file__).resolve().parents[2]
pack=root/'docs/ui/room-review/six-form-comparison'
expected=sorted(['.gitattributes','NOTICE.txt','geometry.json','index.html','local-evidence.json','provenance.json','source-ledger.json']+[f'plans/form-{i:02d}.svg' for i in range(1,7)])
args=sys.argv[1:]
assert args in [[],['--check']],'Use zip-room-set-report.py [--check].'
provenance=json.loads((pack/'provenance.json').read_text(encoding='utf-8'))
closure=provenance['portableClosure']
assert sorted([x['path'] for x in closure['outputs']]+[closure['self']])==expected
assert sorted(str(p.relative_to(pack)).replace('\\','/') for p in pack.rglob('*') if p.is_file())==expected
for f in closure['outputs']:
    data=(pack/f['path']).read_bytes()
    assert len(data)==f['bytes'] and sha256(data).hexdigest()==f['sha256']
for p in expected:
    source=pack/p
    assert not source.is_symlink() and source.resolve().is_relative_to(pack.resolve()) and source.stat().st_nlink==1
contents={p:(pack/p).read_bytes() for p in expected}
assert sum(map(len,contents.values()))<3500000
out=BytesIO()
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for path,data in contents.items():
        info=ZipInfo('sewer-demons-six-form/'+path,date_time=(1980,1,1,0,0,0))
        info.create_system=3
        info.external_attr=0o100644<<16
        z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
archive=out.getvalue()
with ZipFile(BytesIO(archive)) as z:
    assert z.testzip() is None and len(z.namelist())==13
    for path,data in contents.items():assert z.read('sewer-demons-six-form/'+path)==data
folder=root/'tmp'
assert not folder.is_symlink()
if args:
    assert folder.is_dir(),'Archive folder missing.'
else:
    folder.mkdir(exist_ok=True)
target=folder/'u44-six-form-report.zip'
assert target.resolve().is_relative_to(root.resolve()) and not target.is_symlink()
if target.exists():
    assert target.is_file() and target.stat().st_nlink==1 and target.read_bytes()==archive,'Existing archive differs; preserved.'
else:
    assert not args,'Archive missing.'
    with target.open('xb') as f:f.write(archive)
print(json.dumps({'path':'tmp/u44-six-form-report.zip','bytes':len(archive),'sha256':sha256(archive).hexdigest(),'files':13,'crc_verified':True,'check':bool(args)},sort_keys=True))
