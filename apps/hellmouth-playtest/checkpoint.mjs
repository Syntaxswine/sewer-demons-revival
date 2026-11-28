// Complete deliberate checkpoints; the RAM host remains session authority.
// IndexedDB transaction abort preserves the previous record. No per-step disk
// durability is claimed and no other game's database/storage key is touched.
import {byteLength} from './platform.mjs';
import {CAMERA_PROFILE} from './camera-math.mjs';
const requireValue=(condition,code)=>{if(!condition)throw Error(code);};
// The app borrows these capabilities, not the supplied service's lifetime.
export function borrowCheckpointStore(store) {
  requireValue(store&&typeof store.read==='function'&&typeof store.write==='function','PHONE_STORE_BINDINGS');
  return Object.freeze({read:()=>store.read(),write:record=>store.write(record)});
}
export function checkpointRecord(nativeSave,look,savedAt=new Date().toISOString()) {
  requireValue(typeof nativeSave==='string'&&byteLength(nativeSave)<=8_000_000,'CHECKPOINT_BUDGET');
  requireValue(look&&Number.isFinite(look.yaw)&&Math.abs(look.yaw)<=Math.PI+1e-9&&Number.isFinite(look.pitch)&&Math.abs(look.pitch)<=CAMERA_PROFILE.pitchLimitRad,'CHECKPOINT_CAMERA');
  requireValue(typeof savedAt==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(savedAt),'CHECKPOINT_TIME');
  return Object.freeze({kind:'sdr-hellmouth-phone-checkpoint',schemaVersion:1,nativeSave,look:Object.freeze({yaw:look.yaw,pitch:look.pitch}),savedAt});
}
export function validateCheckpoint(value) {
  requireValue(value&&Object.keys(value).sort().join('|')==='kind|look|nativeSave|savedAt|schemaVersion'&&value.kind==='sdr-hellmouth-phone-checkpoint'&&value.schemaVersion===1&&Object.keys(value.look||{}).sort().join('|')==='pitch|yaw','CHECKPOINT_VERSION');
  return checkpointRecord(value.nativeSave,value.look,value.savedAt);
}
export function createIndexedCheckpointStore(factory) {
  let retired=false,tail=Promise.resolve();
  const ready=new Promise((resolve,reject)=>{
    if(!factory){reject(Error('CHECKPOINT_STORAGE_UNAVAILABLE'));return;}
    const request=factory.open('sewer-demons-revival-hellmouth-phone-v1',1);let rejected=false;
    const failure=()=>{rejected=true;reject(Error('CHECKPOINT_STORAGE_UNAVAILABLE'));};
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('checkpoints'))request.result.createObjectStore('checkpoints');};
    request.onerror=failure;request.onblocked=failure;
    request.onsuccess=()=>{const db=request.result;if(rejected){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
  });
  async function transaction(mode,apply) {
    const db=await ready;
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('checkpoints',mode);let result;
      tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(Error('CHECKPOINT_TRANSACTION_FAILED'));
      try{apply(tx.objectStore('checkpoints'),value=>{result=value;});}catch(error){tx.abort();reject(error);}
    });
  }
  return Object.freeze({
    async read() {
      if(retired)throw Error('CHECKPOINT_STORE_CLOSED');await tail.catch(()=>{});
      const record=await transaction('readonly',(store,result)=>{const request=store.get('current');request.onsuccess=()=>result(request.result);});
      return record===undefined?null:validateCheckpoint(record);
    },
    write(input) {
      if(retired)return Promise.reject(Error('CHECKPOINT_STORE_CLOSED'));
      const record=validateCheckpoint(input);
      const result=tail.catch(()=>{}).then(()=>transaction('readwrite',store=>store.put(record,'current')));tail=result;return result;
    },
    close() {if(retired)return;retired=true;void tail.catch(()=>{}).then(()=>ready).then(db=>db.close()).catch(()=>{});}
  });
}
