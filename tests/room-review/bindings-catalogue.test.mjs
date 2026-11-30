/** Complete actual fixed-v13/C6.17 projection, without native or synthetic map authority. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import {canonicalRoomData,digestRoomData,ROOM_LIMITS} from 'sewer-demons-revival/room-library';
import * as ui from 'sewer-demons-revival/room-review/bindings/catalogue';
const input=getRoomTemplateBindingInput(),catalogue=p.getRoomBindingCatalogue();
const templates=catalogue.templates.map(r=>p.createRoomBindingTemplateEvidence(r.archetypeId)),sources=catalogue.roots.map(r=>p.createRoomBindingSourceView(r.contentId));
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const overview=yes(ui.projectBindingCatalogueOverview(input,catalogue));
const templateModels=templates.map(t=>yes(ui.projectBindingCatalogueTemplate(input,catalogue,t.archetypeId,t)));
const sourceModels=sources.map(s=>yes(ui.projectBindingCatalogueSource(input,catalogue,s.rootBinding.contentId,s)));
const descriptor=yes(ui.projectBindingCatalogueDescriptor(input,catalogue));
const template=id=>templateModels.find(v=>v.sourceForm.archetypeId===id),source=id=>sourceModels.find(v=>v.rootBinding.contentId===id);
const frozen=v=>{if(v&&typeof v==='object'){assert.equal(Object.isFrozen(v),true);Object.values(v).forEach(frozen);}};
function prior(kind){let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child');}});return {view:{reviewVersion:1,scope:'development-complete-binding-catalogue',kind,child},child,reads:()=>reads};}
function refused(kind,make,code){const old=prior(kind),r=make(old.view);assert.equal(r.ok,false);assert.equal(r.view,old.view);assert.equal(old.reads(),0);assert.equal(Object.isFrozen(old.view),false);assert.equal(Object.isFrozen(old.child),false);frozen(r.error);assert.ok(Object.isFrozen(r));if(code)assert.equal(r.error.code,code);return r;}
const ref=v=>{const s=canonicalRoomData(v);return {kind:v.kind,modelId:v.modelId,bytes:Buffer.byteLength(s),sha256:createHash('sha256').update(s).digest('hex')};};
function reseal(v,key='artifactId'){const prefix=v[key].slice(0,v[key].lastIndexOf(':')+1),body={...v};delete body[key];v[key]=prefix+digestRoomData(body);return v;}

test('only implemented complete constructors/validator and separate measured limits are exported',()=>{
 assert.deepEqual(Object.keys(ui).sort(),['BINDING_CATALOGUE_REVIEW_LIMITS','projectBindingCatalogueDescriptor','projectBindingCatalogueOverview','projectBindingCatalogueSource','projectBindingCatalogueTemplate','validateBindingCatalogueReview']);
 assert.deepEqual(ui.BINDING_CATALOGUE_REVIEW_LIMITS,{overviewBytes:2_000_000,templateBytes:256_000,sourceBytes:64_000,descriptorBytes:80_000,referenceBytes:16_000,contextBytes:16_000});
 assert.equal(overview.identity.input.artifactId,input.artifactId);assert.equal(overview.identity.catalogue.artifactId,catalogue.artifactId);assert.equal(overview.identity.libraryId,'room-library:4e31d5bc115b219d6c33e301280adede3aff8a2e1a3fc9395ecddf011fa1db02');
 assert.equal(overview.identity.artistCommit,'c383110c31228100ee7c3c3f44fa68bd4f3e01ac');assert.equal(ROOM_LIMITS.bytes,8_000_000);assert.equal(ROOM_LIMITS.nodes,250_000);assert.equal(ROOM_LIMITS.depth,28);assert.equal(ROOM_LIMITS.pathChecks,8192);
});
test('all source inventory/global disposition/alias/relationship identities and nine profiles stay exact',()=>{
 assert.deepEqual(overview.counts,{templates:16,sourceRootViews:17,readyTemplateModels:16,readySourceRootModels:17,ordinaryTemplatePaths:252,checkedOrdinaryTemplatePaths:252,fullOwnSideTemplateLanes:27,sourceToPortAssociations:30,fullInternalLanePaths:'not-measured'});
 assert.deepEqual(overview.sourceCoverage,catalogue.sourceCoverage);assert.equal(overview.sourceCoverage.artReferences,187);assert.equal(overview.sourceCoverage.passageDispositions,245);assert.equal(overview.sourceCoverage.sourceExits,688);assert.equal(overview.sourceCoverage.sourceEffects,950);assert.equal(overview.sourceCoverage.dynamicExits,42);assert.equal(overview.sourceCoverage.canonicalPhysicalRoots,172);
 assert.deepEqual(overview.sourceResources.sourceLedger,input.library.sourceLedger);assert.deepEqual(overview.sourceResources.aliases,input.library.aliases);assert.deepEqual(overview.catalogue.sourceInventory,catalogue.sourceInventory);
 for(const k of ['contentBindings','relations','unresolved'])assert.deepEqual(overview.sourceResources[k],input.library.design[k]);
 assert.deepEqual(overview.levels,input.library.design.materialProfiles);assert.deepEqual(overview.levels.map(p=>p.levelId),['L1','L2','L3','L4','L5','L6','L7','L8','L9']);
 assert.deepEqual(overview.sourceResources.aliases.find(a=>a.contentId==='TheVentMouth').chain,['TheVentMouth','TheNineVents','TheVentField']);
 assert.deepEqual(overview.modelCoverage.pendingSourceRootIds,[]);assert.equal(overview.modelCoverage.complete,true);assert.equal(overview.catalogue.firstStage.bindingViewsComplete,false);
 assert.deepEqual(overview.modelCoverage.readyTemplateIds,catalogue.templates.map(t=>t.archetypeId));assert.deepEqual(overview.modelCoverage.readySourceRootIds,catalogue.roots.map(r=>r.contentId));
});
for(const [n,t] of templates.entries())test('actual template '+t.archetypeId,()=>{
 const v=templateModels[n],r=catalogue.templates[n],g=input.library.geometryFiles.find(f=>f.path===t.geometryRef.path);
 assert.deepEqual(v.templateReference,r);assert.equal(v.identity.template.artifactId,t.artifactId);assert.deepEqual(v.sourceForm,t.sourceForm);
 assert.deepEqual(v.query,{geometryRef:t.geometryRef,bytes:t.queryBytes,sha256:t.queryDigest,geometry:g.geometry});assert.equal(Object.hasOwn(v.query,'utf8'),false);
 assert.deepEqual(v.ordinaryTemplateEvidence,t.publicReport);assert.deepEqual(v.ordinaryBody,t.ordinaryBody);assert.deepEqual(v.fullOwnSideLanes,t.ownSideLanes);
 assert.deepEqual(v.aggregatePortAssociations,t.aggregatePortAssociations);assert.deepEqual(v.floorContext,t.floorContext);assert.deepEqual(v.fullInternalLanePaths,t.fullInternalLanePaths);assert.equal(v.fullInternalLanePaths.status,'not-measured');
 assert.deepEqual(v.sourceRootIds,catalogue.roots.filter(r=>r.archetypeId===t.archetypeId).map(r=>r.contentId));assert.deepEqual(v.manifestReference,t.manifestReference);
 assert.equal(v.ordinaryBody.heightM,1.75);assert.equal(v.ordinaryBody.radiusM,.25);assert.ok(v.sourceForm.reservedZones.every(z=>z.contents.length===0));
 for(const path of v.ordinaryTemplateEvidence.paths)for(const point of path.points)for(const axis of ['x','y','h'])assert.equal(Number.isFinite(point[axis]),true);
 for(const p of v.sourceForm.ports){const a=v.sourceForm.anchors.find(a=>a.anchorId===p.approachAnchorId);if(a)assert.notDeepEqual(a.position,p.position);}
 frozen(v);assert.ok(Buffer.byteLength(canonicalRoomData(v))<=ui.BINDING_CATALOGUE_REVIEW_LIMITS.templateBytes);
});
for(const [n,s] of sources.entries())test('actual source root '+s.rootBinding.contentId,()=>{
 const v=sourceModels[n],r=catalogue.roots[n],t=template(r.archetypeId);
 assert.deepEqual(v.sourceReference,r);assert.equal(v.identity.source.artifactId,s.artifactId);assert.deepEqual(v.identity.sourceContext,s.context);
 for(const k of ['rootBinding','colocatedStoryBindings','sourceContext','authoringSourceRecord','templateReference','templateEvidence','scopedPortAssociations','aggregatePortAssociations','unboundOwnedExits','floorContext','reservedZones','guarantees'])assert.deepEqual(v[k],s[k],k);
 assert.deepEqual(v.sourceArtReferences,s.sourceArt);assert.equal(v.identity.template.artifactId,t.identity.template.artifactId);assert.deepEqual(v.floorContext.assemblyFloorMappings,[]);assert.deepEqual(v.floorContext.nativeFloorMappings,[]);
 assert.equal(Object.hasOwn(v,'query'),false);assert.equal(Object.hasOwn(v,'ordinaryTemplateEvidence'),false);assert.deepEqual(v.sourceEvents,[]);
 assert.ok(v.scopedPortAssociations.every(a=>!a.sourceEntryBound&&!a.sourcePermissionEvaluated&&!a.counterpartBound));assert.ok(v.reservedZones.every(z=>z.contents.length===0));
 frozen(v);assert.ok(Buffer.byteLength(canonicalRoomData(v))<=ui.BINDING_CATALOGUE_REVIEW_LIMITS.sourceBytes);
});
test('compact reference descriptor exactly binds every independently bounded model in producer order',()=>{
 assert.deepEqual(descriptor.overview,ref(overview));assert.deepEqual(descriptor.templates.map(t=>t.archetypeId),catalogue.templates.map(t=>t.archetypeId));assert.deepEqual(descriptor.sourceRoots.map(r=>r.contentId),catalogue.roots.map(r=>r.contentId));
 for(const [n,t] of descriptor.templates.entries()){assert.deepEqual(t.model,ref(templateModels[n]));assert.deepEqual(t.producer,catalogue.templates[n]);}
 for(const [n,s] of descriptor.sourceRoots.entries()){assert.deepEqual(s.model,ref(sourceModels[n]));assert.deepEqual(s.producer,catalogue.roots[n]);assert.deepEqual(s.templateModel,ref(template(s.archetypeId)));}
 assert.deepEqual(descriptor.counts,overview.counts);assert.ok(Buffer.byteLength(canonicalRoomData(descriptor))<=ui.BINDING_CATALOGUE_REVIEW_LIMITS.descriptorBytes);
 for(const t of descriptor.templates)assert.equal(Object.hasOwn(t,'query'),false);for(const s of descriptor.sourceRoots)assert.equal(Object.hasOwn(s,'sourceContext'),false);
 assert.equal(templateModels.reduce((n,t)=>n+t.ordinaryTemplateEvidence.paths.length,0),252);assert.equal(templateModels.reduce((n,t)=>n+t.fullOwnSideLanes.filter(l=>l.fullOwnSideLaneValidated).length,0),27);assert.equal(sourceModels.reduce((n,s)=>n+s.scopedPortAssociations.length,0),30);
 const c=descriptor.sourceRoots.find(s=>s.contentId==='TheCooling'),t=descriptor.sourceRoots.find(s=>s.contentId==='TheTallowStore');assert.deepEqual(c.templateModel,t.templateModel);assert.notEqual(c.model.modelId,t.model.modelId);frozen(descriptor);
});
test('Gallery/AreaGrate share one physical root while keeping source effects and the unbound ending distinct',()=>{
 const g=source('TheGalleryOfGrates'),a=g.colocatedStoryBindings.find(b=>b.contentId==='TheAreaGrate');assert.equal(a.status,'co-located');assert.equal(a.storyAnchorId,'story.area-grate');assert.deepEqual(a.portBindings,[]);
 assert.deepEqual(g.sourceContext.aliases.find(a=>a.contentId==='TheAreaGrate').chain,['TheAreaGrate','TheGalleryOfGrates']);assert.ok(g.sourceContext.ownedEffects.some(e=>e.effectId==='TheAreaGrate:effect:0'));
 assert.ok(g.sourceContext.associatedUnboundPassageIds.includes('EndingHelper'));assert.ok(g.sourceContext.unboundSourcePassages.some(p=>p.passageId==='EndingHelper'));assert.ok(!g.sourceContext.ownedSourcePassages.some(p=>p.passageId==='EndingHelper'));
 assert.ok(g.unboundOwnedExits.some(e=>e.sourceRow.fromContentId==='TheAreaGrate'));assert.ok(!descriptor.sourceRoots.some(s=>s.contentId==='TheAreaGrate'));
 refused('source-root',old=>ui.projectBindingCatalogueSource(input,catalogue,'TheAreaGrate',sources[0],{acceptedView:old}),'binding_catalogue_review_selection');
});
test('Sump incident actions preserve each branch and source window; Counter entry/return remain directional',()=>{
 const sump=source('TheSumpVault');for(const [exit,effect] of [['TheSluiceFork:exit:2','TheSluiceFork:effect:1'],['TheSluiceFork:exit:4','TheSluiceFork:effect:3']]){const a=sump.sourceContext.actionAssociations.find(a=>a.exitId===exit),e=sump.sourceContext.incidentActionEffects.find(e=>e.effectId===effect);assert.equal(a.effectId,effect);assert.deepEqual(e,input.library.sourceLedger.sourceEffects.find(e=>e.effectId===effect));assert.deepEqual(a.conditions,e.conditions);assert.equal(a.executed,false);assert.ok(e.line>a.afterLine&&e.line<=a.throughLine);}
 const c=source('TheCounterweight');assert.deepEqual(c.sourceContext.sourceExits.find(e=>e.exitId==='TheChokedArch:exit:1').conditions,['not ($archCleared)']);assert.deepEqual(c.sourceContext.sourceExits.find(e=>e.exitId==='TheCounterweight:exit:0').conditions,[]);
});
test('LAF two source IDs/one port and actual heights/raised floor do not imply a common physical floor',()=>{
 const laf=source('TheLostAndFound');assert.equal(laf.scopedPortAssociations.length,2);assert.equal(new Set(laf.scopedPortAssociations.map(a=>a.portId)).size,1);assert.equal(new Set(laf.scopedPortAssociations.map(a=>a.sourceExitId)).size,2);
 assert.deepEqual(template('service-run.daylight-grate-gallery').fullOwnSideLanes.map(l=>l.heightM),[1.9,1.9]);assert.ok(template('dry-service-cell.sump-vaulted').fullOwnSideLanes.every(l=>l.heightM===2));assert.ok(template('dry-masonry-vaulted-bay').fullOwnSideLanes.every(l=>l.heightM===2.4));
 assert.equal(source('TheSumpVault').floorContext.localFloors[0].surfaceH,.6);assert.ok(template('dry-service-cell.sump-vaulted').query.geometry.supports.every(s=>s.surfaceH===.6));
 const c=source('TheCooling'),t=source('TheTallowStore');assert.deepEqual(c.floorContext.localFloors,t.floorContext.localFloors);assert.notEqual(c.identity.sourceContext.physicalLocationId,t.identity.sourceContext.physicalLocationId);assert.notEqual(c.identity.sourceContext.contextId,t.identity.sourceContext.contextId);
});
test('Cooling entry rest/HP and Tallow CORE7..12/fresh/reset/eligibility/action data remain unexecuted and unmerged',()=>{
 const c=source('TheCooling').authoringSourceRecord,t=source('TheTallowStore').authoringSourceRecord;
 assert.ok(c.indexedEntryEffects.some(e=>e.source.includes('REST_TIME')&&e.conditions.length));assert.ok(c.indexedEntryEffects.some(e=>e.source.includes('maxhp')));assert.equal(c.coreFindBehavior,null);assert.deepEqual(t.indexedEntryEffects,[]);
 assert.deepEqual(t.coreFindBehavior.records.map(r=>[r.contentId,r.min,r.max,r.fresh,r.flag]),[['TheTallowStore',7,12,true,'tallowStoreLooted']]);assert.deepEqual(t.coreFindBehavior.eligibilityAndTakeFunctions.map(f=>f.name),['eligibleFinds','pickFind','takeFind']);assert.ok(t.coreFindBehavior.goodfindActionBranch.text.includes('setup.takeFind'));assert.ok(t.coreFindBehavior.flagInitializers[0].source.text.includes('to false'));
 assert.equal(t.coreFindBehavior.implemented,false);assert.equal(t.coreFindBehavior.spatialBindingSupplied,false);for(const a of [c,t]){assert.equal(a.effectsExecuted,false);assert.deepEqual(a.stock,[]);assert.equal(a.stockBounds,null);assert.ok(a.source.fullOriginalText.includes('<<'));}
 assert.deepEqual(source('TheCooling').scopedPortAssociations.map(a=>a.sourceRow.toContentId),['TheTallowStore','TheKillingFloor']);assert.deepEqual(source('TheTallowStore').scopedPortAssociations.map(a=>a.sourceRow.toContentId),['TheCandleWorks','TheCooling']);
});
test('unsupported anchors/exterior/water/staff/Crawl and manifest profile/revision references remain separate',()=>{
 for(const [id,anchor] of [['dry-service-cell.gauge-flat','landmark.back-hatch'],['old-drain.choked-approach','landmark.low-squeeze'],['service-run.daylight-grate-gallery','landmark.overhead-grate']]){const t=template(id);assert.ok(t.sourceForm.anchors.some(a=>a.anchorId===anchor));assert.ok(!t.fullOwnSideLanes.some(l=>l.approachAnchorId===anchor));}
 assert.ok(source('TheDeadLetterDrain').sourceContext.unresolved.some(u=>u.code==='UNPLACED_CRAWL_INLET'));assert.ok(source('TheLostAndFound').sourceContext.unresolved.some(u=>u.code==='UNBUILT_PUBLIC_AISLE_AND_STAFF_SUPPORT'));
 const c=template('industrial.dry-cooling-store');assert.equal(c.sourceForm.revision,2);assert.equal(c.manifestReference.originalManifestRevision,1);
 assert.ok(templateModels.some(t=>t.manifestReference.originalManifestRevision===null));assert.equal(new Set(templateModels.map(t=>t.manifestReference.manifestProfile)).size,3);assert.ok(templateModels.every(t=>t.manifestReference.visualFilesAdopted===false));
 for(const v of [overview,descriptor,...templateModels,...sourceModels]){for(const k of ['sourcePermissionEvaluated','sourceEntryBound','sourceEffectsExecuted','nativeProviderProved','campaignPlacementProved','assemblyFloorMapped','renderedGeometryProved','fullInternalLanePathsProved'])assert.equal(v.guarantees[k],false);}
});
test('all model kinds restore through explicit selections and the complete fixed reconstruction',()=>{
 const cases=[[{kind:'overview'},overview],[{kind:'descriptor'},descriptor],...templateModels.map(v=>[{kind:'template',archetypeId:v.sourceForm.archetypeId},v]),...sourceModels.map(v=>[{kind:'source-root',contentId:v.rootBinding.contentId},v])];
 for(const [selection,view] of cases){const r=yes(ui.validateBindingCatalogueReview(input,catalogue,selection,canonicalRoomData(view)));assert.deepEqual(r,view);assert.notEqual(r,view);frozen(r);}
});
test('mutable caller inputs and candidate children are detached, unchanged and never frozen',()=>{
 const i=structuredClone(input),d=structuredClone(catalogue),s=structuredClone(sources[0]),before=[i,d,s].map(canonicalRoomData),v=yes(ui.projectBindingCatalogueSource(i,d,s.rootBinding.contentId,s));
 assert.deepEqual([i,d,s].map(canonicalRoomData),before);assert.ok(!Object.isFrozen(i.library)&&!Object.isFrozen(d.roots)&&!Object.isFrozen(s.sourceContext));assert.notEqual(v.sourceContext,s.sourceContext);
 const candidate=structuredClone(v),saved=canonicalRoomData(candidate);const restored=yes(ui.validateBindingCatalogueReview(input,catalogue,{kind:'source-root',contentId:s.rootBinding.contentId},candidate));assert.equal(canonicalRoomData(candidate),saved);assert.ok(!Object.isFrozen(candidate)&&!Object.isFrozen(candidate.sourceContext));assert.notEqual(restored.sourceContext,candidate.sourceContext);
});
for(const kind of ['overview','template','source-root','descriptor'])test(kind+' foreign context refuses and preserves the opaque mutable prior',()=>{
 const options=old=>({acceptedView:old,context:kind==='source-root'?{...sources[0].context,contextId:'foreign'}:{...catalogue.context,contextId:'foreign'}});
 refused(kind,old=>kind==='overview'?ui.projectBindingCatalogueOverview(input,catalogue,options(old)):kind==='descriptor'?ui.projectBindingCatalogueDescriptor(input,catalogue,options(old)):kind==='template'?ui.projectBindingCatalogueTemplate(input,catalogue,templates[0].archetypeId,templates[0],options(old)):ui.projectBindingCatalogueSource(input,catalogue,sources[0].rootBinding.contentId,sources[0],options(old)),'binding_catalogue_review_context_mismatch');
});
test('valid but swapped source/template artifacts refuse their explicit selections',()=>{
 refused('template',old=>ui.projectBindingCatalogueTemplate(input,catalogue,templates[0].archetypeId,templates[1],{acceptedView:old}),'binding_catalogue_review_artifact_mismatch');
 refused('source-root',old=>ui.projectBindingCatalogueSource(input,catalogue,'TheCooling',sources.find(s=>s.rootBinding.contentId==='TheTallowStore'),{acceptedView:old}),'binding_catalogue_review_artifact_mismatch');
 refused('source-root',old=>ui.validateBindingCatalogueReview(input,catalogue,{kind:'source-root',contentId:'TheCooling'},source('TheTallowStore'),{acceptedView:old}),'binding_catalogue_review_identity');
});
for(const mode of ['missing','reordered','resealed'])test('incomplete/changed producer catalogue refuses '+mode,()=>{
 const d=structuredClone(catalogue);if(mode==='missing')d.roots.pop();if(mode==='reordered')d.templates.reverse();if(mode==='resealed'){d.roots[0].scopedSourceExitIds=[];reseal(d);}
 refused('overview',old=>ui.projectBindingCatalogueOverview(input,d,{acceptedView:old}));assert.ok(!Object.isFrozen(d));
});
test('resealed input/source/template modifications cannot become fixed producer evidence',()=>{
 const i=structuredClone(input);i.library.sourceLedger.sourceEffects[0].source+=' changed';reseal(i);refused('overview',old=>ui.projectBindingCatalogueOverview(i,catalogue,{acceptedView:old}));
 const t=structuredClone(templates[0]);t.publicReport.paths[0].points[0].x+=.1;reseal(t);refused('template',old=>ui.projectBindingCatalogueTemplate(input,catalogue,t.archetypeId,t,{acceptedView:old}));
 const s=structuredClone(sources[0]);s.colocatedStoryBindings[0].storyAnchorId='foreign';reseal(s);refused('source-root',old=>ui.projectBindingCatalogueSource(input,catalogue,s.rootBinding.contentId,s,{acceptedView:old}));
});
for(const kind of ['overview','template','source-root','descriptor'])test('UI '+kind+' reseal cannot conceal changed model/reference data',()=>{
 const original=kind==='overview'?overview:kind==='template'?templateModels[0]:kind==='source-root'?sourceModels[0]:descriptor,v=structuredClone(original);
 if(kind==='overview')v.sourceResources.sourceLedger.sourceExits.pop();if(kind==='template')v.ordinaryTemplateEvidence.paths[0].points[0].x+=.1;if(kind==='source-root')v.sourceContext.ownedEffects=[];if(kind==='descriptor')v.templates.reverse();reseal(v,'modelId');
 const selection=kind==='template'?{kind,archetypeId:v.sourceForm.archetypeId}:kind==='source-root'?{kind,contentId:v.rootBinding.contentId}:{kind};
 refused(kind,old=>ui.validateBindingCatalogueReview(input,catalogue,selection,v,{acceptedView:old}),'binding_catalogue_review_identity');
});
test('all raw input/catalogue/template/source/candidate snapshots are captured once',()=>{
 const count=[];function once(v){let reads=0;count.push(()=>reads);return new Proxy({}, {ownKeys(){assert.equal(++reads,1);return Reflect.ownKeys(v);},getOwnPropertyDescriptor(_,k){const d=Object.getOwnPropertyDescriptor(v,k);return d?{...d,configurable:true}:undefined;}});}
 const s=sources[0];assert.deepEqual(yes(ui.projectBindingCatalogueSource(once(input),once(catalogue),s.rootBinding.contentId,once(s))),sourceModels[0]);
 assert.deepEqual(yes(ui.projectBindingCatalogueTemplate(once(input),once(catalogue),templates[0].archetypeId,once(templates[0]))),templateModels[0]);
 assert.deepEqual(yes(ui.validateBindingCatalogueReview(input,catalogue,{kind:'source-root',contentId:s.rootBinding.contentId},once(sourceModels[0]))),sourceModels[0]);assert.ok(count.every(read=>read()===1));
});
test('a changing candidate snapshot cannot mix two valid root models',()=>{
 let reads=0,snapshot;const a=source('TheCooling'),b=source('TheTallowStore'),raw=new Proxy({}, {ownKeys(){snapshot=++reads===1?a:b;return Reflect.ownKeys(snapshot);},getOwnPropertyDescriptor(_,k){const d=Object.getOwnPropertyDescriptor(snapshot,k);return d?{...d,configurable:true}:undefined;}});
 assert.deepEqual(yes(ui.validateBindingCatalogueReview(input,catalogue,{kind:'source-root',contentId:'TheCooling'},raw)),a);assert.equal(reads,1);
});
test('repeated model and descriptor inspection consumes no clock/RNG/DOM/storage/dispatch/timer',()=>{
 const date=globalThis.Date,random=Math.random,saved=new Map(),reads=[];
 try{globalThis.Date=class {constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};for(const key of ['window','document','localStorage','dispatch','setTimeout']){saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,get(){reads.push(key);throw Error(key);}});}
  assert.deepEqual(yes(ui.projectBindingCatalogueDescriptor(input,catalogue)),descriptor);assert.deepEqual(yes(ui.projectBindingCatalogueSource(input,catalogue,'TheCooling',sources.find(s=>s.rootBinding.contentId==='TheCooling'))),source('TheCooling'));assert.deepEqual(reads,[]);
 }finally{globalThis.Date=date;Math.random=random;for(const [key,d] of saved){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}}
});
test('malformed/accessor/exotic inputs and opaque hostile thrown values give bounded refusals',()=>{
 let reads=0;const getter={};Object.defineProperty(getter,'profile',{enumerable:true,get(){reads++;throw Error('getter');}});const cycle={};cycle.self=cycle;
 for(const bad of [null,[],{},'bad JSON',getter,cycle,new Date(),{x:NaN}])refused('overview',old=>ui.projectBindingCatalogueOverview(bad,catalogue,{acceptedView:old}));assert.equal(reads,0);
 const opaque=new Proxy({}, {get(){reads++;throw Error('format');},getPrototypeOf(){reads++;throw Error('prototype');}}),raw=new Proxy({}, {ownKeys(){throw opaque;}});refused('overview',old=>ui.projectBindingCatalogueOverview(raw,catalogue,{acceptedView:old}),'invalid_binding_catalogue_review_input');assert.equal(reads,0);
});
test('unsafe options/selections/context budgets refuse without callbacks/getters or prior traversal',()=>{
 let reads=0;const proxy=new Proxy({}, {getPrototypeOf(){reads++;throw Error('trap');},ownKeys(){reads++;throw Error('trap');}});assert.equal(ui.projectBindingCatalogueOverview(input,catalogue,proxy).error.code,'invalid_binding_catalogue_review_options');
 refused('overview',old=>ui.projectBindingCatalogueOverview(input,catalogue,{acceptedView:old,persist(){throw Error('callback');}}),'invalid_binding_catalogue_review_options');
 const old=prior('overview'),options={acceptedView:old.view};Object.defineProperty(options,'context',{enumerable:true,get(){reads++;throw Error('getter');}});assert.equal(ui.projectBindingCatalogueOverview(input,catalogue,options).view,old.view);assert.equal(reads,0);assert.equal(old.reads(),0);
 for(const chosen of [null,[],{}, {kind:'native'}, {kind:'overview',extra:true}])refused('overview',old=>ui.validateBindingCatalogueReview(input,catalogue,chosen,overview,{acceptedView:old}),'binding_catalogue_review_selection');
 refused('overview',old=>ui.projectBindingCatalogueOverview(input,catalogue,{acceptedView:old,context:{['x'.repeat(16_001)]:'a'}}),'binding_catalogue_review_budget');
});
test('encoded fixed input preserves exact producer byte ceiling; malformed saved-model budget counts keys',()=>{
 const encoded=canonicalRoomData(input),padded=' '.repeat(ROOM_LIMITS.bytes-Buffer.byteLength(encoded))+encoded;assert.deepEqual(yes(ui.projectBindingCatalogueOverview(padded,catalogue)),overview);
 refused('overview',old=>ui.projectBindingCatalogueOverview(' '+padded,catalogue,{acceptedView:old}),'DATA_BUDGET');
 const raw={['x'.repeat(ui.BINDING_CATALOGUE_REVIEW_LIMITS.sourceBytes+1)]:'value'};refused('source-root',old=>ui.validateBindingCatalogueReview(input,catalogue,{kind:'source-root',contentId:'TheCooling'},raw,{acceptedView:old}),'binding_catalogue_review_budget');
});
