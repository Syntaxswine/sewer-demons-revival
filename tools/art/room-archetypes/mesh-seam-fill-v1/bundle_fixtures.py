"""Small fixed-source fixture pack. Reuses the accepted raw-Git extractor only."""
import sys,os,argparse,zipfile,io,subprocess
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from common import *
sys.path.insert(0,str(ROOT/'tools/art/room-archetypes/lime-vault-native-kit-v1'))
import bundle_full as raw
OWN=[f'{p}/room-archetypes/{NAME}' for p in ['art-source','assets','docs/art','tools/art']]
def selected(commit):
 path=f'art-source/room-archetypes/{NAME}/sources.json';d=json.loads(raw.git('show',commit+':'+path));paths=set()
 def walk(v):
  if isinstance(v,dict):
   if v.get('selectedFromCommit')==BASE and 'gitBlobId' in v:paths.add(v['path'])
   for x in v.values():walk(x)
  elif isinstance(v,list):
   for x in v:walk(x)
 walk(d)
 paths.update(['AGENTS.md','tools/art/run.py','tools/art/requirements.txt','docs/contracts/mesh-seam-fill-v1.md','docs/proposals/mesh-seam-fill-v1.md','source/NOTICE.md','docs/art/room-archetypes/lime-vault-native-kit-v1/NOTICE.md'])
 paths.update('tools/art/room-archetypes/lime-vault-native-kit-v1/'+name for name in ['bundle_full.py','visual.py','geom.py','common.py'])
 return sorted(paths)
def refs(root):
 count=0
 def walk(v):
  nonlocal count
  if isinstance(v,dict):
   if {'path','sha256','bytes'}<=set(v):
    p=(root/v['path']).resolve()
    # Every recorded input and generated fixture is in this compact pack.
    need(p.is_relative_to(root) and p.is_file(),'Missing fixture/input reference '+v['path'])
    need(sha(p)==v['sha256'] and p.stat().st_size==v['bytes'],'Fixture hash/size '+v['path']);count+=1
   for x in v.values():walk(x)
  elif isinstance(v,list):
   for x in v:walk(x)
 for path in [root/f'assets/room-archetypes/{NAME}/fixtures.manifest.json',root/f'art-source/room-archetypes/{NAME}/sources.json']:walk(read(path))
 return count
def verify(root,expected,commit):
 d=read(root/'fixed-source.json');need(d['sourceCommit']==commit,'Fixed source')
 for row in d['gitResources']:
  p=root/row['path'];need(p.read_bytes()==expected[row['path']]['data'],'Raw Git resource '+row['path'])
 exact_refs=refs(root);links=0
 class Parser(HTMLParser):
  def __init__(self):super().__init__();self.links=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs);self.links += [a[k] for k in ['href','src'] if k in a]
 for path in root.rglob('*.html'):
  p=Parser();p.feed(path.read_text(encoding='utf-8'))
  for link in p.links:
   u=urlsplit(link)
   if u.scheme or u.netloc or not u.path:continue
   target=(path.parent/unquote(u.path)).resolve();need(target.is_relative_to(root) and target.is_file(),'Broken local link '+link);links+=1
 zp=root.with_suffix('.zip')
 with zipfile.ZipFile(zp) as z:
  files={p.relative_to(root).as_posix():p for p in root.rglob('*') if p.is_file()}
  need(z.testzip() is None and set(z.namelist())==set(files),'Exact ZIP file set/CRC')
  for key,p in files.items():need(z.read(key)==p.read_bytes(),'ZIP bytes '+key)
 return dict(rawGitResources=len(expected),exactReferences=exact_refs,htmlLinks=links,zipBytes=zp.stat().st_size,zipSha256=sha(zp),crcPass=True)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--commit',required=True);ap.add_argument('--out',required=True);ap.add_argument('--ambient-pair',action='store_true');a=ap.parse_args()
 commit=raw.git('rev-parse',a.commit+'^{commit}').decode().strip();raw.PREFIXES=OWN;raw.EXTRA=selected(commit);expected=raw.raw_resources(commit)
 own=Path(__file__).resolve().relative_to(ROOT).as_posix();need(Path(__file__).read_bytes()==expected[own]['data'],'Exporter is exact fixed source')
 prefix=(ROOT/a.out).resolve();allowed=(ROOT/'output/art-review').resolve();need(prefix.is_relative_to(allowed) and prefix!=allowed,'Allowed output root')
 rows=[];targets=[]
 for value in (['true','false'] if a.ambient_pair else ['false']):
  target=Path(str(prefix)+'-autocrlf-'+value) if a.ambient_pair else prefix
  need(not target.exists() and not target.with_suffix('.zip').exists(),'Use a new named pack')
  env=dict(os.environ);n=int(env.get('GIT_CONFIG_COUNT','0'));env.update({'GIT_CONFIG_COUNT':str(n+1),'GIT_CONFIG_KEY_'+str(n):'core.autocrlf','GIT_CONFIG_VALUE_'+str(n):value})
  need(raw.git('config','--bool','--get','core.autocrlf',env=env).decode().strip()==value,'Actual ambient policy')
  packet=raw.git('-c','core.autocrlf=false','archive','--format=zip',commit,*raw.selected_paths(commit),env=env)
  data=raw.archive_resources(packet,expected)
  for path,b in data.items():
   p=(target/path).resolve();need(p.is_relative_to(target),'Safe resource path');p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
  entry=f'docs/art/room-archetypes/{NAME}/index.html'
  (target/'index.html').write_text('<!doctype html><meta charset="utf-8"><h1>Selected fixture checkpoint</h1><p>No repaired output is claimed.</p><a href="'+entry+'">Open fixture guide</a>',encoding='utf-8',newline='\n')
  dump(target/'fixed-source.json',dict(sourceCommit=commit,scope='Selected immutable bag streams/policies and an original unrepaired duct; no kernel or repaired component',archivePolicy=dict(coreAutocrlf=False,rawGitBlobBytes=True),gitResources=[dict(path=p,gitBlobId=row['gitBlobId'],sha256=hashlib.sha256(row['data']).hexdigest(),bytes=len(row['data'])) for p,row in sorted(expected.items())]))
  with zipfile.ZipFile(target.with_suffix('.zip'),'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
   for p in sorted(target.rglob('*')):
    if not p.is_file():continue
    e=zipfile.ZipInfo(p.relative_to(target).as_posix(),date_time=(1980,1,1,0,0,0));e.compress_type=zipfile.ZIP_DEFLATED;e.external_attr=0o100644<<16;z.writestr(e,p.read_bytes())
  report=verify(target,expected,commit);report['ambientCoreAutocrlf']=value;rows.append(report);targets.append(target);print(json.dumps(report),flush=True)
 if a.ambient_pair:need(targets[0].with_suffix('.zip').read_bytes()==targets[1].with_suffix('.zip').read_bytes(),'Ambient EOL-independent ZIP bytes')
 dump(Path(str(prefix)+'.export-check.json'),dict(result='pass',sourceCommit=commit,ambientExportsByteIdentical=a.ambient_pair,checks=rows,retainedHelpers=[]))
if __name__=='__main__':main()
