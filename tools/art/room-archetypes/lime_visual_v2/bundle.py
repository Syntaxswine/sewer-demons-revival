"""Room-only fixed-Git pack. Explicit raw-blob bytes; ambient EOL independent."""
from pathlib import Path
import argparse,hashlib,io,json,subprocess,sys,zipfile,os
from common import ROOT,NAME,SRC,OUT,DOC
PREFIXES=[f'{x}/room-archetypes/{NAME}' for x in ['art-source','assets','docs/art']]+['tools/art/room-archetypes/lime_visual_v2']
EXTRA=['assets/illustrations/rooms/L3/TheLimeVault-v1.png','art-source/room-illustrations/L3/TheLimeVault/v1.record.json','art-source/room-illustrations/source-passages/L3-TheLimeVault.twee','source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer3-old-drains.twee','source/NOTICE.md','docs/contracts/lime-vault-visual-pass-v2.md','docs/contracts/lime-vault-detailed-room-test-v1.md','tools/art/requirements.txt','docs/art/room-archetypes/lime-vault-detailed-v1/views/01-near-eye.png','docs/art/room-archetypes/lime-vault-detailed-v1/view-provenance.json','assets/room-archetypes/lime-vault-detailed-v1/resource-costs.json','assets/room-archetypes/lime-vault-detailed-v1/asset-library.json','art-source/room-illustrations/L3/TheLimeVault']
OLD_SCENE='assets/room-archetypes/lime-vault-detailed-v1/room.gltf'
def selected_paths(commit):
 import posixpath
 d=json.loads(git('show',commit+':'+OLD_SCENE));paths=list(EXTRA)+[OLD_SCENE]
 for v in d['buffers']+d['images']:
  p=posixpath.normpath(posixpath.join(posixpath.dirname(OLD_SCENE),v['uri']))
  if p.startswith('../') or p.startswith('/'):raise ValueError('Unsafe old closure URI')
  paths.append(p)
 return PREFIXES+sorted(set(paths))

def sha(d):return hashlib.sha256(d).hexdigest()
def git(*args,env=None):return subprocess.run(['git',*args],cwd=ROOT,env=env,capture_output=True,check=True).stdout
def raw_resources(commit):
 refs={}
 for row in git('ls-tree','-r','-z','--full-tree',commit,'--',*selected_paths(commit)).split(b'\0'):
  if row:
   meta,path=row.split(b'\t');mode,kind,oid=meta.decode().split()
   if kind!='blob' or mode not in ['100644','100755']:raise ValueError('Unsupported resource mode')
   refs[path.decode()]=oid
 ids=sorted(set(refs.values()));packet=subprocess.run(['git','cat-file','--batch'],input=('\n'.join(ids)+'\n').encode(),cwd=ROOT,capture_output=True,check=True).stdout;blobs={};offset=0
 for oid in ids:
  end=packet.index(b'\n',offset);actual,kind,n=packet[offset:end].decode().split();offset=end+1;n=int(n);data=packet[offset:offset+n]
  if actual!=oid or kind!='blob' or packet[offset+n:offset+n+1]!=b'\n' or hashlib.sha1(b'blob '+str(n).encode()+b'\0'+data).hexdigest()!=oid:raise ValueError('Raw Git object mismatch')
  blobs[oid]=data;offset+=n+1
 if offset!=len(packet):raise ValueError('Trailing Git response')
 return {p:dict(gitBlobId=oid,data=blobs[oid]) for p,oid in refs.items()}
def archive_resources(data,expected):
 out={}
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  for e in z.infolist():
   if e.is_dir():continue
   if e.filename not in expected or e.filename in out:raise ValueError('Unexpected archive resource')
   b=z.read(e)
   if b!=expected[e.filename]['data']:raise ValueError('Archive differs from raw Git blob '+e.filename)
   out[e.filename]=b
 if set(out)!=set(expected):raise ValueError('Missing archive resource')
 return out
