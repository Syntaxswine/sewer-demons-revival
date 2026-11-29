// Opt-in fixed-v10 pure boundary. Existing set/default/native entries stay fixed.
import {readFileSync} from 'node:fs';
import {isUint8Array} from 'node:util/types';
import selected from '../../source/room-library/catalogue-selection.json' with {type:'json'};
import {data,need,freeze,hashBytes,hashData,canonical,fields,array,ROOM_LIMITS,ROOM_BODY_PROFILE,RoomLibraryError} from './data.mjs';
import {sourceIndexId,roomSourceIndex} from './source.mjs';
import {validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
import {createRoomLibrary} from './library.mjs';
import {catalogueLocalBody} from './catalogue-local.mjs';
const pin=data(selected),{selectionId,...body}=pin;
need(selectionId==='measured-catalogue-selection:4a098dddb7c8f3d4fe686388c338c4af1ac6016bdca515acde78472bfff67d8f'&&selectionId==='measured-catalogue-selection:'+hashData(body)&&pin.sourceIndexId===sourceIndexId,'CATALOGUE_SELECTION_IDENTITY','/selection');
export const measuredRoomCatalogueSelection=freeze(pin);
function snapshot(path,sha256){const bytes=readFileSync(new URL('../../'+path,import.meta.url));need(hashBytes(bytes)===sha256,'CATALOGUE_ORIGINAL_IDENTITY','/files/'+path);return bytes.toString('utf8');}
/** One actual Gallery form. No complete-catalogue evidence is implied. */
export function getMeasuredRoomCatalogueExample(){
  const value=data(snapshot(pin.example.snapshotPath,pin.example.sha256));
  const record=pin.files.find(f=>f.role==='query'&&f.archetypeId===pin.example.archetypeId),utf8=snapshot(record.snapshotPath,record.source.sha256),geometry=validateRoomGeometry(utf8);
  need(hashData(value.archetype.geometryRef)===hashData({path:record.source.path,sha256:record.source.sha256}),'CATALOGUE_EXAMPLE_IDENTITY','/geometryRef');
  validateArchetypeGeometry(value.archetype,geometry);
  const result={...value,selectionId:pin.selectionId,geometryFile:{...record.source,utf8,geometry}};
  return freeze({...result,exampleId:'measured-catalogue-example:'+hashData(result)});
}

export const MEASURED_ROOM_CATALOGUE_POLICY=freeze({profile:'measured-catalogue-query-v1',queryPolicy:'strict-square-aabb-local-v1',body:ROOM_BODY_PROFILE,limits:ROOM_LIMITS,visualScope:'manifest-reference-only',sourcePermission:'not-evaluated'});
const fixedContext=freeze({selectionId:pin.selectionId,libraryId:pin.expected.libraryId,sourceIndexId,designDigest:pin.expected.designDigest,originalFilesDigest:hashData(pin.files),policyDigest:hashData(MEASURED_ROOM_CATALOGUE_POLICY)});
export const measuredRoomCatalogueContext=freeze({...fixedContext,contextId:'measured-catalogue-context:'+hashData(fixedContext)});
function context(value=measuredRoomCatalogueContext){const v=data(value);need(hashData(v)===hashData(measuredRoomCatalogueContext),'CATALOGUE_CONTEXT','/context');return v;}
const typedArrayPrototype=Object.getPrototypeOf(Uint8Array.prototype);
const nativeByteLength=Object.getOwnPropertyDescriptor(typedArrayPrototype,'byteLength').get,nativeSet=typedArrayPrototype.set;
// Byte-view metadata and iteration/species hooks belong to the caller. Native
// slots measure the actual span before allocation; native set copies into our
// bounded buffer without reading caller length/buffer/offset/constructor hooks.
function originalBytes(value,size,at){
 if(typeof value==='string')return Buffer.from(value);
 const bytes=Buffer.alloc(size);try{nativeSet.call(bytes,value);}catch{need(false,'CATALOGUE_ORIGINAL_BYTES',at);}return bytes;
}
function originals(files){
 need(files&&[Object.prototype,null].includes(Object.getPrototypeOf(files))&&!Array.isArray(files),'CATALOGUE_ORIGINAL_FILES','/files');
 const keys=Reflect.ownKeys(files),expected=new Set(pin.files.map(f=>f.source.path));need(keys.length===expected.size&&keys.every(k=>typeof k==='string'&&expected.has(k)),'CATALOGUE_ORIGINAL_FILES','/files');let total=0;
 return pin.files.map(record=>{const at='/files/'+record.source.path,p=Object.getOwnPropertyDescriptor(files,record.source.path);need(p.enumerable&&Object.hasOwn(p,'value'),'PLAIN_DATA_REQUIRED',at);const v=p.value;need(typeof v==='string'||isUint8Array(v),'CATALOGUE_ORIGINAL_BYTES',at);const size=typeof v==='string'?Buffer.byteLength(v):nativeByteLength.call(v);total+=size;need(total<=ROOM_LIMITS.bytes,'DATA_BUDGET','/files');need(size===record.bytes,'CATALOGUE_ORIGINAL_BYTES',at);const b=originalBytes(v,size,at);need(hashBytes(b)===record.source.sha256,'CATALOGUE_ORIGINAL_IDENTITY',at);let utf8;try{utf8=new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{need(false,'CATALOGUE_UTF8',at);}need(Buffer.from(utf8).equals(b),'CATALOGUE_UTF8',at);return{...record,utf8};});
}
function seal(prefix,body){const value={...body,artifactId:prefix+hashData(body)};data(value);return freeze(value);}
export function createMeasuredRoomCatalogueInput(files){
 const originalFiles=originals(files),role=(name,id)=>originalFiles.find(f=>f.role===name&&(id===undefined||f.archetypeId===id)),selector=data(role('selection').utf8),design=data(role('design').utf8);
 need(selector.artistCommit===pin.artistCommit&&selector.artistTree===pin.artistTree&&selector.catalogueDigest===pin.catalogueDigest&&hashData(selector.counts)===hashData(pin.expected.counts),'CATALOGUE_SELECTION_IDENTITY','/selector');
 need(design.evidence?.authoringCommit===null,'CATALOGUE_NORMALIZATION','/design/evidence/authoringCommit');design.evidence.authoringCommit=pin.artistCommit;need(hashData(design)===pin.expected.designDigest,'CATALOGUE_DESIGN_IDENTITY','/design');
 const library=createRoomLibrary(design,Object.fromEntries(originalFiles.filter(f=>f.role==='query').map(f=>[f.source.path,f.utf8])));
 need(library.libraryId===pin.expected.libraryId&&Buffer.byteLength(canonical(library))===pin.expected.libraryBytes&&library.design.archetypes.length===14,'CATALOGUE_LIBRARY_IDENTITY','/library');
 const visualReferences=selector.archetypes.map(a=>{const f=role('visual-manifest',a.archetypeId),m=data(f.utf8),form=library.design.archetypes.find(x=>x.archetypeId===a.archetypeId),art=roomSourceIndex.artReferences.find(r=>r.contentId===m.selectedArt?.contentId);
  need(m.profile==='artist-query-visual-handoff-v1'&&(m.schemaVersion===undefined||m.schemaVersion===1)&&m.archetypeId===form.archetypeId&&m.revision===form.revision&&m.queryGeometry.path===form.geometryRef.path&&m.queryGeometry.sha256===form.geometryRef.sha256,'CATALOGUE_MANIFEST_QUERY','/visualReferences');
  need(art&&form.referenceContentIds.includes(art.contentId)&&hashData(m.selectedArt.image)===hashData(art.image)&&hashData(m.selectedArt.record)===hashData(art.record)&&(m.selectedArt.artSelectionCommit===undefined||m.selectedArt.artSelectionCommit===library.design.artSelectionCommit)&&selector.artSelectionCommit===library.design.artSelectionCommit,'CATALOGUE_MANIFEST_ART','/visualReferences');
  return{archetypeId:form.archetypeId,manifestRef:f.source,manifest:m,scope:'reference-only',visualFilesAdopted:false};});
 return seal('measured-catalogue-input:',{schemaVersion:1,profile:'measured-catalogue-input-v1',context:measuredRoomCatalogueContext,policy:MEASURED_ROOM_CATALOGUE_POLICY,selection:pin,normalizations:pin.normalizations,originalFiles,library,visualReferences,guarantees:{originalBytesRetained:true,sourceLedgerPreserved:true,visualFilesAdopted:false,sourcePermissionEvaluated:false,sourceEffectsExecuted:false,campaignPlacementProved:false,nativeProviderProved:false,renderedGeometryProved:false}});
}
let trustedInput;
export function getMeasuredRoomCatalogueInput(){return trustedInput||=createMeasuredRoomCatalogueInput(Object.fromEntries(pin.files.map(f=>[f.source.path,readFileSync(new URL('../../'+f.snapshotPath,import.meta.url))])));}
export function validateMeasuredRoomCatalogueInput(input,expectedContext){
 context(expectedContext);const v=data(input);need(v?.schemaVersion===1&&v.profile==='measured-catalogue-input-v1','CATALOGUE_INPUT_PROFILE','/');need(v.context&&hashData(v.context)===hashData(measuredRoomCatalogueContext),'CATALOGUE_CONTEXT','/context');array(v.originalFiles,pin.files.length,'/originalFiles');need(v.originalFiles.length===pin.files.length,'CATALOGUE_ORIGINAL_FILES','/originalFiles');
 const files={};for(const f of v.originalFiles){fields(f,['role','source','snapshotPath','bytes','utf8'],'/originalFiles',['archetypeId']);const expected=pin.files.find(x=>x.source.path===f.source?.path),{utf8,...metadata}=f;need(expected&&hashData(metadata)===hashData(expected)&&!Object.hasOwn(files,f.source.path),'CATALOGUE_INPUT_IDENTITY','/originalFiles');Object.defineProperty(files,f.source.path,{value:utf8,enumerable:true});}
 const expected=createMeasuredRoomCatalogueInput(files);need(hashData(v)===hashData(expected),'CATALOGUE_INPUT_IDENTITY','/');return expected;
}
function options(value={}){const o=data(value);fields(o,[],'/options',['pathCheckLimit']);const n=o.pathCheckLimit===undefined?ROOM_LIMITS.pathChecks:o.pathCheckLimit;need(Number.isSafeInteger(n)&&n>=1&&n<=ROOM_LIMITS.pathChecks,'PATH_WORK_BUDGET','/pathCheckLimit');return{pathCheckLimit:n};}
const locals=new Map();
function local(input,id,opts){return seal('measured-catalogue-local:',{schemaVersion:1,profile:'measured-catalogue-local-v1',context:measuredRoomCatalogueContext,inputId:input.artifactId,policy:MEASURED_ROOM_CATALOGUE_POLICY,...catalogueLocalBody(input,id,opts.pathCheckLimit)});}
export function createMeasuredRoomCatalogueLocal(archetypeId,opts={}){need(typeof archetypeId==='string','CATALOGUE_FORM','/archetypeId');const o=options(opts);if(o.pathCheckLimit===ROOM_LIMITS.pathChecks){if(!locals.has(archetypeId))locals.set(archetypeId,local(getMeasuredRoomCatalogueInput(),archetypeId,o));return locals.get(archetypeId);}return local(getMeasuredRoomCatalogueInput(),archetypeId,o);}
export function createMeasuredRoomCatalogueDescriptor(){
 const input=getMeasuredRoomCatalogueInput(),library=input.library;
 const forms=library.design.archetypes.map(a=>{const f=createMeasuredRoomCatalogueLocal(a.archetypeId),text=canonical(f);return{archetypeId:a.archetypeId,artifactId:f.artifactId,bytes:Buffer.byteLength(text),sha256:hashBytes(text),geometryRef:a.geometryRef,sourceContextDigest:f.sourceContextDigest,localFloors:f.queryFile.geometry.floors,ordinaryPaths:f.local.ordinaryPaths.filter(p=>p.status==='checked').length,fullLanePaths:f.local.fullLanePaths.filter(p=>p.status==='checked').length,declaredLane:f.local.laneProfile,ownSidePorts:f.local.ports.filter(p=>p.ownSideLaneReady).length,pathChecks:f.work.pathChecks};});
 const saved=canonical(input);return seal('measured-catalogue-descriptor:',{schemaVersion:1,profile:'measured-catalogue-descriptor-v1',context:measuredRoomCatalogueContext,policy:MEASURED_ROOM_CATALOGUE_POLICY,input:{artifactId:input.artifactId,bytes:Buffer.byteLength(saved),sha256:hashBytes(saved)},forms,
  sourceCoverage:{artReferences:library.sourceLedger.artReferences.length,passageDispositions:library.sourceLedger.passageDispositions.length,sourceExits:library.sourceLedger.sourceExits.length,sourceEffects:library.sourceLedger.sourceEffects.length,rootResolutionRecords:library.aliases.length,directAliases:library.aliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,physicalRoots:new Set(library.aliases.map(a=>a.physicalLocationId)).size,protectedRelations:library.design.relations.length,levelIds:library.design.materialProfiles.map(p=>p.levelId)},
  campaignInstances:[],sourceRouteBindings:[],guarantees:{completeCatalogueValidated:true,localCatalogueEvidenceComplete:true,independentShellsOnly:true,sourceLedgerPreserved:true,sourcePermissionEvaluated:false,sourceEffectsExecuted:false,campaignPlacementProved:false,nativeProviderProved:false,renderedGeometryProved:false}});
}
/** One common bounded decoder for input, local form and complete descriptor. */
export function validateMeasuredRoomCatalogueArtifact(value,expectedContext){
 context(expectedContext);const v=data(value);need(v?.schemaVersion===1,'CATALOGUE_ARTIFACT_PROFILE','/');need(v.context&&hashData(v.context)===hashData(measuredRoomCatalogueContext),'CATALOGUE_CONTEXT','/context');
 if(v.profile==='measured-catalogue-input-v1')return validateMeasuredRoomCatalogueInput(v,expectedContext);
 let expected;if(v.profile==='measured-catalogue-local-v1')expected=createMeasuredRoomCatalogueLocal(v.archetypeId,{pathCheckLimit:v.work?.pathCheckLimit});else if(v.profile==='measured-catalogue-descriptor-v1')expected=createMeasuredRoomCatalogueDescriptor();else need(false,'CATALOGUE_ARTIFACT_PROFILE','/');
 need(hashData(v)===hashData(expected),'CATALOGUE_ARTIFACT_IDENTITY','/');return expected;
}
export function encodeMeasuredRoomCatalogueArtifact(value,expectedContext){return canonical(validateMeasuredRoomCatalogueArtifact(value,expectedContext));}
export function decodeMeasuredRoomCatalogueArtifact(text,expectedContext){need(typeof text==='string','CATALOGUE_TEXT_REQUIRED','/');return validateMeasuredRoomCatalogueArtifact(data(text),expectedContext);}
/** Memory-only atomic replacement. No callbacks or asynchronous persistence. */
export function createMeasuredRoomCatalogueStore(supplied={}){
 need(supplied&&[Object.prototype,null].includes(Object.getPrototypeOf(supplied))&&Reflect.ownKeys(supplied).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(supplied,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(supplied,k),'value')),'PLAIN_DATA_REQUIRED','/store');fields(supplied,[],'/store',['saved','context']);const checked=context(supplied.context);let accepted=supplied.saved===undefined||supplied.saved===null?null:decodeMeasuredRoomCatalogueArtifact(supplied.saved,checked);
 function commit(make){try{const candidate=make();accepted=candidate;return freeze({ok:true,artifact:accepted});}catch(e){const error=e instanceof RoomLibraryError?e:new RoomLibraryError('CATALOGUE_REFUSED','/');return freeze({ok:false,code:error.code,diagnostics:error.diagnostics});}}
 return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,load:text=>commit(()=>decodeMeasuredRoomCatalogueArtifact(text,checked)),accept:value=>commit(()=>validateMeasuredRoomCatalogueArtifact(value,checked))});
}
