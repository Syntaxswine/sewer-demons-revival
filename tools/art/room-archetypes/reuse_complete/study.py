"""Complete five held source-to-component comparisons; fixed Tallow is linked sixth."""
from pathlib import Path
from collections import Counter
import argparse,copy,hashlib,importlib.util,json
ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/reuse-complete-v1';ASSET=ROOT/'assets/room-archetypes/reuse-complete-v1';DOC=ROOT/'docs/art/room-archetypes/reuse-complete-v1'
DESIGN='assets/room-archetypes/catalogue-v13.json'
CONTROL={'source/catalogue.json','source/room-art-selection.json','source/room-archetype-selection-v13.json','source/room-reuse-proposal-selection-v1.json'}
IDS=['ThePumpRoom','TheFortuneTeller','TheSulphurHoard','TheCulvertRun','TheWarmSilt']
spec=importlib.util.spec_from_file_location('accepted_shortlist_source_reader',ROOT/'tools/art/room-archetypes/reuse_shortlist/study.py');short=importlib.util.module_from_spec(spec);spec.loader.exec_module(short)
def need(v,m):
    if not v:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads((ROOT/p).read_text(encoding='utf-8-sig'))
def encode(v):return (json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(encode(v))
def ref(p):
    p=str(p).replace('\\','/');b=(ROOT/p).read_bytes()
    return dict(path=p,sha256=sha(b.replace(b'\r\n',b'\n') if p in CONTROL else b))
def check_input(row,raw):
    if row['readPolicy'] in ['generated-control-json-crlf-to-lf-read-v1','review-contract-crlf-to-lf-read-v1']:raw=raw.replace(b'\r\n',b'\n')
    else:need(row['readPolicy']=='exact-bytes','READER_POLICY')
    need(sha(raw)==row['sha256'],'FIXED_INPUT_BYTES '+row['path'])
def inputs():
    ledger=read(SRC.relative_to(ROOT)/'input-ledger.json')
    for row in ledger['refs']:check_input(row,(ROOT/row['path']).read_bytes())
    frozen=read(SRC.relative_to(ROOT)/'frozen-inputs.json');need(len(frozen['files'])==774,'FROZEN_COUNT')
    for row in frozen['files']:need(sha((ROOT/row['path']).read_bytes())==row['sha256'],'FROZEN_BYTES '+row['path'])
    return ledger
def reader_probes():
    result=[]
    for row in read(SRC.relative_to(ROOT)/'input-ledger.json')['refs']:
        if row['readPolicy']=='exact-bytes':continue
        raw=(ROOT/row['path']).read_bytes().replace(b'\r\n',b'\n');check_input(row,raw);check_input(row,raw.replace(b'\n',b'\r\n'))
        if row['path'].endswith('.json'):
            value=json.loads(raw)
            if row['path']=='source/catalogue.json':value['places'][0]['contentId']+='-mutated'
            else:value['actualContentMutation']=True
            mutated=encode(value)
        else:mutated=raw+b'An actual changed instruction.\n'
        try:check_input(row,mutated)
        except ValueError:result.append(dict(path=row['path'],lfCrlfEquivalent=True,actualContentMutationRefused=True))
        else:raise ValueError('CONTENT_MUTATION_ACCEPTED')
    return result
def source_expected(cid,cat,selection,entries,resolve):return short.source_data(cid,cat,selection,entries,resolve)
def guard(model,context):
    cat,selection,entries,resolve,design,costs,components=context
    need([c['contentId'] for c in model['comparisons']]==IDS,'FIVE_EXACT_SOURCE_CHOICES')
    roots=[]
    for c in model['comparisons']:
        cid=c['contentId'];source=source_expected(cid,cat,selection,entries,resolve);root=resolve(cid)[0];roots.append(root)
        need(c['physicalRoot']==root==cid,'ALIAS_OR_PHYSICAL_ROOT_CHANGED')
        need(c['source']==source,'SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT')
        if cid=='TheCulvertRun':need(c['decision']=='protected-unsupported-no-fit' and c['requiresStoop'] is True,'STOOPING_SOURCE_NOT_STANDING')
        elif cid=='TheWarmSilt':need(c['decision']=='protected-unsupported-no-fit' and c['requiresYieldingSupport'] is True,'YIELDING_SOURCE_NOT_RIGID')
        else:
            if c['decision']=='exact-empty-template':need(not any(c['requiredConfigurationChanges'].values()),'EDITED_FORM_NOT_EXACT')
            need(c['decision']=='configuration','SOURCE_SPECIFIC_CONFIGURATION_REQUIRED')
        need(c['sourceDoorwayCount'] is None,'SOURCE_LINKS_NOT_DOOR_COUNT')
        need(c['transformPolicy']==dict(scale=1,mirror=False,properQuarterTurnsOnly=True),'NONRIGID_REUSE')
        need(c['assemblyFloorId'] is None and c['nativeFloorId'] is None and c['localProposedFloorId'] is None,'FLOOR_AUTHORITY_ESCALATION')
        need(c['queryWitnesses']==[],'UNBUILT_QUERY_WITNESS')
        false=['bodyPathProved','fullLaneProved','contentsFitProved','sourceEntryBound','effectsExecuted','nativeProviderProved','performanceProved','newBindingAdopted','wholeRoomFitProved','materialReuseProved']
        need(all(c[k] is False for k in false),'PROPOSAL_AUTHORITY_ESCALATION')
        need(c['futureUniqueEncodedGeometryBytes'] is None,'UNPRODUCED_BYTES_NOT_MEASURED')
        need(c['componentMeasurements']==components[cid],'COMPONENT_COST_OR_IDENTITY_DRIFT')
        for o in c['options']:need(o['referenceCost']==costs[o['archetypeId']],'FULL_DONOR_COST_DRIFT')
        for w in c['sourceWitnesses']:need(w in source['fullOriginalText'],'ORIGINAL_SOURCE_WITNESS')
        binding=next(b for b in design['contentBindings'] if b['contentId']==cid);need(binding['archetypeId'] is None,'NEW_BINDING_NOT_AUTHORIZED')
    need(len(set(roots))==5,'DUPLICATE_PHYSICAL_ROOT')
    need(model['coreFinds']==short.core_data(),'ORIGINAL_CORE_FIND_DRIFT')
    need(model['fixedSixth']==fixed_sixth(design),'FIXED_TALLOW_CHANGED')
    need(model['counts']==dict(detailedCases=6,newDetailedComparisons=5,fixedLinkedComparisons=1,configurationProposals=3,protectedCapabilityNoFits=2,currentTemplates=16,currentEmptyBindings=17,newBindings=0,newGeometryBytes=0),'COUNT_OR_SCOPE_DRIFT')
def fixed_sixth(design):
    return dict(contentId='TheTallowStore',status='fixed accepted empty-template authoring reference, not a new proposal/binding',
        originalDetailedComparison=ref('art-source/room-archetypes/reuse-shortlist-v1/detailed-tallow-store.json'),
        fixedBindingEvidence=ref('art-source/room-archetypes/tallow-template-v1/source-binding-evidence.json'),
        rawDesign=ref(DESIGN),acceptedSelection=ref('source/room-archetype-selection-v13.json'),
        originalProducer='c383110c31228100ee7c3c3f44fa68bd4f3e01ac',binding=next(b for b in design['contentBindings'] if b['contentId']=='TheTallowStore'),
        currentTemplateId='industrial.dry-cooling-store',unchangedPhysicalTemplate=True,contentsOrAisleFitProved=False,sharedFrontAlternativeMeasured=False,nativeOrSourceAdoption=False)
def negatives(model,context):
    result=[]
    def case(name,code,change):
        value=copy.deepcopy(model);change(value)
        try:guard(value,context)
        except ValueError as e:need(str(e)==code,'WRONG_REFUSAL '+name+': '+str(e));result.append(dict(case=name,code=str(e)))
        else:raise ValueError('NEGATIVE_ACCEPTED '+name)
    def c(m,id):return next(c for c in m['comparisons'] if c['contentId']==id)
    case('Pump FAR Backflow replaced with Siphon','SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT',lambda m:c(m,'ThePumpRoom')['source']['outgoing'][0].update(targetPassageId='TheSiphon'))
    case('Pump Confluence return erased','SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT',lambda m:c(m,'ThePumpRoom')['source']['outgoing'].pop())
    case('FortuneClue condition erased','SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT',lambda m:next(e for e in c(m,'TheFortuneTeller')['source']['effects'] if e['conditions'])['conditions'].clear())
    case('Hoard Court direction replaced','SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT',lambda m:c(m,'TheSulphurHoard')['source']['outgoing'][0].update(targetPassageId='TheCrust'))
    case('Original absent Hoard fresh field changed to false','ORIGINAL_CORE_FIND_DRIFT',lambda m:next(r for r in m['coreFinds']['records'] if r['contentId']=='TheSulphurHoard').update(freshFieldPresent=True,fresh=False))
    case('CORE goodfind fetch made automatic entry','ORIGINAL_CORE_FIND_DRIFT',lambda m:m['coreFinds'].update(trigger='entry'))
    case('Explicit Culvert stoop converted to standing configuration','STOOPING_SOURCE_NOT_STANDING',lambda m:c(m,'TheCulvertRun').update(decision='configuration'))
    case('Yielding WarmSilt converted to rigid reuse','YIELDING_SOURCE_NOT_RIGID',lambda m:c(m,'TheWarmSilt').update(decision='configuration'))
    case('WarmSilt collapsed into Stillborn','ALIAS_OR_PHYSICAL_ROOT_CHANGED',lambda m:c(m,'TheWarmSilt').update(physicalRoot='TheStillborn'))
    case('Cooling rest copied to Hoard','SOURCE_CONDITION_EFFECT_OR_DIRECTION_DRIFT',lambda m:c(m,'TheSulphurHoard')['source']['effects'].extend(c(m,'ThePumpRoom')['source']['effects']))
    case('Changed cloth enclosure called exact shell','EDITED_FORM_NOT_EXACT',lambda m:c(m,'TheFortuneTeller').update(decision='exact-empty-template'))
    case('Changed roof/openings called exact shell','EDITED_FORM_NOT_EXACT',lambda m:c(m,'ThePumpRoom').update(decision='exact-empty-template'))
    case('Changed material called exact shell','EDITED_FORM_NOT_EXACT',lambda m:c(m,'TheSulphurHoard').update(decision='exact-empty-template'))
    case('Scaled fixed component','NONRIGID_REUSE',lambda m:c(m,'ThePumpRoom')['transformPolicy'].update(scale=1.5))
    case('Mirrored fixed component','NONRIGID_REUSE',lambda m:c(m,'TheFortuneTeller')['transformPolicy'].update(mirror=True))
    case('L9 escalated to physical floor','FLOOR_AUTHORITY_ESCALATION',lambda m:c(m,'TheSulphurHoard').update(nativeFloorId='L9'))
    case('Unbuilt path certificate fabricated','UNBUILT_QUERY_WITNESS',lambda m:c(m,'ThePumpRoom')['queryWitnesses'].append(dict(path='fake',status='checked')))
    case('Unbuilt source entry granted','PROPOSAL_AUTHORITY_ESCALATION',lambda m:c(m,'TheFortuneTeller').update(sourceEntryBound=True))
    case('Future encoded bytes reported as measured','UNPRODUCED_BYTES_NOT_MEASURED',lambda m:c(m,'TheSulphurHoard').update(futureUniqueEncodedGeometryBytes=1824))
    case('Unused backing buffer silently free','COMPONENT_COST_OR_IDENTITY_DRIFT',lambda m:c(m,'TheFortuneTeller')['componentMeasurements']['total'].update(backingBytesOutsideSelectedAccessors=0))
    case('Semantic exit count asserted as door count','SOURCE_LINKS_NOT_DOOR_COUNT',lambda m:c(m,'TheFortuneTeller').update(sourceDoorwayCount=2))
    return result
def scope_check():
    frozen={r['path'] for r in read(SRC.relative_to(ROOT)/'frozen-inputs.json')['files']}
    expected={SRC.relative_to(ROOT).as_posix()+'/'+n for n in ['choices.json','input-ledger.json','frozen-inputs.json','comparisons.json','source-contexts.json']}
    expected|={ASSET.relative_to(ROOT).as_posix()+'/'+n for n in ['reference-costs.json','module-costs.json']}
    expected|={DOC.relative_to(ROOT).as_posix()+'/'+n for n in ['README.md','index.html','checks.json','artist-review.json','diagram-provenance.json']}
    expected|={DOC.relative_to(ROOT).as_posix()+'/plans/'+id+ext for id in IDS for ext in ['.png','.svg']}
    expected|={'tools/art/room-archetypes/reuse_complete/'+n for n in ['study.py','component_costs.py','presentation.py','bundle.py','check_bundle_bytes.py','verify_rebuild.py']}
    actual={p.relative_to(ROOT).as_posix() for prefix in ['art-source/room-archetypes','assets/room-archetypes','docs/art/room-archetypes','tools/art/room-archetypes'] for p in (ROOT/prefix).rglob('*') if p.is_file() and '__pycache__' not in p.parts}
    need(actual==frozen|expected,'TASK_ONLY_SCOPE '+str(sorted(actual-(frozen|expected))))
    return dict(newTaskPaths=len(expected),priorArtistPaths=774,newGeometryMaterialQueryOrBindingFiles=0)
def build(write):
    inputs();cat=read('source/catalogue.json');selection=read('source/room-art-selection.json');ledger,entries,resolve=short.alias_context();design=read(DESIGN);choices=read(SRC.relative_to(ROOT)/'choices.json')
    need(len(design['archetypes'])==16 and sum(b['status']=='archetype' for b in design['contentBindings'])==17,'FIXED_V13_COUNTS')
    costs={a['archetypeId']:short.reference_cost(a) for a in design['archetypes']}
    from component_costs import component,group_cost
    components={};comparisons=[]
    for choice in choices['cases']:
        cid=choice['contentId'];measurements=[component(c,design) for c in choice['components']];components[cid]=dict(modules=measurements,total=group_cost(measurements))
        row=copy.deepcopy(choice);row['source']=source_expected(cid,cat,selection,entries,resolve);row['physicalRoot']=resolve(cid)[0];row['levelId']=row['source']['art']['levelId']
        row['requiresStoop']=cid=='TheCulvertRun';row['requiresYieldingSupport']=cid=='TheWarmSilt'
        row['requiredConfigurationChanges']=dict(footprint=choice['decision']=='configuration',roof=choice['decision']=='configuration',enclosure=cid in ['ThePumpRoom','TheFortuneTeller','TheSulphurHoard'],openings=choice['decision']=='configuration',materials=choice['decision']=='configuration')
        row['componentMeasurements']=components[cid]
        for option in row['options']:option['referenceCost']=costs[option['archetypeId']]
        row.update(sourceDoorwayCount=None,transformPolicy=dict(scale=1,mirror=False,properQuarterTurnsOnly=True),localProposedFloorId=None,assemblyFloorId=None,nativeFloorId=None,queryWitnesses=[],futureUniqueEncodedGeometryBytes=None)
        for key in ['bodyPathProved','fullLaneProved','contentsFitProved','sourceEntryBound','effectsExecuted','nativeProviderProved','performanceProved','newBindingAdopted','wholeRoomFitProved','materialReuseProved']:row[key]=False
        comparisons.append(row)
    counts=dict(detailedCases=6,newDetailedComparisons=5,fixedLinkedComparisons=1,configurationProposals=3,protectedCapabilityNoFits=2,currentTemplates=16,currentEmptyBindings=17,newBindings=0,newGeometryBytes=0)
    model=dict(schemaVersion=1,profile='artist-complete-six-source-reuse-proposal-v1',assignmentCommit=choices['assignmentCommit'],counts=counts,comparisons=comparisons,fixedSixth=fixed_sixth(design),coreFinds=short.core_data(),
               sourceCoverage=dict(canonicalEntries=len(ledger['entries']),originalPassageDispositions=len(ledger['passageDispositions']),directAliases=len(ledger['directAliasDeclarations']),protectedRelations=len(ledger['relations'])),limits=choices['limits'])
    context=cat,selection,entries,resolve,design,costs,components;guard(model,context);negative=negatives(model,context)
    outputs={SRC/'comparisons.json':model,SRC/'source-contexts.json':short.contexts([dict(contentId=c) for c in ['TheTallowStore',*IDS]],cat),ASSET/'reference-costs.json':dict(profile='unchanged-sixteen-form-reference-costs-v1',forms=list(costs.values()),scope='Existing immutable donor closure/accessor costs, not future configurations or allocated runtime performance.'),ASSET/'module-costs.json':dict(profile='existing-component-candidate-costs-v1',cases=components,newGeometryProducedBytes=0,futureUniqueEncodedGeometryBytes=None,scope='Full backing buffers charged, including unused bytes. No new instances, material compatibility, support or whole-room/performance proof.')}
    for p,value in outputs.items():
        if write:dump(p,value)
        else:need(p.read_bytes()==encode(value),'GENERATED_BYTES '+str(p.relative_to(ROOT)))
    from presentation import render
    links=render(model,write)
    result=dict(result='pass',scope='Five detailed source-fit comparisons plus fixed Tallow sixth reference; proposal only.',counts=counts,sourceCoverage=model['sourceCoverage'],frozenEarlierArtistPaths=774,sourceContexts=len(outputs[SRC/'source-contexts.json']['contexts']),originalGotoWitnesses=sum(len(c['gotoWitnesses']) for c in outputs[SRC/'source-contexts.json']['contexts']),refusals=negative,portableReaderProbes=reader_probes(),relativeHtmlLinks=links,taskScope=scope_check(),queryWitnessesProduced=0)
    if write:dump(DOC/'checks.json',result)
    else:need((DOC/'checks.json').read_bytes()==encode(result),'CHECK_RECEIPT_BYTES')
    print(json.dumps(dict(result='pass',newDetailed=5,fixedSixth=1,configurations=3,protectedNoFits=2,frozenPaths=774,refusals=len(negative),links=links)))
def main():
    p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');p.add_argument('--check-only',action='store_true');a=p.parse_args();need(a.write!=a.check_only,'CHOOSE_WRITE_OR_CHECK');build(a.write)
if __name__=='__main__':main()
