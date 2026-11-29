"""Read-only XML/HTML/JSON inspection of the fixed opt-in v2 closure."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
from collections import Counter
import json,re,math,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2]
pack=root/'docs/ui/room-review/six-form-comparison-v2-r3'
r2=root/'docs/ui/room-review/six-form-comparison-v2-r2'
old=root/'docs/ui/room-review/six-form-comparison'
expected=sorted(['.gitattributes','NOTICE.txt','geometry.json','index.html','layout.json','local-evidence.json','provenance.json','source-ledger.json']+[f'plans/form-{i:02d}.svg' for i in range(1,7)])
assert sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())==expected
load=lambda path:json.loads(path.read_text())
provenance=load(pack/'provenance.json');closure=provenance['portableClosure']
assert closure['fileCount']==14 and sorted([f['path'] for f in closure['outputs']]+[closure['self']])==expected
for f in closure['outputs']:
 data=(pack/f['path']).read_bytes();assert len(data)==f['bytes'] and sha256(data).hexdigest()==f['sha256']
for name in ['geometry.json','local-evidence.json','source-ledger.json','.gitattributes']:
 assert (pack/name).read_bytes()==(old/name).read_bytes()
assert provenance['presentation']['browserLayoutReviewed'] is False
assert provenance['presentation']['geometryPositionsChanged'] is False
assert provenance['presentation']['worldQueryTolerancesChanged'] is False
assert provenance['presentation']['revision']==3 and provenance['presentation']['diagramRevision']==2
assert provenance['visualResources']==[]
assert all(provenance['guarantees'][k] is False for k in ['artistArrangementAdopted','campaignPlacementProved','sourceEntryBound','nativeProviderProved','renderedGeometryProved','authoredGameplayProved'])

class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.links=[];self.regions=[];self.path_regions=[];self.keys=[];self.described=[];self.script=0;self.tables=0
 def handle_starttag(self,tag,attributes):
  a=dict(attributes)
  assert not any(k.lower().startswith('on') for k in a)
  assert tag not in ['script','iframe','object','embed','img','form','input']
  if 'id' in a:self.ids.append(a['id'])
  if 'href' in a:self.links.append(a['href'])
  if 'aria-describedby' in a:self.described.extend(a['aria-describedby'].split())
  if 'aria-labelledby' in a:self.described.extend(a['aria-labelledby'].split())
  if a.get('class')=='query-plan-scroll':self.regions.append(a)
  if a.get('class')=='table-wrap ordered-path-scroll':self.path_regions.append(a)
  if 'data-legend-key' in a:self.keys.append(a['data-legend-key'])
  if tag=='table':self.tables+=1
page=Page();html=(pack/'index.html').read_text();page.feed(html)
assert len(set(page.ids))==len(page.ids)
assert len(page.regions)==6 and all(a['tabindex']=='0' and a['role']=='region' for a in page.regions)
assert len(page.path_regions)==6 and all(a['tabindex']=='0' and a['role']=='region' and a['aria-label'].endswith(' ordered local path records') for a in page.path_regions)
assert len(page.keys)==42 and all(value in page.ids for value in page.described)
for link in page.links:
 if link.startswith('#'):assert link[1:] in page.ids
 else:assert link in expected and (pack/link).is_file()
assert re.search(r'\.query-plan-scroll>svg\{[^}]*width:1000px;min-width:1000px;max-width:none;height:580px',html)
assert 'code,figcaption,.small{font-size:14px}' in html
assert '.ordered-path-scroll table.local-paths{min-width:920px}' in html
assert '.ordered-path-scroll td:nth-child(3) code{white-space:nowrap;overflow-wrap:normal}' in html
assert re.findall(r'<table class="local-paths">[\s\S]*?</table>',html)==re.findall(r'<table class="local-paths">[\s\S]*?</table>',(r2/'index.html').read_text())
layouts=load(pack/'layout.json');local=load(pack/'local-evidence.json');geometry=load(pack/'geometry.json')
assert layouts['identity']==geometry['identity']==local['identity']==provenance['identity']
assert layouts['presentation']['plottedFontPx']==14 and layouts['presentation']['ordinaryTextMinimumPx']==14
assert layouts['forms']==load(r2/'layout.json')['forms']
NS='{http://www.w3.org/2000/svg}'
counts=Counter()
def overlap(a,b):return a['x']<b['x']+b['width'] and a['x']+a['width']>b['x'] and a['y']<b['y']+b['height'] and a['y']+a['height']>b['y']
def point_segment_distance(p,a,b):
 dx=b['x']-a['x'];dy=b['y']-a['y'];den=dx*dx+dy*dy
 t=max(0,min(1,((p['x']-a['x'])*dx+(p['y']-a['y'])*dy)/den)) if den else 0
 return math.hypot(p['x']-a['x']-t*dx,p['y']-a['y']-t*dy)
def segment_distance(a,b,c,d):
 turn=lambda p,q,r:(q['x']-p['x'])*(r['y']-p['y'])-(q['y']-p['y'])*(r['x']-p['x'])
 if turn(a,b,c)*turn(a,b,d)<0 and turn(c,d,a)*turn(c,d,b)<0:return 0
 return min(point_segment_distance(a,c,d),point_segment_distance(b,c,d),point_segment_distance(c,a,b),point_segment_distance(d,a,b))
def trim(a,b,length):
 distance=math.hypot(b['x']-a['x'],b['y']-a['y'])
 return b if distance<=length else {'x':a['x']+(b['x']-a['x'])*length/distance,'y':a['y']+(b['y']-a['y'])*length/distance}
leader_marker_checks=leader_pair_checks=0

for i,layout in enumerate(layouts['forms']):
 assert (pack/f'plans/form-{i+1:02d}.svg').read_bytes()==(r2/f'plans/form-{i+1:02d}.svg').read_bytes()
 svg=ET.parse(pack/f'plans/form-{i+1:02d}.svg').getroot();before=ET.parse(old/f'plans/form-{i+1:02d}.svg').getroot()
 assert svg.attrib['width']=='1000' and svg.attrib['height']=='580' and svg.attrib['viewBox']=='0 0 1000 580'
 for key in ['data-origin-x','data-origin-y','data-pixels-per-metre','data-local-floor-h']:assert svg.attrib[key]==before.attrib[key]
 for cls in ['qp-support','qp-blocker','qp-reserved','qp-bounds']:
  a=[x.attrib for x in svg.iter(NS+'rect') if x.attrib.get('class')==cls]
  b=[x.attrib for x in before.iter(NS+'rect') if x.attrib.get('class')==cls]
  assert a==b;counts[cls]+=len(a)
 ids={x.attrib['id'] for x in svg.iter() if 'id' in x.attrib}
 for element in svg.iter():
  assert element.tag not in {NS+x for x in ['script','foreignObject','image','use']}
  for k,value in element.attrib.items():
   assert not k.lower().startswith('on')
   if k in ['x','y','x1','x2','y1','y2','width','height','cx','cy','r']:assert math.isfinite(float(value))
   for ref in re.findall(r'url\(#([^)]+)\)',value):assert ref in ids
 font_sizes=[int(n) for n in re.findall(r'font:(?:600 )?(\d+)px',svg.find(NS+'style').text)]
 assert font_sizes and min(font_sizes)>=14
 callouts=layout['callouts'];labels=[x for x in svg.iter(NS+'g') if 'data-label-key' in x.attrib]
 assert len(labels)==len(callouts)
 assert [x.attrib['data-label-key'] for x in labels]==[c['key'] for c in callouts]
 p=layout['projection']
 for c in callouts:
  q=c['localPoint'];assert c['marker']=={'x':p['originX']+p['pixelsPerMetre']*q['x'],'y':p['originY']-p['pixelsPerMetre']*q['y']}
  assert c['leader'][0]==c['marker'] and c['text']['fontPx']==14
  assert c['box']['x']>=620 and c['box']['x']+c['box']['width']<=692
  for other in callouts:
   if other is not c:assert not overlap(c['box'],other['box'])
   m=other['marker'];assert not overlap(c['box'],{'x':m['x']-4,'y':m['y']-4,'width':8,'height':8})
 drawn={e.attrib['data-callout-key']:[{'x':float(q.split(',')[0]),'y':float(q.split(',')[1])} for q in e.attrib['points'].split()] for e in svg.iter(NS+'polyline') if e.attrib.get('class')=='qp-leader'}
 assert set(drawn)=={c['key'] for c in callouts}
 for c in callouts:
  assert drawn[c['key']]==c['leader']
  assert 0<c['routingExpandedNodes']<=65536
  for other in callouts:
   if c['marker']==other['marker']:continue
   for a,b in zip(drawn[c['key']],drawn[c['key']][1:]):
    assert point_segment_distance(other['marker'],a,b)>=6-1e-7
    leader_marker_checks+=1
 for j,c in enumerate(callouts):
  for other in callouts[j+1:]:
   for u,(a,b) in enumerate(zip(drawn[c['key']],drawn[c['key']][1:])):
    for v,(p,q) in enumerate(zip(drawn[other['key']],drawn[other['key']][1:])):
     aa=a;pp=p
     if u==v==0 and c['marker']==other['marker']:aa=trim(a,b,6);pp=trim(p,q,6)
     assert segment_distance(aa,b,pp,q)>=3-1e-7
     leader_pair_checks+=1
 counts['callouts']+=len(callouts)
assert counts=={'qp-support':43,'qp-blocker':242,'qp-reserved':7,'qp-bounds':6,'callouts':42}
print(json.dumps({'scope':'headless XML/HTML/JSON and declared CSS/layout bounds; no actual-browser/glyph/native claim','files':14,'forms':6,'focusableRegions':6,'orderedPathRegions':6,'minimumPathTableCssWidth':920,'legendEntries':len(page.keys),'localLinks':len(page.links),'tables':page.tables,'minimumPlottedFontCssPxAtFixedScale':14,'leaderMarkerChecks':leader_marker_checks,'leaderPairChecks':leader_pair_checks,**counts},sort_keys=True))
