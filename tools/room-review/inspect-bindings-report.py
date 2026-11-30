"""Independent UTF-8/HTML/XML/numeric closure inspection. No browser/font/native claim."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
from decimal import Decimal
import xml.etree.ElementTree as ET
import json,re,math,sys

root=Path(__file__).resolve().parents[2]
args=sys.argv[1:]
assert not args or len(args)==2 and args[0]=='--pack','Use inspect-bindings-report.py [--pack tmp/directory].'
pack=root/'docs/ui/room-review/bindings-report-first-v1' if not args else root/args[1]
pack=pack.absolute();assert pack.is_relative_to(root) and (not args or pack.is_relative_to(root/'tmp'))
checks=0
def check(ok,label):
 global checks
 checks+=1
 if not ok:raise AssertionError(label)
for p in [pack,*pack.parents]:
 if p==root.parent:break
 check(not p.is_symlink(),'No resource ancestor alias')
check(pack.resolve()==pack,'Exact pack path')
reference=json.loads((pack/'report.json').read_text(encoding='utf-8'))
expected=sorted([f['path'] for f in reference['resources']]+['report.json'])
check(len(expected)==12 and len(set(expected))==12,'Twelve distinct files')
actual=sorted(p.relative_to(pack).as_posix() for p in pack.rglob('*') if p.is_file())
check(actual==expected,'Exact portable file closure')
texts={}
for name in actual:
 p=pack/name;check(not p.is_symlink() and p.stat().st_nlink==1 and p.resolve().is_relative_to(pack),'Owned literal resource')
 raw=p.read_bytes();text=raw.decode('utf-8');check(text.encode('utf-8')==raw,'Exact UTF8')
 texts[name]=text
 if name!='report.json':
  metadata=next(f for f in reference['resources'] if f['path']==name)
  check(len(raw)==metadata['bytes'] and sha256(raw).hexdigest()==metadata['sha256'],'Resource bytes/hash '+name)

class Page(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.ids=set();self.links=[];self.rows=[];self.row=None;self.inpoint=False;self.point='';self.inpre=False;self.pre='';self.pres=[];self.scrollers=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);check(tag not in {'script','iframe','object','embed','foreignobject'},'No executable/foreign tag')
  check(not any(k.lower().startswith('on') for k,v in attrs),'No event handler attributes')
  if 'id' in a:self.ids.add(a['id'])
  for key in ['href','src','xlink:href']:
   if key in a:self.links.append(a[key])
  if 'table-scroll' in a.get('class','').split() or 'diagram-scroll' in a.get('class','').split():
   check(a.get('tabindex')=='0' and a.get('role')=='region' and bool(a.get('aria-label')),'Labelled focusable internal scroller');self.scrollers+=1
  if tag=='tr' and 'data-path-record' in a:self.row={'label':a['data-path-record'],'from':a['data-from-anchor-id'],'to':a['data-to-anchor-id'],'points':[]}
  if tag=='code' and 'point' in a.get('class','').split():self.inpoint=True;self.point=''
  if tag=='pre':self.inpre=True;self.pre=''
 def handle_data(self,text):
  if self.inpoint:self.point+=text
  if self.inpre:self.pre+=text
 def handle_endtag(self,tag):
  if tag=='code' and self.inpoint:
   check(self.row is not None,'Point belongs to a record');self.row['points'].append(self.point);self.inpoint=False
  if tag=='tr' and self.row is not None:self.rows.append(self.row);self.row=None
  if tag=='pre' and self.inpre:self.pres.append(self.pre);self.inpre=False

pages={}
for name in actual:
 if name.endswith('.html'):
  page=Page();page.feed(texts[name]);pages[name]=page
check(len(pages)==4,'Exactly four HTML pages')
svg=ET.fromstring(texts['shared-template.svg']);ns={'s':'http://www.w3.org/2000/svg'}
check(svg.tag=='{http://www.w3.org/2000/svg}svg','SVG namespace')
svg_ids=set()
for el in svg.iter():
 tag=el.tag.rsplit('}',1)[-1]
 check(tag.lower() not in {'script','foreignobject','iframe','object'},'No SVG executable tag')
 check(not any(k.rsplit('}',1)[-1].lower().startswith('on') for k in el.attrib),'No SVG event attrs')
 if 'id' in el.attrib:svg_ids.add(el.attrib['id'])
 check(not any(k.rsplit('}',1)[-1] in {'href','src'} for k in el.attrib),'No SVG external resource link')
 if tag=='text':
  value=''.join(el.itertext());width=len(value)*(11 if 'heading' in el.get('class','').split() else 9)
  x=float(el.get('x'));y=float(el.get('y'));anchor=el.get('text-anchor','start')
  left=x-width if anchor=='end' else x-width/2 if anchor=='middle' else x
  check(left>=0 and left+width<=1040 and 20<=y<=876,'Conservative text extent, not a font/browser measurement')
check(svg.get('aria-label')==reference['presentation']['title'],'Escaped SVG attribute roundtrip')
check(all(v in svg_ids for v in svg.get('aria-labelledby').split()),'SVG accessible IDs resolve')
links=0
for name,page in pages.items():
 for url in page.links:
  check(not any(c in url.split('#')[0] for c in ':?%&\\'),'Literal local URL only')
  parts=url.split('#');check(len(parts)<=2,'At most one fragment');target=parts[0] or name
  check(target in expected,'Local target exists')
  if len(parts)>1 and parts[1]:check(parts[1] in (pages[target].ids if target in pages else svg_ids if target.endswith('.svg') else set()),'Fragment resolves')
  links+=1
check(not re.search(r'@import|url\s*\(|@font-face',texts['report.css'],re.I),'CSS has no network resource')
check('width:1040px;height:880px;max-width:none' in texts['report.css'],'Native diagram size, internal pan')
check('min-width:1060px' in texts['report.css'] and 'white-space:pre;overflow-wrap:normal' in texts['report.css'],'Ordered points/words internal scrolling')

models={k:json.loads(texts['data/'+k+'.json'],parse_float=Decimal) for k in ['overview','template','cooling','tallow']}
for key,model in models.items():
 check(model['modelId']==reference['models'][key]['modelId'],'Exact model ID')
 check(sha256(texts['data/'+key+'.json'].encode()).hexdigest()==reference['models'][key]['sha256'],'Exact model bytes')
t=models['template'];g=t['query']['geometry'];layout=json.loads(texts['layout.json']);floor=t['floorContext']['localFloors'][0]
selected=[b for b in g['blockers'] if b['bounds']['min']['h']<floor['surfaceH']+Decimal('1.75') and b['bounds']['max']['h']>floor['surfaceH']]
check(len(g['supports'])==len(layout['supports'])==3,'Three finite supports')
check(len(g['blockers'])==702 and len(selected)==len(layout['blockers'])==82,'Actual body-height blockers')
check([b['id'] for b in selected]==[b['id'] for b in layout['blockers']],'Blocker source order')
check(layout['slice']['interval']==[0,1.75] and layout['slice']['bodyRadiusM']==.25,'Body interval and radius')
check(layout['cssScale']==1 and layout['minimumLabelCssPx']==14,'Declared scale/text floor only')
def project(p):return 360+float(p['x'])*70,680-float(p['y'])*70
def class_nodes(name):return [e for e in svg.iter() if e.get('class')==name]
for cls,records in [('support',g['supports']),('blocker',selected),('reserve',t['sourceForm']['reservedZones'])]:
 elements=class_nodes(cls);check(len(elements)==len(records),'Exact finite '+cls+' node count')
 for el,record in zip(elements,records):
  b=record['bounds'];x,y=project({'x':b['min']['x'],'y':b['max']['y']})
  values={'x':x,'y':y,'width':float(b['max']['x']-b['min']['x'])*70,'height':float(b['max']['y']-b['min']['y'])*70}
  for key,value in values.items():check(math.isclose(float(el.get(key)),value,abs_tol=.0000011),'SVG presentation rounding only '+cls+'/'+key)
for glyph in layout['glyphs']:
 original=next(a for a in t['sourceForm']['anchors'] if a['anchorId']==glyph['id']) if glyph['kind']=='anchor' else next(p for p in t['sourceForm']['ports'] if p['portId']==glyph['id'])
 check(json.loads(json.dumps(glyph['position']),parse_float=Decimal)==original['position'],'Measured marker unmoved')
 x,y=project(original['position']);check(math.isclose(glyph['screen']['x'],x,abs_tol=1e-9) and math.isclose(glyph['screen']['y'],y,abs_tol=1e-9),'Exact matrix marker')
 check(glyph['label'] in ''.join(svg.itertext()),'Complete short-label key')
check(len(layout['glyphs'])==8,'Six anchors and two planes')
check(t['sourceForm']['anchors'][-1]['position']['h']==3 and t['ordinaryTemplateEvidence']['anchors'][-1]['bodyReady'] is False,'Overhead marker stays unsupported')
check(len(t['fullOwnSideLanes'])==2 and all(l['heightM']==Decimal('2.4') and l['widthM']==1 and not l['isolatedPlaneBodyReady'] for l in t['fullOwnSideLanes']),'Full own-side heights separate')
check(all(z['contents']==[] for z in t['sourceForm']['reservedZones']),'Empty reserves')

records=t['ordinaryTemplateEvidence']['paths'];rows=pages['template.html'].rows
check(len(records)==len(rows)==20,'Twenty records counted once')
point_count=0
for index,(record,row) in enumerate(zip(records,rows)):
 check(row['label']=='L'+str(index+1).zfill(2) and row['from']==record['fromAnchorId'] and row['to']==record['toAnchorId'],'Producer record order/identity')
 check(len(row['points'])==len(record['points']),'Every ordered point present')
 for n,(value,point) in enumerate(zip(row['points'],record['points'])):
  match=re.fullmatch(r'(\d+): \(([^,]+), ([^,]+), ([^)]+)\)',value);check(match is not None and int(match[1])==n+1,'Ordered point label')
  check([Decimal(match[j]) for j in [2,3,4]]==[point['x'],point['y'],point['h']],'Exact unrounded x/y/h values');point_count+=1
poly=class_nodes('ordinary');check(len(poly)==1,'Only one path example')
check(json.loads(poly[0].get('data-local-points'),parse_float=Decimal)==records[0]['points'],'SVG example preserves full point order')
screen=[tuple(float(v) for v in word.split(',')) for word in poly[0].get('points').split()]
check(len(screen)==len(records[0]['points']),'No shortcut/removed path point')
for p,q in zip(screen,records[0]['points']):
 expected_point=project(q);check(all(math.isclose(a,b,abs_tol=.0000011) for a,b in zip(p,expected_point)),'Ordered projected point')

c=models['cooling'];s=models['tallow']
check([a['sourceRow']['toContentId'] for a in c['scopedPortAssociations']]==['TheTallowStore','TheKillingFloor'],'Cooling destinations')
check([a['sourceRow']['toContentId'] for a in s['scopedPortAssociations']]==['TheCandleWorks','TheCooling'],'Tallow destinations')
check(c['identity']['sourceContext']['contextId']!=s['identity']['sourceContext']['contextId'],'Distinct physical/source contexts')
for key,model in [('cooling',c),('tallow',s)]:
 check(model['floorContext']['assemblyFloorMappings']==[] and model['floorContext']['nativeFloorMappings']==[],'No floor mappings')
 check(model['authoringSourceRecord']['source']['fullOriginalText'] in pages[key+'.html'].pres,'Original source text escaped/roundtrips exactly')
 check(model['sourceEvents']==[] and model['guarantees']['sourceEffectsExecuted'] is False,'No source effects/events')
check(any('REST_TIME' in e['source'] for e in c['authoringSourceRecord']['indexedEntryEffects']),'Cooling rest evidence')
core=s['authoringSourceRecord']['coreFindBehavior'];check(core['records'][0]['min']==7 and core['records'][0]['max']==12 and core['records'][0]['fresh'] is True,'Tallow find facts')
check(any(json.loads(pre)==core for pre in pages['tallow.html'].pres if pre.startswith('{') and 'eligibilityAndTakeFunctions' in pre),'CORE JSON escaped/roundtrips')
check(reference['coverage']['sharedOrdinaryTemplatePaths']==20 and reference['coverage']['sharedFullOwnSideLanes']==2,'No doubled query evidence')
check(len(reference['coverage']['pendingSourcePageIds'])==15 and len(reference['coverage']['pendingTemplatePageIds'])==15,'Other report pages pending')
print(json.dumps({'ok':True,'checks':checks,'resources':len(actual),'htmlPages':len(pages),'svgFiles':1,'localLinks':links,'orderedRecords':len(rows),'orderedPoints':point_count,
 'finiteSupports':len(g['supports']),'bodyHeightBlockers':len(selected),'calloutLabels':len(layout['glyphs']),'textExtentMethod':'Conservative character widths only; not installed-font or browser measurement.',
 'browserLayoutObserved':False,'nativeMovementProved':False},sort_keys=True))
