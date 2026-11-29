"""Binding-only empty TallowStore experiment; never creates geometry or game state."""
from pathlib import Path
import argparse,copy,hashlib,importlib.util,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/tallow-template-v1'
ASSET=ROOT/'assets/room-archetypes/tallow-template-v1'
DOC=ROOT/'docs/art/room-archetypes/tallow-template-v1'
DESIGN='assets/room-archetypes/catalogue-v13.json'
PREVIOUS='assets/room-archetypes/catalogue-v12.json'
FORM='industrial.dry-cooling-store'
PREFIXES=('art-source/room-archetypes/','assets/room-archetypes/','docs/art/room-archetypes/','tools/art/room-archetypes/')
spec=importlib.util.spec_from_file_location('fixed_shortlist_source_helpers',ROOT/'tools/art/room-archetypes/reuse_shortlist/study.py')
short=importlib.util.module_from_spec(spec);spec.loader.exec_module(short)
def need(v,m):
    if not v:raise ValueError(m)
def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8-sig'))
def sha(b):return hashlib.sha256(b).hexdigest()
def dump(p,v):
    p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def encode(v):return (json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
def ref(p):return dict(path=str(p),sha256=sha((ROOT/p).read_bytes()))
def verify_input(row,raw):
    policies={'generated-control-json-crlf-to-lf-read-v1','review-contract-crlf-to-lf-read-v1','exact-bytes'}
    need(row['readPolicy'] in policies,'INPUT_READER_POLICY')
    if row['readPolicy']!='exact-bytes':raw=raw.replace(b'\r\n',b'\n')
    need(sha(raw)==row['sha256'],'FIXED_INPUT_BYTES '+row['path'])
def reader_probes():
    rows=read(SRC.relative_to(ROOT)/'input-ledger.json')['refs'];result=[]
    for row in rows:
        if row['readPolicy']=='exact-bytes':continue
        raw=(ROOT/row['path']).read_bytes().replace(b'\r\n',b'\n')
        verify_input(row,raw);verify_input(row,raw.replace(b'\n',b'\r\n'))
        if row['path']=='source/catalogue.json':
            value=json.loads(raw);value['places'][0]['contentId']+='-mutated';changed=encode(value)
        elif row['path'].endswith('.json'):
            value=json.loads(raw);value['actualContentMutation']=True;changed=encode(value)
        else:changed=raw+b'An actual new contract instruction.\n'
        try:verify_input(row,changed)
        except ValueError:result.append(dict(path=row['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
        else:raise ValueError('ACTUAL_CONTENT_CHANGE_ACCEPTED')
    source=read('source/room-art-selection.json');selected=next(r for r in source['selected'] if r['contentId']=='TheTallowStore')
    raw=(ROOT/selected['source']['snapshotPath']).read_bytes();alternate=raw.replace(b'\r\n',b'\n')
    if alternate==raw:alternate=raw.replace(b'\n',b'\r\n')
    row=dict(path=selected['source']['snapshotPath'],sha256=selected['source']['passageSha256'],readPolicy='exact-bytes')
    verify_input(row,raw)
    try:verify_input(row,alternate)
    except ValueError:result.append(dict(path=row['path'],originalSourceEolChangeRefused=True))
    else:raise ValueError('ORIGINAL_SOURCE_EOL_NORMALIZED')
    return result
def scope_check():
    expected={'art-source/room-archetypes/tallow-template-v1/'+n for n in ['input-ledger.json','frozen-inputs.json','experiment.json','source-binding-evidence.json','metadata-diff.json']}
    expected|={'assets/room-archetypes/catalogue-v13.json','assets/room-archetypes/tallow-template-v1/costs.json','assets/room-archetypes/tallow-template-v1/public-query-check.json'}
    expected|={'docs/art/room-archetypes/tallow-template-v1/'+n for n in ['binding-comparison.png','binding-comparison.svg','diagram-provenance.json','index.html','checks.json','README.md','artist-review.json']}
    expected|={'tools/art/room-archetypes/tallow_template/'+n for n in ['study.py','public_query.mjs','presentation.py','bundle.py','check_bundle_bytes.py','verify_rebuild.py']}
    frozen={r['path'] for r in read(SRC.relative_to(ROOT)/'frozen-inputs.json')['files']}
    files={p.relative_to(ROOT).as_posix() for prefix in PREFIXES for p in (ROOT/prefix).rglob('*') if p.is_file() and '__pycache__' not in p.parts}
    need(files==frozen|expected,'TASK_PATH_SCOPE '+str(sorted(files-(frozen|expected))))
    need(not any(Path(p).suffix in ['.obj','.bin','.gltf','.mtl'] or Path(p).name=='geometry.json' for p in expected),'NEW_GEOMETRY_PAYLOAD')
    return dict(newTaskPaths=len(expected),priorPaths=len(frozen),canonicalGeometryPayloadBytes=0)
def fixed_inputs():
    ledger=read(SRC.relative_to(ROOT)/'input-ledger.json')
    for row in ledger['refs']:
        raw=(ROOT/row['path']).read_bytes()
        verify_input(row,raw)
    frozen=read(SRC.relative_to(ROOT)/'frozen-inputs.json')
    need(len(frozen['files'])==753,'FROZEN_PATH_COUNT')
    for row in frozen['files']:need(sha((ROOT/row['path']).read_bytes())==row['sha256'],'FROZEN_BYTES '+row['path'])
    return ledger
def expected_design(old):
    d=copy.deepcopy(old);d['libraryVersion']='a5-tallow-empty-template1'
    d['evidence']=dict(kind='authored-candidate',label='Binding-only empty TallowStore/Cooling experiment;16 immutable geometry templates,17 distinct source roots; no contents/exterior/native authority',authoringCommit=None)
    a=next(a for a in d['archetypes'] if a['archetypeId']==FORM)
    a['revision']+=1;a['referenceContentIds'].append('TheTallowStore')
    b=next(b for b in d['contentBindings'] if b['contentId']=='TheTallowStore')
    b.update(archetypeId=FORM,status='archetype',reason='Empty authoring-only exact-template reuse under the selected opposite-aperture hypothesis; original source identity/mechanics remain distinct. Cask/aisle/contents fit, shared-front alternative, exterior counterparts, source entry and native floors remain unproved.',storyAnchorId='story.centre',
             portBindings=[dict(sourceExitId='TheTallowStore:exit:0',portId='port.tallow-store'),dict(sourceExitId='TheTallowStore:exit:1',portId='port.floor-return')])
    u=next(u for u in d['unresolved'] if u['contentIds']==['TheTallowStore'] and u['code']=='FORM_NOT_MEASURED')
    u.update(code='EMPTY_TEMPLATE_BINDING_ONLY',reason='Opposite-aperture empty template only. Original CandleWorks/Cooling counterparts and exterior support/source entry, casks/chocks/slate/coin, stocked aisle clearance and all CORE find execution remain unbuilt; shared-front alternative is unmeasured.')
    return d
def differences(a,b,path=''):
    if type(a)!=type(b):return [dict(path=path,before=a,after=b)]
    if isinstance(a,dict):
        need(set(a)==set(b),'NO_NEW_DESIGN_FIELDS')
        return [r for k in a for r in differences(a[k],b[k],path+'/'+k)]
    if isinstance(a,list) and len(a)==len(b):return [r for i,(x,y) in enumerate(zip(a,b)) for r in differences(x,y,path+'/'+str(i))]
    return [] if a==b else [dict(path=path,before=a,after=b)]
def source_model(design,experiment):
    cat=read('source/catalogue.json');selection=read('source/room-art-selection.json')
    ledger,entries,resolve=short.alias_context()
    oldmodel=read('art-source/room-archetypes/reuse-shortlist-v1/shortlist.json')
    core=copy.deepcopy(oldmodel['sourceCoreFinds'])
    need(core==short.core_data(),'ORIGINAL_CORE_FIND_DRIFT')
    core['records']=[r for r in core['records'] if r['contentId']=='TheTallowStore']
    core['flagInitializers']=[r for r in core['flagInitializers'] if r['flag']=='tallowStoreLooted']
    groups=[]
    for cid in experiment['sourceRootIds']:
        source=short.source_data(cid,cat,selection,entries,resolve)
        need(source['resolvedPhysicalRoot']==cid,'INDEPENDENT_ORIGINAL_ROOT')
        binding=next(b for b in design['contentBindings'] if b['contentId']==cid)
        associations=[]
        for m in binding['portBindings']:
            e=next(e for e in source['outgoing'] if e['exitId']==m['sourceExitId'])
            p=next(p for p in design['archetypes'] if p['archetypeId']==FORM)['ports']
            port=next(p for p in p if p['portId']==m['portId'])
            associations.append(dict(sourceExitId=e['exitId'],portId=m['portId'],sourceTarget=e['targetPassageId'],sourceKind=e['kind'],sourceConditions=e['conditions'],sourceRow=e,approachAnchorId=port['approachAnchorId'],counterpartBound=False,sourceEntryBound=False))
        groups.append(dict(contentId=cid,physicalLocationId=cid,binding=binding,source=source,sourceScopedAssociations=associations,
                           indexedEntryEffects=source['effects'],coreFindBehavior=core if cid=='TheTallowStore' else None,effectsExecuted=False,stock=[],stockBounds=None,stockFitProved=False))
    return dict(schemaVersion=1,profile='artist-shared-empty-template-source-bindings-v1',authority='Authoring-only two independent locations; no gameplay/campaign/native adoption.',
        originalCommit=short.ORIGINAL,sourceArtLedger=ref(short.LEDGER),sourceBindingGroups=groups,
        coverage=dict(canonicalEntries=len(ledger['entries']),originalPassageDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations'])),
        contexts=short.contexts([dict(contentId=c) for c in experiment['sourceRootIds']],cat),claims=copy.deepcopy(experiment['claims']),
        donorNamePolicy='Port/anchor/floor/construction IDs, old limits and glTF sourceContentId extras retain original Cooling-template provenance; no name is new target, state or place authority.',
        limits=['Opposite-aperture placement/dimensions are newly authored, not recovered from pictures. Shared-front alternative is unmeasured.',
                'Historical first-profile limits remain byte-identical in the template; the original donor source/effect wording is not TallowStore behavior.',
                'No cask/chock/slate/coin/stock/actor/machine/light/effect is supplied; every original reservation remains empty. No stocked aisle or after-contents path claim.',
                'No exterior support, adjacency, source entry, assembly/native floor, renderer conformance or performance authority.'])
def validate(design,model,experiment):
    old=read(PREVIOUS);expected=expected_design(old)
    need(len(design['archetypes'])==16 and len({a['archetypeId'] for a in design['archetypes']})==16,'EXACT_TEMPLATE_COUNT')
    for a,b in zip(design['archetypes'],old['archetypes']):
        if a['archetypeId']==FORM:
            need({k:v for k,v in a.items() if k not in ['revision','referenceContentIds']}=={k:v for k,v in b.items() if k not in ['revision','referenceContentIds']},'EXACT_PHYSICAL_TEMPLATE_CHANGED')
        else:need(a==b,'OTHER_FORM_CHANGED')
    for b in design['contentBindings']:
        if b['contentId']=='TheTallowStore':
            need(b['physicalLocationId']==b['contentId'],'INDEPENDENT_ROOT_COLLAPSED')
            need(b['portBindings']==next(x for x in expected['contentBindings'] if x['contentId']=='TheTallowStore')['portBindings'],'SOURCE_EXIT_SCOPE')
    need(design==expected,'DESIGN_METADATA_DIFF')
    roots=[b['physicalLocationId'] for b in design['contentBindings'] if b['status']=='archetype']
    need(len(roots)==len(set(roots))==17,'SEVENTEEN_INDEPENDENT_ROOTS')
    need(experiment['sourceRootIds']==['TheCooling','TheTallowStore'],'TWO_SOURCE_ROOTS')
    need(len(experiment['placements'])==2 and len({p['evidenceContextId'] for p in experiment['placements']})==2,'DISTINCT_EVIDENCE_CONTEXTS')
    need([p['contentId'] for p in experiment['placements']]==experiment['sourceRootIds'],'PLACEMENT_SOURCE_GROUP')
    for p in experiment['placements']:
        need(p['quarterTurn'] in [0,1,2,3] and p['scale']==1 and p['mirror'] is False and p['determinant']==1,'NONRIGID_EXACT_REUSE')
        need(p['assemblyFloorId'] is None and p['nativeFloorId'] is None and p['localFloorId']=='floor.cooling.local','FLOOR_AUTHORITY_ESCALATION')
    claims=experiment['claims']
    false=['caskAisleFitProved','bodyAfterContentsProved','sourceEntryBound','effectsExecuted','exteriorSupportProved','assemblyFloorMapped','nativeProviderProved','campaignPlacementProved','renderedTallowStoreProved','performanceProved']
    need(all(claims[k] is False for k in false) and claims['emptyTemplateReuse'] is True and all(claims[k]==0 for k in ['newGeometryBytes','newMeshBytes','newBufferBytes','newMaterialBytes','newQueryFileBytes']),'FALSE_CONTENTS_OR_ENTRY_AUTHORITY')
    need(model['claims']==read(SRC.relative_to(ROOT)/'experiment.json')['claims']==claims,'FALSE_CONTENTS_OR_ENTRY_AUTHORITY')
    need(model==source_model(design,experiment),'ORIGINAL_SOURCE_MECHANICS_OR_SCOPE')
    for a in design['archetypes']:need(all(z['contents']==[] for z in a['reservedZones']),'EMPTY_RESERVATIONS')
def negatives(design,model,experiment):
    result=[]
    def attempt(name,code,change):
        a,b,c=copy.deepcopy(design),copy.deepcopy(model),copy.deepcopy(experiment);change(a,b,c)
        try:validate(a,b,c)
        except ValueError as error:
            need(str(error)==code,'WRONG_REFUSAL '+name+': '+str(error));result.append(dict(case=name,code=str(error)))
        else:raise ValueError('NEGATIVE_ACCEPTED '+name)
    def form(d):return next(a for a in d['archetypes'] if a['archetypeId']==FORM)
    def binding(d):return next(b for b in d['contentBindings'] if b['contentId']=='TheTallowStore')
    attempt('Collapse Tallow into Cooling co-location','INDEPENDENT_ROOT_COLLAPSED',lambda d,m,e:binding(d).update(physicalLocationId='TheCooling'))
    attempt('Foreign Cooling exit in Tallow mapping','SOURCE_EXIT_SCOPE',lambda d,m,e:binding(d)['portBindings'][0].update(sourceExitId='TheCooling:exit:0'))
    attempt('Change an opening while claiming exact template','EXACT_PHYSICAL_TEMPLATE_CHANGED',lambda d,m,e:form(d)['ports'][0]['position'].update(y=6.3))
    attempt('Repin a changed query as exact old geometry','EXACT_PHYSICAL_TEMPLATE_CHANGED',lambda d,m,e:form(d)['geometryRef'].update(sha256='0'*64))
    attempt('Scale a source placement','NONRIGID_EXACT_REUSE',lambda d,m,e:e['placements'][1].update(scale=.9))
    attempt('Mirror a source placement','NONRIGID_EXACT_REUSE',lambda d,m,e:e['placements'][1].update(mirror=True,determinant=-1))
    attempt('Story level used as native floor','FLOOR_AUTHORITY_ESCALATION',lambda d,m,e:e['placements'][1].update(nativeFloorId='L8'))
    attempt('Unbuilt cask aisle claimed fit','FALSE_CONTENTS_OR_ENTRY_AUTHORITY',lambda d,m,e:m['claims'].update(caskAisleFitProved=True))
    attempt('Empty paths claimed valid after contents','FALSE_CONTENTS_OR_ENTRY_AUTHORITY',lambda d,m,e:m['claims'].update(bodyAfterContentsProved=True))
    attempt('Source entry granted from a port name','FALSE_CONTENTS_OR_ENTRY_AUTHORITY',lambda d,m,e:m['claims'].update(sourceEntryBound=True))
    attempt('Cooling rest copied into Tallow','ORIGINAL_SOURCE_MECHANICS_OR_SCOPE',lambda d,m,e:m['sourceBindingGroups'][1]['indexedEntryEffects'].extend(m['sourceBindingGroups'][0]['indexedEntryEffects']))
    attempt('Tallow CORE find recast as automatic entry','ORIGINAL_SOURCE_MECHANICS_OR_SCOPE',lambda d,m,e:m['sourceBindingGroups'][1]['coreFindBehavior'].update(trigger='entry'))
    attempt('Cooling acquires Tallow loot behavior','ORIGINAL_SOURCE_MECHANICS_OR_SCOPE',lambda d,m,e:m['sourceBindingGroups'][0].update(coreFindBehavior=m['sourceBindingGroups'][1]['coreFindBehavior']))
    attempt('Global port-name lookup gives CandleWorks to Cooling','ORIGINAL_SOURCE_MECHANICS_OR_SCOPE',lambda d,m,e:m['sourceBindingGroups'][0]['sourceScopedAssociations'][0].update(sourceTarget='TheCandleWorks'))
    return result
def build(write):
    fixed_inputs();readers=reader_probes();old=read(PREVIOUS);experiment=read(SRC.relative_to(ROOT)/'experiment.json');design=expected_design(old);model=source_model(design,experiment);validate(design,model,experiment)
    diff=differences(old,design)
    form=next(a for a in old['archetypes'] if a['archetypeId']==FORM)
    donor=short.reference_cost(form)
    allcosts=[short.reference_cost(a) for a in old['archetypes']]
    buffers={b['path']:b for c in allcosts for b in c['declaredBuffers']}
    costs=dict(profile='existing-template-versus-new-binding-metadata-cost-v1',templates=16,sourceRootBindings=17,
        newGeometryBytes=0,newMeshBytes=0,newBufferBytes=0,newMaterialBytes=0,newQueryFileBytes=0,
        donor=donor,uniqueExistingTemplateBufferFiles=len(buffers),uniqueExistingTemplateBufferBytes=sum(b['byteLength'] for b in buffers.values()),
        perIndependentPlacementReferencedActiveGeometryBytes=donor['activeSceneAccessorStorageBytes'],
        v12DesignBytes=len((ROOT/PREVIOUS).read_bytes()),v13DesignBytes=len(encode(design)),serializedDesignByteDelta=len(encode(design))-len((ROOT/PREVIOUS).read_bytes()),
        metadataDiffBytes=len(encode(diff)),futureUniqueContentsBytes=None,
        costAuthority='Existing immutable file/accessor ranges; new authoring metadata is separate. Logical references are not allocation, draw-call, memory, CPU or FPS measurements.')
    outputs={ROOT/DESIGN:design,SRC/'source-binding-evidence.json':model,SRC/'metadata-diff.json':dict(previousDesign=ref(PREVIOUS),policy='Complete field-level difference; only revision/reference IDs, Tallow binding/unresolved metadata, library version and evidence label change.',fields=diff),ASSET/'costs.json':costs}
    if write:
        for p,v in outputs.items():dump(p,v)
    else:
        for p,v in outputs.items():need(p.read_bytes()==encode(v),'GENERATED_BYTES '+str(p.relative_to(ROOT)))
    command=['node',str(Path(__file__).with_name('public_query.mjs'))]
    public=json.loads(subprocess.run(command,cwd=ROOT,capture_output=True,text=True,check=True).stdout)
    target=ASSET/'public-query-check.json'
    if write:dump(target,public)
    else:need(target.read_bytes()==encode(public),'PUBLIC_QUERY_BYTES')
    from presentation import render
    diagram=render(model,design,experiment,write)
    checks=dict(result='pass',scope='Binding-only empty-template authoring; no SDK/native/campaign/source-entry execution.',frozenEarlierArtistPaths=753,archetypeTemplates=16,independentSourceRootBindings=17,allCanonicalEntries=187,originalDispositions=245,protectedRelations=42,directAliases=15,designFieldChanges=len(diff),ownedRefusals=negatives(design,model,experiment),publicNegativeCases=public['negativeCases'],publicBodyPaths=public['local']['paths'].__len__(),fullDeclaredPortLanes=2,independentProperComparisonContexts=len(public['placements']),newGeometryBytes=0,readerProbes=readers,taskScope=scope_check(),relativeHtmlLinks=diagram['links'],limits=model['limits'])
    if write:dump(DOC/'checks.json',checks)
    else:need((DOC/'checks.json').read_bytes()==encode(checks),'CHECK_RECEIPT_BYTES')
    print(json.dumps(dict(result='pass',templates=16,sourceRootBindings=17,frozenPaths=753,bodyPaths=20,comparisonPlacements=2,ownedRefusals=len(checks['ownedRefusals']),publicRefusals=len(public['negativeCases']),metadataFieldChanges=len(diff),links=diagram['links'])))
def main():
    p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'CHOOSE_WRITE_OR_CHECK');build(a.write)
if __name__=='__main__':main()
