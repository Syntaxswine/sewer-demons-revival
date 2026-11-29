/** Early offline overview + actual LAF page. No producer/geometry/native adaptation. */
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectCatalogueOverview,projectCatalogueForm} from 'sewer-demons-revival/room-review/catalogue';
import {buildLostAndFoundPlan} from './catalogue-report-plan.mjs';
import {renderCatalogueOverviewPage,renderLostAndFoundPage} from './catalogue-report-render.mjs';
const scope='development-catalogue-first-laf-report',formId='frontage.open-lost-found-counter';
const baseline='e871353d41fbf18bf32ed51a3d1ff636e5519acb';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const own=(x,k)=>Object.getOwnPropertyDescriptor(x,k)?.value;
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const hash=text=>createHash('sha256').update(text).digest('hex');
class ReportError extends Error {constructor(code,path,message){super(message);this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new ReportError(code,path,message);};
function option(o,key){const d=Object.getOwnPropertyDescriptor(o,key);if(!d)return undefined;need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_catalogue_report_options','/options','Supply enumerable data options.');return d.value;}
function errorData(error){
 try{const code=own(error,'code'),path=own(error,'path'),message=own(error,'message');
  if(typeof code==='string'&&code.length<=256&&typeof path==='string'&&path.length<=2048&&typeof message==='string'&&message.length<=2048)
   return freeze({code,path,message,diagnostics:[{code,path,message}]});
 }catch{}
 return freeze({code:'catalogue_report_refused',path:'/',message:'Supply complete fixed catalogue artifacts and bounded report options.',diagnostics:[]});
}
function model(result){if(!result.ok)throw new ReportError(result.error.code,result.error.path,result.error.message);return result.view;}
const metadata=({text,...ref})=>ref;
function resource(path,mediaType,text){
 need(typeof text==='string','catalogue_report_resource','/files','Text resource required.');
 return {path,mediaType,text,bytes:Buffer.byteLength(text),sha256:hash(text)};
}
/** One public plain-data snapshot per raw artifact, then accepted model projections. */
export function createCatalogueReport(input,descriptor,lostAndFound,options={}){
 let prior=null;
 try{
  need(record(options),'invalid_catalogue_report_options','/options','Supply plain report options.');
  const supplied=option(options,'acceptedPack');
  need(supplied===undefined||supplied===null||record(supplied)&&own(supplied,'reportVersion')===1&&own(supplied,'scope')===scope,
   'invalid_catalogue_report_options','/options/acceptedPack','Supply a prior report of this scope.');
  prior=supplied??null;
  need(Reflect.ownKeys(options).every(k=>k==='acceptedPack'||k==='context'),'invalid_catalogue_report_options','/options','Unknown report option.');
  const rawContext=option(options,'context');
  const snapshot=value=>JSON.parse(canonicalRoomData(value));
  // Never re-read a caller proxy to obtain a second identity/ledger/render view.
  // The unchanged public 8MB budget applies independently to each artifact.
  const i=snapshot(input),d=snapshot(descriptor),l=snapshot(lostAndFound);
  const context=rawContext===undefined?undefined:snapshot(rawContext);
  const overview=model(projectCatalogueOverview(i,d,{context})),form=model(projectCatalogueForm(i,d,l,{context}));
  need(form.identity.archetypeId===formId,'catalogue_report_form_scope','/local','This early report includes the actual LostAndFound form only.');
  need(overview.identity.context.contextId===form.identity.context.contextId&&overview.identity.inputId===form.identity.inputId&&overview.identity.descriptorId===form.identity.descriptorId,
   'catalogue_report_artifact_mismatch','/identity','Report models must share exact context and artifact identities.');
  const bodyPlan=buildLostAndFoundPlan(form,'body');
  // Both height slices have identical measured markers/projection. Reuse only
  // the per-call annotation layout, never a geometry/path result or global cache.
  const plans=[bodyPlan,buildLostAndFoundPlan(form,'full-lane',bodyPlan.layout.callouts)];
  const overviewText=canonicalRoomData(overview),formText=canonicalRoomData(form),modelResources={overview:{path:'data/overview.json',sha256:hash(overviewText)},lostAndFound:{path:'data/lost-and-found.json',sha256:hash(formText)}};
  const layout={layoutVersion:1,scope:'catalogue-first-laf-presentation-only',identity:form.identity,modelResources,
   ordinaryTextMinimumCssPx:14,diagramCssScale:1,orderedPathTables:{minimumCssWidth:1080,keyboardFocusable:true,headingsWrap:false,pointObjectsWrap:false},
   plans:plans.map(p=>p.layout),boundsMeaning:'Conservative SVG layout extents; installed-font checks are separate. No browser readability or world-query tolerance is inferred.'};
  const notice=`Early fixed-v10 offline development report\n\nOverview: fourteen forms and complete source accounting.\nForm pages: one actual LostAndFound only.\nSource models: sewer-demons-revival/room-review/catalogue at accepted model318f5ee, integrated baseline${baseline}.\n\nBody1.75m/r0.25 and declared1.90/2.0/2.4m lanes remain distinct.\nOnly supplied finite support is drawn; counter/staff/exterior create no floor.\nAll source choices, conditions/effects, aliases, empty reservations and unmatched seams remain data.\nFour proper transforms are independent comparisons, not an assembled campaign or seed variation.\nVisual-manifest references import no image/mesh bytes.\nNo browser/touch, SDK movement, native/rendered-game, source permission, effect/item or campaign acceptance follows.\n\nThe provenance ledger hashes every other resource. Its own hash is supplied in the complete API pack file list and external delivery/ZIP receipt.\n`;
  const files=[resource('.gitattributes','text/plain','* -text\n'),resource('NOTICE.txt','text/plain',notice),
   resource('index.html','text/html',renderCatalogueOverviewPage(overview)),resource('forms/lost-and-found.html','text/html',renderLostAndFoundPage(form,plans)),
   resource('data/overview.json','application/json',overviewText),resource('data/lost-and-found.json','application/json',formText),
   resource('layout.json','application/json',canonicalRoomData(layout)),...plans.map(p=>resource(p.path,'image/svg+xml',p.svg))];
  const identity={...form.identity,modelEntry:'sewer-demons-revival/room-review/catalogue'};
  const provenance={reportVersion:1,scope,baseline,identity,modelResources,
   coverage:{overviewForms:overview.forms.length,formPages:1,includedFormIds:[formId],bodyRecords:form.local.ordinaryPaths.length,fullLaneRecords:form.local.fullLanePaths.length,
    completeCatalogueCheckedBody:overview.counts.checkedBodyPaths,completeCatalogueCheckedFullLane:overview.counts.checkedFullLanePaths},
   inputReferences:{input:overview.descriptor.input,descriptorId:overview.identity.descriptorId,local:form.localArtifact},
   visualReferences:overview.forms.map(f=>f.visualReference),visualFilesAdopted:false,campaign:form.campaign,guarantees:form.guarantees,
   resources:files.map(metadata).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),
   ledgerSelf:{path:'provenance.json',hashLocation:'Complete API pack.files and external delivery/ZIP receipt; no circular self-hash is asserted.'},
   limits:{producerArtifactBytes:8_000_000,reportTotalBytes:4_000_000,maximumResources:10},
   claims:{headlessPresentationOnly:true,browserReadabilityObserved:false,nativeMovementProved:false,renderedGameProved:false,sourceEffectsExecuted:false}};
  files.push(resource('provenance.json','application/json',canonicalRoomData(provenance)));files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const totalBytes=files.reduce((n,f)=>n+f.bytes,0);
  need(files.length===10&&totalBytes<=4_000_000,'catalogue_report_budget','/files','Bounded early report budget exceeded.');
  const packId='catalogue-report:'+hash(canonicalRoomData({reportVersion:1,scope,identity,files:files.map(metadata)}));
  return freeze({ok:true,pack:{reportVersion:1,scope,packId,identity,totalBytes,files}});
 }catch(error){return Object.freeze({ok:false,error:errorData(error),pack:prior});}
}
