"""Six existing-kit source-fit proposals; no mesh, binding or content production."""
from pathlib import Path
from collections import Counter
from html import escape
import argparse,copy,hashlib,json,os,re,struct
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/reuse-shortlist-v1'
ASSET=ROOT/'assets/room-archetypes/reuse-shortlist-v1'
DOC=ROOT/'docs/art/room-archetypes/reuse-shortlist-v1'
ORIGINAL='0f3451fc69956d68219d75f6c40928527c88e0ae'
LEDGER='art-source/room-archetypes/l9-mineral-complete-v1/source-art-catalogue.json'
CONTROL={'source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v12.json'}
CLASSES={'exact-shell-candidate','fixed-module-configuration-candidate','protected-unsupported-no-fit'}

def sha(data):return hashlib.sha256(data).hexdigest()
def read(path):return json.loads((ROOT/path).read_text(encoding='utf-8-sig'))
def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def observed_hash(path,data):return sha(data.replace(b'\r\n',b'\n') if path in CONTROL else data)
def ref(path):return dict(path=path,sha256=observed_hash(path,(ROOT/path).read_bytes()))
def validate_input_bytes(row,raw):
    need(observed_hash(row['path'],raw)==row['sha256'],'FIXED_INPUT_BYTES '+row['path'])
def need(value,code):
    if not value:raise ValueError(code)
def inputs():
    book=read(SRC.relative_to(ROOT)/'input-ledger.json')
    for row in book['refs']:
        raw=(ROOT/row['path']).read_bytes()
        validate_input_bytes(row,raw)
        need(row['readPolicy']==('generated-control-json-crlf-to-lf-read-v1' if row['path'] in CONTROL else 'exact-bytes'),'READ_POLICY')
    frozen=read(SRC.relative_to(ROOT)/'frozen-inputs.json')
    need(len(frozen['files'])==734,'FROZEN_COUNT')
    for row in frozen['files']:need(sha((ROOT/row['path']).read_bytes())==row['sha256'],'FROZEN_BYTES '+row['path'])
    return book
def original_file(path):return ROOT/'source/original/twine'/ORIGINAL/path
def blocks(path):
    raw=original_file(path).read_bytes();lines=raw.splitlines(keepends=True);heads=[]
    for i,line in enumerate(lines):
        if line.startswith(b':: '):heads.append((i,line[3:].split(b'[')[0].strip().decode('utf-8')))
    result={}
    for index,(start,name) in enumerate(heads):
        end=heads[index+1][0] if index+1<len(heads) else len(lines)
        data=b''.join(lines[start:end])
        result[name]=dict(path=path,startLine=start+1,endLine=end,sha256=sha(data),text=data.decode('utf-8'))
    return result
def alias_context():
    ledger=read(LEDGER);entries={r['contentId']:r for r in ledger['entries']}
    links={r['contentId']:r['targetContentId'] for r in ledger['directAliasDeclarations']}
    def resolve(content):
        need(content in entries,'UNKNOWN_SOURCE_ID')
        chain=[content]
        while content in links:
            content=links[content];need(content in entries and content not in chain,'INVALID_ALIAS_GRAPH');chain.append(content)
        return content,chain
    for content,row in entries.items():
        root,chain=resolve(content)
        need(row['alias']['physicalLocationId']==root and row['alias']['aliasChain']==chain,'INHERITED_ALIAS_DRIFT')
    return ledger,entries,resolve
def independent(ids,cat,design,resolve):
    places={r['contentId'] for r in cat['places']}
    need(len(ids)==6 and len(set(ids))==6 and all(i in places for i in ids),'SIX_CANONICAL_PLACES')
    roots=[resolve(i)[0] for i in ids]
    need(len(set(roots))==6,'DUPLICATE_PHYSICAL_ROOT')
    need(all(i==r for i,r in zip(ids,roots)),'DETAIL_IS_NOT_ADDITIONAL_ROOT')
    measured={resolve(r['contentId'])[0] for r in design['contentBindings'] if r['archetypeId']}
    need(not measured.intersection(roots),'ROOT_ALREADY_MEASURED')
    return roots
def source_data(content,cat,selection,entries,resolve):
    art=next(r for r in selection['selected'] if r['contentId']==content)
    source=art['source'];raw=original_file(source['path']).read_bytes()
    need(sha(raw)==source['fileSha256'],'ORIGINAL_FILE_HASH')
    snapshot=(ROOT/source['snapshotPath']).read_bytes()
    span=source['span'];sliced=b''.join(raw.splitlines(keepends=True)[span['startLine']-1:span['endLine']])
    need(snapshot==sliced and sha(snapshot)==source['passageSha256'],'ORIGINAL_PASSAGE_HASH')
    for r in [art['image'],art['record']]:need(sha((ROOT/r['path']).read_bytes())==r['sha256'],'A3_BYTES')
    place=next(r for r in cat['places'] if r['contentId']==content)
    passage_ids=place['passageIds']
    outgoing=[r for r in cat['exits'] if r['passageId'] in passage_ids]
    incoming=[r for r in cat['exits'] if r.get('toContentId')==content and r.get('fromContentId')!=content]
    effects=[r for r in cat['effects'] if r['passageId'] in passage_ids]
    root,chain=resolve(content)
    return dict(art=art,aliasChain=chain,resolvedPhysicalRoot=root,fullOriginalText=snapshot.decode('utf-8'),
                canonicalPlace=place,canonicalPassages=[r for r in cat['passages'] if r['passageId'] in passage_ids],
                outgoing=outgoing,incoming=incoming,effects=effects,
                relevantProtectedRelations=[r['relationId'] for r in read(LEDGER)['relations'] if content in r['contentIds']])
