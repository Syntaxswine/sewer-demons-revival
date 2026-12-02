"""Room-only fixed-Git pack. Explicit raw-blob bytes; ambient EOL independent."""
from pathlib import Path
import argparse,hashlib,io,json,subprocess,sys,zipfile,os
from common import ROOT,NAME,SRC,OUT,DOC
PREFIXES=[f'{x}/room-archetypes/{NAME}' for x in ['art-source','assets','docs/art']]+['tools/art/room-archetypes/lime-vault-native-kit-v1']
EXTRA=['docs/contracts/lime-vault-native-kit-v1.md','docs/projects/native-content-production.md','tools/art/requirements.txt','source/NOTICE.md','assets/illustrations/rooms/L3/TheLimeVault-v1.png','art-source/room-illustrations/L3/TheLimeVault/v1.record.json','art-source/room-illustrations/source-passages/L3-TheLimeVault.twee','source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer3-old-drains.twee']
def selected_paths(commit):return PREFIXES+EXTRA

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
 m=json.loads((root/f'assets/room-archetypes/{NAME}/kit-v2.manifest.json').read_text(encoding='utf-8'))
 refs=[]
 for a in m['arrangements']:refs.extend([a['recipe'],a['scene']])
 for c in m['components']:refs.extend([c['definition'],*[v['visual'] for v in c['visualVariants']]])
 for r in m['materialOrigins']:refs.append(r['copy'])
 for r in refs:checkref(r)
 vp=json.loads((root/f'docs/art/room-archetypes/{NAME}/visual-v2/view-provenance.json').read_text(encoding='utf-8'))
 for r in vp['views']:checkref(r);checkref(r['sourceScene'])
 closure=json.loads((root/f'assets/room-archetypes/{NAME}/kit-v2.visual-closure.json').read_text(encoding='utf-8'));closed=set();visual=0
 for r in closure['resources']:checkref(r)
 scenes=[root/a['scene']['path'] for a in m['arrangements']]+[root/v['visual']['path'] for c in m['components'] for v in c['visualVariants']]
 for scene in scenes:
  closed.add(scene.relative_to(root).as_posix());doc=json.loads(scene.read_text(encoding='utf-8'))
  for item in doc['buffers']+doc['images']:
   p=(scene.parent/item['uri']).resolve()
   if not p.is_relative_to(root) or not p.is_file():raise ValueError('Missing visual closure')
   if 'byteLength' in item and len(p.read_bytes())!=item['byteLength']:raise ValueError('External buffer length')
   closed.add(p.relative_to(root).as_posix());visual+=1
 if closed!={r['path'] for r in closure['resources']}:raise ValueError('Declared complete visual closure differs from reachability')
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
 return dict(rawGitResources=len(rows),exactManifestReferences=len(refs)+len(vp['views'])*2+len(closure['resources']),htmlLinks=html,visualLinks=visual,zipBytes=zpath.stat().st_size,zipSha256=sha(zpath.read_bytes()),crcPass=True)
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
 entry=f'docs/art/room-archetypes/{NAME}/visual-v2/index.html'
 (root/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Native kit / visual child review</title><h1>Native LimeVault Kit / A6-V1</h1><p>Fixed producer '+commit+'</p><p><a href="'+entry+'">Open visual child gallery</a> \u00b7 <a href="fixed-source.json">Exact source/resource identity</a></p>\n',encoding='utf-8',newline='\n')
 m=dict(schemaVersion=1,sourceCommit=commit,scope='Fixed complete eight-family/twelve-definition kit, two independent arrangements, actual scene/materials, editable sources and public headless proof. Full repository required for earlier Artist-path preservation and project checks.',archivePolicy=dict(coreAutocrlf=False,rawGitBlobBytes=True,noEolRewriting=True),gitResources=[dict(path=p,gitBlobId=x['gitBlobId'],sha256=sha(x['data']),bytes=len(x['data'])) for p,x in sorted(expected.items())],canonicalEmptyCatalogueChanged=False,sourceEffectsImplemented=False,nativeRendererOrCampaignAuthority=False)
 (root/'fixed-source.json').write_text(json.dumps(m,indent=2)+'\n',encoding='utf-8',newline='\n')
 with zipfile.ZipFile(root.with_suffix('.zip'),'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for p in sorted(root.rglob('*')):
   if not p.is_file():continue
   e=zipfile.ZipInfo(p.relative_to(root).as_posix(),date_time=(1980,1,1,0,0,0));e.compress_type=zipfile.ZIP_DEFLATED;e.external_attr=0o100644<<16;z.writestr(e,p.read_bytes())
 print(json.dumps(dict(result='pass',sourceCommit=commit,**verify(root,expected,commit))))
if __name__=='__main__':main()
