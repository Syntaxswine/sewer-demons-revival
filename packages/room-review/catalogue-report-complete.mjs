/** Separately bounded fixed-v10 packets and a reference-only complete descriptor. */
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectCatalogueOverview,projectCatalogueForm} from 'sewer-demons-revival/room-review/catalogue';
import {buildCataloguePlan} from './catalogue-complete-plan.mjs';
import {renderCompleteOverview,renderCompleteForm} from './catalogue-complete-render.mjs';
const scope='development-catalogue-complete-packet',descriptorScope='development-catalogue-complete-descriptor';
const baseline='1474b2f0b2ac27a8fa066c4969728fe10f3f046d';
export const CATALOGUE_REPORT_LIMITS=Object.freeze({producerArtifactBytes:8_000_000,packetBytes:4_000_000,resourceBytes:2_000_000,packetResources:6,packetReferences:15,referenceBytes:256_000,descriptorBytes:256_000,completeResources:90,completeBytes:24_000_000});
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const own=(x,k)=>Object.getOwnPropertyDescriptor(x,k)?.value;
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const sha=x=>createHash('sha256').update(x).digest('hex'),canonical=x=>canonicalRoomData(x),same=(a,b)=>canonical(a)===canonical(b);
class ReportError extends Error{constructor(code,path,message){super(message);this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new ReportError(code,path,message);};
const fail=(ok,path,message)=>need(ok,'invalid_catalogue_complete_reference',path,message);
function errorData(error){try{const code=own(error,'code'),path=own(error,'path'),message=own(error,'message');if(typeof code==='string'&&code.length<=256&&typeof path==='string'&&path.length<=2048&&typeof message==='string'&&message.length<=2048)return freeze({code,path,message,diagnostics:[{code,path,message}]});}catch{}return freeze({code:'catalogue_complete_refused',path:'/',message:'Supply complete fixed catalogue data and bounded plain options.',diagnostics:[]});}
const snapshot=x=>JSON.parse(canonical(x)); // One detached snapshot per independently bounded raw artifact.
function option(o,k){const d=Object.getOwnPropertyDescriptor(o,k);if(!d)return undefined;need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_catalogue_complete_options','/options','Supply enumerable plain data options.');return d.value;}
function options(o,key,priorScope,kind,onPrior){
 need(record(o),'invalid_catalogue_complete_options','/options','Plain options required.');const prior=option(o,key);
 need(prior===undefined||prior===null||record(prior)&&own(prior,'reportVersion')===1&&own(prior,'scope')===priorScope&&(kind===null||own(prior,'kind')===kind),'invalid_catalogue_complete_options','/options/'+key,'Supply a prior of the same report scope/kind.');onPrior(prior??null);
 need(Reflect.ownKeys(o).every(k=>k===key||k==='context'),'invalid_catalogue_complete_options','/options','Unknown report option.');
 const context=option(o,'context');return context===undefined?undefined:snapshot(context);
}
function model(r){if(!r.ok)throw new ReportError(r.error.code,r.error.path,r.error.message);return r.view;}
const metadata=({text,...r})=>r;
function resource(path,mediaType,text){const bytes=Buffer.byteLength(text);need(bytes<=CATALOGUE_REPORT_LIMITS.resourceBytes,'catalogue_complete_budget','/files/'+path,'Individual resource budget exceeded.');return {path,mediaType,text,bytes,sha256:sha(text)};}
const baseIdentity=v=>({...v.identity,modelEntry:'sewer-demons-revival/room-review/catalogue'});
const formCoverage=v=>({bodyRecords:v.local.ordinaryPaths.length,bodyChecked:v.local.ordinaryPaths.filter(p=>p.status==='checked').length,laneRecords:v.local.fullLanePaths.length,laneChecked:v.local.fullLanePaths.filter(p=>p.status==='checked').length,laneUnbound:v.local.fullLanePaths.filter(p=>p.status==='unbound').length,supports:v.query.geometry.supports.length,blockers:v.query.geometry.blockers.length,anchors:v.local.anchors.length,ports:v.local.ports.length});
const overviewCoverage=v=>({forms:v.forms.length,bodyChecked:v.counts.checkedBodyPaths,laneChecked:v.counts.checkedFullLanePaths,laneUnbound:v.forms.reduce((n,f)=>n+f.localArtifact.ordinaryPaths-f.localArtifact.fullLanePaths,0)});
const packetId=ref=>'catalogue-complete-packet:'+sha(canonical(ref));
/** null local selects overview; otherwise exactly one actual selected form. */
export function createCatalogueReportPacket(input,descriptor,local=null,o={}){
 let prior=null;
 try{
  const kind=local===null?'overview':'form',context=options(o,'acceptedPacket',scope,kind,x=>{prior=x;});
  const i=snapshot(input),d=snapshot(descriptor),l=local===null?null:snapshot(local);
  const view=model(kind==='overview'?projectCatalogueOverview(i,d,{context}):projectCatalogueForm(i,d,l,{context}));
  const index=kind==='overview'?-1:d.forms.findIndex(f=>f.archetypeId===view.identity.archetypeId);
  need(kind==='overview'||index>=0,'catalogue_complete_artifact_mismatch','/local','Selected form must belong to the complete descriptor.');
  const slot=kind==='overview'?'00':String(index+1).padStart(2,'0'),identity=baseIdentity(view),coverage=kind==='overview'?overviewCoverage(view):formCoverage(view);
  const files=[];let modelPath;
  if(kind==='overview'){
   modelPath='models/overview.json';
   files.push(resource('.gitattributes','text/plain','* -text\n'),resource('NOTICE.txt','text/plain','Complete fixed-v10/e827 offline development report.\n\nFourteen independent local forms; no campaign/source-route binding or effects/items.\nBody 1.75m/r0.25 and actual 1.90/2.0/2.4m lane slices remain separate.\nOnly literal finite support is filled; water/void/caps/staff/unbuilt counterparts add no floor.\nSource choices/conditions/effects and aliases remain data; proper transforms are comparisons.\nNo image/mesh bytes, SDK, renderer, browser/touch, native movement or rendered-game adoption.\n\nPackets are built independently under 4MB; no giant all-text collection is constructed.\nPer-packet ledgers omit their own hash; complete packet references/catalogue descriptor supply it.\ncatalogue.json omits its own hash, supplied by the external receipt and verified ZIP/Git bytes.\n'),resource('index.html','text/html',renderCompleteOverview(view)));
  }else{
   modelPath=`models/form-${slot}.json`;const body=buildCataloguePlan(view,slot,'body'),lane=buildCataloguePlan(view,slot,'lane',body.layout.callouts),plans=[body,lane];
   const layout={layoutVersion:1,scope:'catalogue-complete-presentation-only',identity:view.identity,ordinaryTextMinimumCssPx:14,diagramCssScale:1,orderedPathTables:{minimumCssWidth:1080,keyboardFocusable:true,headingsWrap:false,pointObjectsWrap:false},modelResource:{path:modelPath,sha256:sha(canonical(view))},plans:plans.map(p=>p.layout),boundsMeaning:'SVG/CSS presentation bounds only; no body-query tolerance, native or browser readability claim.'};
   files.push(resource(`forms/form-${slot}.html`,'text/html',renderCompleteForm(view,slot,plans)),resource(`layouts/form-${slot}.json`,'application/json',canonical(layout)),...plans.map(p=>resource(p.path,'image/svg+xml',p.svg)));
  }
  files.push(resource(modelPath,'application/json',canonical(view)));
  const ledgerPath=kind==='overview'?'ledgers/overview.json':`ledgers/form-${slot}.json`;
  const ledger={reportVersion:1,scope,kind,slot,baseline,identity,coverage,modelResource:metadata(files.find(f=>f.path===modelPath)),inputReferences:kind==='overview'?view.descriptor:view.localArtifact,visualReferences:kind==='overview'?view.forms.map(f=>f.visualReference):[view.visualReference],visualFilesAdopted:false,campaign:view.campaign,guarantees:view.guarantees,resources:files.map(metadata).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),self:{path:ledgerPath,hashLocation:'Complete packet reference and catalogue.json; no circular self hash.'},claims:{headlessOnly:true,browserReadabilityObserved:false,sourceEffectsExecuted:false,nativeMovementProved:false,renderedGeometryProved:false},limits:CATALOGUE_REPORT_LIMITS};
  files.push(resource(ledgerPath,'application/json',canonical(ledger)));files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const totalBytes=files.reduce((n,f)=>n+f.bytes,0);need(files.length<=6&&totalBytes<=CATALOGUE_REPORT_LIMITS.packetBytes,'catalogue_complete_budget','/packet','Per-packet budget exceeded.');
  const base={reportVersion:1,scope,kind,slot,identity,coverage,totalBytes,files:files.map(metadata)},reference={...base,packetId:packetId(base)};
  return freeze({ok:true,packet:{reportVersion:1,scope,kind,slot,identity,coverage,totalBytes,packetId:reference.packetId,reference,files}});
 }catch(error){return Object.freeze({ok:false,error:errorData(error),packet:prior});}
}
function expectedFiles(slot){return slot==='00'?[['.gitattributes','text/plain'],['NOTICE.txt','text/plain'],['index.html','text/html'],['ledgers/overview.json','application/json'],['models/overview.json','application/json']]:[[`forms/form-${slot}.html`,'text/html'],[`layouts/form-${slot}.json`,'application/json'],[`ledgers/form-${slot}.json`,'application/json'],[`models/form-${slot}.json`,'application/json'],[`plans/form-${slot}-body.svg`,'image/svg+xml'],[`plans/form-${slot}-lane.svg`,'image/svg+xml']];}
/** Checks compact references, exact source/model identities and complete coverage.
 * It does not authenticate absent resource text. The finite exporter/public
 * replay checks each payload hash against freshly authenticated per-form packets.
 */
export function createCatalogueReportDescriptor(input,descriptor,references,o={}){
 let prior=null;
 try{
  const context=options(o,'acceptedDescriptor',descriptorScope,null,x=>{prior=x;});
  const i=snapshot(input),d=snapshot(descriptor),v=model(projectCatalogueOverview(i,d,{context}));
  const refText=canonical(references);need(Buffer.byteLength(refText)<=CATALOGUE_REPORT_LIMITS.referenceBytes,'catalogue_complete_budget','/references','Compact reference budget exceeded.');
  const refs=JSON.parse(refText);fail(Array.isArray(refs)&&refs.length===15,'/references','Exactly overview plus fourteen references in descriptor order required.');
  const identity=baseIdentity(v),files=[];
  for(let index=0;index<refs.length;index++){
   const r=refs[index],slot=String(index).padStart(2,'0'),kind=index===0?'overview':'form',form=v.forms[index-1];
   const expectedIdentity=index===0?identity:{...identity,localId:form.localArtifact.artifactId,archetypeId:form.archetypeId};
   const coverage=index===0?overviewCoverage(v):{bodyRecords:form.localArtifact.ordinaryPaths,bodyChecked:form.localArtifact.ordinaryPaths,laneRecords:form.localArtifact.ordinaryPaths,laneChecked:form.localArtifact.fullLanePaths,laneUnbound:form.localArtifact.ordinaryPaths-form.localArtifact.fullLanePaths,supports:form.measurement.supportPanels,blockers:form.measurement.blockers,anchors:form.measurement.anchors,ports:form.measurement.ports};
   fail(record(r)&&r.reportVersion===1&&r.scope===scope&&r.slot===slot&&r.kind===kind,'/references/'+index,'Wrong packet scope, kind or order.');
   fail(same(r.identity,expectedIdentity)&&same(r.coverage,coverage),'/references/'+index,'Changed artifact/context or coverage.');
   fail(Object.keys(r).sort().join(',')==='coverage,files,identity,kind,packetId,reportVersion,scope,slot,totalBytes','/references/'+index,'Unknown or incomplete reference fields.');
   const expected=expectedFiles(slot);fail(Array.isArray(r.files)&&r.files.length===expected.length,'/references/'+index+'/files','Incomplete resource closure.');
   let bytes=0;
   for(let j=0;j<expected.length;j++){const f=r.files[j];fail(record(f)&&Object.keys(f).sort().join(',')==='bytes,mediaType,path,sha256'&&f.path===expected[j][0]&&f.mediaType===expected[j][1]&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=CATALOGUE_REPORT_LIMITS.resourceBytes&&typeof f.sha256==='string'&&/^[a-f0-9]{64}$/.test(f.sha256),'/references/'+index+'/files/'+j,'Malformed resource metadata.');bytes+=f.bytes;files.push(f);}
   fail(bytes===r.totalBytes&&bytes<=CATALOGUE_REPORT_LIMITS.packetBytes,'/references/'+index+'/totalBytes','Wrong packet bytes/budget.');
   const {packetId:id,...body}=r;fail(id===packetId(body),'/references/'+index+'/packetId','Changed packet reference digest.');
  }
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  fail(new Set(files.map(f=>f.path)).size===89,'/files','Duplicate or missing complete resource paths.');
  const peerBytes=files.reduce((n,f)=>n+f.bytes,0);
  const data={reportVersion:1,scope:descriptorScope,baseline,identity,limits:CATALOGUE_REPORT_LIMITS,packetReferences:refs,resources:files,totals:{formPages:14,htmlPages:15,peerResources:89,bodyChecked:202,laneChecked:196,laneUnbound:6,peerBytes},self:{path:'catalogue.json',hashLocation:'External complete receipt, ZIP and immutable Git bytes.'},validation:'References only: structure, source identities, ordered coverage and digests. Payload bytes are separately checked by the finite exporter/public replay.',claims:{visualFilesAdopted:false,headlessOnly:true,browserReadabilityObserved:false,nativeMovementProved:false,sourceEffectsExecuted:false}};
  const text=canonical(data);need(Buffer.byteLength(text)<=CATALOGUE_REPORT_LIMITS.descriptorBytes&&peerBytes+Buffer.byteLength(text)<=CATALOGUE_REPORT_LIMITS.completeBytes,'catalogue_complete_budget','/descriptor','Complete descriptor/output budget exceeded.');
  const file=resource('catalogue.json','application/json',text);
  return freeze({ok:true,descriptor:{reportVersion:1,scope:descriptorScope,descriptorId:'catalogue-complete-descriptor:'+file.sha256,identity,totalBytes:peerBytes+file.bytes,resourceCount:90,file}});
 }catch(error){return Object.freeze({ok:false,error:errorData(error),descriptor:prior});}
}
