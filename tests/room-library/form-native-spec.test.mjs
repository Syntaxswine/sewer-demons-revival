import test from 'node:test';
import assert from 'node:assert/strict';
import {roomFormNativeSpec,ROOM_FORM_NATIVE_PILOT} from '../../packages/room-library/form-native-spec.mjs';
import {roomNativeSpec} from '../../packages/room-library/native-spec.mjs';
import {getReviewedRoomSetInput} from 'sewer-demons-revival/room-library';
const spec=roomFormNativeSpec({archetypeId:ROOM_FORM_NATIVE_PILOT});
test('Sump native spec binds exact set/form/query/source context and scopes shared return-port names',()=>{
  assert.equal(spec.source.inputId,'room-set-input:53209678e0e814f7c6b4344fad56e231a7c7fee47cd93e9b05e881e011013b15');assert.equal(spec.source.artistCommit,'039e34279b46198ccece42509cb9c270e1414afe');
  assert.equal(spec.source.geometryRef.sha256,'ec81b4e76cc8e4f727694397b1d67b3777cfe13531bf2f3d04cbd6992dbd2327');assert.deepEqual(spec.source.contentIds,['TheSumpVault']);assert.deepEqual(spec.source.sourceExitIds,['TheSumpVault:exit:0']);assert.deepEqual(spec.ports[0].sourceExitIds,['TheSumpVault:exit:0']);
  assert.equal(spec.world.surfaces.length,175);assert.equal(spec.guarantees.artistArrangementAdopted,false);assert.equal(spec.guarantees.sourceEntryBound,false);assert.equal(roomNativeSpec().world.surfaces.length,183);
});
test('Sump floor+.6 explicitly maps to native2.6/index0 independently of source L4',()=>{
  const f=spec.floorMapping[0];assert.equal(f.localSurfaceH,.6);assert.equal(f.elevationM,2.6);assert.equal(f.index,0);assert.equal(spec.world.floors[0].elevationM,2.6);assert.ok(spec.queryGeometry.supports.every(s=>s.floorId===f.nativeFloorId&&s.surfaceH===2.6));assert.equal(spec.ports[0].clearHeightM,2);assert.equal(spec.ports[0].clearWidthM,1);assert.equal(spec.body.heightM,1.75);
});
test('four proper turns keep source identity, change native contexts and retain complete bounded reverse IDs',()=>{
  const ids=[];for(const q of [0,1,2,3]){const d=roomFormNativeSpec({archetypeId:ROOM_FORM_NATIVE_PILOT,quarterTurn:q,translation:{x:16,y:16,h:5}});ids.push(d.contextId);assert.equal(d.floorMapping[0].elevationM,5.6);assert.equal(d.floorMapping[0].localSurfaceH,.6);assert.ok(d.reverseIds.every(r=>r.nativeId.length<=96&&r.archetypeId===ROOM_FORM_NATIVE_PILOT&&r.querySHA256===d.source.geometryRef.sha256));assert.equal(new Set(d.reverseIds.map(r=>r.nativeId)).size,d.reverseIds.length);for(const s of d.world.surfaces)assert.ok(d.reverseIds.find(r=>r.nativeId===s.id).sourceIds.length);assert.ok(Object.isFrozen(d.sourceForm.anchors));}assert.equal(new Set(ids).size,4);
});
test('unreviewed forms/transforms/inputs/options refuse without accessor execution',()=>{
  for(const o of [{},{archetypeId:'dry-masonry-vaulted-bay'},{archetypeId:ROOM_FORM_NATIVE_PILOT,quarterTurn:4},{archetypeId:ROOM_FORM_NATIVE_PILOT,translation:{x:0,y:0,h:2}},{archetypeId:ROOM_FORM_NATIVE_PILOT,repair:true},{archetypeId:ROOM_FORM_NATIVE_PILOT,input:{}}])assert.throws(()=>roomFormNativeSpec(o));let reads=0;assert.throws(()=>roomFormNativeSpec({archetypeId:ROOM_FORM_NATIVE_PILOT,get quarterTurn(){reads++;return 0;}}));assert.equal(reads,0);
});
test('explicit complete reviewed six-form input matches the pinned lazy default without changing it',()=>{
  const input=getReviewedRoomSetInput(),actual=roomFormNativeSpec({archetypeId:ROOM_FORM_NATIVE_PILOT,input});assert.equal(actual.contextId,spec.contextId);assert.deepEqual(actual.source,spec.source);
});
