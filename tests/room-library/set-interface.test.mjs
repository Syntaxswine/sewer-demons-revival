import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOM_SET_NATIVE_FORM_IDS,ROOM_SET_NATIVE_EXAMPLE,ROOM_SET_NATIVE_AVAILABILITY,getRoomNativeSetIdentity} from 'sewer-demons-revival/room-library/set';
import {getReviewedRoomSetInput,digestRoomData,canonicalRoomData} from 'sewer-demons-revival/room-library';
import {roomSetNativeSpec} from '../../packages/room-library/set-native-spec.mjs';
import {roomFormNativeSpec} from '../../packages/room-library/form-native-spec.mjs';
const identity=getRoomNativeSetIdentity(),spec=roomSetNativeSpec({archetypeId:ROOM_SET_NATIVE_EXAMPLE});
test('pure native-set identity pins exactly six v3 forms/query/manifests and distinct lane heights without claiming SDK set evidence',()=>{
  assert.equal(identity.scope,'fixed-v3-input-identity-only');assert.equal(identity.forms.length,6);assert.deepEqual(identity.forms.map(f=>f.archetypeId),ROOM_SET_NATIVE_FORM_IDS);
  assert.equal(identity.artistCommit,'039e34279b46198ccece42509cb9c270e1414afe');assert.equal(identity.inputId,'room-set-input:53209678e0e814f7c6b4344fad56e231a7c7fee47cd93e9b05e881e011013b15');
  const {setId,...body}=identity;assert.equal(setId,'room-native-set:'+digestRoomData(body));assert.ok(Object.isFrozen(identity.forms[0].ports[0].normal));
  assert.equal(identity.forms.find(f=>f.archetypeId==='dry-service-cell.sump-vaulted').localFloors[0].surfaceH,.6);
  for(const f of identity.forms)for(const p of f.ports)assert.equal(p.clearHeightM,f.archetypeId.startsWith('dry-service-cell')?2:2.4);
});
test('availability is separate from stable input identity and only the Counterweight example is enabled at this gate',()=>{
  assert.deepEqual(ROOM_SET_NATIVE_AVAILABILITY.filter(f=>f.enabled).map(f=>f.archetypeId),[ROOM_SET_NATIVE_EXAMPLE]);
  for(const id of ROOM_SET_NATIVE_FORM_IDS.filter(id=>id!==ROOM_SET_NATIVE_EXAMPLE))assert.throws(()=>roomSetNativeSpec({archetypeId:id}),e=>e.code==='ROOM_SET_NATIVE_EVIDENCE_PENDING');
  assert.throws(()=>roomSetNativeSpec({archetypeId:'unselected-v4-form'}),e=>e.code==='ROOM_SET_NATIVE_FORM_ID');
});
test('actual Counterweight spec keeps conditional incoming/unconditional return and unexecuted effects/reservations',()=>{
  assert.equal(spec.world.surfaces.length,150);assert.equal(spec.floorMapping[0].localSurfaceH,0);assert.equal(spec.floorMapping[0].elevationM,2);assert.equal(spec.floorMapping[0].index,0);
  assert.deepEqual(spec.ports[0].sourceExitIds,['TheCounterweight:exit:0']);assert.equal(spec.ports[0].clearHeightM,2.4);
  assert.deepEqual(spec.sourceContext.sourceExits.find(e=>e.exitId==='TheChokedArch:exit:1').conditions,['not ($archCleared)']);assert.deepEqual(spec.sourceContext.sourceExits.find(e=>e.exitId==='TheCounterweight:exit:0').conditions,[]);
  assert.ok(spec.sourceContext.sourceEffects.some(e=>e.source.includes('archCleared')));assert.ok(spec.sourceForm.reservedZones.every(z=>z.contents.length===0));assert.equal(spec.guarantees.storyExecuted,false);assert.equal(spec.guarantees.sourceEntryBound,false);
});
test('new identity/source context/reverse IDs restore deterministic proper transforms while old Sump keeps its five refusals',()=>{
  const ids=[];for(const q of [0,1,2,3]){const s=roomSetNativeSpec({archetypeId:ROOM_SET_NATIVE_EXAMPLE,quarterTurn:q,translation:{x:16,y:16,h:2}});ids.push(s.contextId);assert.equal(s.source.setId,identity.setId);assert.equal(s.source.contextDigest,digestRoomData(s.sourceContext));assert.ok(s.reverseIds.every(r=>r.nativeId.length<=96&&r.archetypeId===ROOM_SET_NATIVE_EXAMPLE));}
  assert.equal(new Set(ids).size,4);for(const id of ROOM_SET_NATIVE_FORM_IDS.filter(id=>id!=='dry-service-cell.sump-vaulted'))assert.throws(()=>roomFormNativeSpec({archetypeId:id}),e=>e.code==='ROOM_FORM_PILOT_SCOPE');
  assert.equal(roomFormNativeSpec({archetypeId:'dry-service-cell.sump-vaulted'}).floorMapping[0].localSurfaceH,.6);
});
test('untrusted changed inputs/options/accessors refuse; explicit complete v3 identity matches the default',()=>{
  const input=getReviewedRoomSetInput();assert.equal(canonicalRoomData(getRoomNativeSetIdentity(input)),canonicalRoomData(identity));
  const changed=structuredClone(input);changed.library.design.archetypes.pop();assert.throws(()=>getRoomNativeSetIdentity(changed));
  for(const extra of [{quarterTurn:4},{translation:{x:0,y:0,h:2}},{bundle:true}])assert.throws(()=>roomSetNativeSpec({archetypeId:ROOM_SET_NATIVE_EXAMPLE,...extra}));
  let reads=0;assert.throws(()=>roomSetNativeSpec({archetypeId:ROOM_SET_NATIVE_EXAMPLE,get quarterTurn(){reads++;return 0;}}));assert.equal(reads,0);
});
