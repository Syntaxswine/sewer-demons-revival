"""Four independent standing-reuse screens; one conditional unchanged-shell comparison."""
from pathlib import Path
from collections import Counter
from html import escape
import argparse,copy,hashlib,json,re,sys
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/standing-shortlist-v1'
ASSET=ROOT/'assets/room-archetypes/standing-shortlist-v1'
DOC=ROOT/'docs/art/room-archetypes/standing-shortlist-v1'
BASE='d99d04f11079b1a34b1e504bf55d87b0a5ca8d56'
ORIGINAL='0f3451fc69956d68219d75f6c40928527c88e0ae'
LEDGER='art-source/room-archetypes/tomb-islet-v1/source-art-catalogue.json'
CONTROL={'source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v17.json','docs/contracts/room-reuse-standing-shortlist-v1.md'}
import importlib.util
_spec=importlib.util.spec_from_file_location('artist_frozen_reuse_helpers',Path(__file__).resolve().parents[1]/'reuse_shortlist/study.py')
prior=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(prior)
prior.LEDGER=LEDGER
prior.CONTROL=CONTROL
prior.ROOT=ROOT
CLASSES={'exact-shell-candidate','fixed-module-configuration-candidate','protected-unsupported-no-fit'}
IDS=['TheCurdworks','TheDrumStore','TheCrawl','TheStillFont']
DONOR='processing.tall-dry-pump-hall'
def need(v,m):
 if not v:raise ValueError(m)
def sha(data):return hashlib.sha256(data).hexdigest()
def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8-sig'))
def ref(p):
 p=str(p).replace('\\','/');b=(ROOT/p).read_bytes()
 return dict(path=p,sha256=sha(b.replace(b'\r\n',b'\n') if p in CONTROL else b))
def dump(p,v):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,indent=2,ensure_ascii=False,allow_nan=False)+'\n',encoding='utf-8',newline='\n')
def input_hash(p,raw):return sha(raw.replace(b'\r\n',b'\n') if p in CONTROL else raw)
def inputs():
 frozen=read(SRC.relative_to(ROOT)/'frozen-inputs.json');need(len(frozen['files'])==1023,'FROZEN_COUNT')
 for f in frozen['files']:need(sha((ROOT/f['path']).read_bytes())==f['sha256'],'FROZEN_BYTES '+f['path'])
 for f in read(SRC.relative_to(ROOT)/'input-ledger.json')['refs']:
  need(f['path'] in CONTROL and f['readPolicy']=='explicit-generated-control-crlf-to-lf-read-v1','READ_POLICY')
  need(input_hash(f['path'],(ROOT/f['path']).read_bytes())==f['sha256'],'FIXED_INPUT '+f['path'])
def independent(ids,cat,design,resolve):
 places={p['contentId']:p for p in cat['places']}
 need(len(ids)==4 and len(set(ids))==4 and all(i in places for i in ids),'FOUR_CANONICAL_PLACES')
 roots=[resolve(i)[0] for i in ids]
 need(all(i==r for i,r in zip(ids,roots)) and len(set(roots))==4,'DETAIL_NOT_NEW_ROOT')
 measured={resolve(x['contentId'])[0] for x in design['contentBindings'] if x['archetypeId']}
 need(not measured.intersection(roots),'ROOT_ALREADY_MEASURED')
 excluded={x['contentId'] for x in read('art-source/room-archetypes/reuse-shortlist-v1/choices.json')['candidates']}|{'TheTombIsland','TheReflection'}
 need(not excluded.intersection(roots),'PREVIOUS_COMPARISON_NOT_NEW')
 levels={places[i]['levelId'] for i in ids}
 need(levels<={'L1','L2','L3','L4'} and len(levels)>=2,'SOURCE_LEVEL_SPAN')
 return roots
def core_data():
 path='src/sewer-demons.twee';raw=prior.original_file(path).read_bytes();lines=raw.decode('utf-8').splitlines(keepends=True)
 def span(a,b):
  text=''.join(lines[a:b]);return dict(path=path,startLine=a+1,endLine=b,sha256=sha(text.encode('utf-8')),text=text)
 functions=[]
 for name in ['cheeseShift','eatCheese','gainCoins','eligibleFinds','pickFind','takeFind']:
  a=next(i for i,l in enumerate(lines) if l.startswith('setup.'+name+' = function'))
  b=next(i+1 for i in range(a+1,len(lines)) if lines[i].startswith('};'))
  functions.append(dict(name=name,source=span(a,b)))
 a=next(i for i,l in enumerate(lines) if 'room: "TheStillFont"' in l)
 b=next(i+1 for i in range(a,len(lines)) if lines[i].rstrip().endswith('},'))
 text=''.join(lines[a:b]);fresh=re.search(r'\bfresh:\s*(true|false)',lines[a])
 find=dict(contentId='TheStillFont',flag='fontLooted',type='coins',min=int(re.search(r'\bmin:\s*(\d+)',text).group(1)),max=int(re.search(r'\bmax:\s*(\d+)',text).group(1)),
  freshFieldPresent=bool(fresh),fresh=fresh.group(1)=='true' if fresh else None,source=span(a,b),trigger='original encounter goodfind action, not entry or optional invented pickup')
 need((find['min'],find['max'],find['freshFieldPresent'])==(4,7,False),'FONT_FIND_SOURCE')
 reset=next(i for i,l in enumerate(lines) if l.startswith('<<set $fontLooted to false>>'))
 a=next(i for i,l in enumerate(lines) if l.startswith('<<elseif _enc is "goodfind">>'))
 b=next(i for i in range(a+1,len(lines)) if lines[i].startswith('<<elseif _enc '))
 return dict(originalFile=ref(f'source/original/twine/{ORIGINAL}/{path}'),functions=functions,fontFind=find,fontFlagInitializer=span(reset,reset+1),goodfindActionBranch=span(a,b),
  curdworksWorkModeCalls=['setup.cheeseShift("light")','setup.cheeseShift("hard")','setup.cheeseShift("inkind")'],implemented=False,
  limits=['Exact original code records, never executed by this study. Coinrot/gainCoins and inkind/eatCheese remain original dependencies.','Room-passage effect rows are not the complete original mechanics. The font CORE find is separate from its learning/reflection and descriptive flag branches.'])