def contexts(candidates,cat):
    ids={r['contentId'] for r in candidates};rows=[r for r in cat['exits'] if r.get('fromContentId') in ids or r.get('toContentId') in ids]
    passage_ids={r['passageId'] for r in rows}|ids
    # Also retain the exact counterpart passage classifications; dynamic targets stay unresolved.
    passage_ids|={r['targetPassageId'] for r in rows if r.get('targetPassageId')}
    cache={};out=[]
    for row in cat['passages']:
        if row['passageId'] not in passage_ids:continue
        path=row['source']['path']
        if path not in cache:cache[path]=blocks(path)
        original=cache[path][row['passageId']]
        exits=[r for r in cat['exits'] if r['passageId']==row['passageId']]
        tokens=list(re.finditer(r'<<goto\s+([^>]+)>>',original['text']))
        need(len(tokens)==len(exits),'ORIGINAL_EXIT_COUNT '+row['passageId'])
        witnesses=[]
        for token,exit in zip(tokens,exits):
            argument=token.group(1).strip()
            target=argument[1:-1] if len(argument)>1 and argument[0] in "\"'" and argument[-1]==argument[0] else None
            need(target==exit['targetPassageId'] and (target is not None or argument==exit['expression']),'ORIGINAL_EXIT_TARGET')
            actual=original['startLine']+original['text'][:token.start()].count('\n')
            witnesses.append(dict(sourceExitId=exit['exitId'],actualOriginalLine=actual,indexedLine=exit['source']['line'],indexedMinusActual=exit['source']['line']-actual,exactGotoToken=token.group(0)))
        out.append(dict(passage=row,original={k:v for k,v in original.items() if k!='text'},allIndexedExits=exits,
                        allIndexedEffects=[r for r in cat['effects'] if r['passageId']==row['passageId']],gotoWitnesses=witnesses))
    need(set(passage_ids)=={r['passage']['passageId'] for r in out},'MISSING_CONTEXT')
    return dict(policy='Full original headers/bytes and all indexed outgoing/effect rows per context. Indexed line rows remain exact; actual goto witnesses record observed offsets. No dynamic target or reciprocal edge is invented.',contexts=out)
def resolve_uri(entry,uri):
    need(':' not in uri and '?' not in uri and '#' not in uri,'NONLOCAL_VISUAL_URI')
    p=(entry.parent/uri).resolve();need(p.is_relative_to(ROOT) and p.is_file(),'VISUAL_RESOURCE');return p
def merge_ranges(ranges):
    total=0
    for buffer in {r[0] for r in ranges}:
        selected=sorted((a,b) for i,a,b in ranges if i==buffer);end=-1
        for a,b in selected:
            if a>=end:total+=b-a;end=b
            elif b>end:total+=b-end;end=b
    return total
