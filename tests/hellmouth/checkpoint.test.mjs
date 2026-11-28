import test from 'node:test';
import assert from 'node:assert/strict';
import {checkpointRecord,validateCheckpoint,createIndexedCheckpointStore} from '../../apps/hellmouth-playtest/checkpoint.mjs';
test('checkpoint envelope retains the complete native string and detached camera, with exact UTF8 bound',()=>{
  const look={yaw:1,pitch:.5},native='é'.repeat(4_000_000),record=checkpointRecord(native,look,'2026-11-27T00:00:00.000Z');look.yaw=2;
  assert.equal(record.nativeSave,native);assert.equal(record.look.yaw,1);assert.ok(Object.isFrozen(record.look));assert.deepEqual(validateCheckpoint(record),record);
  assert.throws(()=>checkpointRecord(native+'x',look),/CHECKPOINT_BUDGET/);assert.throws(()=>checkpointRecord('{}',{yaw:0,pitch:2}),/CHECKPOINT_CAMERA/);assert.throws(()=>validateCheckpoint({...record,unexpected:true}),/CHECKPOINT_VERSION/);
});
test('missing checkpoint storage refuses independently and closes without inventing a saved record',async()=>{
  const store=createIndexedCheckpointStore(undefined);await assert.rejects(store.read(),/CHECKPOINT_STORAGE_UNAVAILABLE/);await assert.rejects(store.write(checkpointRecord('{}',{yaw:0,pitch:0})),/CHECKPOINT_STORAGE_UNAVAILABLE/);store.close();await assert.rejects(store.read(),/CHECKPOINT_STORE_CLOSED/);
});
