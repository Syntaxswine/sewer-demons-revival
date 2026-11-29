"""Read-only XML/HTML/JSON inspection of the fixed opt-in v2 closure."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
from collections import Counter
import json,re,math,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2]
pack=root/'docs/ui/room-review/six-form-comparison-v2'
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
assert provenance['visualResources']==[]
assert all(provenance['guarantees'][k] is False for k in ['artistArrangementAdopted','campaignPlacementProved','sourceEntryBound','nativeProviderProved','renderedGeometryProved','authoredGameplayProved'])

class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.links=[];self.regions=[];self.keys=[];self.described=[];self.script=0;self.tables=0
 def handle_starttag(self,tag,attributes):
  a=dict(attributes)
  assert not any(k.lower().startswith('on') for k in a)
  assert tag not in ['script','iframe','object','embed','img','form','input']
  if 'id' in a:self.ids.append(a['id'])
  if 'href' in a:self.links.append(a['href'])
  if 'aria-describedby' in a:self.described.extend(a['aria-describedby'].split())
  if 'aria-labelledby' in a:self.described.extend(a['aria-labelledby'].split())
  if a.get('class')=='query-plan-scroll':self.regions.append(a)
  if 'data-legend-key' in a:self.keys.append(a['data-legend-key'])
  if tag=='table':self.tables+=1
page=Page();html=(pack/'index.html').read_text();page.feed(html)
assert len(set(page.ids))==len(page.ids)
assert len(page.regions)==6 and all(a['tabindex']=='0' and a['role']=='region' for a in page.regions)
assert len(page.keys)==42 and all(value in page.ids for value in page.described)
for link in page.links:
 if link.startswith('#'):assert link[1:] in page.ids
 else:assert link in expected and (pack/link).is_file()
assert re.search(r'\.query-plan-scroll>svg\{[^}]*width:1000px;min-width:1000px;max-width:none;height:580px',html)
assert 'code,figcaption,.small{font-size:14px}' in html
layouts=load(pack/'layout.json');local=load(pack/'local-evidence.json');geometry=load(pack/'geometry.json')
assert layouts['identity']==geometry['identity']==local['identity']==provenance['identity']
assert layouts['presentation']['plottedFontPx']==14 and layouts['presentation']['ordinaryTextMinimumPx']==14
NS='{http://www.w3.org/2000/svg}'
counts=Counter()
def overlap(a,b):return a['x']<b['x']+b['width'] and a['x']+a['width']>b['x'] and a['y']<b['y']+b['height'] and a['y']+a['height']>b['y']
for i,layout in enumerate(layouts['forms']):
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
 counts['callouts']+=len(callouts)
assert counts=={'qp-support':43,'qp-blocker':242,'qp-reserved':7,'qp-bounds':6,'callouts':42}
print(json.dumps({'scope':'headless XML/HTML/JSON and declared CSS/layout bounds; no actual-browser/glyph/native claim','files':14,'forms':6,'focusableRegions':6,'legendEntries':len(page.keys),'localLinks':len(page.links),'tables':page.tables,'minimumPlottedFontCssPxAtFixedScale':14,**counts},sort_keys=True))
