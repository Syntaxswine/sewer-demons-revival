// Additive six-form boundary. The legacy reviewed.mjs/native selection stays fixed.
import {readFileSync} from 'node:fs';
import selected from '../../source/room-library/a5-six-selection.json' with {type:'json'};
import {data,need,freeze,hashBytes,hashData,fields,array,ROOM_LIMITS} from './data.mjs';
import {sourceIndexId,roomSourceIndex} from './source.mjs';
import {createRoomLibrary} from './library.mjs';
import {validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
const pin=data(selected),{selectionId,...body}=pin;
need(selectionId==='room-reviewed-set-selection:a3d74c043bcaeedb6ac5dee1b3690657678198513168a761c8309c77de514869'&&selectionId==='room-reviewed-set-selection:'+hashData(body)&&pin.sourceIndexId===sourceIndexId,'ROOM_SET_SELECTION_IDENTITY','/selection');
export const reviewedRoomSetSelection=freeze(pin);
function readSnapshot(path,sha256){const bytes=readFileSync(new URL('../../'+path,import.meta.url));need(hashBytes(bytes)===sha256,'ROOM_SET_ORIGINAL_IDENTITY','/files/'+path);return bytes.toString('utf8');}
/** One actual fixed form for authoring consumers; not complete-set acceptance. */
export function getReviewedRoomSetExample(){
  const example=data(readSnapshot(pin.example.snapshotPath,pin.example.sha256));
  const record=pin.files.find(f=>f.role==='query'&&f.archetypeId===pin.example.archetypeId);
  const utf8=readSnapshot(record.snapshotPath,record.source.sha256),geometry=validateRoomGeometry(utf8);
  need(hashData(example.archetype.geometryRef)===hashData({path:record.source.path,sha256:record.source.sha256}),'ROOM_SET_EXAMPLE_IDENTITY','/archetype/geometryRef');
  validateArchetypeGeometry(example.archetype,geometry);
  const result={...example,selectionId:pin.selectionId,geometryFile:{path:record.source.path,sha256:record.source.sha256,utf8,geometry}};
  return freeze({...result,exampleId:'room-set-example:'+hashData(result)});
}

function originals(files){
  need(files&&[Object.prototype,null].includes(Object.getPrototypeOf(files))&&!Array.isArray(files),'ROOM_SET_ORIGINAL_FILES','/files');
  const keys=Reflect.ownKeys(files),expected=new Set(pin.files.map(f=>f.source.path));
  need(keys.length===expected.size&&keys.every(k=>typeof k==='string'&&expected.has(k)),'ROOM_SET_ORIGINAL_FILES','/files');
  let total=0;
  return pin.files.map(record=>{
    const at='/files/'+record.source.path,property=Object.getOwnPropertyDescriptor(files,record.source.path);
    need(property.enumerable&&Object.hasOwn(property,'value'),'PLAIN_DATA_REQUIRED',at);
    const value=property.value;need(typeof value==='string'||value instanceof Uint8Array,'ROOM_SET_ORIGINAL_BYTES',at);
    const size=typeof value==='string'?Buffer.byteLength(value):value.byteLength;total+=size;
    need(total<=ROOM_LIMITS.bytes,'DATA_BUDGET','/files');need(size===record.bytes,'ROOM_SET_ORIGINAL_BYTES',at);
    const bytes=Buffer.from(value);need(hashBytes(bytes)===record.source.sha256,'ROOM_SET_ORIGINAL_IDENTITY',at);
    let utf8;try{utf8=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{need(false,'ROOM_SET_UTF8',at);}
    need(Buffer.from(utf8).equals(bytes),'ROOM_SET_UTF8',at);return {...record,utf8};
  });
}
/** All six immutable source inputs. No SDK, visual closure or campaign assembly. */
export function createReviewedRoomSetInput(files){
  const originalFiles=originals(files),role=(name,id)=>originalFiles.find(f=>f.role===name&&(id===undefined||f.archetypeId===id));
  const selector=data(role('selection').utf8),design=data(role('design').utf8);
  need(selector.artistCommit===pin.artistCommit&&selector.artistTree===pin.artistTree&&selector.catalogueDigest===pin.catalogueDigest&&hashData(selector.counts)===hashData(pin.expected.counts),'ROOM_SET_SELECTION_IDENTITY','/selector');
  const declared=design.evidence?.authoringCommit;
  need(declared===null||declared===pin.artistCommit,'AUTHORING_COMMIT_CONFLICT','/design/evidence/authoringCommit');
  if(declared===null)design.evidence.authoringCommit=pin.artistCommit;
  need(hashData(design)===pin.expected.designDigest,'ROOM_SET_DESIGN_IDENTITY','/design');
  const library=createRoomLibrary(design,Object.fromEntries(originalFiles.filter(f=>f.role==='query').map(f=>[f.source.path,f.utf8])));
  need(library.libraryId===pin.expected.libraryId&&library.design.relations.length===42&&library.design.archetypes.length===6,'ROOM_SET_LIBRARY_IDENTITY','/library');
  const visualReferences=selector.archetypes.map(a=>{
    const file=role('visual-manifest',a.archetypeId),manifest=data(file.utf8),form=library.design.archetypes.find(f=>f.archetypeId===a.archetypeId);
    const art=roomSourceIndex.artReferences.find(r=>r.contentId===manifest.selectedArt?.contentId);
    need(manifest.schemaVersion===1&&manifest.profile==='artist-query-visual-handoff-v1'&&manifest.archetypeId===form.archetypeId&&manifest.revision===form.revision&&manifest.queryGeometry.path===form.geometryRef.path&&manifest.queryGeometry.sha256===form.geometryRef.sha256,'ROOM_SET_VISUAL_QUERY_REFERENCE','/visualReferences');
    need(art&&form.referenceContentIds.includes(art.contentId)&&(manifest.selectedArt.artSelectionCommit===undefined||manifest.selectedArt.artSelectionCommit===library.design.artSelectionCommit)&&selector.artSelectionCommit===library.design.artSelectionCommit&&hashData(manifest.selectedArt.image)===hashData(art.image)&&hashData(manifest.selectedArt.record)===hashData(art.record),'ROOM_SET_VISUAL_ART_REFERENCE','/visualReferences');
    return {archetypeId:form.archetypeId,manifestRef:file.source,manifest,scope:'reference-only',visualFilesAdopted:false};
  });
  const body={schemaVersion:1,profile:'reviewed-room-set-input-v1',scope:'six-individual-query-inputs-only',selection:pin,originalFiles,normalizations:pin.normalizations,library,visualReferences,
    guarantees:{originalInputBytesPinned:true,sourceLedgerPreserved:true,visualManifestReferenced:true,visualFilesAdopted:false,campaignPlacementProved:false,sourceEntryBound:false,nativeProviderProved:false,authoredGameplayProved:false}};
  const result={...body,inputId:'room-set-input:'+hashData(body)};data(result);return freeze(result);
}
export function getReviewedRoomSetInput(){return createReviewedRoomSetInput(Object.fromEntries(pin.files.map(f=>[f.source.path,readFileSync(new URL('../../'+f.snapshotPath,import.meta.url))])));}
export function validateReviewedRoomSetInput(input){
  const value=data(input);need(value?.schemaVersion===1&&value.profile==='reviewed-room-set-input-v1','ROOM_SET_INPUT_PROFILE','/');
  array(value.originalFiles,pin.files.length,'/originalFiles');need(value.originalFiles.length===pin.files.length,'ROOM_SET_ORIGINAL_FILES','/originalFiles');
  const files={};for(const [i,f]of value.originalFiles.entries()){
    const at='/originalFiles/'+i;fields(f,['role','source','snapshotPath','bytes','utf8'],at,['archetypeId']);fields(f.source,['commit','path','sha256'],at+'/source');
    const expected=pin.files.find(r=>r.source.path===f.source.path),{utf8,...metadata}=f;
    need(expected&&hashData(metadata)===hashData(expected)&&!Object.hasOwn(files,f.source.path),'ROOM_SET_INPUT_IDENTITY',at);
    Object.defineProperty(files,f.source.path,{value:utf8,enumerable:true});
  }
  const expected=createReviewedRoomSetInput(files);need(hashData(value)===hashData(expected),'ROOM_SET_INPUT_IDENTITY','/');return expected;
}
