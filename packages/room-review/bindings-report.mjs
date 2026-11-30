/** FIRST offline shared-template report. Fixed producer/model APIs own every source/query fact. */
import {createHash} from 'node:crypto';
import {isProxy,isNativeError} from 'node:util/types';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import {getRoomBindingCatalogue,createRoomBindingTemplateEvidence,createRoomBindingSourceView} from 'sewer-demons-revival/room-library/bindings/catalogue';
import {projectBindingCatalogueOverview,projectBindingCatalogueTemplate,projectBindingCatalogueSource,validateBindingCatalogueReview} from 'sewer-demons-revival/room-review/bindings/catalogue';
import {buildSharedBindingPlan} from './bindings-report-plan.mjs';
import {SHARED_REPORT_CSS,renderSharedOverview,renderSharedTemplate,renderSharedSource} from './bindings-report-render.mjs';

const scope='development-shared-binding-report-first',templateId='industrial.dry-cooling-store',baseline='c2e31ce1d35f1e3de57ea81cee50c2336e4a09b4';
const defaultTitle='Cooling and Tallow — one shared empty template, two source contexts';
const modelKeys=['overview','template','cooling','tallow'];
const paths=['cooling.html','data/cooling.json','data/overview.json','data/tallow.json','data/template.json','index.html','layout.json','report.css','report.json','shared-template.svg','tallow.html','template.html'];
export const SHARED_BINDING_REPORT_LIMITS=Object.freeze({artifactBytes:4_000_000,referenceBytes:32_000,resourceBytes:2_000_000,totalResourceBytes:2_500_000,maximumResources:12,titleBytes:256,contextBytes:16_000});
const plain=v=>v!==null&&typeof v==='object'&&!isProxy(v)&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const own=(v,k)=>Object.getOwnPropertyDescriptor(v,k)?.value;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const text=v=>canonicalRoomData(v),hash=s=>createHash('sha256').update(s).digest('hex'),same=(a,b)=>text(a)===text(b);
class SharedBindingReportError extends Error {constructor(code,path,message){super(message);this.name='SharedBindingReportError';this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new SharedBindingReportError(code,path,message);};
function bounded(value,limit){
 if(typeof value==='string')need(Buffer.byteLength(value)<=limit,'shared_binding_report_budget','/','Encoded report text exceeds its separate byte cap.');
 const s=text(value);need(Buffer.byteLength(s)<=limit,'shared_binding_report_budget','/','Independent report artifact exceeds its presentation budget.');return s;
}
const snapshot=(value,limit)=>JSON.parse(bounded(value,limit));
function dataProperty(value,key){const d=Object.getOwnPropertyDescriptor(value,key);if(!d)return undefined;need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_shared_binding_report_options','/options','Supply enumerable data properties.');return d.value;}
function safeError(error){
 let code='invalid_shared_binding_report_input',path='/',message='Supply complete fixed report/model artifacts and bounded plain options.';
 if(!isProxy(error)&&isNativeError(error)){
  const name=own(error,'name'),c=own(error,'code'),p=own(error,'path'),m=own(error,'message');
  if(['SharedBindingReportError','RoomLibraryError'].includes(name)&&typeof c==='string'&&c.length<=128&&/^[A-Za-z0-9_]+$/.test(c)){
   code=c;if(typeof p==='string'&&p.length<=2048)path=p;if(typeof m==='string'&&m.length<=2048)message=m;else message=c;
  }
 }
 return freeze({code,path,message,diagnostics:[{code,path,message}]});
}
function titleData(value){need(typeof value==='string'&&/\S/u.test(value)&&Buffer.byteLength(value)<=SHARED_BINDING_REPORT_LIMITS.titleBytes&&!/[\u0000-\u001f\u007f]/u.test(value)&&Buffer.from(value).toString('utf8')===value,
 'invalid_shared_binding_report_title','/presentation/title','Supply bounded single-line UTF-8 text without control characters.');return value;}
function operate(kind,options,allowTitle,make,verification){
 let prior=null;
 try{
  need(plain(options),'invalid_shared_binding_report_options','/options','Supply plain report options.');
  const p=dataProperty(options,'acceptedReport');
  need(p===undefined||p===null||plain(p)&&own(p,'reportVersion')===1&&own(p,'scope')===scope&&own(p,'kind')===kind,
   'invalid_shared_binding_report_options','/options/acceptedReport','Supply an opaque prior report of the same kind.');
  prior=p??null;const keys=Reflect.ownKeys(options),allowed=allowTitle?['acceptedReport','context','title']:['acceptedReport','context'];
  need(keys.length<=allowed.length&&keys.every(k=>allowed.includes(k)),'invalid_shared_binding_report_options','/options','Unknown report option.');
  const rawContext=dataProperty(options,'context'),context=rawContext===undefined?undefined:snapshot(rawContext,SHARED_BINDING_REPORT_LIMITS.contextBytes);
  const rawTitle=allowTitle?dataProperty(options,'title'):undefined,title=allowTitle?titleData(rawTitle===undefined?defaultTitle:rawTitle):undefined,report=make({context,title});
  return Object.freeze({ok:true,report:freeze(snapshot(report,kind==='reference'?SHARED_BINDING_REPORT_LIMITS.referenceBytes:SHARED_BINDING_REPORT_LIMITS.artifactBytes)),verification:freeze(verification)});
 }catch(error){return Object.freeze({ok:false,error:safeError(error),report:prior});}
}
function model(result){if(!result.ok)throw new SharedBindingReportError(result.error.code,result.error.path,result.error.message);return result.view;}
function trusted(){return {i:getRoomTemplateBindingInput(),d:getRoomBindingCatalogue()};}
function sameContext(models){const o=models.overview;for(const key of modelKeys)need(same(models[key].identity.input,o.identity.input)&&same(models[key].identity.catalogue,o.identity.catalogue),
 'shared_binding_report_artifact_mismatch','/models','Models must share exact fixed input/catalogue identities.');}
function captureModels(input,catalogue,raw,context){
 need(plain(raw),'shared_binding_report_models','/models','Supply four independent model artifacts in a plain record.');
 const keys=Reflect.ownKeys(raw);need(keys.length===4&&keys.every(k=>modelKeys.includes(k)),'shared_binding_report_models','/models','Supply overview/template/cooling/tallow models only.');
 const captured=Object.create(null);for(const key of modelKeys)captured[key]=dataProperty(raw,key);
 // Only this first validator sees raw caller input/catalogue. Other validators
 // consume the pinned public pair, never a second snapshot of either caller.
 const overview=model(validateBindingCatalogueReview(input,catalogue,{kind:'overview'},captured.overview,{context})),{i,d}=trusted();
 const models={overview,template:model(validateBindingCatalogueReview(i,d,{kind:'template',archetypeId:templateId},captured.template)),
  cooling:model(validateBindingCatalogueReview(i,d,{kind:'source-root',contentId:'TheCooling'},captured.cooling)),
  tallow:model(validateBindingCatalogueReview(i,d,{kind:'source-root',contentId:'TheTallowStore'},captured.tallow))};
 sameContext(models);return models;
}
let expectedLocals;
function expectedModels(input,catalogue,context){
 const overview=model(projectBindingCatalogueOverview(input,catalogue,{context}));
 if(!expectedLocals){const {i,d}=trusted();expectedLocals=Object.freeze({
  template:model(projectBindingCatalogueTemplate(i,d,templateId,createRoomBindingTemplateEvidence(templateId))),
  cooling:model(projectBindingCatalogueSource(i,d,'TheCooling',createRoomBindingSourceView('TheCooling'))),
  tallow:model(projectBindingCatalogueSource(i,d,'TheTallowStore',createRoomBindingSourceView('TheTallowStore')))});}
 const models={overview,...expectedLocals};sameContext(models);return models;
}
function safePath(path){need(typeof path==='string'&&path.length<=128&&/^[a-z0-9][a-z0-9./-]*$/.test(path)&&path.split('/').every(p=>p!=='.'&&p!=='..'&&p.length>0)&&paths.includes(path),
 'unsafe_shared_binding_report_path','/resources/path','Use only the fixed portable first-report paths.');return path;}
function resource(path,mediaType,utf8){
 safePath(path);need(['text/html','text/css','image/svg+xml','application/json'].includes(mediaType)&&typeof utf8==='string'&&Buffer.from(utf8).toString('utf8')===utf8,'shared_binding_report_resource','/resources','Supply supported complete UTF-8 text resources.');
 const bytes=Buffer.byteLength(utf8);need(bytes<=SHARED_BINDING_REPORT_LIMITS.resourceBytes,'shared_binding_report_budget','/resources','One resource exceeds its byte cap.');return {path,mediaType,utf8,bytes,sha256:hash(utf8)};
}
const metadata=({utf8,...r})=>r;
function modelRef(view){const s=text(view);return {modelId:view.modelId,bytes:Buffer.byteLength(s),sha256:hash(s)};}
function closure(resources){
 const map=new Map(resources.map(r=>[r.path,r])),ids=new Map(),links=[];
 for(const r of resources){
  if(!['text/html','image/svg+xml'].includes(r.mediaType))continue;
  const local=new Set();ids.set(r.path,local);
  // This scanner sees only byte-exact expected generated markup. It is not a
  // general HTML sanitizer/parser for untrusted changed resources.
  for(const tag of r.utf8.matchAll(/<([a-z][a-z0-9:-]*)\b([^<>]*)>/gi)){
   need(!['script','iframe','object','embed','foreignobject'].includes(tag[1].toLowerCase()),'shared_binding_report_executable','/resources','Executable/embedded runtime tags are outside the report.');
   for(const a of tag[2].matchAll(/\b([a-z_:][a-z0-9_:.-]*)\s*=\s*(["'])(.*?)\2/gi)){
    const name=a[1].toLowerCase(),value=a[3];need(!name.startsWith('on'),'shared_binding_report_executable','/resources','Event handlers are outside the report.');
    if(name==='id')local.add(value);if(['href','src','xlink:href'].includes(name))links.push({from:r.path,url:value});
   }
  }
 }
 for(const l of links){const parts=l.url.split('#');need(parts.length<=2&&!/[\\:%?&]/.test(parts[0]),'shared_binding_report_link','/resources','Only local literal resource links are supported.');const path=parts[0]||l.from;safePath(path);need(map.has(path),'shared_binding_report_link','/resources','Local resource is absent.');if(parts[1])need(ids.get(path)?.has(parts[1]),'shared_binding_report_link','/resources','Local fragment is absent.');}
 return {links:links.length,resourceBytesChecked:true,localLinkClosureChecked:true};
}
function build(models,title){
 const {overview:o,template:t,cooling:c,tallow:s}=models,plan=buildSharedBindingPlan(t,title);
 const resources=[resource('index.html','text/html',renderSharedOverview(o,title)),resource('template.html','text/html',renderSharedTemplate(t,plan,title)),
  resource('cooling.html','text/html',renderSharedSource(c,title)),resource('tallow.html','text/html',renderSharedSource(s,title)),resource('report.css','text/css',SHARED_REPORT_CSS),
  resource('shared-template.svg','image/svg+xml',plan.svg),resource('layout.json','application/json',text(plan.layout)),
  ...modelKeys.map(key=>resource('data/'+key+'.json','application/json',text(models[key])))];
 resources.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const body={reportVersion:1,scope,kind:'reference',baseline,modelEntry:'sewer-demons-revival/room-review/bindings/catalogue',presentation:{title},identity:o.identity,
  models:Object.fromEntries(modelKeys.map(key=>[key,modelRef(models[key])])),sourceContexts:{cooling:c.identity.sourceContext,tallow:s.identity.sourceContext},
  coverage:{modelTemplates:o.counts.templates,modelSourceRoots:o.counts.sourceRootViews,reportTemplatePages:1,reportSourcePages:2,
   includedTemplateIds:[templateId],includedSourceRootIds:['TheCooling','TheTallowStore'],pendingTemplatePageIds:o.catalogue.templateReferences.filter(r=>r.archetypeId!==templateId).map(r=>r.archetypeId),
   pendingSourcePageIds:o.catalogue.rootReferences.filter(r=>!['TheCooling','TheTallowStore'].includes(r.contentId)).map(r=>r.contentId),
   globalOrdinaryTemplatePaths:o.counts.ordinaryTemplatePaths,globalOwnSideTemplateLanes:o.counts.fullOwnSideTemplateLanes,globalSourcePortAssociations:o.counts.sourceToPortAssociations,
   sharedOrdinaryTemplatePaths:t.ordinaryTemplateEvidence.paths.length,sharedFullOwnSideLanes:t.fullOwnSideLanes.filter(l=>l.fullOwnSideLaneValidated).length,fullInternalLanePaths:'not-measured'},
  sourceCoverage:o.sourceCoverage,guarantees:o.guarantees,resources:resources.map(metadata),referenceFile:'report.json',
  resourceLedgerScope:'Hashes every other payload. report.json own bytes/hash are checked by the complete bundle and external capture receipt; no circular self-hash.',
  limits:SHARED_BINDING_REPORT_LIMITS,claims:{developmentOnly:true,browserLayoutObserved:false,visualBytesAdopted:false,nativeMovementProved:false,sourceEffectsExecuted:false}};
 const reference={...body,reportId:'shared-binding-report:'+hash(text(body))};bounded(reference,SHARED_BINDING_REPORT_LIMITS.referenceBytes);
 resources.push(resource('report.json','application/json',text(reference)));resources.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const totalResourceBytes=resources.reduce((n,r)=>n+r.bytes,0);need(resources.length===12&&totalResourceBytes<=SHARED_BINDING_REPORT_LIMITS.totalResourceBytes,'shared_binding_report_budget','/resources','Complete first-report resource budget exceeded.');
 closure(resources);return {reportVersion:1,scope,kind:'bundle',reportId:reference.reportId,reference,totalResourceBytes,resources};
}
function referencePaths(reference){need(plain(reference)&&reference.reportVersion===1&&reference.scope===scope&&reference.kind==='reference'&&Array.isArray(reference.resources)&&reference.resources.length===11,
 'shared_binding_report_reference','/reference','Supply a complete first-report reference.');for(const r of reference.resources){need(plain(r),'shared_binding_report_reference','/reference/resources','Supply plain resource metadata.');safePath(r.path);}return titleData(reference.presentation?.title);}

/** Raw model values are separately captured/authenticated; never serialize input+models as a collection. */
export function createSharedBindingReport(input,catalogue,models,options={}){
 return operate('bundle',options,true,({context,title})=>build(captureModels(input,catalogue,models,context),title),
  {scope:'constructed-resource-bundle',resourceBytesChecked:true,localLinkClosureChecked:true,suppliedResourceBytesChecked:false});
}
/** Expected metadata is reconstructed; absent caller resource bytes are explicitly NOT checked. */
export function validateSharedBindingReportReference(input,catalogue,candidate,options={}){
 return operate('reference',options,false,({context})=>{const r=snapshot(candidate,SHARED_BINDING_REPORT_LIMITS.referenceBytes),title=referencePaths(r),expected=build(expectedModels(input,catalogue,context),title).reference;
  need(same(r,expected),'shared_binding_report_identity','/reference','Reference metadata must match the complete fixed reconstruction.');return expected;},
  {scope:'reference-metadata-only',resourceBytesChecked:false,localLinkClosureChecked:false,suppliedResourceBytesChecked:false});
}
/** Every supplied file is checked, including report.json's self-external ledger bytes. */
export function validateSharedBindingReportBundle(input,catalogue,candidate,options={}){
 return operate('bundle',options,false,({context})=>{
  const b=snapshot(candidate,SHARED_BINDING_REPORT_LIMITS.artifactBytes);need(plain(b)&&b.reportVersion===1&&b.scope===scope&&b.kind==='bundle'&&Array.isArray(b.resources)&&b.resources.length===12,
   'shared_binding_report_bundle','/bundle','Supply the complete first-report resource bundle.');
  const title=referencePaths(b.reference),expected=build(expectedModels(input,catalogue,context),title);
  const seen=new Set();for(const r of b.resources){need(plain(r),'shared_binding_report_resource','/resources','Supply plain resource records.');safePath(r.path);need(!seen.has(r.path),'shared_binding_report_resource','/resources','Duplicate resource path.');seen.add(r.path);
   const captured=resource(r.path,r.mediaType,r.utf8);need(same(captured,r),'shared_binding_report_resource','/resources','Actual UTF-8 bytes/hash/metadata must match.');const target=expected.resources.find(f=>f.path===r.path);
   need(target&&same(r,target),'shared_binding_report_resource_mismatch','/resources','Supplied resources must reproduce the fixed escaped report.');}
  closure(b.resources);need(same(b,expected),'shared_binding_report_identity','/bundle','Bundle and reference identities must match their complete reconstruction.');return expected;
 },{scope:'supplied-resource-bundle',resourceBytesChecked:true,localLinkClosureChecked:true,suppliedResourceBytesChecked:true});
}