def reference_cost(form):
    query=ROOT/form['geometryRef']['path'];manifest=query.parent/'visual-manifest.json';v=json.loads(manifest.read_text(encoding='utf-8'))
    entry=ROOT/v.get('visualEntry',v.get('entry'));g=json.loads(entry.read_text(encoding='utf-8'))
    buffers=[resolve_uri(entry,b['uri']) for b in g['buffers']];data=[p.read_bytes() for p in buffers]
    for b,raw in zip(g['buffers'],data):need(len(raw)==b['byteLength'],'BUFFER_LENGTH')
    nodes=set();pending=list(g['scenes'][g.get('scene',0)]['nodes']);primitives=set();instances=0;triangles=0
    while pending:
        i=pending.pop()
        if i in nodes:continue
        nodes.add(i);node=g['nodes'][i];pending.extend(node.get('children',[]))
        if 'mesh' in node:
            for j,primitive in enumerate(g['meshes'][node['mesh']]['primitives']):
                need(primitive.get('mode',4)==4 and 'indices' in primitive,'TRIANGLE_REFERENCE')
                primitives.add((node['mesh'],j));instances+=1;triangles+=g['accessors'][primitive['indices']]['count']//3
    accessor_ids=set()
    for i,j in primitives:
        primitive=g['meshes'][i]['primitives'][j];accessor_ids.add(primitive['indices']);accessor_ids.update(primitive['attributes'].values())
    ranges=[];components={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};counts={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    for i in accessor_ids:
        a=g['accessors'][i];need('sparse' not in a,'SPARSE_REFERENCE_NOT_SUPPORTED')
        view=g['bufferViews'][a['bufferView']];element=components[a['componentType']]*counts[a['type']];stride=view.get('byteStride',element)
        start=view.get('byteOffset',0)+a.get('byteOffset',0);end=start+(a['count']-1)*stride+element
        need(0<=start<end<=len(data[view['buffer']]),'ACCESSOR_RANGE');ranges.append((view['buffer'],start,end))
    images=[resolve_uri(entry,image['uri']) for image in g.get('images',[])]
    resources={p.resolve() for p in [entry,*buffers,*images]}
    declared=sum(len(b) for b in data);active=merge_ranges(ranges)
    return dict(archetypeId=form['archetypeId'],referenceContentIds=form['referenceContentIds'],queryGeometry=form['geometryRef'],visualManifest=ref(manifest.relative_to(ROOT).as_posix()),
                visualEntry=ref(entry.relative_to(ROOT).as_posix()),declaredBuffers=[dict(**ref(p.relative_to(ROOT).as_posix()),byteLength=len(raw)) for p,raw in zip(buffers,data)],
                declaredGeometryBufferBytes=declared,activeSceneAccessorStorageBytes=active,declaredBufferBytesOutsideActiveAccessors=declared-active,
                activeUniquePrimitiveRecords=len(primitives),activeAccessorIds=len(accessor_ids),primitiveNodeUses=instances,expandedTriangleCount=triangles,
                runtimeResourceBytes=sum(p.stat().st_size for p in resources),runtimeResourceCount=len(resources),imageBytes=sum(p.stat().st_size for p in set(images)),
                authority='Measured immutable reference-file/accessor costs only. No new candidate mesh, allocated-memory, draw-call, CPU or FPS inference.')
def detailed(design,candidate,costs):
    form=next(r for r in design['archetypes'] if r['archetypeId']=='industrial.dry-cooling-store')
    author=read('assets/room-archetypes/cooling-iron-store-v1/authoring.json')
    return dict(contentId='TheTallowStore',status='conditional exact-shell candidate, not measured reuse',donorArchetypeId=form['archetypeId'],
                geometryIdentity=form['geometryRef'],visualManifest=next(r for r in costs if r['archetypeId']==form['archetypeId'])['visualManifest'],
                donorMeasurements=author['measurements'],donorPorts=form['ports'],donorAnchors=form['anchors'],donorEmptyZones=form['reservedZones'],
                donorLocalFloorId=author['localFloorId'],proposedContentFloorId=None,assemblyFloorId=None,nativeProviderFloorId=None,
                proposedRigidTransform=dict(quarterTurn=0,translationM=dict(x=0,y=0,h=0),scale=1,mirror=False,authority='Explanatory donor-local arrangement only'),
                geometryEdits=dict(dimensions=False,openings=False,roof=False,handedness=False,materials=False),
                proposedAssociations=[dict(sourceExitId='TheTallowStore:exit:0',targetPassageId='TheCandleWorks',donorPortId='port.tallow-store',donorApproachAnchorId='approach.tallow-store'),
                                      dict(sourceExitId='TheTallowStore:exit:1',targetPassageId='TheCooling',donorPortId='port.floor-return',donorApproachAnchorId='approach.floor-return')],
                associationAuthority='Two source exits are facts; opposite apertures are a proposed interpretation. Source links alone do not establish door count. A single public-front alternative stays unmeasured.',
                storyAnchorProposal=dict(donorAnchorId='story.centre',sourceFeature='Orderly warehouse aisle; slate near a door is a separate unplaced reserve',sourceTriggerBound=False),
                sourceFeatureReservations=[dict(feature=name,bounds=None,contents=[],measuredFit=False) for name in candidate['emptyReservations']],
                mustStayEmpty=True,caskAisleFitProved=False,bodyAfterContentsProved=False,exteriorSupportProved=False,sourceEntryBound=False,sourceEffectsImplemented=False,
                wholeFormReuseProved=False,performanceProved=False,
                donorEffectsNotTransferred=read('assets/room-archetypes/cooling-iron-store-v1/authoring.json')['originalEffects'],
                sourceOriginalEffects=candidate['source']['effects'],
                referenceCost=next(r for r in costs if r['archetypeId']==form['archetypeId']),
                proposalGeometryPayloadProducedBytes=0,futureUniqueEncodedGeometryBytes=None,
                alternatives=[dict(archetypeId='industrial.grey-cold-store',decision='Not this opposite-ended hypothesis: its rear is closed and it has one geometric port. That is not a theorem that the source requires two doors; a separately evidenced shared-front layout remains open.'),
                              dict(archetypeId='dry-masonry-vaulted-bay',decision='Two opposite openings alone do not preserve the accepted L8 iron/industrial silhouette. A masonry reskin is not this exact-shell candidate.')],
                downgradeRule='Any required geometry, opening, roof, handedness, dimension or skin change becomes configuration. A failed future stock/aisle/headroom fit is a refusal, not permission to scale, trim or delete a tie.')
def validate(model,detail,cat,design,resolve):
    need(model['sourceCoreFinds']==core_data(),'SOURCE_CORE_FIND_DRIFT')
    candidates=model['candidates'];independent([r['contentId'] for r in candidates],cat,design,resolve)
    for c in candidates:
        content=c['contentId'];original=c['source']['fullOriginalText'];need(c['classification'] in CLASSES,'CLASSIFICATION')
        need(c['requiresStoop']==('You have to stoop' in original),'SOURCE_STANCE_DECLARATION')
        need(c['requiresYieldingSupport']==('It gives under your boot' in original),'SOURCE_SUPPORT_DECLARATION')
        if c['requiresStoop']:need(c['classification']=='protected-unsupported-no-fit','STOOPING_SOURCE_NOT_STANDING')
        if c['requiresYieldingSupport']:need(c['classification']=='protected-unsupported-no-fit','YIELDING_SOURCE_NOT_FLAT_SUPPORT')
        need(all(w in original for w in c['sourceWitnesses']),'SOURCE_WITNESS '+content)
        passage_ids=c['source']['canonicalPlace']['passageIds']
        need(c['source']['outgoing']==[r for r in cat['exits'] if r['passageId'] in passage_ids],'SOURCE_EXIT_DRIFT')
        need(c['source']['incoming']==[r for r in cat['exits'] if r.get('toContentId')==content and r.get('fromContentId')!=content],'SOURCE_INCOMING_DRIFT')
        need(c['source']['effects']==[r for r in cat['effects'] if r['passageId'] in passage_ids],'SOURCE_EFFECT_DRIFT')
        need(all(not z['contents'] for z in c['reservations']),'RESERVED_CONTENTS')
        need(c['physicalBinding']=='unbound' and not c['sourceEffectsImplemented'],'PROPOSAL_AUTHORITY_ESCALATION')
    tallow=next(c for c in candidates if c['contentId']=='TheTallowStore')
    if tallow['classification']=='exact-shell-candidate':
        need(not any(detail['geometryEdits'].values()),'EXACT_SHELL_REQUIRES_EDIT')
        transform=detail['proposedRigidTransform'];need(transform['quarterTurn'] in [0,1,2,3] and transform['scale']==1 and transform['mirror'] is False,'NONRIGID_TRANSFORM')
    donor=next(a for a in design['archetypes'] if a['archetypeId']==detail['donorArchetypeId'])
    need(detail['geometryIdentity']==donor['geometryRef'] and detail['donorPorts']==donor['ports'] and detail['donorAnchors']==donor['anchors'] and detail['donorEmptyZones']==donor['reservedZones'],'DONOR_GEOMETRY_DRIFT')
    need({a['sourceExitId'] for a in detail['proposedAssociations']}=={e['exitId'] for e in tallow['source']['outgoing']},'INCOMPLETE_PROPOSED_ASSOCIATIONS')
    ports={p['portId']:p for p in donor['ports']}
    for row in detail['proposedAssociations']:
        need(row['donorPortId'] in ports and row['donorApproachAnchorId']==ports[row['donorPortId']]['approachAnchorId'],'MISSING_DONOR_PORT_PAD')
        exit=next(e for e in tallow['source']['outgoing'] if e['exitId']==row['sourceExitId']);need(row['targetPassageId']==exit['targetPassageId'],'PROPOSED_TARGET_DRIFT')
    need(all(detail[k] is False for k in ['caskAisleFitProved','bodyAfterContentsProved','exteriorSupportProved','sourceEntryBound','sourceEffectsImplemented','wholeFormReuseProved','performanceProved']),'UNMEASURED_AUTHORITY')
    need(all(detail[k] is None for k in ['proposedContentFloorId','assemblyFloorId','nativeProviderFloorId']),'FLOOR_MAPPING_NOT_PROVED')
    need(detail['sourceOriginalEffects']==tallow['source']['effects']==[],'NO_DONOR_REST_TRANSFER')
    return True
def negatives(model,detail,cat,design,resolve):
    result=[]
    def attempt(name,expected,change):
        a,b=copy.deepcopy(model),copy.deepcopy(detail);change(a,b)
        try:validate(a,b,cat,design,resolve)
        except ValueError as error:need(str(error)==expected,'WRONG_REFUSAL '+name);result.append(dict(case=name,code=str(error)))
        else:raise ValueError('NEGATIVE_ACCEPTED '+name)
    def candidate(m,id):return next(c for c in m['candidates'] if c['contentId']==id)
    attempt('Actual Culvert stooping source assigned a standing shell','STOOPING_SOURCE_NOT_STANDING',lambda m,d:candidate(m,'TheCulvertRun').update(classification='exact-shell-candidate'))
    attempt('Actual yielding WarmSilt assigned a rigid configuration','YIELDING_SOURCE_NOT_FLAT_SUPPORT',lambda m,d:candidate(m,'TheWarmSilt').update(classification='fixed-module-configuration-candidate'))
    attempt('Source CandleWorks direction deleted','SOURCE_EXIT_DRIFT',lambda m,d:candidate(m,'TheTallowStore')['source']['outgoing'].pop(0))
    attempt('Original PumpRoom return replaced by Siphon','SOURCE_EXIT_DRIFT',lambda m,d:candidate(m,'ThePumpRoom')['source']['outgoing'][1].update(targetPassageId='TheSiphon'))
    attempt('Cooling automatic rest copied to TallowStore','SOURCE_EFFECT_DRIFT',lambda m,d:candidate(m,'TheTallowStore')['source']['effects'].extend(d['donorEffectsNotTransferred']))
    attempt('Original encounter find wrongly made automatic entry loot','SOURCE_CORE_FIND_DRIFT',lambda m,d:m['sourceCoreFinds'].update(trigger='entry'))
    attempt('Original FortuneTeller condition erased','SOURCE_EFFECT_DRIFT',lambda m,d:next(e for e in candidate(m,'TheFortuneTeller')['source']['effects'] if e['conditions'])['conditions'].clear())
    attempt('New roof still labelled exact shell','EXACT_SHELL_REQUIRES_EDIT',lambda m,d:d['geometryEdits'].update(roof=True))
    attempt('Scaled donor claimed rigid','NONRIGID_TRANSFORM',lambda m,d:d['proposedRigidTransform'].update(scale=.9))
    attempt('Proposed connection claimed adopted','PROPOSAL_AUTHORITY_ESCALATION',lambda m,d:candidate(m,'TheTallowStore').update(physicalBinding='bound'))
    attempt('Unbuilt casks claimed clearance-proved','UNMEASURED_AUTHORITY',lambda m,d:d.update(caskAisleFitProved=True))
    attempt('Story level used as a floor mapping','FLOOR_MAPPING_NOT_PROVED',lambda m,d:d.update(assemblyFloorId='L8'))
    ids=[c['contentId'] for c in model['candidates']][:4]+['TheSmithStall','TheTrinketStall']
    try:independent(ids,cat,design,resolve)
    except ValueError as error:need(str(error)=='DUPLICATE_PHYSICAL_ROOT','ALIAS_REFUSAL');result.append(dict(case='Two actual market detail views counted as two extra locations',code=str(error)))
    else:raise ValueError('ALIAS_DOUBLE_COUNT_ACCEPTED')
    return result
def build_model():
    inputs();choices=read(SRC.relative_to(ROOT)/'choices.json');cat=read('source/catalogue.json');selection=read('source/room-art-selection.json');design=read('assets/room-archetypes/catalogue-v12.json');ledger,entries,resolve=alias_context()
    need(len(design['archetypes'])==16 and len(cat['places'])==187 and len(cat['passages'])==245,'BASELINE_COUNTS')
    costs=[reference_cost(a) for a in design['archetypes']]
    candidates=[]
    for c in choices['candidates']:
        row=copy.deepcopy(c);row['source']=source_data(c['contentId'],cat,selection,entries,resolve);row['levelId']=row['source']['art']['levelId']
        row['reservations']=[dict(feature=name,bounds=None,contents=[]) for name in c['emptyReservations']]
        row.update(physicalBinding='unbound',sourceEffectsImplemented=False);candidates.append(row)
    model=dict(schemaVersion=1,profile=choices['profile'],assignmentCommit=choices['assignmentCommit'],stage=choices['stage'],bodyProfile=choices['bodyProfile'],acceptedKitSelection=ref('source/room-archetype-selection-v12.json'),
               candidates=candidates,counts=dict(independentAdditionalRoots=6,detailedComparisons=1,pendingDetailedComparisons=5,classifications=dict(Counter(c['classification'] for c in candidates)),acceptedForms=16,priorArtistPaths=734),
               aliasPolicy='Resolve all15 direct declarations transitively across187 entries; canonical state/action/end identities do not add physical roots.',sourceDispositionCount=245,
               sourceRelationsUnchanged=len(design['relations']),sourceCoreFinds=core_data(),limits=choices['limits'])
    detail=detailed(design,candidates[0],costs);validate(model,detail,cat,design,resolve);cases=negatives(model,detail,cat,design,resolve)
    return model,detail,dict(profile='immutable-reference-gltf-file-costs-v1',forms=costs,limits=['Measured existing files/accessor storage only; no candidate mesh or runtime allocation/performance estimate.','A repeated file path/signature is not a new measured source location or proof of whole-form reuse.']),contexts(candidates,cat),cases


def core_data():
    path='src/sewer-demons.twee';raw=original_file(path).read_bytes();lines=raw.decode('utf-8').splitlines(keepends=True)
    def span(a,b):
        text=''.join(lines[a:b]);return dict(path=path,startLine=a+1,endLine=b,sha256=sha(text.encode('utf-8')),text=text)
    records=[]
    for room in ['TheTallowStore','TheSulphurHoard']:
        start=next(i for i,line in enumerate(lines) if ('room: "'+room+'"') in line)
        end=next(i+1 for i in range(start,len(lines)) if lines[i].rstrip().endswith('},'))
        source=span(start,end);header=lines[start];fresh=re.search(r'\bfresh:\s*(true|false)',header)
        records.append(dict(contentId=room,flag=re.search(r'flag:\s*"([^"]+)"',header).group(1),type='coins',
                            min=int(re.search(r'\bmin:\s*(\d+)',header).group(1)),max=int(re.search(r'\bmax:\s*(\d+)',header).group(1)),
                            freshFieldPresent=bool(fresh),fresh=(fresh.group(1)=='true') if fresh else None,source=source))
    functions=[]
    for name in ['eligibleFinds','pickFind','takeFind']:
        start=next(i for i,line in enumerate(lines) if line.startswith('setup.'+name+' = function'))
        end=next(i+1 for i in range(start+1,len(lines)) if lines[i].startswith('};'))
        functions.append(dict(name=name,source=span(start,end)))
    start=next(i for i,line in enumerate(lines) if line.startswith('<<elseif _enc is "goodfind">>'))
    end=next(i for i in range(start+1,len(lines)) if lines[i].startswith('<<elseif _enc is "kinhelp">>'))
    reset=[]
    for row in records:
        i=next(i for i,line in enumerate(lines) if line.startswith('<<set $'+row['flag']+' to false>>'))
        reset.append(dict(flag=row['flag'],source=span(i,i+1)))
    need([(r['min'],r['max'],r['fresh']) for r in records]==[(7,12,True),(8,13,None)],'CORE_FIND_READING')
    return dict(originalFile=ref('source/original/twine/'+ORIGINAL+'/'+path),trigger='encounter goodfind action, not room entry or a new doorway',
                records=records,eligibilityAndTakeFunctions=functions,goodfindActionBranch=span(start,end),flagInitializers=reset,
                implemented=False,spatialBindingSupplied=False,
                note='Indexed room-passage effects are not all original game effects. These exact original find records/handlers remain data; no physical stock, pickup, automatic grant or route is produced.')
def module_costs():
    data=read('assets/room-archetypes/industrial-store-kit-v1/modules.json')
    return [dict(moduleId=m['moduleId'],sourceTriangles=m['sourceTriangles'],productionTriangles=m['productionTriangles'],
                 nativeProductionBounds=m['nativeProductionBounds'],recordedPrimitiveRangesBytes=merge_ranges([(0,*p['byteRange']) for p in m['primitiveRecords']]),
                 primitiveRecordCount=len(m['primitiveRecords'])) for m in data['modules']]
def rel(path):return os.path.relpath(ROOT/path,DOC).replace('\\','/')
def diagram(model,detail):
    width,height=1800,1120;commands=[]
    def rectangle(x0,y0,x1,y1,fill='#f1ecdf',stroke='#506158',line=2):commands.append(dict(kind='rect',box=[x0,y0,x1,y1],fill=fill,stroke=stroke,line=line))
    def line(points,colour='#506158',width=2):commands.append(dict(kind='line',points=points,colour=colour,width=width))
    def text(x,y,message,size=23,colour='#303b37'):commands.append(dict(kind='text',at=[x,y],text=message,size=size,colour=colour))
    def dot(x,y,r=6,fill='#b35e76'):commands.append(dict(kind='circle',box=[x-r,y-r,x+r,y+r],fill=fill,stroke=fill,line=1))
    rectangle(0,0,width,height,'#e8e2d4','#e8e2d4',0)
    text(36,22,'TALLOW STORE / SOURCE FIT, NOT A NEW ROOM MAP',34)
    text(38,74,'Conditional exact-shell candidate. Existing geometry stays fixed; source-specific stock and external binding remain unmeasured.',23)
    rectangle(28,128,850,1080,'#f4efe3','#a3a497',1);rectangle(882,128,1772,1080,'#f4efe3','#a3a497',1)
    text(52,150,'Original directed connections / not metric',27)
    positions={'TheCandleWorks':(440,295),'TheTallowStore':(440,540),'TheCooling':(440,785)}
    for content,(x,y) in positions.items():
        rectangle(x-210,y-48,x+210,y+48,'#e2e8dd' if content=='TheTallowStore' else '#eee8da')
        text(x-185,y-20,content,25)
    tallow=next(c for c in model['candidates'] if c['contentId']=='TheTallowStore')
    edges=[e for e in tallow['source']['outgoing']+tallow['source']['incoming'] if e.get('fromContentId') in positions and e.get('toContentId') in positions]
    for e in edges:
        source,target=e['fromContentId'],e['toContentId'];x=300 if source=='TheTallowStore' else 580
        y0=positions[source][1];y1=positions[target][1];sign=1 if y1>y0 else -1;a=y0+48*sign;b=y1-48*sign
        line([(x,a),(x,b)],'#58786d',3);line([(x-7,b-12*sign),(x,b),(x+7,b-12*sign)],'#58786d',3)
        text(75 if x==300 else 590,(a+b)/2-10,e['exitId'],17)
    text(58,915,'Opposite donor ports are one proposed interpretation.',23)
    text(58,950,'Two link IDs do not establish a physical doorway count.',21)
    text(58,984,'Shared-front alternative: unmeasured, not adopted.',21)
    text(58,1018,'Find/loot and rest handlers supply no new spatial edge.',21)
    text(910,150,'Unchanged Cooling shell / reference metres only',27)
    x0,y0,scale=1315,832,75
    px=lambda x:x0+x*scale;py=lambda y:y0-y*scale
    rectangle(px(-2.4),py(6.24),px(2.4),py(-.24),'#ddd9c8','#506158',2)
    construction=read('assets/room-archetypes/cooling-iron-store-v1/construction.json')
    for inst in construction['sharedInstances']:
        if inst['moduleId']=='industrial.floor-1200':
            p=inst['position'];rectangle(px(p['x']-.6),py(p['y']+.6),px(p['x']+.6),py(p['y']-.6),'#ddd9c8','#b4b3a2',1)
    rectangle(px(-.5),py(5.69),px(.5),py(.31),'#c8d6c5','#8ca18b',1)
    geometry=read(detail['geometryIdentity']['path'])
    for blocker in geometry['blockers']:
        b=blocker['bounds']
        if b['min']['h']<2.4 and b['max']['h']>0:
            rectangle(px(b['min']['x']),py(b['max']['y']),px(b['max']['x']),py(b['min']['y']),'#555d53','#555d53',1)
    for zone in detail['donorEmptyZones']:
        b=zone['bounds'];rectangle(px(b['min']['x']),py(b['max']['y']),px(b['max']['x']),py(b['min']['y']),'#b9c8d0','#69838b',1)
    anchors={a['anchorId']:a for a in detail['donorAnchors']}
    for port in detail['donorPorts']:
        p=port['position'];a=anchors[port['approachAnchorId']]['position']
        line([(px(-.8),py(p['y'])),(px(.8),py(p['y']))],'#a04d69',5)
        rectangle(px(a['x']-.5),py(a['y']+.5),px(a['x']+.5),py(a['y']-.5),'none','#a04d69',2);dot(px(a['x']),py(a['y']))
    dot(px(0),py(3),7,'#4c7662')
    text(1100,219,'proposed CandleWorks association',20)
    text(1100,248,'outer y6.24 / inward y5.69',20)
    text(1100,870,'outer y-.24 / inward y.31',20)
    text(1100,901,'proposed Cooling return association',20)
    line([(px(-2.4),py(2.52)),(px(2.4),py(2.52))],'#748a9a',2)
    text(1517,553,'Tie underside',18);text(1517,578,'h2.88: overhead',18);text(1517,603,'not a floor',18)
    text(918,949,'Core 4.8 x6m / floor is original donor local h0.',21)
    text(918,982,'1m lane footprints; pads .55m inside outer seams.',21)
    text(918,1015,'Blue donor reserves are empty; cask fit is unknown.',21)
    text(918,1048,'No Tallow/world floor, external support or new proof.',21)
    image=Image.new('RGB',(width,height),'#e8e2d4');draw=ImageDraw.Draw(image);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">']
    for c in commands:
        if c['kind']=='rect':
            box=c['box'];fill=None if c['fill']=='none' else c['fill'];draw.rectangle(box,fill=fill,outline=c['stroke'],width=max(1,c['line']))
            svg.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="{c["fill"]}" stroke="{c["stroke"]}" stroke-width="{c["line"]}"/>')
        elif c['kind']=='circle':
            draw.ellipse(c['box'],fill=c['fill']);b=c['box'];svg.append(f'<ellipse cx="{(b[0]+b[2])/2}" cy="{(b[1]+b[3])/2}" rx="{(b[2]-b[0])/2}" ry="{(b[3]-b[1])/2}" fill="{c["fill"]}"/>')
        elif c['kind']=='line':
            draw.line(c['points'],fill=c['colour'],width=c['width']);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in c['points'])+f'" fill="none" stroke="{c["colour"]}" stroke-width="{c["width"]}"/>')
        else:
            x,y=c['at'];draw.text((x,y),c['text'],font=ImageFont.load_default(size=c['size']),fill=c['colour'])
            svg.append(f'<text x="{x}" y="{y+c["size"]}" fill="{c["colour"]}" font-family="sans-serif" font-size="{c["size"]}">{escape(c["text"])}</text>')
    DOC.mkdir(parents=True,exist_ok=True);image.save(DOC/'tallow-source-fit.png');(DOC/'tallow-source-fit.svg').write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
    dump(DOC/'diagram-provenance.json',dict(profile='source-direction-and-existing-donor-reference-plan',newMeshProduced=False,newGeometryProof=False,
          sourceExitIds=[e['exitId'] for e in edges],donorQuery=detail['geometryIdentity'],donorLocalFloorId=detail['donorLocalFloorId'],
          exactPortsAndAnchorsReferenced=True,originalDonorEmptyZonesShown=True,caskBoundsMeasured=False,drawPrimitives=commands,
          limits=['Left connections are exact indexed source directions, not a metric layout.','Right measurements are the unchanged donor shell; labels propose source associations only. No source trigger, external support, body-after-contents or map is proved.']))
