"""Independent finite presentation/HTML/closure checks, not room queries or browser layout."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from math import isfinite,hypot
import json,re,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2]
pack=root/'docs/ui/room-review/catalogue-report-first-laf-v1'
def load(p):return json.loads((pack/p).read_text(encoding='utf-8'))
checks=0
def yes(ok,detail=''):
 global checks
 assert ok,detail;checks+=1
def near(a,b):yes(abs(a-b)<1e-8,(a,b))  # SVG layout roundoff, never a query tolerance.
ledger,layout,form,overview=[load(p) for p in ['provenance.json','layout.json','data/lost-and-found.json','data/overview.json']]
files=sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())
yes(files==sorted([r['path'] for r in ledger['resources']]+['provenance.json']));yes(len(files)==10)
for p in pack.rglob('*'):
 yes(not p.is_symlink() and p.resolve().is_relative_to(pack.resolve()))
 if p.is_file():yes(p.stat().st_nlink==1)
for r in ledger['resources']:
 b=(pack/r['path']).read_bytes();yes(len(b)==r['bytes']);yes(sha256(b).hexdigest()==r['sha256'])
yes(sha256((pack/'data/lost-and-found.json').read_bytes()).hexdigest()=='4b108e661ee253accd3d571c1e379b33be5806d4172759c47ade8c12e085c302')
yes(sha256((pack/'data/overview.json').read_bytes()).hexdigest()=='025296ff086b47bccf762bbc6b1403780434e744251e508229661fd69e828489')
yes(overview['counts']['forms']==14 and len(overview['levels'])==9)
yes([overview['sourceCoverage'][k] for k in ['artReferences','passageDispositions','sourceExits','sourceEffects','directAliases','physicalRoots','protectedRelations']]==[187,245,688,950,15,172,42])
yes([overview['counts'][k] for k in ['checkedBodyPaths','checkedFullLanePaths']]==[202,196])
yes(ledger['coverage']['formPages']==1 and not ledger['visualFilesAdopted'])
yes(not ledger['claims']['nativeMovementProved'] and not ledger['claims']['renderedGameProved'])
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True);self.links=[];self.regions=[];self.records=[];self.current=None;self.cell=-1;self.svg_ids=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);yes(tag not in ['script','iframe','img','object','embed']);yes(not any(k.lower().startswith('on') for k in a))
  for k in ['href','src']:
   if k in a:self.links.append(a[k])
  if 'url(' in str(a):yes(all(s.startswith('#') for s in re.findall(r'url\(([^)]+)\)',str(a))))
  if a.get('class','').startswith('scroll-region'):
   yes(a.get('tabindex')=='0' and a.get('role')=='region' and bool(a.get('aria-label')));self.regions.append(a)
  if tag=='tr' and 'data-record-id' in a:self.current={'attrs':a,'cells':[],'pointIndices':[]};self.records.append(self.current);self.cell=-1
  if tag=='td' and self.current:self.cell+=1;self.current['cells'].append('')
  if 'data-point-index' in a and self.current:self.current['pointIndices'].append(int(a['data-point-index']))
  if 'data-layout-text-id' in a:self.svg_ids.append(a['data-layout-text-id'])
 def handle_endtag(self,tag):
  if tag=='tr':self.current=None
 def handle_data(self,text):
  if self.current and self.cell>=0:self.current['cells'][self.cell]+=text
pages={p:Page((pack/p).read_text(encoding='utf-8')) for p in files if p.endswith('.html')}
yes(sorted(pages)==['forms/lost-and-found.html','index.html'])
links=0
for path,page in pages.items():
 text=(pack/path).read_text(encoding='utf-8')
 yes('font-size:14px' in text and 'font:16px' in text and 'min-width:1080px' in text)
 yes('white-space:nowrap' in text and 'overflow-x:auto' in text and ':focus-visible' in text)
 for link in page.links:
  u=urlsplit(link);yes(not u.scheme and not u.netloc and not u.query)
  target=(pack/Path(path).parent/unquote(u.path)).resolve();yes(target.is_relative_to(pack.resolve()))
  yes(target.relative_to(pack.resolve()).as_posix() in files);links+=1
yes(len(pages['forms/lost-and-found.html'].records)==40)
records=pages['forms/lost-and-found.html'].records
for prefix,paths,offset in [('B',form['local']['ordinaryPaths'],0),('F',form['local']['fullLanePaths'],20)]:
 yes(len(paths)==20)
 for i,p in enumerate(paths):
  row=records[offset+i];a=row['attrs'];yes(a['data-record-id']==f'{prefix}{i+1:02}');yes(int(a['data-source-index'])==i)
  yes(json.loads(a['data-points'])==p['points']);yes(row['pointIndices']==list(range(len(p['points']))))
  for v in [p['fromAnchorId'],p['toAnchorId'],p['localFloorId']]:yes(v in row['cells'][1])
  yes(p['status'] in row['cells'][3]);yes(json.dumps(p['diagnosticCodes'],separators=(',',':')) in row['cells'][3])
laf=(pack/'forms/lost-and-found.html').read_text(encoding='utf-8')
for source_id in ['TheLostAndFound:exit:0','TheLostAndFound:exit:1','TheLostAndFound:effect:0','port.public-front','UNBUILT_PUBLIC_AISLE_AND_STAFF_SUPPORT']:yes(source_id in laf)
yes(len(form['local']['ports'])==1 and form['local']['ports'][0]['sourceExitIds']==['TheLostAndFound:exit:0','TheLostAndFound:exit:1'])
def finite(x):
 if isinstance(x,(int,float)):yes(isfinite(x))
 elif isinstance(x,dict):
  for v in x.values():finite(v)
 elif isinstance(x,list):
  for v in x:finite(v)
def overlap(a,b):return a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
def segment_distance(p,a,b):
 dx,dy=b['x']-a['x'],b['y']-a['y'];d=dx*dx+dy*dy
 t=max(0,min(1,((p['x']-a['x'])*dx+(p['y']-a['y'])*dy)/d)) if d else 0
 return hypot(p['x']-a['x']-t*dx,p['y']-a['y']-t*dy)
for p in layout['plans']:
 finite(p);raw=(pack/p['resourcePath']).read_text(encoding='utf-8');yes(raw in laf)
 svg=ET.fromstring(raw);nodes=list(svg.iter());get=lambda attr:{n.attrib[attr]:n for n in nodes if attr in n.attrib}
 yes(svg.attrib['viewBox']=='0 0 1000 660' and svg.attrib['width']=='1000' and svg.attrib['height']=='660')
 yes('fill:none' in raw and 'data-role="unfilled-query-extent"' in raw)
 yes(('Body slice only.' if p['profile']=='body' else 'Above slice: dashed') in raw)
 near(p['slice']['minH'],0);near(p['slice']['maxH'],1.75 if p['profile']=='body' else 2.4)
 yes(p['body']=={'heightM':1.75,'radiusM':.25});near(p['declaredLane']['heightM'],2.4)
 near(p['higherBand']['minH'],2.47);near(p['higherBand']['maxH'],3.1)
 pr=p['projection'];point=lambda q:{'x':pr['originX']+q['x']*pr['pixelsPerMetre'],'y':pr['originY']-q['y']*pr['pixelsPerMetre']}
 def box(b):return {'x':point({'x':b['min']['x'],'y':b['max']['y']})['x'],'y':point({'x':b['min']['x'],'y':b['max']['y']})['y'],'width':(b['max']['x']-b['min']['x'])*pr['pixelsPerMetre'],'height':(b['max']['y']-b['min']['y'])*pr['pixelsPerMetre']}
 yes(len(p['supports'])==1 and len(p['blockers'])==367)
 for s in p['supports']:
  node=get('data-support-id')[s['id']];yes(s['bounds']==form['query']['geometry']['supports'][0]['bounds'])
  for k,v in box(s['bounds']).items():near(s['svg'][k],v);near(float(node.attrib[k]),v)
 shown=get('data-blocker-id')
 for b in p['blockers']:
  should=b['positiveSliceOverlap'] or (p['profile']=='full-lane' and b['aboveSlice']);yes((b['id'] in shown)==should)
  for k,v in box(b['bounds']).items():near(b['svg'][k],v)
  if should:
   for k,v in box(b['bounds']).items():near(float(shown[b['id']].attrib[k]),v)
 for a in form['local']['anchors']:
  node=get('data-anchor-id')[a['anchorId']];yes(json.loads(node.attrib['data-local-point'])==a['position']);expected=point(a['position']);near(float(node.attrib['cx']),expected['x']);near(float(node.attrib['cy']),expected['y'])
 for c in p['callouts']:
  yes(c['marker']==point(c['localPoint']));yes(c['leader'][0]==c['marker']);yes(c['leader'][-1]['x']==c['box']['x'])
  for other in p['callouts']:
   if other['marker']==c['marker']:continue
   for a,b in zip(c['leader'],c['leader'][1:]):yes(segment_distance(other['marker'],a,b)>=6-1e-8)
 yes(next(c for c in p['callouts'] if c['key']=='A1')['samePlanPointKeys']==['A1','A2'])
 texts=get('data-layout-text-id');yes(len(texts)==len(p['texts'])==30)
 for i,t in enumerate(p['texts']):
  yes(''.join(texts[t['id']].itertext())==t['text']);near(float(texts[t['id']].attrib['font-size']),t['fontPx']);yes(t['fontPx']>=14)
  b=t['extent'];yes(b['x']>=0 and b['y']>=0 and b['x']+b['width']<=1000 and b['y']+b['height']<=660)
  for other in p['texts'][i+1:]:yes(not overlap(b,other['extent']))
 selected=p['selectedPath'];actual=form['local']['ordinaryPaths' if p['profile']=='body' else 'fullLanePaths'][selected['index']]
 yes(selected['points']==actual['points'] and selected['svgPoints']==[point(q) for q in actual['points']])
 poly=next(n for n in nodes if n.attrib.get('class')=='cp-witness');yes(json.loads(poly.attrib['data-local-points'])==actual['points'])
 yes([dict(zip(['x','y'],map(float,q.split(',')))) for q in poly.attrib['points'].split()]==selected['svgPoints'])
 for port in p['ports']:
  yes(port['localPoint']==form['local']['ports'][0]['position'] and not port['isolatedPlaneBodyReady'] and not port['sourceEntryBound'])
  node=get('data-port-id')[port['portId']];roles={n.attrib.get('data-role'):n for n in node}
  for role,ends in [('outer-mating-plane',port['plane']),('outward-normal-annotation',port['normalArrow']),('plane-to-inward-pad-annotation',port['inwardApproach']['line'])]:
   line=roles[role]
   for i,pt in enumerate(ends,1):near(float(line.attrib[f'x{i}']),pt['x']);near(float(line.attrib[f'y{i}']),pt['y'])
for i,c in enumerate(form['comparisons']['transforms']):
 yes(c['quarterTurn']==i and c['determinant']==1);yes(c['translation']['h']==i+2)
yes(form['campaign']['instanceCount']==0 and form['campaign']['sourceRouteBindingCount']==0)
print(json.dumps({'ok':True,'checks':checks,'resources':len(files),'htmlPages':len(pages),'resolvingRelativeLinks':links,'orderedRecords':40,'plans':2,'textExtents':60,'scope':'Headless finite presentation/source/resource inspection; no browser/readability/native query claim.'},sort_keys=True))
