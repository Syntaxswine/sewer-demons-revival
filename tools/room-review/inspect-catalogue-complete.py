"""Independent sequential HTML/XML/resource checks, not geometry queries/browser layout."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from math import isfinite,hypot
import json,re,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2];pack=root/'docs/ui/room-review/catalogue-report-complete-v1'
def load(path):return json.loads((pack/path).read_text(encoding='utf-8'))
receipt=json.loads(pack.with_suffix('.receipt.json').read_text(encoding='utf-8'));descriptor=load('catalogue.json')
examples=json.loads((root/'docs/ui/room-review/catalogue-model-v1/example.json').read_text(encoding='utf-8'))
checks=0
def yes(ok,detail=''):
 global checks
 assert ok,detail;checks+=1
def near(a,b):yes(abs(a-b)<1e-8,(a,b))  # Presentation roundoff, not room-query tolerance.
def digest(b):return sha256(b).hexdigest()
def canonical(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-8')
paths=[r['path'] for r in receipt['files']];yes(len(paths)==90 and paths==sorted(set(paths)))
yes(sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==paths)
for p in pack.rglob('*'):yes(not p.is_symlink() and p.resolve().is_relative_to(pack.resolve()))
for r in receipt['files']:
 b=(pack/r['path']).read_bytes();yes(len(b)==r['bytes'] and digest(b)==r['sha256']);yes(len(b)<=2_000_000)
yes(sum(r['bytes'] for r in receipt['files'])==receipt['totalBytes']<=24_000_000)
yes(descriptor['resources']==[r for r in receipt['files'] if r['path']!='catalogue.json'])
yes(receipt['descriptorId']=='catalogue-complete-descriptor:'+digest((pack/'catalogue.json').read_bytes()))
yes(len(descriptor['packetReferences'])==15 and (pack/'catalogue.json').stat().st_size<=256_000)
for i,r in enumerate(descriptor['packetReferences']):
 yes(r['slot']==f'{i:02}');yes(r['totalBytes']<=4_000_000)
 body={k:v for k,v in r.items() if k!='packetId'};yes(r['packetId']=='catalogue-complete-packet:'+digest(canonical(body)))
 ledger=load('ledgers/overview.json' if i==0 else f'ledgers/form-{i:02}.json')
 yes(ledger['resources']==[f for f in r['files'] if f['path']!=ledger['self']['path']]);yes(not ledger['claims']['nativeMovementProved'] and not ledger['visualFilesAdopted'])
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True);self.links=[];self.records=[];self.current=None;self.cell=-1;self.text_ids=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);yes(tag not in ['script','iframe','img','object','embed','button','input','form']);yes(not any(k.lower().startswith('on') for k in a))
  for k in ['href','src']:
   if k in a:self.links.append(a[k])
  if 'url(' in str(a):yes(all(s.startswith('#') for s in re.findall(r'url\(([^)]+)\)',str(a))))
  if a.get('class','').startswith('scroll-region'):yes(a.get('tabindex')=='0' and a.get('role')=='region' and bool(a.get('aria-label')))
  if tag=='tr' and 'data-record-id' in a:self.current={'attrs':a,'cells':[],'points':[]};self.records.append(self.current);self.cell=-1
  if tag=='td' and self.current:self.cell+=1;self.current['cells'].append('')
  if 'data-point-index' in a and self.current:self.current['points'].append(int(a['data-point-index']))
  if 'data-layout-text-id' in a:self.text_ids.append(a['data-layout-text-id'])
 def handle_endtag(self,tag):
  if tag=='tr':self.current=None
 def handle_data(self,text):
  if self.current and self.cell>=0:self.current['cells'][self.cell]+=text
def page(path):
 text=(pack/path).read_text(encoding='utf-8');p=Page(text)
 yes('font-size:14px' in text and 'font:16px' in text and 'min-width:1080px' in text and 'white-space:nowrap' in text and ':focus-visible' in text)
 for link in p.links:
  u=urlsplit(link);yes(not u.scheme and not u.netloc and not u.query);target=(pack/Path(path).parent/unquote(u.path)).resolve();yes(target.is_relative_to(pack.resolve()));yes(target.relative_to(pack.resolve()).as_posix() in paths)
 return p,text
def overlap(a,b):return a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
def dist(p,a,b):
 dx,dy=b['x']-a['x'],b['y']-a['y'];d=dx*dx+dy*dy;t=max(0,min(1,((p['x']-a['x'])*dx+(p['y']-a['y'])*dy)/d)) if d else 0
 return hypot(p['x']-a['x']-t*dx,p['y']-a['y']-t*dy)
def finite(x):
 if isinstance(x,(int,float)):yes(isfinite(x))
 elif isinstance(x,dict):
  for v in x.values():finite(v)
 elif isinstance(x,list):
  for v in x:finite(v)
overview=load('models/overview.json');p,_=page('index.html');links=len(p.links)
yes(digest((pack/'models/overview.json').read_bytes())==examples['overview']['view']['sha256'])
yes(len(overview['forms'])==14 and len(overview['levels'])==9)
yes([overview['sourceCoverage'][k] for k in ['artReferences','passageDispositions','sourceExits','sourceEffects','directAliases','physicalRoots','protectedRelations']]==[187,245,688,950,15,172,42])
body_count=lane_count=unbound_count=point_count=text_count=record_count=0
for i in range(1,15):
 slot=f'{i:02}';v=load(f'models/form-{slot}.json');layout=load(f'layouts/form-{slot}.json');p,html=page(f'forms/form-{slot}.html');links+=len(p.links)
 yes(digest((pack/f'models/form-{slot}.json').read_bytes())==examples['forms'][i-1]['view']['sha256'])
 yes(v['identity']['localId']==overview['forms'][i-1]['localArtifact']['artifactId']);yes(len(v['comparisons']['transforms'])==4)
 expected=v['local']['ordinaryPaths']+v['local']['fullLanePaths'];yes(len(p.records)==len(expected));yes(len(p.text_ids)==len(set(p.text_ids)))
 record_count+=len(p.records)
 offset=0
 for profile,records in [('body',v['local']['ordinaryPaths']),('lane',v['local']['fullLanePaths'])]:
  for index,r in enumerate(records):
   row=p.records[offset+index];a=row['attrs'];prefix='B' if profile=='body' else 'F';yes(a['data-record-id']==f'{prefix}{index+1:02}' and int(a['data-source-index'])==index)
   yes(json.loads(a['data-points'])==r['points'] and row['points']==list(range(len(r['points']))));point_count+=len(r['points'])
   for val in [r['fromAnchorId'],r['toAnchorId']]:yes(val in row['cells'][1])
   yes((r['localFloorId'] if r['localFloorId'] is not None else 'null') in row['cells'][1]);yes(r['status'] in row['cells'][3]);yes(json.dumps(r['diagnosticCodes'],separators=(',',':')) in row['cells'][3])
   if r['status']=='unbound':yes(not r['points'] and r['localFloorId'] is None);unbound_count+=1
   elif profile=='body':body_count+=1
   else:lane_count+=1
  offset+=len(records)
 for plan in layout['plans']:
  finite(plan);raw=(pack/plan['resourcePath']).read_text(encoding='utf-8');yes(raw in html);svg=ET.fromstring(raw);nodes=list(svg.iter());get=lambda a:{n.attrib[a]:n for n in nodes if a in n.attrib}
  yes(svg.attrib['viewBox']=='0 0 1000 660' and svg.attrib['width']=='1000' and svg.attrib['height']=='660')
  near(plan['slice']['minH'],v['query']['geometry']['floors'][0]['surfaceH']);near(plan['slice']['maxH'],plan['slice']['minH']+(1.75 if plan['profile']=='body' else v['local']['laneProfile']['heightM']))
  yes('.extent{fill:none' in raw and 'data-role="unfilled-query-extent"' in raw)
  pr=plan['projection'];m=pr['matrix'];yes(m['xx']*m['xx']+m['xy']*m['xy']==1 and m['yx']*m['yx']+m['yy']*m['yy']==1 and m['xx']*m['yx']+m['xy']*m['yy']==0)
  project=lambda q:{'x':pr['originX']+(m['xx']*q['x']+m['xy']*q['y'])*pr['pixelsPerMetre'],'y':pr['originY']+(m['yx']*q['x']+m['yy']*q['y'])*pr['pixelsPerMetre']}
  def box(b):
   pts=[project(b['min']),project(b['max']),project({'x':b['min']['x'],'y':b['max']['y']}),project({'x':b['max']['x'],'y':b['min']['y']})];xs=[q['x'] for q in pts];ys=[q['y'] for q in pts]
   return {'x':min(xs),'y':min(ys),'width':max(xs)-min(xs),'height':max(ys)-min(ys)}
  yes(len(plan['supports'])==len(v['query']['geometry']['supports']) and len(plan['blockers'])==len(v['query']['geometry']['blockers']))
  for support,original in zip(plan['supports'],v['query']['geometry']['supports']):
   yes(support['bounds']==original['bounds'] and support['floorId']==original['floorId']);node=get('data-support-id')[support['id']]
   for key,value in box(support['bounds']).items():near(support['svg'][key],value);near(float(node.attrib[key]),value)
  drawn=get('data-blocker-id')
  for blocker,original in zip(plan['blockers'],v['query']['geometry']['blockers']):
   yes(blocker['bounds']==original['bounds'] and blocker['sourceIds']==original['sourceIds']);intersects=blocker['bounds']['min']['h']<plan['slice']['maxH'] and blocker['bounds']['max']['h']>plan['slice']['minH'];above=blocker['bounds']['min']['h']>=plan['slice']['maxH'];yes(blocker['positiveSliceOverlap']==intersects and blocker['aboveSlice']==above)
   yes((blocker['id'] in drawn)==(intersects or plan['profile']=='lane' and above))
   for key,value in box(blocker['bounds']).items():near(blocker['svg'][key],value)
   if blocker['id'] in drawn:
    for key,value in box(blocker['bounds']).items():near(float(drawn[blocker['id']].attrib[key]),value)
  for anchor in v['local']['anchors']:
   node=get('data-anchor-id')[anchor['anchorId']];yes(json.loads(node.attrib['data-local-point'])==anchor['position']);q=project(anchor['position']);near(float(node.attrib['cx']),q['x']);near(float(node.attrib['cy']),q['y'])
  for c in plan['callouts']:
   yes(c['marker']==project(c['localPoint']) and c['leader'][0]==c['marker']);yes(c['leader'][-1]['x']==c['box']['x'])
   for other in plan['callouts']:
    if other['marker']==c['marker']:continue
    for a,b in zip(c['leader'],c['leader'][1:]):yes(dist(other['marker'],a,b)>=6-1e-8)
  for port in plan['ports']:
   node=get('data-port-id')[port['portId']];roles={n.attrib.get('data-role'):n for n in node};yes(not port['sourceEntryBound'])
   for role,ends in [('outer-mating-plane',port['plane']),('outward-normal-annotation',port['normalArrow']),('plane-to-inward-pad-annotation',port['inwardApproach']['line'])]:
    for j,q in enumerate(ends,1):near(float(roles[role].attrib[f'x{j}']),q['x']);near(float(roles[role].attrib[f'y{j}']),q['y'])
  texts=get('data-layout-text-id');yes(len(texts)==len(plan['texts']));text_count+=len(texts)
  for j,t in enumerate(plan['texts']):
   yes(''.join(texts[t['id']].itertext())==t['text'] and t['fontPx']>=14);b=t['extent'];yes(b['x']>=0 and b['y']>=0 and b['x']+b['width']<=1000 and b['y']+b['height']<=660)
   for other in plan['texts'][j+1:]:yes(not overlap(b,other['extent']))
  selected=plan['selectedPath'];records=v['local']['ordinaryPaths' if plan['profile']=='body' else 'fullLanePaths']
  if selected:
   yes(selected['points']==records[selected['index']]['points'] and selected['svgPoints']==[project(q) for q in selected['points']]);poly=next(n for n in nodes if n.attrib.get('class')=='witness');yes(json.loads(poly.attrib['data-local-points'])==selected['points'])
   yes([dict(zip(['x','y'],map(float,q.split(',')))) for q in poly.attrib['points'].split()]==selected['svgPoints'])
  yes(v['campaign']['instanceCount']==v['campaign']['sourceRouteBindingCount']==0)
yes([body_count,lane_count,unbound_count]==[202,196,6])
print(json.dumps({'ok':True,'checks':checks,'resources':90,'htmlPages':15,'plans':28,'orderedRecords':record_count,'orderedPoints':point_count,'bodyChecked':body_count,'laneChecked':lane_count,'laneUnbound':unbound_count,'textExtents':text_count,'resolvingRelativeLinks':links,'scope':'Sequential headless source/resource/finite-presentation inspection; no browser/native/query acceptance.'},sort_keys=True))
