// Opt-in fixed-v10 pure boundary. Existing set/default/native entries stay fixed.
import {readFileSync} from 'node:fs';
import selected from '../../source/room-library/catalogue-selection.json' with {type:'json'};
import {data,need,freeze,hashBytes,hashData} from './data.mjs';
import {sourceIndexId} from './source.mjs';
import {validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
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
