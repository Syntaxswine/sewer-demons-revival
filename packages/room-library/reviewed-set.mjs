// Additive six-form boundary. The legacy reviewed.mjs/native selection stays fixed.
import {readFileSync} from 'node:fs';
import selected from '../../source/room-library/a5-six-selection.json' with {type:'json'};
import {data,need,freeze,hashBytes,hashData} from './data.mjs';
import {sourceIndexId} from './source.mjs';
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
