/** Complete fixed-v13 development models. Public producers own source/query authority. */
import {isProxy,isNativeError} from 'node:util/types';
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {validateRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import {
 validateRoomBindingCatalogueArtifact,createRoomBindingTemplateEvidence,createRoomBindingSourceView,
} from 'sewer-demons-revival/room-library/bindings/catalogue';

const scope='development-complete-binding-catalogue',kinds=['overview','template','source-root','descriptor'];
// Measured producer maxima with finite query: 233,452 bytes; source: 26,608.
// These are independent new output caps, never changes to older contracts.
export const BINDING_CATALOGUE_REVIEW_LIMITS=Object.freeze({overviewBytes:2_000_000,templateBytes:256_000,sourceBytes:64_000,descriptorBytes:80_000,referenceBytes:16_000,contextBytes:16_000});
const plain=v=>v!==null&&typeof v==='object'&&!isProxy(v)&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const own=(v,k)=>Object.getOwnPropertyDescriptor(v,k)?.value;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
class BindingCatalogueReviewError extends Error {constructor(code,path,message){super(message);this.name='BindingCatalogueReviewError';this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new BindingCatalogueReviewError(code,path,message);};
const text=v=>canonicalRoomData(v),sha=s=>createHash('sha256').update(s).digest('hex');
const same=(a,b)=>text(a)===text(b);
function bounded(v,limit){const s=text(v),bytes=Buffer.byteLength(s);need(bytes<=limit,'binding_catalogue_review_budget','/',`Review artifact needs ${bytes} bytes; its separate presentation limit is ${limit}.`);return s;}
const cap=kind=>BINDING_CATALOGUE_REVIEW_LIMITS[kind==='source-root'?'sourceBytes':kind+'Bytes'];
function producerReference(v){const s=text(v);return {artifactId:v.artifactId,bytes:Buffer.byteLength(s),sha256:sha(s)};}
const artifactRef=ref=>({artifactId:ref.artifactId,bytes:ref.bytes,sha256:ref.sha256});
function modelReference(v){const s=bounded(v,cap(v.kind)),ref={kind:v.kind,modelId:v.modelId,bytes:Buffer.byteLength(s),sha256:sha(s)};bounded(ref,BINDING_CATALOGUE_REVIEW_LIMITS.referenceBytes);return ref;}
function seal(kind,body){const v={reviewVersion:1,scope,kind,...body};return {...v,modelId:'binding-review-'+kind+':'+sha(text(v))};}
function option(options,key){const d=Object.getOwnPropertyDescriptor(options,key);if(!d)return undefined;need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_binding_catalogue_review_options','/options','Supply enumerable data options.');return d.value;}
function safeError(error){
 let code='invalid_binding_catalogue_review_input',path='/',message='Supply complete plain fixed-v13 artifacts and bounded review options.';
 if(!isProxy(error)&&isNativeError(error)){
  const name=own(error,'name'),c=own(error,'code'),p=own(error,'path'),m=own(error,'message');
  if(['BindingCatalogueReviewError','RoomLibraryError'].includes(name)&&typeof c==='string'&&c.length<=128&&/^[A-Za-z0-9_]+$/.test(c)){
   code=c;if(typeof p==='string'&&p.length<=2048)path=p;if(typeof m==='string'&&m.length<=2048)message=m;else message=c;
  }
 }
 return freeze({code,path,message,diagnostics:[{code,path,message}]});
}
function project(kind,options,make){
 let prior=null;
 try{
  need(plain(options),'invalid_binding_catalogue_review_options','/options','Supply plain review options.');
  const supplied=option(options,'acceptedView');
  need(supplied===undefined||supplied===null||plain(supplied)&&own(supplied,'reviewVersion')===1&&own(supplied,'scope')===scope&&
   (kind===null?kinds.includes(own(supplied,'kind')):own(supplied,'kind')===kind),'invalid_binding_catalogue_review_options','/options/acceptedView','Supply a compatible opaque prior model.');
  prior=supplied??null;const keys=Reflect.ownKeys(options);
  need(keys.length<=2&&keys.every(k=>k==='acceptedView'||k==='context'),'invalid_binding_catalogue_review_options','/options','Unknown review option.');
  const raw=option(options,'context'),context=raw===undefined?undefined:JSON.parse(bounded(raw,BINDING_CATALOGUE_REVIEW_LIMITS.contextBytes));
  const view=make(context);return Object.freeze({ok:true,view:freeze(JSON.parse(bounded(view,cap(view.kind))))});
 }catch(error){return Object.freeze({ok:false,error:safeError(error),view:prior});}
}
function inputs(input,catalogue){
 // Only public validators traverse each raw caller artifact, exactly once.
 const i=validateRoomTemplateBindingInput(input),d=validateRoomBindingCatalogueArtifact(catalogue);
 need(d.profile==='room-binding-catalogue-v1','binding_catalogue_review_catalogue_required','/catalogue','Supply the complete source-root catalogue.');
 need(same(d.input,producerReference(i))&&same(d.context.inputContext,i.context),'binding_catalogue_review_artifact_mismatch','/catalogue/input','Input and catalogue identities must match exactly.');
 for(const ref of [...d.templates,...d.roots])bounded(ref,BINDING_CATALOGUE_REVIEW_LIMITS.referenceBytes);
 return {i,d};
}
function contextMatches(actual,expected){need(expected===undefined||same(actual,expected),'binding_catalogue_review_context_mismatch','/context','Requested review context must match exactly.');}
function identity(i,d){return {input:d.input,catalogue:producerReference(d),inputContext:i.context,catalogueContext:d.context,selectionId:i.selection.selectionId,
 libraryId:i.library.libraryId,artistCommit:i.selection.artistCommit,artistTree:i.selection.artistTree,sourceLedgerDigest:d.sourceLedgerDigest};}
function counts(d){return {templates:d.templates.length,sourceRootViews:d.roots.length,readyTemplateModels:d.templates.length,readySourceRootModels:d.roots.length,
 ordinaryTemplatePaths:d.totals.ordinaryPathsChecked+d.totals.ordinaryPathsUnbound,checkedOrdinaryTemplatePaths:d.totals.ordinaryPathsChecked,
 fullOwnSideTemplateLanes:d.totals.fullOwnSideLanes,sourceToPortAssociations:d.roots.reduce((n,r)=>n+r.scopedSourceExitIds.length,0),fullInternalLanePaths:'not-measured'};}
const limitations=Object.freeze([
 'Explicit development data, separate from spoiler-safe player interfaces. Sixteen template models and seventeen physical/source-root models preserve distinct coverage and identities.',
 'Co-located story bindings stay inside their supplied physical root. Reusing a template or displaying its report creates no geometric path, physical instance, common floor, adjacency or seed variation.',
 'Ordinary template paths use the 1.75 m high, 0.25 m radius body. Full declared OWN-SIDE lanes/pads retain actual 1.90/2.0/2.4 m heights; full-width INTERNAL paths are NOT MEASURED.',
 'Outer mating planes and inward supported approaches remain distinct. Own-side readiness supplies neither isolated outer landing nor external support or source permission.',
 'Local floors, including Sump +0.6 m and the shared donor floor.cooling.local label, remain template metadata. Assembly/native floor mapping arrays are empty.',
 'Raw source text, conditions, effects, macros and CORE snippets are unexecuted data requiring escaping at any later presentation sink. No rest, HP, item/coin, action, source event, history or clock is supplied.',
 'Hatch, low choke, overhead, wet/Crawl, staff/countertop, exterior, terminal and unbound outcomes retain original boundaries. Empty reservations prove no stock fit.',
 'Manifest profile/revision and binding design revision are separate references. No visual bytes, native provider, movement, campaign, rendering or performance authority is adopted.',
]);
function overview(i,d){
 const design=i.library.design;
 return seal('overview',{identity:identity(i,d),policy:d.policy,sourceCoverage:d.sourceCoverage,producerCoverage:d.currentCoverage,
  modelCoverage:{complete:true,readyTemplateIds:d.templates.map(r=>r.archetypeId),readySourceRootIds:d.roots.map(r=>r.contentId),pendingSourceRootIds:[]},counts:counts(d),
  catalogue:{reference:producerReference(d),input:d.input,firstIdentity:d.firstIdentity,firstStage:d.firstStage,totals:d.totals,templateReferences:d.templates,rootReferences:d.roots,sourceInventory:d.sourceInventory},
  levels:design.materialProfiles,sourceResources:{sourceLedger:i.library.sourceLedger,contentBindings:design.contentBindings,aliases:i.library.aliases,relations:design.relations,unresolved:design.unresolved},
  evidence:{selection:i.selection,normalizations:i.normalizations,originalFiles:i.originals.map(({utf8,...metadata})=>metadata),visualReferences:i.visualReferences,
   queryStorage:'Complete input library.geometryFiles only; no query UTF-8 in review outputs.',visualFilesAdopted:false},
  sourceEvents:d.sourceEvents,guarantees:d.guarantees,limitations});
}
function templateReference(d,archetypeId){need(typeof archetypeId==='string'&&archetypeId.length<=192,'binding_catalogue_review_selection','/archetypeId','Supply a template ID.');const ref=d.templates.find(r=>r.archetypeId===archetypeId);need(ref,'binding_catalogue_review_selection','/archetypeId','Template is not selected by this fixed catalogue.');return ref;}
function sourceReference(d,contentId){need(typeof contentId==='string'&&contentId.length<=192,'binding_catalogue_review_selection','/contentId','Supply a physical/source-root ID.');const ref=d.roots.find(r=>r.contentId===contentId);need(ref,'binding_catalogue_review_selection','/contentId','Select a physical root; co-located stories remain inside their supplied root.');return ref;}
function template(i,d,ref,t){
 need(t.profile==='room-binding-catalogue-template-v1','binding_catalogue_review_template_required','/template','Supply template evidence.');
 need(t.archetypeId===ref.archetypeId&&same(t.input,d.input)&&same(producerReference(t),artifactRef(ref)),
  'binding_catalogue_review_artifact_mismatch','/template','Selected template must match its exact catalogue reference.');
 const file=i.library.geometryFiles.find(f=>f.path===t.geometryRef.path);
 return seal('template',{identity:{...identity(i,d),template:producerReference(t)},templateReference:ref,
  sourceRootIds:d.roots.filter(r=>r.archetypeId===t.archetypeId).map(r=>r.contentId),sourceForm:t.sourceForm,
  query:{geometryRef:t.geometryRef,bytes:t.queryBytes,sha256:t.queryDigest,geometry:file.geometry},
  ordinaryTemplateEvidence:t.publicReport,ordinaryBody:t.ordinaryBody,aggregatePortAssociations:t.aggregatePortAssociations,
  fullOwnSideLanes:t.ownSideLanes,fullInternalLanePaths:t.fullInternalLanePaths,floorContext:t.floorContext,templateLimitsScope:t.templateLimitsScope,
  manifestReference:t.manifestReference,sourceEvents:t.sourceEvents,guarantees:t.guarantees,limitations});
}
function source(i,d,ref,s){
 need(s.profile==='room-binding-source-view-v1','binding_catalogue_review_source_required','/source','Supply source-root evidence.');
 const t=templateReference(d,ref.archetypeId);
 need(s.context.contentId===ref.contentId&&same(s.context,ref.context)&&same(s.input,d.input)&&same(producerReference(s),artifactRef(ref))&&same(s.templateEvidence,artifactRef(t)),
  'binding_catalogue_review_artifact_mismatch','/source','Selected root/context/template must match their exact catalogue references.');
 return seal('source-root',{identity:{...identity(i,d),source:producerReference(s),sourceContext:s.context,template:s.templateEvidence},sourceReference:ref,
  rootBinding:s.rootBinding,colocatedStoryBindings:s.colocatedStoryBindings,sourceArtReferences:s.sourceArt,sourceContext:s.sourceContext,authoringSourceRecord:s.authoringSourceRecord,
  templateReference:s.templateReference,templateEvidence:s.templateEvidence,scopedPortAssociations:s.scopedPortAssociations,aggregatePortAssociations:s.aggregatePortAssociations,
  unboundOwnedExits:s.unboundOwnedExits,floorContext:s.floorContext,reservedZones:s.reservedZones,sourceEvents:s.sourceEvents,guarantees:s.guarantees,limitations});
}
function descriptor(i,d){
 // Build/hash/discard one model body at a time. Retain only bounded references.
 const o=modelReference(overview(i,d)),templates=d.templates.map(ref=>({archetypeId:ref.archetypeId,producer:ref,model:modelReference(template(i,d,ref,createRoomBindingTemplateEvidence(ref.archetypeId)))}));
 const sourceRoots=d.roots.map(ref=>({contentId:ref.contentId,physicalLocationId:ref.physicalLocationId,archetypeId:ref.archetypeId,producer:ref,
  model:modelReference(source(i,d,ref,createRoomBindingSourceView(ref.contentId))),templateModel:templates.find(t=>t.archetypeId===ref.archetypeId).model}));
 return seal('descriptor',{identity:identity(i,d),overview:o,templates,sourceRoots,counts:counts(d),sourceCoverage:d.sourceCoverage,
  bodyStorage:'Independent model shards only; reference descriptor contains no query/source/model bodies.',sourceEvents:[],guarantees:d.guarantees,limitations});
}

export function projectBindingCatalogueOverview(input,catalogue,options={}){
 return project('overview',options,context=>{const {i,d}=inputs(input,catalogue);contextMatches(d.context,context);return overview(i,d);});
}
export function projectBindingCatalogueTemplate(input,catalogue,archetypeId,artifact,options={}){
 return project('template',options,context=>{const {i,d}=inputs(input,catalogue);contextMatches(d.context,context);const ref=templateReference(d,archetypeId),t=validateRoomBindingCatalogueArtifact(artifact,d.context);return template(i,d,ref,t);});
}
export function projectBindingCatalogueSource(input,catalogue,contentId,artifact,options={}){
 return project('source-root',options,context=>{const {i,d}=inputs(input,catalogue),ref=sourceReference(d,contentId),s=validateRoomBindingCatalogueArtifact(artifact);const v=source(i,d,ref,s);contextMatches(s.context,context);return v;});
}
export function projectBindingCatalogueDescriptor(input,catalogue,options={}){
 return project('descriptor',options,context=>{const {i,d}=inputs(input,catalogue);contextMatches(d.context,context);return descriptor(i,d);});
}
/** Validate a UI shard/descriptor against its independently reconstructed fixed producer output, not a caller reseal. */
export function validateBindingCatalogueReview(input,catalogue,selection,candidate,options={}){
 return project(null,options,context=>{
  const chosen=JSON.parse(bounded(selection,BINDING_CATALOGUE_REVIEW_LIMITS.referenceBytes));
  need(plain(chosen)&&kinds.includes(chosen.kind),'binding_catalogue_review_selection','/selection','Supply an implemented review kind and explicit ID.');
  const field=chosen.kind==='template'?'archetypeId':chosen.kind==='source-root'?'contentId':null,fields=field?['kind',field]:['kind'];
  need(Object.keys(chosen).length===fields.length&&Object.keys(chosen).every(k=>fields.includes(k)),'binding_catalogue_review_selection','/selection','Unexpected or missing selection fields.');
  const {i,d}=inputs(input,catalogue);let expected;
  if(chosen.kind==='source-root'){const ref=sourceReference(d,chosen.contentId),s=createRoomBindingSourceView(ref.contentId);contextMatches(s.context,context);expected=source(i,d,ref,s);}
  else{contextMatches(d.context,context);if(chosen.kind==='overview')expected=overview(i,d);else if(chosen.kind==='descriptor')expected=descriptor(i,d);else{const ref=templateReference(d,chosen.archetypeId);expected=template(i,d,ref,createRoomBindingTemplateEvidence(ref.archetypeId));}}
  const captured=bounded(candidate,cap(chosen.kind));
  need(captured===text(expected),'binding_catalogue_review_identity','/candidate','Review must match the complete expected fixed model, not just a resealed ID.');return expected;
 });
}
