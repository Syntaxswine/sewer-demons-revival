"""Candidate-only raw-Git review closure, verified independently of archive EOL."""
from candidate_lib import *
import argparse,zipfile
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
sys.path.insert(0,str(Path(__file__).parents[1]));import bundle_fixtures as first
raw=first.raw
OWN=[x+'/room-archetypes/'+NAME for x in ['art-source','assets','tools/art','docs/art']]
def selected(commit):
 wanted=set(first.selected(commit));wanted.update(x['path'] for x in json.loads(raw.git('show',commit+':'+(SRC/'tool-selection.json').relative_to(ROOT).as_posix()))['files'])
 def include_gltf(path):
  d=json.loads(raw.git('show',commit+':'+path));wanted.add(path)
  for kind in ['buffers','images']:
   for x in d.get(kind,[]):wanted.add((Path(path).parent/x['uri']).as_posix())
 # Normalize resource paths without trusting an archive's own list.
 for path in [(OLD/'lime-vault-v2.gltf').relative_to(ROOT).as_posix(),*(e['path'] for e in json.loads(raw.git('show',commit+':'+(OUT/'visual-manifest.json').relative_to(ROOT).as_posix()))['entries'])]:include_gltf(path)
 wanted={os.path.normpath(x).replace('\\','/') for x in wanted}
 wanted.update('tools/art/room-archetypes/lime-vault-native-kit-v1/'+x for x in ['common.py','geom.py','visual.py','check_bay.py','support_exact.py'])
 wanted.update((OLD_SRC/x).relative_to(ROOT).as_posix() for x in ['lime-vault-v2.recipe.json','render-plan.json'])
 wanted.add('art-source/room-archetypes/lime-vault-native-kit-v1/render-dependency.json')
 return sorted(wanted)
def references(root):
 count=0
 def walk(x):
  nonlocal count
  if isinstance(x,dict):
   if {'path','sha256','bytes'}<=set(x):
    p=(root/x['path']).resolve();need(p.is_relative_to(root) and p.is_file(),'Missing referenced file '+x['path']);need(sha(p)==x['sha256'] and p.stat().st_size==x['bytes'],'Reference identity '+x['path']);count+=1
   for v in x.values():walk(v)
  elif isinstance(x,list):
   for v in x:walk(v)
 for prefix in ['art-source','assets','docs/art']:
  for p in (root/prefix/'room-archetypes'/NAME).rglob('*.json'):walk(read(p))
 return count

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--commit',required=True);ap.add_argument('--out',required=True);ap.add_argument('--ambient-pair',action='store_true');a=ap.parse_args();commit=raw.git('rev-parse',a.commit+'^{commit}').decode().strip();raw.PREFIXES=OWN;raw.EXTRA=selected(commit);expected=raw.raw_resources(commit)
 own=Path(__file__).relative_to(ROOT).as_posix();need(expected[own]['data']==Path(__file__).read_bytes(),'Fixed exact exporter source')
 prefix=(ROOT/a.out).resolve();need(prefix.is_relative_to(ROOT/'output/art-review'),'Owned output directory');reports=[];zips=[]
 for ambient in ['true','false'] if a.ambient_pair else ['false']:
  target=Path(str(prefix)+'-autocrlf-'+ambient) if a.ambient_pair else prefix;need(not target.exists() and not target.with_suffix('.zip').exists(),'New named output required');env=dict(os.environ);n=int(env.get('GIT_CONFIG_COUNT','0'));env.update({'GIT_CONFIG_COUNT':str(n+1),'GIT_CONFIG_KEY_'+str(n):'core.autocrlf','GIT_CONFIG_VALUE_'+str(n):ambient});need(raw.git('config','--bool','--get','core.autocrlf',env=env).decode().strip()==ambient,'Actual ambient EOL policy')
  data=raw.archive_resources(raw.git('-c','core.autocrlf=false','archive','--format=zip',commit,*raw.selected_paths(commit),env=env),expected)
  for path,b in data.items():
   p=(target/path).resolve();need(p.is_relative_to(target),'Safe archive path');p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b);need(b==raw.git('cat-file','blob',commit+':'+path),'Raw object byte equality '+path)
  dump(target/'fixed-source.json',dict(commit=commit,scope='Separate selected-seam candidate, exact original inputs and reviewed public repair source; no engine/runtime adoption',toolCommit=TOOL,archivePolicy='Explicit core.autocrlf=false plus independent raw Git blob comparison',gitResources=[dict(path=p,gitBlobId=x['gitBlobId'],sha256=hashlib.sha256(x['data']).hexdigest(),bytes=len(x['data'])) for p,x in sorted(expected.items())]))
  (target/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Seam candidate</title><h1>Selected seam repair candidate</h1><a href="docs/art/room-archetypes/mesh-seam-fill-v1/candidate-v1/index.html">Actual before/after gallery</a>',encoding='utf-8',newline='\n')
  refs=references(target);links=0
  class Parser(HTMLParser):
   def __init__(self):super().__init__();self.links=[]
   def handle_starttag(self,tag,attrs):
    for k,v in attrs:
     if k in ['href','src']:self.links.append(v)
  for p in target.rglob('*.html'):
   parser=Parser();parser.feed(p.read_text(encoding='utf-8'))
   for link in parser.links:
    u=urlsplit(link)
    if u.scheme or u.netloc or not u.path:continue
    pp=(p.parent/unquote(u.path)).resolve();need(pp.is_relative_to(target) and pp.is_file(),'Broken HTML link '+link);links+=1
  zp=target.with_suffix('.zip')
  with zipfile.ZipFile(zp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
   for p in sorted(target.rglob('*')):
    if p.is_file():e=zipfile.ZipInfo(p.relative_to(target).as_posix(),date_time=(1980,1,1,0,0,0));e.compress_type=zipfile.ZIP_DEFLATED;e.external_attr=0o100644<<16;z.writestr(e,p.read_bytes())
  with zipfile.ZipFile(zp) as z:
   need(z.testzip() is None,'ZIP CRC')
   for p in target.rglob('*'):
    if p.is_file():need(z.read(p.relative_to(target).as_posix())==p.read_bytes(),'ZIP exact bytes')
  r=dict(ambientCoreAutocrlf=ambient,rawGitResources=len(expected),exactReferences=refs,htmlLinks=links,zipBytes=zp.stat().st_size,zipSha256=sha(zp),crc=True);reports.append(r);zips.append(zp);print(json.dumps(r),flush=True)
 if a.ambient_pair:need(zips[0].read_bytes()==zips[1].read_bytes(),'Both ambient exports byte identical')
 dump(Path(str(prefix)+'.export-check.json'),dict(result='pass',commit=commit,exports=reports,ambientByteIdentical=a.ambient_pair))
if __name__=='__main__':main()
