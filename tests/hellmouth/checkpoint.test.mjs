import test from 'node:test';
import assert from 'node:assert/strict';
import {checkpointRecord,validateCheckpoint,createIndexedCheckpointStore,borrowCheckpointStore} from '../../apps/hellmouth-playtest/checkpoint.mjs';

test('borrowed checkpoint capabilities preserve receiver and leave the supplied service lifecycle alone',async()=>{
  const service={value:null,closed:false,read(){assert.equal(this,service);return Promise.resolve(this.value);},write(record){assert.equal(this,service);this.value=record;return Promise.resolve();},close(){this.closed=true;}};
  const borrowed=borrowCheckpointStore(service),record=checkpointRecord('{}',{yaw:0,pitch:0});
  assert.equal(Object.isFrozen(borrowed),true);assert.equal(borrowed.close,undefined);await borrowed.write(record);assert.equal(await borrowed.read(),record);
  assert.equal(service.closed,false);await service.write(record);assert.equal(await service.read(),record);
});

test('malformed supplied checkpoint services refuse before the app can borrow them',()=>{
  for(const service of [null,false,{},Promise.resolve(null),{read:()=>null},{write:()=>{}},{read:true,write:()=>{}}])assert.throws(()=>borrowCheckpointStore(service),/PHONE_STORE_BINDINGS/);
});
test('checkpoint envelope retains the complete native string and detached camera, with exact UTF8 bound',()=>{
  const look={yaw:1,pitch:.5},native='é'.repeat(4_000_000),record=checkpointRecord(native,look,'2026-11-27T00:00:00.000Z');look.yaw=2;
  assert.equal(record.nativeSave,native);assert.equal(record.look.yaw,1);assert.ok(Object.isFrozen(record.look));assert.deepEqual(validateCheckpoint(record),record);
  assert.throws(()=>checkpointRecord(native+'x',look),/CHECKPOINT_BUDGET/);assert.throws(()=>checkpointRecord('{}',{yaw:0,pitch:2}),/CHECKPOINT_CAMERA/);assert.throws(()=>validateCheckpoint({...record,unexpected:true}),/CHECKPOINT_VERSION/);
});
test('missing checkpoint storage refuses independently and closes without inventing a saved record',async()=>{
  const store=createIndexedCheckpointStore(undefined);await assert.rejects(store.read(),/CHECKPOINT_STORAGE_UNAVAILABLE/);await assert.rejects(store.write(checkpointRecord('{}',{yaw:0,pitch:0})),/CHECKPOINT_STORAGE_UNAVAILABLE/);store.close();await assert.rejects(store.read(),/CHECKPOINT_STORE_CLOSED/);
});
