"""Deterministic portable source/runtime packet. Never replace a different named ZIP."""
from pathlib import Path
import argparse,json,hashlib,zipfile,io,tempfile
from paths import canonical_root,checked_resource,extended
p=argparse.ArgumentParser();p.add_argument('--site',required=True);p.add_argument('--out',required=True);a=p.parse_args()
site=canonical_root(a.site);audit=Path(str(site)+'.audit.json');report=json.loads(audit.read_text());files={}
for r in report['files']:
 f=checked_resource(site,r['path']);b=f.read_bytes();assert len(b)==r['bytes'] and hashlib.sha256(b).hexdigest()==r['sha256'];files['site/'+r['path']]=b
assert len(files)==len(report['files'])
files['site.audit.json']=audit.read_bytes();files['serve.py']=Path(__file__).with_name('serve.py').read_bytes()
files['paths.py']=Path(__file__).with_name('paths.py').read_bytes()
files['README.txt']=b'''Native parts workshop reference host - headless candidate\n\nThis packet contains exact selected components and the pinned public engine module closure. Browser acceptance is pending; do not infer a visual/GPU/input pass. See site/intake.json and site.audit.json for identities.\n\nUse Python's standard library. Create an EMPTY run record folder, then:\n  python -B serve.py --root site --record run --port 8000 --ttl 1200\nOpen http://127.0.0.1:8000/ in a browser. If the port is occupied choose --port 0 and read run/start.json. This server only serves verified fixed GET/HEAD resources; authoring/checkpoints are browser-local. It automatically exits after20minutes. To stop sooner create run/stop.flag.\n\nActual mesh UI: select Shelf, Preview, Place; select Weighted burst, set mountH .2, Place. Edit/Turn, Undo/Redo, Save checkpoint, replace workspace and Reopen. Original LimeVault and independent Neutral fixture buttons use the same kit.\n\nSaves contain the current complete document/visual choices/selection/content locks. Session history and camera are not serialized. All game/source/rest/CORE behavior remains inert. Arbitrary edits inherit no measured route or standing-floor proof.\n\nAutomation must use an authorized hidden browser. Do not activate a user's desktop or bypass a browser policy. Retained background helpers require exact process ownership, registration and cleanup. No preview is retained by this packet.\n'''
buffer=io.BytesIO()
with zipfile.ZipFile(buffer,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for name,b in sorted(files.items()):
  info=zipfile.ZipInfo(name,(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16;z.writestr(info,b,compresslevel=9)
b=buffer.getvalue();out=Path(a.out).resolve();out.parent.mkdir(parents=True,exist_ok=True)
if out.exists():assert out.read_bytes()==b,'Preserve differing existing named packet.'
else:out.write_bytes(b)
with zipfile.ZipFile(io.BytesIO(b)) as z:
 assert z.testzip() is None and set(z.namelist())==set(files)
 for name,data in files.items():assert z.read(name)==data
 temporary_parent=canonical_root(tempfile.gettempdir())
 with tempfile.TemporaryDirectory(prefix='native-portable-',dir=str(extended(temporary_parent))) as folder:
  extracted=canonical_root(folder);assert extracted.is_relative_to(temporary_parent) and extracted!=temporary_parent and extracted.name.startswith('native-portable-')
  z.extractall(extracted)
  for name,data in files.items():assert checked_resource(extracted,name).read_bytes()==data
  assert canonical_root(folder)==extracted
print(json.dumps({'path':str(out),'files':len(files),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'crcAndBytesVerified':True,'filesystemExtractionVerified':True,'browserObserved':False}))
