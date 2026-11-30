/** Actual fixed-v13/C6.17 source-root pair; no hand-authored production substitutes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import {canonicalRoomData,digestRoomData,ROOM_LIMITS} from 'sewer-demons-revival/room-library';
import * as ui from 'sewer-demons-revival/room-review/bindings';
const input=getRoomTemplateBindingInput(),catalogue=p.getRoomBindingCatalogue();
const template=p.createRoomBindingTemplateEvidence('industrial.dry-cooling-store');
const ids=['TheCooling','TheTallowStore'],sources=ids.map(id=>p.createRoomBindingSourceView(id));
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const overview=yes(ui.projectBindingOverview(input,catalogue));
const shared=yes(ui.projectBindingTemplate(input,catalogue,template));
const models=sources.map((s,n)=>yes(ui.projectBindingSource(input,catalogue,ids[n],s)));
const frozen=v=>{if(v&&typeof v==='object'){assert.equal(Object.isFrozen(v),true);Object.values(v).forEach(frozen);}};
function old(kind){let reads=0;const child={};Object.defineProperty(child,'danger',{enumerable:true,get(){reads++;throw Error('prior child');}});return {view:{reviewVersion:1,scope:'development-shared-template-bindings',kind,child},child,reads:()=>reads};}
function refused(kind,make,code){const prior=old(kind),r=make(prior.view);assert.equal(r.ok,false);assert.equal(r.view,prior.view);assert.equal(prior.reads(),0);assert.equal(Object.isFrozen(prior.view),false);assert.equal(Object.isFrozen(prior.child),false);frozen(r.error);assert.equal(Object.isFrozen(r),true);if(code)assert.equal(r.error.code,code);return r;}
function seal(v){const prefix=v.artifactId.slice(0,v.artifactId.lastIndexOf(':')+1),{artifactId,...body}=v;v.artifactId=prefix+digestRoomData(body);return v;}

test('bounded public API and fixed complete input identities',()=>{
 assert.deepEqual(Object.keys(ui).sort(),['BINDING_REVIEW_LIMITS','projectBindingOverview','projectBindingSource','projectBindingTemplate']);
 assert.equal(overview.identity.input.artifactId,input.artifactId);assert.equal(overview.identity.catalogue.artifactId,catalogue.artifactId);
 assert.equal(overview.identity.libraryId,'room-library:4e31d5bc115b219d6c33e301280adede3aff8a2e1a3fc9395ecddf011fa1db02');
 assert.equal(overview.identity.artistCommit,'c383110c31228100ee7c3c3f44fa68bd4f3e01ac');assert.deepEqual(overview.identity.inputContext,input.context);
 assert.deepEqual(overview.identity.catalogueContext,catalogue.context);assert.equal(overview.identity.sourceLedgerDigest,catalogue.sourceLedgerDigest);
});
test('sixteen template reports, seventeen root references, two ready UI roots and fifteen pending',()=>{
 assert.deepEqual(overview.counts,{templates:16,sourceRootViews:17,readySourceRootModels:2,pendingSourceRootModels:15,ordinaryTemplatePaths:252,checkedOrdinaryTemplatePaths:252,fullOwnSideTemplateLanes:27,sourceToPortAssociations:30,fullInternalLanePaths:'not-measured'});
 assert.deepEqual(overview.producerCoverage,catalogue.currentCoverage);assert.equal(overview.producerCoverage.bindingViewsComplete,true);
 assert.deepEqual(overview.modelCoverage.readySourceRootIds,ids);assert.equal(overview.modelCoverage.pendingSourceRootIds.length,15);
 assert.deepEqual(overview.catalogue.templateReferences,catalogue.templates);assert.deepEqual(overview.catalogue.rootReferences.map(r=>r.reference),catalogue.roots);
 assert.deepEqual(overview.catalogue.rootReferences.filter(r=>r.modelStatus==='ready').map(r=>r.reference.contentId),ids);
 assert.equal(overview.catalogue.totals.newRoutes,0);assert.equal(overview.catalogue.totals.transformedComparisons,0);
});
test('global ledgers/dispositions/raw effects/alias roots/protected relations and nine profiles stay exact',()=>{
 assert.deepEqual(overview.sourceCoverage,{artReferences:187,passageDispositions:245,sourceExits:688,sourceEffects:950,dynamicExits:42,rootResolutionRecords:187,directAliases:15,canonicalPhysicalRoots:172,protectedRelations:42,measuredSourceRootBindings:17,templateCount:16,levelIds:['L1','L2','L3','L4','L5','L6','L7','L8','L9']});
 assert.deepEqual(overview.sourceResources.sourceLedger,input.library.sourceLedger);assert.deepEqual(overview.catalogue.sourceInventory,catalogue.sourceInventory);
 for(const key of ['contentBindings','relations','unresolved'])assert.deepEqual(overview.sourceResources[key],input.library.design[key]);
 assert.deepEqual(overview.sourceResources.aliases,input.library.aliases);assert.deepEqual(overview.levels,input.library.design.materialProfiles);
 const alias=overview.sourceResources.aliases.find(a=>a.contentId==='TheVentMouth');assert.deepEqual(alias.chain,['TheVentMouth','TheNineVents','TheVentField']);
 const area=overview.sourceResources.contentBindings.find(b=>b.contentId==='TheAreaGrate');assert.equal(area.status,'co-located');assert.equal(area.physicalLocationId,'TheGalleryOfGrates');assert.equal(area.storyAnchorId,'story.area-grate');assert.deepEqual(area.portBindings,[]);
 assert.ok(overview.sourceResources.sourceLedger.passageDispositions.some(d=>d.classification!=='place'));
});
test('one shared template preserves exact ordered ordinary paths without manufacturing full internal lanes',()=>{
 assert.deepEqual(shared.sourceRootIds,ids);assert.equal(shared.identity.template.artifactId,template.artifactId);
 assert.deepEqual(shared.ordinaryTemplateEvidence,template.publicReport);assert.equal(shared.ordinaryTemplateEvidence.paths.length,20);
 assert.deepEqual(shared.fullOwnSideLanes,template.ownSideLanes);assert.equal(shared.fullOwnSideLanes.length,2);
 assert.deepEqual(shared.fullInternalLanePaths,template.fullInternalLanePaths);assert.equal(shared.fullInternalLanePaths.status,'not-measured');
 assert.equal(shared.ordinaryBody.heightM,1.75);assert.equal(shared.ordinaryBody.radiusM,.25);
 assert.ok(shared.fullOwnSideLanes.every(l=>l.widthM===1&&l.heightM===2.4&&l.fullOwnSideLaneValidated&&!l.isolatedPlaneBodyReady&&l.sourceEntryBound===false));
 assert.deepEqual(shared.sourceForm,template.sourceForm);assert.deepEqual(shared.query.geometry,input.library.geometryFiles.find(f=>f.path===template.geometryRef.path).geometry);
 for(const port of shared.sourceForm.ports){const a=shared.sourceForm.anchors.find(a=>a.anchorId===port.approachAnchorId);assert.notDeepEqual(a.position,port.position);}
});
for(const [n,id] of ids.entries())test(id+' source output consumes the exact scoped producer view and only references the template',()=>{
 const s=sources[n],v=models[n];
 assert.equal(v.identity.source.artifactId,s.artifactId);assert.deepEqual(v.identity.sourceContext,s.context);assert.deepEqual(v.identity.template,s.templateEvidence);
 for(const key of ['rootBinding','colocatedStoryBindings','sourceContext','authoringSourceRecord','templateReference','templateEvidence','scopedPortAssociations','aggregatePortAssociations','unboundOwnedExits','floorContext','reservedZones','sourceEvents','guarantees'])assert.deepEqual(v[key],s[key],key);
 assert.deepEqual(v.sourceArtReferences,s.sourceArt);assert.equal(Object.hasOwn(v,'query'),false);assert.equal(Object.hasOwn(v,'ordinaryTemplateEvidence'),false);
 assert.equal(v.identity.template.artifactId,shared.identity.template.artifactId);assert.deepEqual(v.templateEvidence,models[1-n].templateEvidence);
 assert.equal(v.scopedPortAssociations.length,2);assert.ok(v.scopedPortAssociations.every(a=>a.contentId===id&&a.physicalLocationId===id&&a.sourceRow.fromContentId===id));
 assert.ok(v.sourceContext.sourceExits.every(e=>typeof e.actionLabel==='string'||e.actionLabel===null));
});
test('same donor floor and port names do not merge roots, sources, permissions or counterparts',()=>{
 assert.notEqual(models[0].identity.sourceContext.contextId,models[1].identity.sourceContext.contextId);
 assert.notEqual(models[0].rootBinding.physicalLocationId,models[1].rootBinding.physicalLocationId);
 for(const v of models){assert.deepEqual(v.floorContext.localFloors,[{floorId:'floor.cooling.local',surfaceH:0}]);assert.deepEqual(v.floorContext.assemblyFloorMappings,[]);assert.deepEqual(v.floorContext.nativeFloorMappings,[]);assert.equal(v.floorContext.scope,'template-local-only');}
 assert.deepEqual(models.map(v=>v.scopedPortAssociations.map(a=>[a.sourceExitId,a.sourceRow.toContentId,a.portId])),[
  [['TheCooling:exit:0','TheTallowStore','port.tallow-store'],['TheCooling:exit:1','TheKillingFloor','port.floor-return']],
  [['TheTallowStore:exit:0','TheCandleWorks','port.tallow-store'],['TheTallowStore:exit:1','TheCooling','port.floor-return']],
 ]);
 assert.deepEqual(shared.aggregatePortAssociations,template.aggregatePortAssociations);
 for(const v of models){assert.deepEqual(v.aggregatePortAssociations,shared.aggregatePortAssociations);assert.ok(v.scopedPortAssociations.every(a=>!a.counterpartBound&&!a.sourcePermissionEvaluated&&!a.sourceEntryBound));}
});
test('Cooling automatic conditional rest/HP and Tallow original CORE find/reset/eligibility/take remain separate raw data',()=>{
 const c=models[0].authoringSourceRecord,t=models[1].authoringSourceRecord;
 assert.ok(c.indexedEntryEffects.some(e=>e.source.includes('REST_TIME')));assert.ok(c.indexedEntryEffects.some(e=>e.source.includes('maxhp')));
 assert.ok(c.indexedEntryEffects.some(e=>e.conditions.length>0));assert.equal(c.coreFindBehavior,null);assert.deepEqual(t.indexedEntryEffects,[]);
 const find=t.coreFindBehavior;assert.equal(find.records.length,1);assert.deepEqual(find.records.map(r=>[r.contentId,r.min,r.max,r.fresh,r.freshFieldPresent,r.flag]),[['TheTallowStore',7,12,true,true,'tallowStoreLooted']]);
 assert.deepEqual(find.eligibilityAndTakeFunctions.map(f=>f.name),['eligibleFinds','pickFind','takeFind']);assert.ok(find.flagInitializers[0].source.text.includes('to false'));
 assert.ok(find.goodfindActionBranch.text.includes('setup.takeFind'));assert.equal(find.implemented,false);assert.equal(find.spatialBindingSupplied,false);
 for(const v of [c,t]){assert.equal(v.effectsExecuted,false);assert.deepEqual(v.stock,[]);assert.equal(v.stockBounds,null);assert.equal(v.stockFitProved,false);assert.ok(v.source.fullOriginalText.includes('<<'));}
});
test('manifest revision/profile is not coerced to design revision or adopted visual bytes',()=>{
 assert.equal(shared.sourceForm.revision,2);assert.equal(shared.manifestReference.designRevision,2);assert.equal(shared.manifestReference.originalManifestRevision,1);
 assert.equal(shared.manifestReference.manifestProfile,'artist-query-visual-handoff-v1');assert.equal(shared.manifestReference.visualFilesAdopted,false);
 assert.equal(overview.evidence.visualReferences.length,16);assert.ok(overview.evidence.visualReferences.some(v=>v.originalManifestRevision===null));
 assert.ok(overview.evidence.originalFiles.every(f=>!Object.hasOwn(f,'utf8')));assert.equal(overview.evidence.visualFilesAdopted,false);
});
test('unsupported water/low/hatch/staff/exterior and separately unbound outcomes remain global source data',()=>{
 const raw=canonicalRoomData(overview.sourceResources);for(const term of ['UNPLACED_CRAWL_INLET','UNBUILT_PUBLIC_AISLE_AND_STAFF_SUPPORT','landmark','hatch','exterior'])assert.ok(raw.toLowerCase().includes(term.toLowerCase()),term);
 const reserves=shared.sourceForm.reservedZones;assert.ok(reserves.every(z=>z.contents.length===0));assert.ok(models.every(v=>v.reservedZones.every(z=>z.contents.length===0)));
 for(const v of [overview,shared,...models]){assert.deepEqual(v.sourceEvents,[]);for(const key of ['sourcePermissionEvaluated','sourceEntryBound','sourceEffectsExecuted','fullInternalLanePathsProved','nativeProviderProved','campaignPlacementProved','assemblyFloorMapped','renderedGeometryProved'])assert.equal(v.guarantees[key],false);}
});
test('outputs are bounded detached deeply readonly; caller artifacts and children stay mutable',()=>{
 const i=structuredClone(input),d=structuredClone(catalogue),s=structuredClone(sources[0]),t=structuredClone(template);
 const before=[i,d,s,t].map(canonicalRoomData),v=yes(ui.projectBindingSource(i,d,ids[0],s)),w=yes(ui.projectBindingTemplate(i,d,t));
 assert.deepEqual([i,d,s,t].map(canonicalRoomData),before);assert.equal(Object.isFrozen(i),false);assert.equal(Object.isFrozen(i.library),false);assert.equal(Object.isFrozen(d.roots),false);assert.equal(Object.isFrozen(s.sourceContext),false);assert.equal(Object.isFrozen(t.publicReport),false);
 const originals=new WeakSet();function collect(x){if(x&&typeof x==='object'){originals.add(x);Object.values(x).forEach(collect);}}[i,d,s,t].forEach(collect);
 function detached(x){if(x&&typeof x==='object'){assert.equal(originals.has(x),false);Object.values(x).forEach(detached);}}detached(v);detached(w);
 for(const [model,limit] of [[overview,ui.BINDING_REVIEW_LIMITS.overviewBytes],[shared,ui.BINDING_REVIEW_LIMITS.templateBytes],...models.map(v=>[v,ui.BINDING_REVIEW_LIMITS.sourceBytes])]){assert.ok(Buffer.byteLength(canonicalRoomData(model))<=limit);frozen(model);}
 assert.equal(ROOM_LIMITS.bytes,8_000_000);assert.equal(ROOM_LIMITS.nodes,250_000);assert.equal(ROOM_LIMITS.depth,28);assert.equal(ROOM_LIMITS.pathChecks,8192);
 for(const ref of [...catalogue.templates,...catalogue.roots])assert.ok(Buffer.byteLength(canonicalRoomData(ref))<=ui.BINDING_REVIEW_LIMITS.referenceBytes);
});
test('all three repeated inspections consume no clock/RNG/DOM/storage/callback effects',()=>{
 const savedDate=globalThis.Date,savedRandom=Math.random,descriptors=new Map(),reads=[];
 try{
  globalThis.Date=class {constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('random');};
  for(const key of ['window','document','localStorage','dispatch','setTimeout']){descriptors.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,get(){reads.push(key);throw Error(key);}});}
  for(const make of [()=>ui.projectBindingOverview(input,catalogue),()=>ui.projectBindingTemplate(input,catalogue,template),()=>ui.projectBindingSource(input,catalogue,ids[0],sources[0])])assert.deepEqual(yes(make()),yes(make()));assert.deepEqual(reads,[]);
 }finally{globalThis.Date=savedDate;Math.random=savedRandom;for(const [key,d] of descriptors){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}}
});
for(const bad of [null,[],{},'not JSON'])test('malformed complete input preserves prior '+JSON.stringify(bad),()=>refused('overview',prior=>ui.projectBindingOverview(bad,catalogue,{acceptedView:prior})));
for(const kind of ['overview','template','source-root'])test(kind+' foreign requested context preserves exact prior',()=>{
 const context=kind==='source-root'?{...sources[0].context,physicalLocationId:'foreign'}:{...catalogue.context,contextId:'foreign'};
 refused(kind,prior=>kind==='overview'?ui.projectBindingOverview(input,catalogue,{context,acceptedView:prior}):kind==='template'?ui.projectBindingTemplate(input,catalogue,template,{context,acceptedView:prior}):ui.projectBindingSource(input,catalogue,ids[0],sources[0],{context,acceptedView:prior}),'binding_review_context_mismatch');
});
for(const mode of ['missing','reordered','resealed'])test('complete catalogue '+mode+' refuses',()=>{
 const d=structuredClone(catalogue);if(mode==='missing')d.roots.pop();if(mode==='reordered')d.templates.reverse();if(mode==='resealed'){d.roots[0].scopedSourceExitIds=[];seal(d);}
 refused('overview',prior=>ui.projectBindingOverview(input,d,{acceptedView:prior}));assert.equal(Object.isFrozen(d),false);
});
test('resealed source ledger/input is refused; no caller mutation',()=>{
 const i=structuredClone(input);i.library.sourceLedger.sourceEffects[0].source+=' altered';seal(i);const before=canonicalRoomData(i);
 refused('overview',prior=>ui.projectBindingOverview(i,catalogue,{acceptedView:prior}));assert.equal(canonicalRoomData(i),before);
});
test('swapping two individually valid source views is refused at explicit requested-root boundary',()=>{
 for(const n of [0,1])refused('source-root',prior=>ui.projectBindingSource(input,catalogue,ids[n],sources[1-n],{acceptedView:prior}),'binding_review_artifact_mismatch');
});
test('resealed source-port/source-snippet changes do not become valid',()=>{
 for(const field of ['port','snippet']){const s=structuredClone(sources[1]);if(field==='port')s.scopedPortAssociations[0].sourceExitId='TheCooling:exit:0';else s.authoringSourceRecord.coreFindBehavior.records[0].min=1;seal(s);refused('source-root',prior=>ui.projectBindingSource(input,catalogue,ids[1],s,{acceptedView:prior}));}
});
test('resealed ordinary point/template changes are refused; a valid other template remains pending',()=>{
 const t=structuredClone(template);t.publicReport.paths[0].points[0].x+=.1;seal(t);refused('template',prior=>ui.projectBindingTemplate(input,catalogue,t,{acceptedView:prior}));
 const other=p.createRoomBindingTemplateEvidence(catalogue.templates[0].archetypeId);refused('template',prior=>ui.projectBindingTemplate(input,catalogue,other,{acceptedView:prior}),'binding_review_model_pending');
});
test('all fifteen other source-root models refuse as pending rather than placeholders',()=>{
 for(const ref of catalogue.roots.filter(r=>!ids.includes(r.contentId)))refused('source-root',prior=>ui.projectBindingSource(input,catalogue,ref.contentId,null,{acceptedView:prior}),'binding_review_model_pending');
});
test('wrong-role artifacts refuse with coded results',()=>{
 refused('overview',prior=>ui.projectBindingOverview(input,template,{acceptedView:prior}),'binding_review_catalogue_required');
 refused('template',prior=>ui.projectBindingTemplate(input,catalogue,catalogue,{acceptedView:prior}),'binding_review_template_required');
 refused('source-root',prior=>ui.projectBindingSource(input,catalogue,ids[0],template,{acceptedView:prior}),'binding_review_source_required');
});
test('getter/cycle/exotic input and hostile thrown values do not escape or format caller data',()=>{
 let reads=0;const getter={};Object.defineProperty(getter,'profile',{enumerable:true,get(){reads++;throw Error('getter');}});
 const cycle={};cycle.self=cycle;for(const bad of [getter,cycle,new Date(),{a:NaN}])refused('overview',prior=>ui.projectBindingOverview(bad,catalogue,{acceptedView:prior}));assert.equal(reads,0);
 const thrown=new Proxy({}, {get(){reads++;throw Error('format');},getPrototypeOf(){reads++;throw Error('prototype');}}),raw=new Proxy({}, {ownKeys(){throw thrown;}});
 refused('overview',prior=>ui.projectBindingOverview(raw,catalogue,{acceptedView:prior}),'invalid_binding_review_input');assert.equal(reads,0);
});
test('options capture once, reject proxies/accessors/unknown callbacks and never read prior children',()=>{
 let traps=0;const proxy=new Proxy({}, {getPrototypeOf(){traps++;throw Error('trap');},ownKeys(){traps++;throw Error('trap');}});
 assert.equal(ui.projectBindingOverview(input,catalogue,proxy).error.code,'invalid_binding_review_options');assert.equal(traps,0);
 refused('overview',prior=>ui.projectBindingOverview(input,catalogue,{acceptedView:prior,persist(){throw Error('callback');}}),'invalid_binding_review_options');
 const prior=old('overview'),options={acceptedView:prior.view};Object.defineProperty(options,'context',{enumerable:true,get(){traps++;throw Error('getter');}});
 const r=ui.projectBindingOverview(input,catalogue,options);assert.equal(r.ok,false);assert.equal(r.view,prior.view);assert.equal(traps,0);assert.equal(prior.reads(),0);
});
test('context property-name/values retain bounded text budget and prior unchanged',()=>{
 for(const context of [{['x'.repeat(16_001)]:'a'},{profile:'x'.repeat(16_001)}])refused('overview',prior=>ui.projectBindingOverview(input,catalogue,{context,acceptedView:prior}),'binding_review_budget');
});
test('each raw artifact is detached once; a changing proxy cannot mix source snapshots',()=>{
 let reads=0,snapshot=sources[0];const raw=new Proxy({}, {ownKeys(){snapshot=++reads===1?sources[0]:sources[1];return Reflect.ownKeys(snapshot);},getOwnPropertyDescriptor(_,key){const d=Object.getOwnPropertyDescriptor(snapshot,key);return d?{...d,configurable:true}:undefined;}});
 const v=yes(ui.projectBindingSource(input,catalogue,ids[0],raw));assert.equal(reads,1);assert.equal(v.identity.source.artifactId,sources[0].artifactId);assert.deepEqual(v.sourceContext,sources[0].sourceContext);
});
test('complete input, catalogue and template each expose only one raw snapshot to the public validator',()=>{
 const counts=[];const once=value=>{let n=0;counts.push(()=>n);return new Proxy({}, {ownKeys(){assert.equal(++n,1,'Raw artifact traversed twice.');return Reflect.ownKeys(value);},getOwnPropertyDescriptor(_,key){const d=Object.getOwnPropertyDescriptor(value,key);return d?{...d,configurable:true}:undefined;}});};
 const v=yes(ui.projectBindingTemplate(once(input),once(catalogue),once(template)));assert.deepEqual(counts.map(read=>read()),[1,1,1]);assert.deepEqual(v,shared);
});
test('inherited source byte/node/depth ceilings are never enlarged by review options',()=>{
 const deep={};let child=deep;for(let n=0;n<ROOM_LIMITS.depth+1;n++){child.next={};child=child.next;}
 refused('overview',prior=>ui.projectBindingOverview(deep,catalogue,{acceptedView:prior}),'DATA_BUDGET');
 const excessive=Array.from({length:ROOM_LIMITS.nodes+1},()=>null);refused('overview',prior=>ui.projectBindingOverview(excessive,catalogue,{acceptedView:prior}),'DENSE_ARRAY_REQUIRED');
});
test('encoded artifact input and exact producer byte ceiling agree with constructor behavior',()=>{
 const i=canonicalRoomData(input),d=canonicalRoomData(catalogue),s=canonicalRoomData(sources[0]);assert.deepEqual(yes(ui.projectBindingSource(i,d,ids[0],s)),models[0]);
 const padded=' '.repeat(ROOM_LIMITS.bytes-Buffer.byteLength(i))+i;assert.deepEqual(yes(ui.projectBindingOverview(padded,d)),overview);
 refused('overview',prior=>ui.projectBindingOverview(' '+padded,d,{acceptedView:prior}),'DATA_BUDGET');
});
