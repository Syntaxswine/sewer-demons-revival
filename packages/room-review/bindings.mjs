/** Fixed-v13 development inspection. Public producers own source and query truth. */
import {isProxy,isNativeError} from 'node:util/types';
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {validateRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import {validateRoomBindingCatalogueArtifact} from 'sewer-demons-revival/room-library/bindings/catalogue';

const scope='development-shared-template-bindings';
const pair=Object.freeze(['TheCooling','TheTallowStore']);
const sharedTemplate='industrial.dry-cooling-store';
export const BINDING_REVIEW_LIMITS=Object.freeze({overviewBytes:4_000_000,templateBytes:256_000,sourceBytes:256_000,referenceBytes:16_000,contextBytes:16_000});
const plain=v=>v!==null&&typeof v==='object'&&!isProxy(v)&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const own=(v,k)=>Object.getOwnPropertyDescriptor(v,k)?.value;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
class BindingReviewError extends Error {constructor(code,path,message){super(message);this.name='BindingReviewError';this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new BindingReviewError(code,path,message);};
const text=v=>canonicalRoomData(v);
const sha=s=>createHash('sha256').update(s).digest('hex');
function bounded(v,limit){const s=text(v);need(Buffer.byteLength(s)<=limit,'binding_review_budget','/','Review output exceeds its presentation budget.');return s;}
function reference(v){const s=text(v);return {artifactId:v.artifactId,bytes:Buffer.byteLength(s),sha256:sha(s)};}
function same(a,b){return text(a)===text(b);}
function option(options,key){
 const d=Object.getOwnPropertyDescriptor(options,key);if(!d)return undefined;
 need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_binding_review_options','/options','Supply enumerable data options.');return d.value;
}
function safeError(error){
 let code='invalid_binding_review_input',path='/',message='Supply complete plain binding artifacts and bounded review options.';
 // No property/prototype/message traversal of arbitrary thrown values.
 if(!isProxy(error)&&isNativeError(error)){
  const name=own(error,'name'),c=own(error,'code'),p=own(error,'path'),m=own(error,'message');
  if(['BindingReviewError','RoomLibraryError'].includes(name)&&typeof c==='string'&&c.length<=128&&/^[A-Za-z0-9_]+$/.test(c)){
   code=c;if(typeof p==='string'&&p.length<=2048)path=p;if(typeof m==='string'&&m.length<=2048)message=m;else message=c;
  }
 }
 return freeze({code,path,message,diagnostics:[{code,path,message}]});
}
function project(kind,options,make){
 let prior=null;
 try{
  need(plain(options),'invalid_binding_review_options','/options','Supply plain review options.');
  const supplied=option(options,'acceptedView');
  need(supplied===null||supplied===undefined||plain(supplied)&&own(supplied,'reviewVersion')===1&&own(supplied,'scope')===scope&&own(supplied,'kind')===kind,
   'invalid_binding_review_options','/options/acceptedView','Supply an opaque prior of the same review kind.');
  prior=supplied??null;
  const keys=Reflect.ownKeys(options);
  need(keys.length<=2&&keys.every(k=>k==='acceptedView'||k==='context'),'invalid_binding_review_options','/options','Unknown review option.');
  const rawContext=option(options,'context');
  const context=rawContext===undefined?undefined:JSON.parse(bounded(rawContext,BINDING_REVIEW_LIMITS.contextBytes));
  const view=make(context),limit=kind==='overview'?BINDING_REVIEW_LIMITS.overviewBytes:kind==='template'?BINDING_REVIEW_LIMITS.templateBytes:BINDING_REVIEW_LIMITS.sourceBytes;
  return Object.freeze({ok:true,view:freeze(JSON.parse(bounded(view,limit)))});
 }catch(error){return Object.freeze({ok:false,error:safeError(error),view:prior});}
}
function inputs(input,catalogue){
 // Each caller artifact passes its public detacher/authenticator exactly once.
 const i=validateRoomTemplateBindingInput(input);
 const d=validateRoomBindingCatalogueArtifact(catalogue);
 need(d.profile==='room-binding-catalogue-v1','binding_review_catalogue_required','/catalogue','Supply the complete source-root catalogue.');
 need(same(d.input,reference(i))&&same(d.context.inputContext,i.context),'binding_review_artifact_mismatch','/catalogue/input','Input and catalogue must share their exact fixed identity.');
 for(const ref of [...d.templates,...d.roots])bounded(ref,BINDING_REVIEW_LIMITS.referenceBytes);
 return {i,d};
}
function contextMatches(actual,expected){need(expected===undefined||same(actual,expected),'binding_review_context_mismatch','/context','The requested review context must match exactly.');}
function identity(i,d){return {input:d.input,catalogue:reference(d),inputContext:i.context,catalogueContext:d.context,selectionId:i.selection.selectionId,
 libraryId:i.library.libraryId,artistCommit:i.selection.artistCommit,artistTree:i.selection.artistTree,sourceLedgerDigest:d.sourceLedgerDigest};}
const limitations=Object.freeze([
 'Explicit development review, separate from spoiler-safe player interfaces. Only Cooling and Tallow source-root models and their one shared template model are implemented at this checkpoint.',
 'Sixteen template reports and seventeen source-root views are different counts. Reusing a displayed template adds no query path, room, adjacency or common floor.',
 'Ordinary template paths use the 1.75 m high, 0.25 m radius body. Full declared own-side lanes/pads retain their actual heights; full-width INTERNAL paths are not measured here.',
 'Outer mating planes remain distinct from inward supported approaches. An own-side lane proves no counterpart support or source permission.',
 'Donor local floor names are metadata. Matching floor.cooling.local labels in two root contexts imply neither co-location nor assembly/native floor mapping.',
 'Raw conditions, effects, original text and CORE snippets remain unexecuted strings/data. No rest, HP change, coin/item, action, source event, clock or history is supplied.',
 'Hatch, low choke, overhead, wet/Crawl, staff/countertop, exterior and unbound outcomes remain visible in the original source/limitations. Reservations remain empty.',
 'Manifest profile/revision and design revision retain separate identities. Manifest references import no visual payload, mesh, native movement, campaign or rendering guarantee.',
]);

/** Bounded global metadata and full source ledgers; no query UTF-8 or per-root body collection. */
export function projectBindingOverview(input,catalogue,options={}){
 return project('overview',options,context=>{
  const {i,d}=inputs(input,catalogue);contextMatches(d.context,context);
  const design=i.library.design;
  return {reviewVersion:1,scope,kind:'overview',identity:identity(i,d),policy:d.policy,sourceCoverage:d.sourceCoverage,
   producerCoverage:d.currentCoverage,modelCoverage:{readySourceRootIds:pair,pendingSourceRootIds:d.roots.filter(r=>!pair.includes(r.contentId)).map(r=>r.contentId),readyTemplateIds:[sharedTemplate]},
   counts:{templates:d.templates.length,sourceRootViews:d.roots.length,readySourceRootModels:pair.length,pendingSourceRootModels:d.roots.length-pair.length,
    ordinaryTemplatePaths:d.totals.ordinaryPathsChecked+d.totals.ordinaryPathsUnbound,checkedOrdinaryTemplatePaths:d.totals.ordinaryPathsChecked,
    fullOwnSideTemplateLanes:d.totals.fullOwnSideLanes,sourceToPortAssociations:d.roots.reduce((n,r)=>n+r.scopedSourceExitIds.length,0),fullInternalLanePaths:'not-measured'},
   catalogue:{reference:reference(d),input:d.input,firstIdentity:d.firstIdentity,firstStage:d.firstStage,totals:d.totals,templateReferences:d.templates,
    rootReferences:d.roots.map(ref=>({reference:ref,modelStatus:pair.includes(ref.contentId)?'ready':'pending'})),sourceInventory:d.sourceInventory},
   levels:design.materialProfiles,
   sourceResources:{sourceLedger:i.library.sourceLedger,contentBindings:design.contentBindings,aliases:i.library.aliases,relations:design.relations,unresolved:design.unresolved},
   evidence:{selection:i.selection,normalizations:i.normalizations,originalFiles:i.originals.map(({utf8,...metadata})=>metadata),visualReferences:i.visualReferences,
    queryStorage:'Complete input library.geometryFiles only; this overview copies no query UTF-8.',visualFilesAdopted:false},
   sourceEvents:d.sourceEvents,guarantees:d.guarantees,limitations};
 });
}

/** One shared industrial template shard. Other template models are explicitly pending. */
export function projectBindingTemplate(input,catalogue,template,options={}){
 return project('template',options,context=>{
  const {i,d}=inputs(input,catalogue);contextMatches(d.context,context);
  const t=validateRoomBindingCatalogueArtifact(template,d.context);
  need(t.profile==='room-binding-catalogue-template-v1','binding_review_template_required','/template','Supply a template evidence artifact.');
  need(t.archetypeId===sharedTemplate,'binding_review_model_pending','/template/archetypeId','This checkpoint implements only the shared Cooling/Tallow template model.');
  const ref=d.templates.find(r=>r.archetypeId===t.archetypeId);
  need(ref&&same(t.input,d.input)&&same(reference(t),{artifactId:ref.artifactId,bytes:ref.bytes,sha256:ref.sha256}),
   'binding_review_artifact_mismatch','/template','Template must match its exact catalogue reference.');
  const file=i.library.geometryFiles.find(f=>f.path===t.geometryRef.path);
  return {reviewVersion:1,scope,kind:'template',identity:{...identity(i,d),template:reference(t)},templateReference:ref,
   sourceRootIds:d.roots.filter(r=>r.archetypeId===t.archetypeId).map(r=>r.contentId),sourceForm:t.sourceForm,
   query:{geometryRef:t.geometryRef,bytes:t.queryBytes,sha256:t.queryDigest,geometry:file.geometry},
   ordinaryTemplateEvidence:t.publicReport,ordinaryBody:t.ordinaryBody,aggregatePortAssociations:t.aggregatePortAssociations,
   fullOwnSideLanes:t.ownSideLanes,fullInternalLanePaths:t.fullInternalLanePaths,floorContext:t.floorContext,
   templateLimitsScope:t.templateLimitsScope,manifestReference:t.manifestReference,sourceEvents:t.sourceEvents,guarantees:t.guarantees,limitations};
 });
}

/** Select a named source root. Its template is a reference, never a duplicated report/body. */
export function projectBindingSource(input,catalogue,contentId,source,options={}){
 return project('source-root',options,context=>{
  const {i,d}=inputs(input,catalogue);
  need(typeof contentId==='string'&&pair.includes(contentId),'binding_review_model_pending','/contentId','This checkpoint implements exactly TheCooling and TheTallowStore.');
  const s=validateRoomBindingCatalogueArtifact(source);
  need(s.profile==='room-binding-source-view-v1','binding_review_source_required','/source','Supply a source-root artifact.');
  const ref=d.roots.find(r=>r.contentId===contentId),t=d.templates.find(r=>r.archetypeId===ref.archetypeId);
  need(s.context.contentId===contentId&&same(s.context,ref.context)&&same(s.input,d.input)&&same(reference(s),{artifactId:ref.artifactId,bytes:ref.bytes,sha256:ref.sha256})&&
   same(s.templateEvidence,{artifactId:t.artifactId,bytes:t.bytes,sha256:t.sha256}),
   'binding_review_artifact_mismatch','/source','Selected source root and template must match their exact catalogue references.');
  contextMatches(s.context,context);
  return {reviewVersion:1,scope,kind:'source-root',identity:{...identity(i,d),source:reference(s),sourceContext:s.context,template:s.templateEvidence},
   sourceReference:ref,rootBinding:s.rootBinding,colocatedStoryBindings:s.colocatedStoryBindings,sourceArtReferences:s.sourceArt,
   sourceContext:s.sourceContext,authoringSourceRecord:s.authoringSourceRecord,templateReference:s.templateReference,templateEvidence:s.templateEvidence,
   scopedPortAssociations:s.scopedPortAssociations,aggregatePortAssociations:s.aggregatePortAssociations,unboundOwnedExits:s.unboundOwnedExits,
   floorContext:s.floorContext,reservedZones:s.reservedZones,sourceEvents:s.sourceEvents,guarantees:s.guarantees,limitations};
 });
}