def selected_module_cost(form):
 q=ROOT/form['geometryRef']['path'];manifest=read((q.parent/'visual-manifest.json').relative_to(ROOT));entry=ROOT/manifest['visualEntry'];g=json.loads(entry.read_text(encoding='utf-8'))
 names=['paving.metre','threshold.1200'];rows=[];ranges=[]
 for name in names:
  ix=next(i for i,m in enumerate(g['meshes']) if m.get('name')==name)
  for pindex,p in enumerate(g['meshes'][ix]['primitives']):
   for semantic,aid in [('indices',p['indices']),*sorted(p['attributes'].items())]:
    a=g['accessors'][aid];v=g['bufferViews'][a['bufferView']];sizes={5123:2,5125:4,5126:4};counts={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    element=sizes[a['componentType']]*counts[a['type']];stride=v.get('byteStride',element);start=v.get('byteOffset',0)+a.get('byteOffset',0);end=start+(a['count']-1)*stride+element
    path=prior.resolve_uri(entry,g['buffers'][v['buffer']]['uri']);raw=path.read_bytes()[start:end]
    rows.append(dict(moduleId=name,meshId=ix,primitiveId=pindex,semantic=semantic,accessorId=aid,buffer=ref(path.relative_to(ROOT)),byteRange=[start,end],sha256=sha(raw),componentType=a['componentType'],type=a['type'],count=a['count']))
    ranges.append((v['buffer'],start,end))
 selected=prior.merge_ranges(ranges);declared=sum(b['byteLength'] for b in g['buffers'])
 return dict(donorArchetypeId=form['archetypeId'],selectedExistingModuleNames=names,streams=rows,selectedExistingStreamBytes=selected,fullExistingDeclaredBackingBytes=declared,
  unselectedBytesRetainedByUnchangedEntry=declared-selected,fullEntryReferenceCost=prior.reference_cost(form),newGeometryProducedBytes=0,futureEncodedContainerBytes=None,
  futureUniqueGeometryBytes=None,futureSelectedMaterialClosureBytes=None,limits=['Measured existing stream selection only. Referencing the unchanged glTF still reaches ALL declared buffers/images; full entry cost is charged.','No new extraction/container, native module placement, material reassignment, instance or whole-shell reuse is produced. Future encoded byte counts remain null.'])
def build_model():
 inputs();choices=read(SRC.relative_to(ROOT)/'choices.json');cat=read('source/catalogue.json');selection=read('source/room-art-selection.json');design=read('assets/room-archetypes/catalogue-v17.json')
 ledger,entries,resolve=prior.alias_context();need((len(ledger['entries']),len(cat['passages']),len(design['archetypes']))==(187,245,20),'BASELINE_COUNTS')
 need(sum(bool(c['archetypeId']) for c in design['contentBindings'])==21,'EXISTING_BINDING_COUNT')
 independent([c['contentId'] for c in choices['candidates']],cat,design,resolve);costs=[prior.reference_cost(a) for a in design['archetypes']];candidates=[]
 for c in choices['candidates']:
  row=copy.deepcopy(c);row['source']=prior.source_data(c['contentId'],cat,selection,entries,resolve)
  row['source']['allPlaceOriginals']=[]
  for pid in row['source']['canonicalPlace']['passageIds']:
   p=next(x for x in cat['passages'] if x['passageId']==pid);b=prior.blocks(p['source']['path'])[pid];row['source']['allPlaceOriginals'].append(dict(passageId=pid,**b))
  row.update(levelId=row['source']['art']['levelId'],physicalBinding='unbound',sourceEffectsImplemented=False,queryWitnesses=[],floorMappings=dict(candidateLocal=None,realm=None,assembly=None,native=None))
  row['reservations']=[dict(feature=x,bounds=None,contents=[],measuredFit=None) for x in c['emptyReservations']]
  if c['contentId']=='TheCrawl':row.update(unknownInletPosition=None)
  if c['contentId']=='TheStillFont':row.update(allStandingConstructionImpossible=False,unchangedDrySumpFitProved=False)
  candidates.append(row)
 form=next(a for a in design['archetypes'] if a['archetypeId']==DONOR);author=read('assets/room-archetypes/pump-room-v1/authoring.json')
 detail=dict(contentId='TheCurdworks',status='conditional exact EMPTY shell only; no measured candidate or eligible L1 design',donorArchetypeId=DONOR,donorRecord=copy.deepcopy(form),
  donorMeasurements=author['dimensions'],donorAuthoringRef=ref('assets/room-archetypes/pump-room-v1/authoring.json'),geometryIdentity=form['geometryRef'],visualManifest=next(c['visualManifest'] for c in costs if c['archetypeId']==DONOR),
  currentDonorLevelIds=form['levelIds'],candidateLevelId='L1',currentL1BindingEligible=False,futureMetadataRevisionRequired=['levelIds','referenceContentIds','material-role compatibility and source associations require separate review'],
  geometryEdits=dict(dimensions=False,openings=False,roof=False,handedness=False,materials=False),diagramReference=dict(quarterTurn=0,translationM=dict(x=0,y=0,h=0),scale=1,mirror=False,nativeInstanceCreated=False),
  hypotheticalReturn=dict(sourceExitId='TheCurdworks:exit:0',targetPassageId='TheLarder',donorPortId='port.confluence',donorApproachAnchorId='approach.confluence',formalBinding=False),
  physicallyPresentUnmatchedFarAperture=dict(donorPortId='port.far-backflow',sourceExitId=None,targetPassageId=None,capAdded=False,formalBinding=False),
  physicalDoorCountRecovered=None,sourceExitCount=1,candidatePorts=[],candidateSupport=[],queryWitnesses=[],candidateLocalFloorId=None,realmFloorId=None,assemblyFloorId=None,nativeFloorId=None,
  donorLocalFloorId=author['localFloorId'],donorNamesAreProvenanceNotTargetAuthority=True,donorReservedZonesNotTransferred=True,
  originalDonorEffects=[e for e in cat['effects'] if e['passageId']=='ThePumpRoom'],sourceOriginalEffects=next(c for c in candidates if c['contentId']=='TheCurdworks')['source']['effects'],
  racksAislesWashClosureFitProved=False,bodyAfterContentsProved=False,exteriorSupportProved=False,sourceEntryBound=False,sourceEffectsImplemented=False,wholeFormReuseProved=False,performanceProved=False,
  newGeometryPayloadProducedBytes=0,futureUniqueEncodedGeometryBytes=None,futureEncodedMetadataBytes=None,referenceCost=next(c for c in costs if c['archetypeId']==DONOR),
  preferredOption='Conditional unchanged PumpRoom empty masonry shell as a candidate worth testing: its warm brick vault and generous working volume suit the curing workshop. This is a subjective/source-linked preference, not recovered scale or acceptance.',
  alternatives=[dict(archetypeId='dry-masonry-vaulted-bay',decision='Possible fixed paving/threshold vocabulary, but smaller chalk-lime side-bay appearance differs from the accepted warm rack workshop. Changed size/skin/roof/opening is configuration. No enlarged or recoloured LimeVault is supplied.')],
  downgradeRule='Any required cap, changed opening, roof, dimension, handedness or skin becomes configuration. If source/art rejects the present unmatched far aperture, do not silently cap it or invent another exit. Failed future contents/aisle/wash/closure fit is refusal or a separately reviewed configuration.',
  authority='Explanatory existing donor reference only. No native instance, new port/support, accepted binding, contents state, source ability, current L1 eligibility or query witness.')
 model=dict(schemaVersion=1,profile=choices['profile'],assignmentCommit=BASE,stage=choices['stage'],candidates=candidates,acceptedKitSelection=ref('source/room-archetype-selection-v17.json'),
  sourceCatalogue=ref('source/catalogue.json'),sourceCore=core_data(),sourceRelationsUnchanged=len(design['relations']),counts=dict(independentNewRoots=4,levels=4,detailedComparisons=1,initialScreens=3,existingTemplates=20,existingEmptySourceBindings=21,priorArtistPaths=1023),
  aliasPolicy='All15 direct alias declarations resolved transitively over187 entries; CrawlCleared is a state of Crawl, not a fifth location.',limits=choices['limits'])
 selected=selected_module_cost(form);validate(model,detail,selected,cat,design,resolve);cases=negatives(model,detail,selected,cat,design,resolve)
 return model,detail,dict(profile='existing-twenty-template-file-costs-v1',forms=costs,performanceMeasured=False),selected,prior.contexts(candidates,cat),cases
def validate(model,d,selected,cat,design,resolve):
 independent([c['contentId'] for c in model['candidates']],cat,design,resolve)
 need([c['contentId'] for c in model['candidates']]==IDS,'SOURCE_CHOICES')
 need(sum(c['comparisonStage']=='detailed-conditional' for c in model['candidates'])==1 and all(c['comparisonStage']=='initial-screen-only' for c in model['candidates'][1:]),'BOUNDED_STAGE')
 for c in model['candidates']:
  need(c['classification'] in CLASSES,'CLASSIFICATION');pids=c['source']['canonicalPlace']['passageIds'];text=''.join(b['text'] for b in c['source']['allPlaceOriginals'])
  need(all(w in text for w in c['sourceWitnesses']),'SOURCE_WITNESS '+c['contentId'])
  need(c['source']['outgoing']==[e for e in cat['exits'] if e['passageId'] in pids],'SOURCE_EXIT_DRIFT')
  need(c['source']['incoming']==[e for e in cat['exits'] if e.get('toContentId')==c['contentId'] and e.get('fromContentId')!=c['contentId']],'SOURCE_INCOMING_DRIFT')
  need(c['source']['effects']==[e for e in cat['effects'] if e['passageId'] in pids],'SOURCE_EFFECT_DRIFT')
  need(c['physicalBinding']=='unbound' and not c['sourceEffectsImplemented'] and c['queryWitnesses']==[],'PROPOSAL_AUTHORITY')
  need(all(v is None for v in c['floorMappings'].values()),'UNPROVED_FLOOR_MAP')
  need(all(z['bounds'] is None and z['measuredFit'] is None and z['contents']==[] for z in c['reservations']),'CONTENTS_NOT_MEASURED')
  if c['contentId']=='TheCrawl':
   need('on your hands and knees' in text and c['requiresLowTravel'] and c['classification']=='protected-unsupported-no-fit','LOW_BOTH_STATES_NOT_STANDING')
   need(c['unknownInletPosition'] is None,'UNKNOWN_CRAWL_INLET')
  if c['contentId']=='TheStillFont':need(c['allStandingConstructionImpossible'] is False and c['unchangedDrySumpFitProved'] is False,'FONT_NOT_UNIVERSAL_NOFIT')
 need(model['sourceCore']==core_data(),'CORE_SOURCE_DRIFT')
 form=next(a for a in design['archetypes'] if a['archetypeId']==DONOR)
 need(d['donorRecord']==form and d['geometryIdentity']==form['geometryRef'],'DONOR_RECORD_DRIFT')
 need(d['currentDonorLevelIds']==['L2'] and d['candidateLevelId']=='L1' and d['currentL1BindingEligible'] is False,'L2_FORM_NOT_L1_ELIGIBLE')
 if model['candidates'][0]['classification']=='exact-shell-candidate':need(not any(d['geometryEdits'].values()),'EDIT_REQUIRES_CONFIGURATION')
 t=d['diagramReference'];need(t['quarterTurn'] in [0,1,2,3] and t['scale']==1 and t['mirror'] is False and t['nativeInstanceCreated'] is False,'PROPER_DIAGRAM_REFERENCE')
 need(d['hypotheticalReturn']==dict(sourceExitId='TheCurdworks:exit:0',targetPassageId='TheLarder',donorPortId='port.confluence',donorApproachAnchorId='approach.confluence',formalBinding=False),'RETURN_IDENTITY')
 far=d['physicallyPresentUnmatchedFarAperture'];need(far==dict(donorPortId='port.far-backflow',sourceExitId=None,targetPassageId=None,capAdded=False,formalBinding=False),'PRESENT_FAR_APERTURE_UNMATCHED')
 need(d['physicalDoorCountRecovered'] is None and d['sourceExitCount']==1,'SOURCE_LINKS_NOT_DOOR_COUNT')
 need(all(d[k] is False for k in ['racksAislesWashClosureFitProved','bodyAfterContentsProved','exteriorSupportProved','sourceEntryBound','sourceEffectsImplemented','wholeFormReuseProved','performanceProved']),'UNMEASURED_AUTHORITY')
 need(all(d[k] is None for k in ['candidateLocalFloorId','realmFloorId','assemblyFloorId','nativeFloorId','futureUniqueEncodedGeometryBytes','futureEncodedMetadataBytes']),'UNMEASURED_FUTURE_OR_FLOOR')
 need(d['queryWitnesses']==d['candidatePorts']==d['candidateSupport']==[],'NO_NEW_PHYSICAL_EVIDENCE')
 need(d['sourceOriginalEffects']==model['candidates'][0]['source']['effects'],'NO_DONOR_EFFECT_TRANSFER')
 need(d['referenceCost']==prior.reference_cost(form),'REFERENCE_COST_DRIFT')
 need(selected==selected_module_cost(form),'SELECTED_COST_DRIFT')
 need(d['newGeometryPayloadProducedBytes']==0,'PROPOSAL_NO_GEOMETRY')
 return True
def negatives(model,detail,selected,cat,design,resolve):
 out=[]
 def attempt(name,expected,change):
  m,d,s=copy.deepcopy(model),copy.deepcopy(detail),copy.deepcopy(selected);change(m,d,s)
  try:validate(m,d,s,cat,design,resolve)
  except ValueError as e:need(str(e)==expected,'WRONG_REFUSAL '+name+' '+str(e));out.append(dict(case=name,code=str(e)))
  else:raise ValueError('NEGATIVE_ACCEPTED '+name)
 def c(m,id):return next(x for x in m['candidates'] if x['contentId']==id)
 attempt('Cleared Crawl turned into standing reuse','LOW_BOTH_STATES_NOT_STANDING',lambda m,d,s:c(m,'TheCrawl').update(classification='exact-shell-candidate'))
 attempt('Crawl unknown drain inlet placed','UNKNOWN_CRAWL_INLET',lambda m,d,s:c(m,'TheCrawl').update(unknownInletPosition=[0,0,0]))
 attempt('StillFont mismatch claimed universal standing impossibility','FONT_NOT_UNIVERSAL_NOFIT',lambda m,d,s:c(m,'TheStillFont').update(allStandingConstructionImpossible=True))
 attempt('Curdworks return target changed to donor Confluence','SOURCE_EXIT_DRIFT',lambda m,d,s:c(m,'TheCurdworks')['source']['outgoing'][0].update(targetPassageId='Confluence'))
 attempt('Incoming font causeway condition erased','SOURCE_INCOMING_DRIFT',lambda m,d,s:c(m,'TheStillFont')['source']['incoming'][0].update(conditions=[]))
 attempt('PumpRoom rest copied into Curdworks effects','SOURCE_EFFECT_DRIFT',lambda m,d,s:c(m,'TheCurdworks')['source']['effects'].extend(d['originalDonorEffects']))
 attempt('Font CORE find made automatic entry','CORE_SOURCE_DRIFT',lambda m,d,s:m['sourceCore']['fontFind'].update(trigger='entry'))
 attempt('Existing L2 form claimed eligible for L1 binding','L2_FORM_NOT_L1_ELIGIBLE',lambda m,d,s:d.update(currentL1BindingEligible=True))
 attempt('Changed skin still called exact shell','EDIT_REQUIRES_CONFIGURATION',lambda m,d,s:d['geometryEdits'].update(materials=True))
 attempt('Scaled diagram called rigid','PROPER_DIAGRAM_REFERENCE',lambda m,d,s:d['diagramReference'].update(scale=.8))
 attempt('Far aperture capped from source link count','PRESENT_FAR_APERTURE_UNMATCHED',lambda m,d,s:d['physicallyPresentUnmatchedFarAperture'].update(capAdded=True))
 attempt('Source links asserted to count doorways','SOURCE_LINKS_NOT_DOOR_COUNT',lambda m,d,s:d.update(physicalDoorCountRecovered=1))
 attempt('Future rack fit claimed proved','UNMEASURED_AUTHORITY',lambda m,d,s:d.update(racksAislesWashClosureFitProved=True))
 attempt('Future unique geometry encoded as zero','UNMEASURED_FUTURE_OR_FLOOR',lambda m,d,s:d.update(futureUniqueEncodedGeometryBytes=0))
 attempt('A level used as floor map','UNPROVED_FLOOR_MAP',lambda m,d,s:c(m,'TheCurdworks')['floorMappings'].update(assembly='L1'))
 attempt('New candidate query witness supplied','NO_NEW_PHYSICAL_EVIDENCE',lambda m,d,s:d['queryWitnesses'].append([0,0,0]))
 attempt('Unselected donor backing silently free','SELECTED_COST_DRIFT',lambda m,d,s:s.update(unselectedBytesRetainedByUnchangedEntry=0))
 attempt('Runtime resource cost undercharged','REFERENCE_COST_DRIFT',lambda m,d,s:d['referenceCost'].update(runtimeResourceBytes=0))
 for name,ids,code in [
  ('Actual AreaGrate detail counted as a new root',['TheCurdworks','TheDrumStore','TheCrawl','TheAreaGrate'],'DETAIL_NOT_NEW_ROOT'),
  ('Already measured GaugeHouse counted again',['TheGaugeHouse','TheDrumStore','TheCrawl','TheStillFont'],'ROOT_ALREADY_MEASURED'),
  ('Earlier CulvertRun comparison repeated',['TheCurdworks','TheDrumStore','TheCulvertRun','TheStillFont'],'PREVIOUS_COMPARISON_NOT_NEW'),
  ('All four sources in one level',['TheCurdworks','TheLarder','TheStreetStair','TheJunctionVault'],'SOURCE_LEVEL_SPAN')]:
  try:independent(ids,cat,design,resolve)
  except ValueError as e:need(str(e)==code,'WRONG_INDEPENDENCE_REFUSAL '+name+' '+str(e));out.append(dict(case=name,code=str(e)))
  else:raise ValueError('INDEPENDENCE_NEGATIVE_ACCEPTED '+name)
 return out

def relative_link(owner,p):return str(Path(__import__('os').path.relpath(ROOT/p,owner))).replace('\\','/')
def diagram(model,d,selected):
 import textwrap
 W,H=1600,1160;im=Image.new('RGB',(W,H),'#eee7d8');paint=ImageDraw.Draw(im);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="#eee7d8"/>']
 def text(x,y,s,size=20,colour='#303c3b'):
  paint.text((x,y),s,font=ImageFont.load_default(size=size),fill=colour);svg.append(f'<text x="{x}" y="{y+size}" font-family="sans-serif" font-size="{size}" fill="{colour}">{escape(s)}</text>')
 def box(coords,fill='#f8f4e9',stroke='#66746e',width=2):
  paint.rectangle(coords,fill=fill,outline=stroke,width=width);x,y,x2,y2=coords;svg.append(f'<rect x="{x}" y="{y}" width="{x2-x}" height="{y2-y}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')
 def line(points,colour='#66746e',width=3):
  paint.line(points,fill=colour,width=width);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+f'" fill="none" stroke="{colour}" stroke-width="{width}"/>')
 def block(x,y,s,width=46,size=20):
  for row in textwrap.wrap(s,width=width):text(x,y,row,size);y+=size+7
  return y+10
 text(35,23,'CURDWORKS / conditional unchanged-shell comparison',31)
 text(35,72,'SOURCE-FIT PROPOSAL ONLY | No new geometry, binding, support, contents or query witness.',21)
 box((35,112,1565,178),'#e1cf9d','#9b7747')
 text(52,123,'Current L2 PumpRoom record is NOT eligible for an L1 Curdworks binding.',25)
 text(52,155,'Future level, reference, material-role and source-association changes require a separate reviewed design.',18)
 text(35,210,'Original source relations',25);text(520,210,'Existing donor plan only / metres',25);text(1010,210,'What stays conditional',25)
 box((55,285,405,390));text(75,300,'TheCurdworks / L1',24);text(75,339,'One independent curing workshop',19)
 box((55,535,405,625));text(75,552,'TheLarder',24);text(75,586,'Separate pallet / nest location',19)
 line([(122,390),(122,535)],'#a57248');line([(114,522),(122,535),(130,522)],'#a57248')
 line([(318,535),(318,390)],'#667b83');line([(310,403),(318,390),(326,403)],'#667b83')
 text(142,423,'exit:0 / return',19,'#a57248');text(140,464,'incoming / exit:0',18,'#667b83')
 block(35,670,'The old curer, racks, wash, wheels and work actions remain source-linked unbuilt contents. No stripped or cleared workshop state is invented.',42,20)
 block(35,810,'Larder and Curdworks are distinct roots. Their original actions, effects and CORE dependencies remain data.',42,20)
 x,y,w,h=600,255,264,528
 box((x,y,x+w,y+h),'#d2c7b1','#5e6259',4)
 # The two actual donor apertures remain. White lines interrupt only the plan wall.
 for yy in [y,y+h]:line([(x+w/2-39.6,yy),(x+w/2+39.6,yy)],'#eee7d8',7)
 line([(x+w/2,y+8),(x+w/2,y+20)],'#a57248')
 text(618,y+26,'FAR / unmatched',18)
 text(907,475,'12 m',20);text(698,797,'6 m',20)
 text(605,830,'Donor-local floor: h0 only',19)
 text(530,863,'No Curdworks floor or body path supplied.',19)
 text(510,898,'Near return idea: existing port.confluence',18)
 text(510,924,'Target proposal: TheLarder. Formal binding: none.',18)
 yy=255
 for s in ['Keep the entire mesh, query and skin closure unchanged.','Donor width 6 m / length 12 m; spring 4.5 m / crown 6 m. These are authored donor measures.','Both original donor apertures remain physically present. One source exit does not count doorways.','The donor lane is 1 x 2.4 m; it supplies no candidate path or after-contents fit.']:
  yy=block(1010,yy,s,49,20)
 text(1010,yy+5,'Downgrade when',23);yy+=45
 yy=block(1010,yy,'A closed face, different skin, roof, size, opening or handedness is required. Failed rack/aisle/wash/closure fit remains refusal or new configuration.',49,20)
 text(1010,yy+3,'Measured existing file cost',23);yy+=40
 cost=d['referenceCost']
 for s in [f"Whole donor buffers: {cost['declaredGeometryBufferBytes']:,} bytes.",f"Whole entry runtime closure: {cost['runtimeResourceBytes']:,} bytes / {cost['runtimeResourceCount']} files.",f"Selected paving/threshold streams: {selected['selectedExistingStreamBytes']:,} bytes; unchanged entry retains {selected['unselectedBytesRetainedByUnchangedEntry']:,} other buffer bytes.",'Future unique/container bytes and contents fit: unknown, not zero.']:
  yy=block(1010,yy,s,49,18)
 cards=[('Curdworks / L1','One detailed conditional shell candidate.'),('DrumStore / L2','Initial configuration screen; floor and slick unmeasured.'),('Crawl / L3','Low in both states. Standing-profile no-fit; inlet unset.'),('StillFont / L4','Dry Sump mismatch. Other standing construction remains open.')]
 for i,(title,body) in enumerate(cards):
  xx=35+i*390;box((xx,1000,xx+370,1120));text(xx+13,1012,title,21);block(xx+13,1050,body,33,18)
 text(35,1136,'Diagram references unchanged donor measurements. It is not a native placement, source trigger or clearance proof.',17)
 svg.append('</svg>');(DOC/'comparison.svg').write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n');im.save(DOC/'comparison.png')
 dump(DOC/'diagram-provenance.json',dict(profile='artist-proposal-existing-donor-plan-v1',sourceModel=ref((ASSET/'source-model.json').relative_to(ROOT)),detail=ref((ASSET/'comparison.json').relative_to(ROOT)),
  images=[ref((DOC/p).relative_to(ROOT)) for p in ['comparison.svg','comparison.png']],donorDimensions=d['donorMeasurements'],candidateMetresRecovered=False,
  geometryProduced=False,nativeInstanceCreated=False,sourceBindingCreated=False,queryWitnesses=[],floorMappings=None))