def documents(model,detail,cost):
    classifications=model['counts']['classifications'];reference=detail['referenceCost']
    md=f"""# Existing-kit source-fit shortlist

This is the first six-candidate proposal at exact {model['assignmentCommit']}.
It contains one detailed TallowStore comparison and five initial screens.
All734 previous Artist paths/sixteen forms, source bytes, original A3 selections,
protected A2 and named packets stay fixed. There is no new mesh, skin, v13
catalogue, runtime selector, schema, SDK/native provider or published game change.

TallowStore is a **conditional exact-shell candidate** against the entire unchanged
Cooling shell. The existing4.8 x6m core,4.32m outer crown,2.88m tie underside,
two1 x2.4m lanes and supported inward pads are donor measurements. They are not
recovered TallowStore dimensions or a stock/aisle certificate. Opposing door
associations are one authored hypothesis; two link IDs do not prove two doors.
A shared-front alternative remains unmeasured. Any needed geometry/opening/roof,
dimension, handedness or material change becomes configuration. Keep every tie;
a failed future cask fit is a refusal, not permission to scale or trim it.

The source retains CandleWorks onward and Cooling return with all original
incoming rows. No Cooling rest is transferred. An empty architectural reference
does not mean the store is looted, stripped, stocked or has granted coin.
The original core also has an encounter-find record: TallowStore7..12 coins with
fresh:true and the original inured/flag/layer eligibility; Hoard8..13 without a
fresh field. The exact find records, flag resets, eligibility/pick/take functions
and goodfind action branch are retained as data. They supply no new room door,
automatic entry reward or item provider. Indexed passage effects alone are not
all original game effects.

The other initial screens are PumpRoom, FortuneTeller and SulphurHoard as fixed
module configuration candidates; CulvertRun and WarmSilt as protected no-fits.
PumpRoom has a far Backflow door and Confluence return, not a fabricated Siphon
return. FortuneTeller needs heavy cloth enclosure/flap, not unchanged Quiet
boards; its two directions can be associated with one proposed public flap
without proving outside routing. Hoard keeps independent Court and YellowHall
directions, grown architecture and unmeasured firm margins. The explicit stooping
Culvert cannot use the ordinary-standing Gallery, and yielding WarmSilt cannot
be replaced by rigid flat support.

Existing Cooling reference costs: {reference['declaredGeometryBufferBytes']:,}
declared geometry-buffer bytes, {reference['activeSceneAccessorStorageBytes']:,}
active-scene accessor storage bytes, {reference['activeUniquePrimitiveRecords']}
unique primitive records and {reference['expandedTriangleCount']:,} expanded
triangles. The complete reference inventory distinguishes declared buffers,
unused spans, image and total runtime-resource bytes for all16 forms. Fixed
industrial component range costs are also recorded. No Tallow mesh exists:
this proposal produces0 geometry-payload bytes; future encoded unique geometry
cost is unknown. No allocated-memory, draw-call, CPU/FPS or proved whole-form
reuse saving is inferred.

The JSON ledger records the exact original/A3 hashes, transitive aliases, full
candidate passages, all indexed incoming/outgoing/effect rows and counterpart
header classifications. Actual goto witnesses preserve the inherited indexed
line rows and separately report original line positions. All245 original
dispositions and42 protected relations remain the immutable reference.

Only three generated control JSON files admit explicit local CRLF/LF read
equivalence. Their references are the exact LF Git blob hashes. This local reader
policy does not change shared selector identity; exports verify raw fixed Git
blobs/IDs. Original Twine, images, prompts, geometry and skins are never normalized.

Run from a full fixed source tree with tools/art/requirements.txt:

    python -B tools/art/run.py tools/art/room-archetypes/reuse_shortlist/study.py --write
    python -B tools/art/run.py tools/art/room-archetypes/reuse_shortlist/study.py --check-only
    npm run check
    npm test
    python -B tools/art/run.py tools/art/check_art.py

For an exact Git-free archive, use the owned verify_rebuild.py. The portable
bundle is an offline review subset, not a full rebuild checkout. Use a new output
name with bundle.py/check_bundle_bytes.py; original packets must not be overwritten.
No server/account/CDN is needed; browser layout is unclaimed.
"""
    (DOC/'README.md').write_text(md,encoding='utf-8',newline='\n')
    style="""body{max-width:1750px;margin:auto;padding:28px;background:#e9e4d6;color:#303b37;font:20px/1.6 Georgia,serif}h1,h2,h3{font-weight:400}img{max-width:100%;height:auto}a{color:#41685b}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(410px,1fr));gap:28px}.card{border-top:2px solid #889b8c;padding-top:12px}.status{font:16px/1.5 sans-serif;color:#506158}pre{white-space:pre-wrap;font:14px/1.6 monospace;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;font-size:16px}th,td{border:1px solid #a7ad9d;padding:9px;text-align:left}details{margin:18px 0}code{overflow-wrap:anywhere}@media print{body{font-size:11pt}.grid{display:block}.card{break-inside:avoid}img{max-height:80vh;object-fit:contain}}"""
    parts=[f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Six source-fit candidates</title><style>{style}</style>',
           '<h1>Six source-fit candidates / one detailed comparison</h1><p class="status">PROPOSAL ONLY / pending Architect review / no new measured room or physical binding</p>',
           '<p>Six independent additional source roots, resolved through the accepted alias graph. One conditional exact-shell candidate, three configuration candidates and two protected no-fits. No reuse quota.</p>',
           '<p><a href="#detail">TallowStore detail</a> | <a href="#shortlist">All six</a> | <a href="#costs">Existing reference costs</a> | <a href="README.md">Guide and reproduction</a></p>',
           '<h2 id="detail">TheTallowStore / conditional exact-shell candidate</h2>',
           '<p>The whole Cooling shell stays unchanged. Its metres and opposing ports are a proposed warehouse interpretation. Cask/aisle fit and actual source-specific doorway count are unmeasured; a shared-front alternative stays open. A required edit downgrades this to configuration.</p>',
           '<a href="tallow-source-fit.png"><img src="tallow-source-fit.png" alt="Exact source directions beside an unchanged Cooling reference plan; no new physical room"></a>',
           '<p><a href="tallow-source-fit.svg">Editable plan SVG</a> | <a href="diagram-provenance.json">Plan controls and limits</a></p>',
           f'<a href="{rel("docs/art/room-archetypes/l8-industrial-first-v1/views/cooling-supported.png")}"><img src="{rel("docs/art/room-archetypes/l8-industrial-first-v1/views/cooling-supported.png")}" alt="Existing accepted Cooling export view, not a new TallowStore render"></a>',
           '<p class="status">Existing accepted donor export. No TallowStore render was made. Original donor stock zones are empty reservations; they do not certify casks.</p>',
           '<p>The source has no inline Cooling rest to inherit. Original core find events remain separate data: TallowStore7..12 with fresh/inured gating and Hoard8..13. Nothing in this proposal grants a reward, implements an action or adds a door.</p>',
           f'<p><a href="{rel("art-source/room-archetypes/reuse-shortlist-v1/detailed-tallow-store.json")}">Detailed source-fit handoff</a> | <a href="{rel("art-source/room-archetypes/reuse-shortlist-v1/source-contexts.json")}">Exact source context/classification records</a></p>',
           '<h2 id="shortlist">The six independent roots</h2><div class="grid">']
    for c in model['candidates']:
        source=c['source'];art=source['art'];opening=source['fullOriginalText'].split('\n',1)[1].split('<<',1)[0].strip()
        human=re.sub(r'(?<=[a-z])(?=[A-Z])',' ',c['contentId'].removeprefix('The'))
        parts.extend([f'<article class="card" id="{escape(c["contentId"])}"><h3>{escape(human)} / {escape(c["levelId"])}</h3><p><code>{escape(c["contentId"])}</code></p>',
                      f'<p class="status">{escape(c["classification"])} / {escape(c["comparisonStage"])} / native binding UNBOUND</p>',
                      f'<a href="{rel(art["image"]["path"])}"><img loading="lazy" src="{rel(art["image"]["path"])}" alt="Exact selected A3 reference for {escape(c["contentId"])}"></a>',
                      f'<p>{escape(c["proposal"])}</p><p>{escape(c["artReading"])}</p>',
                      '<details><summary>Original room prose and full source</summary><p>'+escape(opening).replace('\n','<br>')+'</p><pre>'+escape(source['fullOriginalText'])+'</pre></details>',
                      '<details><summary>Connections, conditions, effects and interpretation</summary><pre>'+escape(json.dumps(dict(sourceRequirements=c['sourceRequirements'],approachRequirements=c['approachRequirements'],outgoing=source['outgoing'],incoming=source['incoming'],indexedPassageEffects=source['effects'],emptyReservations=c['reservations'],openQuestions=c['openQuestions']),indent=2))+'</pre>',
                      f'<p><a href="{rel(art["record"]["path"])}">Original image record</a> | <a href="{rel(art["source"]["snapshotPath"])}">Exact original passage snapshot</a></p>',
                      f'<p>Image v{art["version"]} SHA256 <code>{art["image"]["sha256"]}</code><br>Passage SHA256 <code>{art["source"]["passageSha256"]}</code></p></details></article>'])
    parts.extend(['</div><h2 id="costs">Measured existing-file costs / no performance inference</h2>',
                  '<p>These are unchanged reference exports, not six new source locations already measured. Active accessor storage, whole declared buffers and image payload are distinct costs.</p>',
                  '<table><tr><th>Reference form</th><th>Declared buffer bytes</th><th>Active accessor bytes</th><th>Unused declared span</th><th>Expanded triangles</th></tr>'])
    for r in cost['forms']:parts.append('<tr>'+''.join('<td>'+escape(str(v))+'</td>' for v in [r['archetypeId'],r['declaredGeometryBufferBytes'],r['activeSceneAccessorStorageBytes'],r['declaredBufferBytesOutsideActiveAccessors'],r['expandedTriangleCount']])+'</tr>')
    parts.extend(['</table>',
                  f'<p><a href="{rel("assets/room-archetypes/reuse-shortlist-v1/reference-costs.json")}">Exact query/visual/file-cost inventory</a> | <a href="{rel("art-source/room-archetypes/reuse-shortlist-v1/shortlist.json")}">Machine-readable shortlist</a> | <a href="checks.json">Checks</a> | <a href="validation.md">Validation receipt guide</a></p>',
                  '<p>All16 forms/734 earlier Artist files, original A3 images/prompts and protected Hellmouth remain fixed. No mesh/material/v13/schema/SDK/provider/runtime/source-effect/campaign or Pages adoption. Human final material/tiling approval stays separate. Five detailed comparisons wait for the next review gate.</p></html>'])
    (DOC/'index.html').write_text('\n'.join(parts)+'\n',encoding='utf-8',newline='\n')
