/** Actual complete fixed-v10 input and fourteen independently validated locals. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as producer from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,digestRoomData,ROOM_LIMITS} from 'sewer-demons-revival/room-library';
import * as ui from 'sewer-demons-revival/room-review/catalogue';
const input=producer.getMeasuredRoomCatalogueInput(),descriptor=producer.createMeasuredRoomCatalogueDescriptor();
const locals=descriptor.forms.map(f=>producer.createMeasuredRoomCatalogueLocal(f.archetypeId));
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const overview=yes(ui.projectCatalogueOverview(input,descriptor));
const forms=locals.map(l=>yes(ui.projectCatalogueForm(input,descriptor,l)));
const selected=id=>forms.find(v=>v.identity.archetypeId===id);
const freezeCheck=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(freezeCheck);}};
const seal=(v,prefix)=>{const {artifactId,...body}=v;v.artifactId=prefix+digestRoomData(body);return v;};
function prior(kind){
 let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child read');}});
 return {view:{reviewVersion:1,scope:'development-measured-catalogue',kind,resources:child},child,reads:()=>reads};
}
function refused(call,kind='overview',expected){
 const p=prior(kind),r=call(p.view);assert.equal(r.ok,false);assert.equal(r.view,p.view);assert.equal(p.reads(),0);
 assert.equal(Object.isFrozen(p.view),false);assert.equal(Object.isFrozen(p.child),false);assert.ok(Object.isFrozen(r));freezeCheck(r.error);
 assert.equal(typeof r.error.code,'string');if(expected)assert.equal(r.error.code,expected);return r;
}

test('only the two implemented catalogue functions are exported',()=>{
 assert.deepEqual(Object.keys(ui).sort(),['projectCatalogueForm','projectCatalogueOverview']);
 assert.equal(overview.identity.context.libraryId,'room-library:2aed0d328d15473afb3ede404d5cb70c47cd1462375f06ff995b36db04271701');
 assert.equal(overview.identity.artistCommit,'e8274b265adff7d8bf51fe72ac6738220ca10283');
 assert.equal(overview.identity.inputId,input.artifactId);assert.equal(overview.identity.descriptorId,descriptor.artifactId);
});
test('overview retains exact complete source/alias/protected identities and all nine levels',()=>{
 assert.deepEqual(overview.counts,{forms:14,checkedBodyPaths:202,checkedFullLanePaths:196,ownSidePorts:22});
 assert.deepEqual(overview.sourceCoverage,{artReferences:187,passageDispositions:245,sourceExits:688,sourceEffects:950,rootResolutionRecords:187,directAliases:15,physicalRoots:172,protectedRelations:42,levelIds:['L1','L2','L3','L4','L5','L6','L7','L8','L9']});
 assert.deepEqual(overview.resources.sourceLedger,input.library.sourceLedger);assert.deepEqual(overview.resources.aliases,input.library.aliases);
 for(const k of ['contentBindings','relations','unresolved'])assert.deepEqual(overview.resources[k],input.library.design[k]);
 assert.deepEqual(overview.forms.map(f=>f.archetypeId),descriptor.forms.map(f=>f.archetypeId));
 assert.deepEqual(overview.levels.map(l=>l.levelId),input.library.design.materialProfiles.map(l=>l.levelId));
 assert.deepEqual(overview.resources.aliases.find(a=>a.contentId==='TheVentMouth').chain,['TheVentMouth','TheNineVents','TheVentField']);
});
for(const [n,l] of locals.entries())test('actual selected form '+l.archetypeId,()=>{
 const v=forms[n],ref=descriptor.forms[n],summary=overview.forms[n];
 assert.equal(v.identity.localId,l.artifactId);assert.equal(v.identity.archetypeId,l.archetypeId);assert.deepEqual(v.localArtifact,ref);
 assert.deepEqual(v.sourceForm,l.sourceForm);assert.deepEqual(v.query.geometry,l.queryFile.geometry);
 assert.deepEqual(v.query,{path:l.queryFile.path,sha256:l.queryFile.sha256,geometry:l.queryFile.geometry});assert.equal(Object.hasOwn(v.query,'utf8'),false);
 assert.deepEqual(v.local,l.local);assert.deepEqual(v.sourceContext,l.sourceContext);assert.equal(v.sourceContextDigest,l.sourceContextDigest);
 assert.deepEqual(v.comparisons.transforms,l.transforms);assert.deepEqual(v.comparisons.transforms.map(t=>t.quarterTurn),[0,1,2,3]);
 assert.equal(v.comparisons.scope,'independent-proper-turn-query-evidence');assert.deepEqual(v.work,l.work);assert.deepEqual(v.guarantees,l.guarantees);
 assert.deepEqual(summary.measurement.floors,l.queryFile.geometry.floors);assert.equal(summary.measurement.supportPanels,l.queryFile.geometry.supports.length);
 assert.equal(summary.measurement.blockers,l.queryFile.geometry.blockers.length);assert.deepEqual(summary.localArtifact,ref);
 assert.equal(v.visualReference.scope,'reference-only');assert.equal(v.visualReference.visualFilesAdopted,false);assert.equal(Object.hasOwn(v.visualReference,'manifest'),false);
 assert.equal(v.campaign.instanceCount,0);assert.equal(v.campaign.sourceRouteBindingCount,0);assert.equal(v.guarantees.sourceEffectsExecuted,false);
 assert.equal(v.guarantees.nativeProviderProved,false);assert.equal(v.guarantees.renderedGeometryProved,false);
 assert.ok(v.local.ports.every(p=>p.sourceEntryBound===false));assert.ok(v.sourceForm.reservedZones.every(z=>z.contents.length===0));
 assert.ok(Buffer.byteLength(canonicalRoomData(v))<ROOM_LIMITS.bytes);freezeCheck(v);
});
test('co-located Gallery/AreaGrate and incoming action effects use exact producer association',()=>{
 const g=selected('service-run.daylight-grate-gallery'),s=selected('dry-service-cell.sump-vaulted');
 assert.deepEqual(g.sourceContext.contentBindings.map(b=>b.contentId),['TheAreaGrate','TheGalleryOfGrates']);
 const a=g.sourceContext.contentBindings[0];assert.equal(a.status,'co-located');assert.equal(a.archetypeId,null);assert.equal(a.storyAnchorId,'story.area-grate');
 assert.deepEqual(a.portBindings,[]);assert.ok(g.sourceContext.aliases.find(a=>a.contentId==='TheAreaGrate').chain.includes('TheGalleryOfGrates'));
 for(const id of ['TheSluiceFork:effect:1','TheSluiceFork:effect:3'])assert.ok(s.sourceContext.sourceEffects.some(e=>e.effectId===id));
 for(const v of forms){assert.deepEqual(v.sourceContext.sourceEffects,locals.find(l=>l.archetypeId===v.identity.archetypeId).sourceContext.sourceEffects);}
});
test('body and actual declared heights, finite local floors and wider Drain refusals remain separate',()=>{
 assert.equal(overview.policy.body.heightM,1.75);assert.equal(overview.policy.body.radiusM,.25);
 assert.equal(selected('service-run.daylight-grate-gallery').local.laneProfile.heightM,1.9);
 assert.equal(selected('dry-service-cell.sump-vaulted').local.laneProfile.heightM,2);
 assert.equal(selected('old-drain.counterweight-side').local.laneProfile.heightM,2.4);
 const s=selected('dry-service-cell.sump-vaulted');assert.equal(s.query.geometry.floors[0].surfaceH,.6);
 assert.equal(s.comparisons.transforms[0].floorMapping[0].localSurfaceH,.6);assert.equal(s.comparisons.transforms[0].floorMapping[0].querySurfaceH,2.6);
 const d=selected('old-drain.dead-letter-terminal');assert.equal(d.local.ordinaryPaths.filter(p=>p.status==='checked').length,12);
 assert.equal(d.local.fullLanePaths.filter(p=>p.status==='checked').length,6);assert.equal(d.local.fullLanePaths.filter(p=>p.status==='unbound').length,6);
 assert.ok(d.local.fullLanePaths.filter(p=>p.status==='unbound').every(p=>p.points.length===0&&p.localFloorId===null&&p.diagnosticCodes.includes('LOCAL_PROFILE_PATH_UNBOUND')));
 assert.equal(d.query.geometry.supports.length,1);assert.equal(d.query.geometry.bounds.max.x,6);assert.equal(d.query.geometry.supports[0].bounds.max.x,1.5);
});
test('unsupported hatch/choke/overhead/exterior/water/Crawl/staff cases remain data',()=>{
 for(const [id,anchor] of [['dry-service-cell.gauge-flat','landmark.back-hatch'],['old-drain.choked-approach','landmark.low-squeeze'],['service-run.daylight-grate-gallery','landmark.overhead-grate']]){
  const v=selected(id);assert.ok(v.local.anchors.some(a=>a.anchorId===anchor));assert.ok(!v.local.ports.some(p=>p.approachAnchorId===anchor));
 }
 const f=selected('frontage.open-lost-found-counter');assert.ok(f.local.ports.some(p=>p.sourceExitIds.length>=2));
 assert.ok(f.sourceContext.unresolved.some(u=>u.code==='UNBUILT_PUBLIC_AISLE_AND_STAFF_SUPPORT'));
 assert.ok(selected('old-drain.dead-letter-terminal').sourceContext.unresolved.some(u=>u.code==='UNPLACED_CRAWL_INLET'));
});
test('overview omits original text bodies and visual payloads but retains exact metadata',()=>{
 assert.equal(overview.evidence.originalFiles.length,30);assert.ok(overview.evidence.originalFiles.every(f=>!Object.hasOwn(f,'utf8')));
 assert.deepEqual(overview.evidence.normalizations,input.normalizations);assert.equal(overview.evidence.normalizedDesignAuthoringCommit,input.selection.artistCommit);
 assert.equal(overview.evidence.visualFilesAdopted,false);assert.ok(overview.forms.every(f=>f.visualReference.visualFilesAdopted===false));
 assert.ok(Buffer.byteLength(canonicalRoomData(overview))<ROOM_LIMITS.bytes);assert.equal(overview.campaign.instanceCount,0);
});
test('results are detached, deeply immutable and do not freeze mutable caller artifacts',()=>{
 const mutable=structuredClone(input),before=canonicalRoomData(mutable);const v=yes(ui.projectCatalogueOverview(mutable,descriptor));
 assert.equal(canonicalRoomData(mutable),before);assert.equal(Object.isFrozen(mutable),false);assert.equal(Object.isFrozen(mutable.library.design),false);
 const originals=new WeakSet();function collect(x){if(x&&typeof x==='object'){originals.add(x);Object.values(x).forEach(collect);}}
 collect(input);collect(descriptor);collect(locals[0]);function detached(x){if(x&&typeof x==='object'){assert.equal(originals.has(x),false);Object.values(x).forEach(detached);}}
 detached(v);detached(forms[0]);freezeCheck(v);
});
for(const kind of ['overview','selected-form'])test(kind+' quiet repeat uses no clock, RNG, DOM, storage or dispatch',()=>{
 const original={Date:globalThis.Date,random:Math.random};const touched=[];const saved=new Map();
 try{
  globalThis.Date=class {constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};
  for(const key of ['window','document','localStorage','dispatch']){saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,get(){touched.push(key);throw Error(key);}});}
  const a=kind==='overview'?ui.projectCatalogueOverview(input,descriptor):ui.projectCatalogueForm(input,descriptor,locals[7]);
  const b=kind==='overview'?ui.projectCatalogueOverview(input,descriptor):ui.projectCatalogueForm(input,descriptor,locals[7]);
  assert.deepEqual(yes(a),yes(b));assert.deepEqual(touched,[]);
 }finally{globalThis.Date=original.Date;Math.random=original.random;for(const [key,d] of saved){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}}
});
for(const candidate of [null,[],{},'not JSON'])test('malformed input refuses '+JSON.stringify(candidate),()=>{
 refused(prior=>ui.projectCatalogueOverview(candidate,descriptor,{acceptedView:prior}));
});
test('changed context refuses and preserves the exact mutable prior without reading its children',()=>{
 const context={...input.context,libraryId:'foreign'};
 refused(prior=>ui.projectCatalogueOverview(input,descriptor,{context,acceptedView:prior}),'overview','CATALOGUE_CONTEXT');
 refused(prior=>ui.projectCatalogueForm(input,descriptor,locals[0],{context,acceptedView:prior}),'selected-form','CATALOGUE_CONTEXT');
});
test('changed source input cannot be re-sealed into acceptance',()=>{
 const changed=structuredClone(input);changed.library.design.contentBindings[0].reason+=' altered';seal(changed,'measured-catalogue-input:');
 const before=canonicalRoomData(changed);refused(prior=>ui.projectCatalogueOverview(changed,descriptor,{acceptedView:prior}),'overview','CATALOGUE_INPUT_IDENTITY');assert.equal(canonicalRoomData(changed),before);
});
for(const mode of ['missing','reordered','incomplete','resealed'])test('descriptor '+mode+' refuses instead of replacing accepted overview',()=>{
 let d=structuredClone(descriptor);
 if(mode==='missing')delete d.forms;else if(mode==='reordered')d.forms.reverse();else if(mode==='incomplete')d.forms.pop();else {d.forms[0].fullLanePaths--;seal(d,'measured-catalogue-descriptor:');}
 refused(prior=>ui.projectCatalogueOverview(input,d,{acceptedView:prior}));assert.equal(Object.isFrozen(d),false);
});
test('wrong-role artifacts refuse through coded UI results',()=>{
 refused(prior=>ui.projectCatalogueOverview(input,locals[0],{acceptedView:prior}),'overview','catalogue_review_descriptor_required');
 refused(prior=>ui.projectCatalogueForm(input,descriptor,descriptor,{acceptedView:prior}),'selected-form','catalogue_review_local_required');
});
test('producer-valid alternative local work identity refuses its pinned descriptor',()=>{
 const alternative=producer.createMeasuredRoomCatalogueLocal(locals[0].archetypeId,{pathCheckLimit:8191});
 assert.equal(producer.validateMeasuredRoomCatalogueArtifact(alternative).artifactId,alternative.artifactId);assert.notEqual(alternative.artifactId,descriptor.forms[0].artifactId);
 refused(prior=>ui.projectCatalogueForm(input,descriptor,alternative,{acceptedView:prior}),'selected-form','catalogue_review_artifact_mismatch');
});
test('re-sealed local path/context alterations remain refused by the public producer',()=>{
 const l=structuredClone(locals[0]);l.local.ordinaryPaths[0].points[0].x+=.1;seal(l,'measured-catalogue-local:');
 refused(prior=>ui.projectCatalogueForm(input,descriptor,l,{acceptedView:prior}),'selected-form','CATALOGUE_ARTIFACT_IDENTITY');
 const foreign=structuredClone(locals[0]);foreign.context.libraryId='foreign';refused(prior=>ui.projectCatalogueForm(input,descriptor,foreign,{acceptedView:prior}),'selected-form','CATALOGUE_CONTEXT');
});
test('plain-data accessors and hostile proxy errors never escape or format caller values',()=>{
 let reads=0;const bad={};Object.defineProperty(bad,'schemaVersion',{enumerable:true,get(){reads++;throw Error('getter');}});
 refused(prior=>ui.projectCatalogueOverview(bad,descriptor,{acceptedView:prior}));assert.equal(reads,0);
 const thrown=Object.create(Error.prototype);Object.defineProperty(thrown,'message',{get(){reads++;throw Error('format');}});
 const proxy=new Proxy({}, {ownKeys(){throw thrown;}});refused(prior=>ui.projectCatalogueOverview(proxy,descriptor,{acceptedView:prior}),'overview','invalid_catalogue_review_input');assert.equal(reads,0);
});
test('unknown/accessor options refuse with opaque prior unchanged and no callbacks',()=>{
 refused(prior=>ui.projectCatalogueOverview(input,descriptor,{acceptedView:prior,persist(){throw Error('callback');}}),'overview','invalid_catalogue_review_options');
 let reads=0;const p=prior('overview'),options={acceptedView:p.view};Object.defineProperty(options,'context',{enumerable:true,get(){reads++;throw Error('getter');}});
 const r=ui.projectCatalogueOverview(input,descriptor,options);assert.equal(r.ok,false);assert.equal(r.view,p.view);assert.equal(reads,0);assert.equal(p.reads(),0);
 for(const value of [null,[],1])assert.equal(ui.projectCatalogueOverview(input,descriptor,value).error.code,'invalid_catalogue_review_options');
});
test('each independent encoded artifact retains the producer 8MB boundary',()=>{
 const i=canonicalRoomData(input),d=canonicalRoomData(descriptor),l=canonicalRoomData(locals[0]);
 assert.deepEqual(yes(ui.projectCatalogueForm(i,d,l)),forms[0]);
 const padded=' '.repeat(ROOM_LIMITS.bytes-Buffer.byteLength(i))+i;assert.deepEqual(yes(ui.projectCatalogueOverview(padded,d)),overview);
 refused(prior=>ui.projectCatalogueOverview(' '+padded,d,{acceptedView:prior}),'overview','DATA_BUDGET');assert.equal(ROOM_LIMITS.bytes,8_000_000);
});
test('local authentication uses one detached snapshot even for a changing plain-record proxy',()=>{
 const original=locals[0],alternate=producer.createMeasuredRoomCatalogueLocal(original.archetypeId,{pathCheckLimit:8191});let reads=0,snapshot=original;
 const proxy=new Proxy({}, {ownKeys(){snapshot=++reads===1?original:alternate;return Reflect.ownKeys(snapshot);},getOwnPropertyDescriptor(_,key){const d=Object.getOwnPropertyDescriptor(snapshot,key);return d?{...d,configurable:true}:undefined;}});
 const result=yes(ui.projectCatalogueForm(input,descriptor,proxy));assert.equal(reads,1);assert.equal(result.identity.localId,original.artifactId);assert.deepEqual(result.local,original.local);
});
