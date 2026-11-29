// Fixed authoring/query intake. Visual bytes are references, not a renderer import.
import {readFileSync} from 'node:fs';
import selected from '../../source/room-library/a5-selection.json' with {type:'json'};
import {sourceIndexId,roomSourceIndex} from './source.mjs';
import {createRoomLibrary} from './library.mjs';
import {data,fields,array,need,freeze,hashBytes,hashData,ROOM_LIMITS} from './data.mjs';
const pin=data(selected),{selectionId,...selectionBody}=pin;
const expectedSelectionId='room-reviewed-selection:9be500c26cdfac726d0c028424ff76879c6ad0409fa121ad57fcb287ad5b729c';
need(pin.profile==='room-reviewed-selection-v1'&&pin.schemaVersion===1&&pin.artistCommit==='1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b'&&pin.sourceIndexId===sourceIndexId&&selectionId===expectedSelectionId&&selectionId==='room-reviewed-selection:'+hashData(selectionBody),'A5_SELECTION_IDENTITY','/selection');
export const reviewedRoomSelection=freeze(pin);
function originals(input){
  need(input&&[Object.prototype,null].includes(Object.getPrototypeOf(input))&&!Array.isArray(input),'A5_ORIGINAL_FILES','/files');
  const keys=Reflect.ownKeys(input),expected=new Set(pin.files.map(f=>f.source.path));
  need(keys.length===expected.size&&keys.every(k=>typeof k==='string'&&expected.has(k)),'A5_ORIGINAL_FILES','/files');
  return pin.files.map(record=>{
    const at='/files/'+record.source.path,descriptor=Object.getOwnPropertyDescriptor(input,record.source.path);
    need(descriptor.enumerable&&Object.hasOwn(descriptor,'value'),'PLAIN_DATA_REQUIRED',at);const value=descriptor.value;
    need(typeof value==='string'||value instanceof Uint8Array,'A5_ORIGINAL_BYTES',at);
    need((typeof value==='string'?Buffer.byteLength(value):value.byteLength)===record.bytes&&record.bytes<=ROOM_LIMITS.bytes,'A5_ORIGINAL_BYTES',at);
    const bytes=Buffer.from(value);need(hashBytes(bytes)===record.source.sha256,'A5_ORIGINAL_IDENTITY',at);
    let utf8;try{utf8=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{need(false,'A5_UTF8',at);}
    need(Buffer.from(utf8).equals(bytes),'A5_UTF8',at);return {...record,utf8};
  });
}
export function createReviewedRoomInput(files){
  const originalFiles=originals(files),role=(name,id)=>originalFiles.find(f=>f.role===name&&(id===undefined||f.archetypeId===id));
  const selection=data(role('selection').utf8),design=data(role('design').utf8);
  need(selection.profile==='reviewed-room-archetype-input-v1'&&selection.artistCommit===pin.artistCommit&&selection.artistTree===pin.artistTree&&selection.counts.protectedRelations===40,'A5_SELECTION_IDENTITY','/selection');
  const declared=design.evidence?.authoringCommit;
  need(declared===null||declared===selection.artistCommit,'AUTHORING_COMMIT_CONFLICT','/design/evidence/authoringCommit');
  if(declared===null)design.evidence.authoringCommit=selection.artistCommit;
  const library=createRoomLibrary(design,Object.fromEntries(originalFiles.filter(f=>f.role==='query').map(f=>[f.source.path,f.utf8])));
  need(library.design.relations.length===40&&library.design.archetypes.length===selection.counts.measuredForms,'A5_DESIGN_COVERAGE','/library');
  const visualReferences=selection.archetypes.map(a=>{
    const file=role('visual-manifest',a.archetypeId),manifest=data(file.utf8),art=roomSourceIndex.artReferences.find(r=>r.contentId===manifest.selectedArt?.contentId);
    need(manifest.profile==='artist-query-visual-handoff-v1'&&manifest.archetypeId===a.archetypeId&&manifest.queryGeometry.path===a.queryGeometry.path&&manifest.queryGeometry.sha256===a.queryGeometry.sha256,'A5_VISUAL_QUERY_REFERENCE','/visualReferences');
    need(art&&manifest.selectedArt.artSelectionCommit===selection.artSelectionCommit&&manifest.selectedArt.image.sha256===art.image.sha256&&manifest.selectedArt.record.sha256===art.record.sha256,'A5_VISUAL_ART_REFERENCE','/visualReferences');
    return {archetypeId:a.archetypeId,manifestRef:file.source,manifest,scope:'reference-only',visualFilesAdopted:false};
  });
  const body={schemaVersion:1,profile:'reviewed-room-input-v1',scope:'reviewed-query-input-only',selection:pin,originalFiles,normalizations:pin.normalizations,library,visualReferences,
    guarantees:{originalInputBytesPinned:true,visualManifestReferenced:true,visualFilesAdopted:false,nativeProviderProved:false,authoredGameplayProved:false}};
  const result={...body,inputId:'room-input:'+hashData(body)};data(result);return freeze(result);
}
export function getReviewedRoomInput(){return createReviewedRoomInput(Object.fromEntries(pin.files.map(f=>[f.source.path,readFileSync(new URL('../../'+f.snapshotPath,import.meta.url))])));}
export function validateReviewedRoomInput(input){
  const value=data(input);need(value?.schemaVersion===1&&value.profile==='reviewed-room-input-v1','A5_INPUT_PROFILE','/');
  array(value.originalFiles,pin.files.length,'/originalFiles');need(value.originalFiles.length===pin.files.length,'A5_ORIGINAL_FILES','/originalFiles');
  const files={};for(const [i,f]of value.originalFiles.entries()){
    const at='/originalFiles/'+i;fields(f,['role','source','snapshotPath','bytes','utf8'],at,['archetypeId']);fields(f.source,['commit','path','sha256'],at+'/source');
    const expected=pin.files.find(r=>r.source.path===f.source.path),{utf8,...metadata}=f;
    need(expected&&hashData(metadata)===hashData(expected)&&!Object.hasOwn(files,f.source.path),'A5_INPUT_IDENTITY',at);Object.defineProperty(files,f.source.path,{value:utf8,enumerable:true});
  }
  const expected=createReviewedRoomInput(files);need(hashData(value)===hashData(expected),'A5_INPUT_IDENTITY','/');return expected;
}