def verify(root,expected,commit):
 manifest=json.loads((root/'fixed-source.json').read_text(encoding='utf-8'))
 if manifest['sourceCommit']!=commit or manifest['archivePolicy']!=dict(coreAutocrlf=False,rawGitBlobBytes=True,noEolRewriting=True):raise ValueError('Fixed producer/EOL policy mismatch')
 rows=manifest['gitResources']
 if {r['path'] for r in rows}!=set(expected):raise ValueError('Manifest resource set')
 for row in rows:
  b=(root/row['path']).read_bytes()
  if b!=expected[row['path']]['data'] or sha(b)!=row['sha256'] or row['gitBlobId']!=expected[row['path']]['gitBlobId']:raise ValueError('Raw resource drift')
 def checkref(r):
  p=(root/r['path']).resolve()
  if not p.is_relative_to(root) or not p.is_file() or sha(p.read_bytes())!=r['sha256']:raise ValueError('Reference chain differs '+r['path'])
 m=json.loads((root/f'assets/room-archetypes/{NAME}/visual-manifest.json').read_text(encoding='utf-8'))
 refs=[m['visualEntry'],m['populatedOverlay'],m['supportBoundaryEvidence'],m['productionArchitecture'],m['productionAssets'],m['productionEditableObj'],*m['reachableResources'],*m['meshAndMaterialSources']]
 for r in refs:checkref(r)
 vp=json.loads((root/f'docs/art/room-archetypes/{NAME}/view-provenance.json').read_text(encoding='utf-8'))
 for r in vp['views']:checkref(r);checkref(r['sourceScene'])
 visual=0
 for scene in [root/f'assets/room-archetypes/{NAME}/room.gltf',root/OLD_SCENE]:
  doc=json.loads(scene.read_text(encoding='utf-8'))
  for item in doc['buffers']+doc['images']:
   p=(scene.parent/item['uri']).resolve()
   if not p.is_relative_to(root) or not p.is_file():raise ValueError('Missing visual closure')
   visual+=1
 # Minimal HTML scanner is local to this tool, so portable checks need no older kit.
 from html.parser import HTMLParser
 from urllib.parse import urlsplit,unquote
 class Links(HTMLParser):
  def __init__(self):super().__init__();self.links=[];self.ids=set()
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if 'id' in a:self.ids.add(a['id'])
   self.links += [a[k] for k in ['href','src'] if k in a]
 html=0
 for p in root.rglob('*.html'):
  parser=Links();parser.feed(p.read_text(encoding='utf-8'))
  for link in parser.links:
   u=urlsplit(link)
   if u.scheme or u.netloc:continue
   if not u.path:
    if u.fragment and unquote(u.fragment) not in parser.ids:raise ValueError('Broken fragment')
    continue
   target=(p.parent/unquote(u.path)).resolve()
   if not target.is_relative_to(root) or not target.is_file():raise ValueError('Broken HTML link '+link)
   html+=1
 zpath=root.with_suffix('.zip')
 with zipfile.ZipFile(zpath) as z:
  files={p.relative_to(root).as_posix():p for p in root.rglob('*') if p.is_file()}
  if z.testzip() or set(z.namelist())!=set(files):raise ValueError('ZIP CRC/file set')
  for p,v in files.items():
   if z.read(p)!=v.read_bytes():raise ValueError('ZIP byte drift')
 return dict(rawGitResources=len(rows),exactManifestReferences=len(refs)+len(vp['views'])*2,htmlLinks=html,visualLinks=visual,zipBytes=zpath.stat().st_size,zipSha256=sha(zpath.read_bytes()),crcPass=True)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--commit',required=True);ap.add_argument('--out',required=True);a=ap.parse_args();commit=git('rev-parse','--verify',a.commit+'^{commit}').decode().strip()
 root=(ROOT/a.out).resolve();allowed=(ROOT/'output/art-review').resolve()
 if not root.is_relative_to(allowed) or root==allowed or root.exists() or root.with_suffix('.zip').exists():raise ValueError('Choose NEW named review output')
 expected=raw_resources(commit)
 own=Path(__file__).resolve().relative_to(ROOT).as_posix()
 if Path(__file__).read_bytes()!=expected[own]['data']:raise ValueError('Exporter not fixed producer bytes')
 raw=git('-c','core.autocrlf=false','archive','--format=zip',commit,*selected_paths(commit));resources=archive_resources(raw,expected)
 for p,b in resources.items():
  target=(root/p).resolve()
  if not target.is_relative_to(root):raise ValueError('Unsafe resource path')
  target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
 entry=f'docs/art/room-archetypes/{NAME}/index.html'
 (root/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LimeVault / room review</title><h1>Revised LimeVault Visual Study</h1><p>Fixed producer '+commit+'</p><p><a href="'+entry+'">Open revised room gallery</a> \u00b7 <a href="fixed-source.json">Exact source/resource identity</a></p>\n',encoding='utf-8',newline='\n')
 m=dict(schemaVersion=1,sourceCommit=commit,scope='Room-only revised actual scene, editable sources, exact reference and old comparison closure. Full repository required for all1114 prior-path preservation and project rebuild checks.',archivePolicy=dict(coreAutocrlf=False,rawGitBlobBytes=True,noEolRewriting=True),gitResources=[dict(path=p,gitBlobId=x['gitBlobId'],sha256=sha(x['data']),bytes=len(x['data'])) for p,x in sorted(expected.items())],canonicalEmptyCatalogueChanged=False,sourceEffectsImplemented=False,nativeRendererOrCampaignAuthority=False)
 (root/'fixed-source.json').write_text(json.dumps(m,indent=2)+'\n',encoding='utf-8',newline='\n')
 with zipfile.ZipFile(root.with_suffix('.zip'),'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for p in sorted(root.rglob('*')):
   if not p.is_file():continue
   e=zipfile.ZipInfo(p.relative_to(root).as_posix(),date_time=(1980,1,1,0,0,0));e.compress_type=zipfile.ZIP_DEFLATED;e.external_attr=0o100644<<16;z.writestr(e,p.read_bytes())
 print(json.dumps(dict(result='pass',sourceCommit=commit,**verify(root,expected,commit))))
if __name__=='__main__':main()