def pages(model,d,selected,cases):
 link=lambda p:relative_link(DOC,p)
 cards=[]
 for c in model['candidates']:
  source=c['source'];art=source['art'];exits=source['outgoing']
  rows=''.join(f"<li><code>{escape(e['exitId'])}</code> &rarr; {escape(str(e['targetPassageId'] or e['expression']))}; {escape(e['classification'])}; conditions <code>{escape(json.dumps(e['conditions']))}</code></li>" for e in exits)
  blocks=''.join(f"<h4>{escape(b['passageId'])}</h4><pre>{escape(b['text'])}</pre>" for b in source['allPlaceOriginals'])
  image=link(art['image']['path'])
  cards.append(f"<section id=\"{escape(c['contentId'])}\"><h2>{escape(c['contentId'])} / {c['levelId']}</h2><p><strong>{escape(c['classification'])}</strong> | {escape(c['comparisonStage'])}</p><a href=\"{image}\"><img src=\"{image}\" alt=\"Exact selected {escape(c['contentId'])} illustration\"></a><p>{escape(c['proposal'])}</p><p>{escape(c['artReading'])}</p><ul>{''.join('<li>'+escape(s)+'</li>' for s in c['sourceRequirements'])}</ul><details><summary>Full original text and exact outgoing identities</summary>{blocks}<ul>{rows}</ul><p>Incoming/return/system contexts and all indexed effects: <a href=\"{link((SRC/'source-contexts.json').relative_to(ROOT))}\">source context ledger</a>. Actions and CORE code stay unexecuted.</p></details></section>")
 donor='docs/art/room-archetypes/pump-room-v1/views/01-inside-near.png'
 other='docs/art/room-archetypes/pump-room-v1/views/02-inside-far.png'
 html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Four standing reuse choices / one Curdworks comparison</title><style>body{max-width:1600px;margin:auto;padding:26px;background:#eee7d8;color:#303c3b;font:20px/1.5 system-ui}img{max-width:100%;height:auto}nav{display:flex;gap:20px;flex-wrap:wrap}section{margin:44px 0;border-top:1px solid #a9aa9b;padding-top:16px}pre{white-space:pre-wrap;font:16px/1.6 Georgia}code{overflow-wrap:anywhere}a{color:#516b73}details{padding:14px;background:#f8f4e9}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}@media(max-width:800px){.pair{display:block}}@media print{body{font-size:11pt;padding:0}details{display:block}section{break-before:page}}</style><h1>Four standing reuse choices</h1><p>One detailed conditional Curdworks comparison; DrumStore, Crawl and StillFont remain initial screens. Baseline d99d04f. Proposal only: all 20 templates / 21 empty source bindings remain exact. No new native geometry, query, skin, catalogue, binding or contents.</p><nav>'''+''.join(f'<a href="#{c["contentId"]}">{c["contentId"]}</a>' for c in model['candidates'])+'''</nav><p><strong>The unchanged PumpRoom mesh/query/skin may be a conditional Curdworks candidate. Its existing L2-only record is not eligible for an L1 binding.</strong> Future level/reference/material-role/source-association changes require a separate review. Floor mappings are null and query witnesses empty.</p><a href="comparison.png"><img src="comparison.png" alt="Conditional Curdworks source relation beside unchanged donor measurements and explicit limits"></a><p><a href="comparison.svg">Vector plan</a> | <a href="diagram-provenance.json">Diagram provenance</a></p><h2>Unchanged donor / actual-buffer export views</h2><div class="pair">'''+f'<a href="{link(donor)}"><img src="{link(donor)}" alt="Unchanged PumpRoom actual glTF view from its near end"></a><a href="{link(other)}"><img src="{link(other)}" alt="Unchanged PumpRoom actual glTF view from its far end"></a>'+'''</div><p>These remain PumpRoom review images, not newly rendered Curdworks. The far aperture stays present and unmatched. The single Curdworks return does not erase it or add a story exit. Any required cap, skin, roof, size, opening or handedness change becomes configuration. Rack/aisle/wash/closure fit, stock and exterior support stay unproved.</p>'''+''.join(cards)+f'''<h2>Measured reference costs / no performance claim</h2><p>Entire donor geometry backing: {d['referenceCost']['declaredGeometryBufferBytes']:,} bytes; full reachable runtime closure: {d['referenceCost']['runtimeResourceBytes']:,} bytes. The two selected existing paving/threshold modules contain {selected['selectedExistingStreamBytes']:,} stream bytes. Referencing the unchanged entry still retains {selected['unselectedBytesRetainedByUnchangedEntry']:,} other geometry bytes. No future extraction/container is encoded, and future unique bytes remain null.</p><p><a href="{link((ASSET/'reference-costs.json').relative_to(ROOT))}">All 20 immutable reference costs</a> | <a href="{link((ASSET/'selected-module-costs.json').relative_to(ROOT))}">Selected accessor streams and complete charged backing</a> | <a href="{link((ASSET/'comparison.json').relative_to(ROOT))}">Detailed conditional comparison</a> | <a href="{link((ASSET/'source-model.json').relative_to(ROOT))}">Source/alias/mechanics model</a> | <a href="checks.json">Checks and {len(cases)} refusal controls</a> | <a href="README.md">Scope/replay commands</a> | <a href="artist-review.json">Artist review</a></p><p>Contents remain unbuilt, not a stripped/looted state. Donor pump/rest/Backflow/Confluence semantics never transfer. Source actions/CORE data are preserved and unexecuted. No current source-entry, SDK/provider, campaign, water ability, native-render or CPU/FPS claim. Human material/tiling and browser layout remain open.</p></html>'''
 (DOC/'index.html').write_text(html+'\n',encoding='utf-8',newline='\n')
 text='''# Four standing reuse choices / first comparison

Fixed assignment baseline: d99d04f11079b1a34b1e504bf55d87b0a5ca8d56.

Open [the offline review](index.html). This is proposal-only: Curdworks is the one
detailed conditional unchanged-shell case. DrumStore, Crawl and StillFont remain
initial screens. All 1,023 older Artist files, twenty templates, twenty-one empty
source-root bindings, v17 and named packs stay exact.

The PumpRoom mesh/query/skin may be a conditional whole EMPTY shell candidate.
The CURRENT record is L2-only and is NOT eligible for a Curdworks L1 binding.
Future level/reference/material-role/source-association revisions need a separate
reviewed design. No native instance, port/support, source binding, source entry,
query path or contents fit is created. Floor maps remain null.

The proposed 6 by 12 m / spring 4.5 m / crown 6 m workshop is an interpretation
using unchanged donor measurements, not scale recovered from prose or pictures.
Both donor openings stay physically present. The source's single Larder return
neither erases the far opening nor proves a second source exit. The far opening
is unmatched. A needed cap, roof/size/skin/opening/handedness change downgrades to
configuration; a failed future rack/aisle/wash/closure fit is not permission to
scale, trim or manufacture support.

Crawl/CrawlCleared remain one low descending source root/state; hands-and-knees
travel after clearing does not become ordinary standing. Its unknown inlet stays
unset. StillFont mismatches the unchanged dry Sump shell, without ruling out all
standing construction. DrumStore firm support/slippery behavior stays unmeasured.
All original links, incoming/returns, branch effects and CORE code remain inert.
The font CORE goodfind is 4..7 coins with ABSENT fresh field, not entry loot.
Curdworks cheeseShift modes, eatCheese and gainCoins/coinrot stay source-specific;
no donor automatic rest or pump/Backflow/Confluence semantics transfer.

Existing selected streams, complete declared backing and full reachable glTF
resources are measured separately. An unchanged entry still charges unselected
buffer bytes/images. Future unique/container/metadata bytes and contents fit are
null, not zero. No memory, draw-call, CPU or FPS benefit is inferred.

Replay in the fixed full checkout with tools/art/requirements.txt dependencies:

~~~text
python -B tools/art/run.py tools/art/room-archetypes/standing_shortlist/study.py --write
python -B tools/art/run.py tools/art/room-archetypes/standing_shortlist/study.py --check-only
npm run check
npm test
python -B tools/art/run.py tools/art/check_art.py
~~~

In a raw-Git archive without .git:

~~~text
python -B tools/art/room-archetypes/standing_shortlist/verify_rebuild.py
~~~

After committing, use the ACTUAL fixed SHA, a new short output prefix, and preserve
old named packs:

~~~text
python -B tools/art/run.py tools/art/room-archetypes/standing_shortlist/check_bundle_bytes.py --commit ACTUAL_COMMIT --out output/art-review/ss1
~~~

Raw Git objects define export bytes under both ambient EOL settings. Only the
four named generated control/document inputs permit explicit CRLF-to-LF reads;
original Twine/images/prompt/record/native/old Artist bytes stay exact.
The portable review uses relative links and included images, without a server,
build step, account or CDN. Full repository sources are required for regeneration.
Browser layout, final human tiling/material, source execution and native/campaign
adoption remain unclaimed.
'''
 (DOC/'README.md').write_text(text,encoding='utf-8',newline='\n')
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--write',action='store_true');parser.add_argument('--check-only',action='store_true');args=parser.parse_args()
 model,d,costs,selected,contexts,cases=build_model()
 expected={ASSET/'source-model.json':model,ASSET/'comparison.json':d,ASSET/'reference-costs.json':costs,ASSET/'selected-module-costs.json':selected,SRC/'source-contexts.json':contexts,
  DOC/'checks.json':dict(result='pass',fixedArtistFilesVerified=1023,canonicalPlaces=187,sourceDispositions=245,existingTemplates=20,existingEmptySourceBindings=21,
   newIndependentChoices=4,detailedComparisons=1,initialScreens=3,sourceContextCount=len(contexts['contexts']),refusalCases=cases,
   currentL1BindingEligible=False,newGeometryQuerySkinCatalogueBindingProduced=False,queryWitnesses=[],floorMappings=None,limits='Source-fit/cost/identity evidence only; no candidate native/provider/contents/source-entry/physical authority.')}
 for p,value in expected.items():
  if args.write:dump(p,value)
  else:need(p.exists() and json.loads(p.read_text(encoding='utf-8'))==value,'DERIVED_DATA_DRIFT '+p.name)
 if args.write:diagram(model,d,selected);pages(model,d,selected,cases)
 sys.path.insert(0,str(Path(__file__).resolve().parents[1]));from review_page import check_html
 links=check_html(DOC/'index.html',ROOT)
 linkReport=dict(result='pass',relativeHtmlLinks=links,externalDependencies=False,browserLayoutReviewed=False)
 if args.write:dump(DOC/'review-links.json',linkReport)
 else:need(read((DOC/'review-links.json').relative_to(ROOT))==linkReport,'LINK_REPORT_DRIFT')
 for name in ['comparison.svg','comparison.png']:
  declared=next(x for x in read((DOC/'diagram-provenance.json').relative_to(ROOT))['images'] if x['path'].endswith('/'+name))
  need(sha((ROOT/declared['path']).read_bytes())==declared['sha256'],'DIAGRAM_BYTES')
 inputs()
 print(json.dumps(dict(result='pass',newChoices=4,detailed=1,screens=3,referenceForms=20,sourceContexts=len(contexts['contexts']),refusals=len(cases),relativeHtmlLinks=links,frozen=1023,currentL1BindingEligible=False)))
if __name__=='__main__':main()