def control_fixtures():
    book=read(SRC.relative_to(ROOT)/'input-ledger.json');rows={r['path']:r for r in book['refs']};checked=[]
    for path in sorted(CONTROL):
        row=rows[path];lf=(ROOT/path).read_bytes().replace(b'\r\n',b'\n');crlf=lf.replace(b'\n',b'\r\n')
        validate_input_bytes(row,lf);validate_input_bytes(row,crlf)
        changed=json.loads(lf);changed['schemaVersion']=999
        try:validate_input_bytes(row,(json.dumps(changed,indent=2)+'\n').encode('utf-8'))
        except ValueError as error:need(str(error).startswith('FIXED_INPUT_BYTES '),'CONTROL_CONTENT_REFUSAL')
        else:raise ValueError('CONTROL_CONTENT_CHANGE_ACCEPTED')
        checked.append(dict(path=path,lfAndCrlfPassSameExactGitHash=True,realContentMutationRefused=True))
    original=next(r for r in book['refs'] if r['path'].endswith('src/layer8-rendering-works.twee'))
    raw=(ROOT/original['path']).read_bytes()
    need(b'\r\n' not in raw,'ORIGINAL_EXPECTED_LF_FIXTURE')
    try:validate_input_bytes(original,raw.replace(b'\n',b'\r\n'))
    except ValueError as error:need(str(error).startswith('FIXED_INPUT_BYTES '),'ORIGINAL_EOL_REFUSAL')
    else:raise ValueError('ORIGINAL_BYTES_NORMALIZED')
    return dict(generatedControls=checked,originalTwineEolMutationRefused=True,exportPolicy='Every packaged resource must match its raw fixed Git blob; local control-read equivalence does not relax export bytes.')
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--write',action='store_true');parser.add_argument('--check-only',action='store_true');args=parser.parse_args()
    model,detail,cost,context,cases=build_model();cost['industrialFixedModules']=module_costs()
    outputs=[(SRC/'shortlist.json',model),(SRC/'detailed-tallow-store.json',detail),(SRC/'source-contexts.json',context),(ASSET/'reference-costs.json',cost)]
    if args.write:
        for path,value in outputs:dump(path,value)
        diagram(model,detail);documents(model,detail,cost)
    else:
        for path,value in outputs:need(read(path.relative_to(ROOT))==value,'DERIVED_RECORD_DRIFT '+str(path))
    import sys
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    from review_page import check_html
    if args.write and not (DOC/'checks.json').exists():dump(DOC/'checks.json',dict(result='building-not-a-delivery-receipt'))
    links=check_html(DOC/'index.html',ROOT)
    import xml.etree.ElementTree as ET
    ET.parse(DOC/'tallow-source-fit.svg')
    result=dict(result='pass',independentAdditionalRoots=6,detailedComparisons=1,pendingDetailedComparisons=5,classifications=model['counts']['classifications'],
                acceptedFormsUnchanged=16,priorArtistPathsUnchanged=734,canonicalPlaceIdentityCount=187,sourcePassageDispositionCount=245,
                transitiveAliasDeclarations=15,protectedRelationsUnchanged=model['sourceRelationsUnchanged'],sourceContexts=len(context['contexts']),
                indexedCandidateOutgoingExits=sum(len(c['source']['outgoing']) for c in model['candidates']),coreFindRecordsPreserved=len(model['sourceCoreFinds']['records']),
                originalGotoWitnesses=sum(len(c['gotoWitnesses']) for c in context['contexts']),negativeCases=cases,controlPortability=control_fixtures(),relativeHtmlLinks=links,
                newMeshOrMaterialProduced=False,newSourceBindings=False,wholeFormReuseProved=False,performanceProved=False,browserLayoutReviewed=False,retainedHelpers=[])
    if args.write:dump(DOC/'checks.json',result)
    else:need(read((DOC/'checks.json').relative_to(ROOT))==result,'CHECK_RECEIPT_DRIFT')
    print(json.dumps({k:v for k,v in result.items() if k!='negativeCases'}))
if __name__=='__main__':main()
