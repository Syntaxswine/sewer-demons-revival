import test from 'node:test';
import assert from 'node:assert/strict';
import example from '../../tools/room-library/examples/test-only-bay.json' with {type:'json'};
import {validateRoomGeometry,canonicalRoomData,digestRoomData,RoomLibraryError} from '../../packages/room-library/index.mjs';
import {validateArchetypeGeometry} from '../../packages/room-library/geometry.mjs';
import {hashBytes} from '../../packages/room-library/data.mjs';
const geometry=()=>JSON.parse(example.geometryUTF8),form=()=>structuredClone(example.archetype);
const check=(g=geometry(),a=form())=>validateArchetypeGeometry(a,validateRoomGeometry(g));
const refuses=(run,code)=>assert.throws(run,error=>error instanceof RoomLibraryError&&error.code===code);
test('labelled schema example keeps outer planes distinct from full-width inward approaches',()=>{
  assert.equal(example.scope,'test-only');assert.equal(hashBytes(example.geometryUTF8),example.archetype.geometryRef.sha256);check();
  const a=form();assert.equal(a.ports[0].position.y,0);assert.equal(a.anchors[0].position.y,.5);assert.equal(a.ports[0].approachAnchorId,a.anchors[0].anchorId);
});
test('geometry validation detaches and freezes input without modifying the author object',()=>{
  const input=geometry(),accepted=validateRoomGeometry(input);input.supports[0].bounds.max.x=1;
  assert.equal(accepted.supports[0].bounds.max.x,4);assert.ok(Object.isFrozen(accepted.supports[0].bounds.max));assert.equal(Object.isFrozen(input),false);
});
test('canonical hashing is key-ordered, preserves array order and refuses executable/unbounded data',()=>{
  assert.equal(digestRoomData({a:1,b:2}),digestRoomData({b:2,a:1}));assert.notEqual(digestRoomData([1,2]),digestRoomData([2,1]));
  let reads=0;const accessor={get value(){reads++;return 1;}};refuses(()=>canonicalRoomData(accessor),'PLAIN_DATA_REQUIRED');assert.equal(reads,0);
  const cycle={};cycle.child=cycle;refuses(()=>canonicalRoomData(cycle),'CYCLIC_DATA');refuses(()=>canonicalRoomData([,1]),'DENSE_ARRAY_REQUIRED');refuses(()=>canonicalRoomData({n:Infinity}),'INVALID_NUMBER');
  refuses(()=>canonicalRoomData({x:'a'.repeat(8_000_001)}),'DATA_BUDGET');
});
test('named construction/source IDs, explicit floor heights and bounded geometry are required',()=>{
  const source=geometry();source.supports[0].sourceIds=['missing'];refuses(()=>check(source),'MISSING_SOURCE_ELEMENT');
  const height=geometry();height.supports[0].surfaceH=.01;refuses(()=>check(height),'SUPPORT_HEIGHT');
  const outside=geometry();outside.blockers[0].bounds.min.x=-.01;refuses(()=>check(outside),'GEOMETRY_OUTSIDE_BOUNDS');
});
test('full-lane union support, overhead and thin blockers are checked without image/SDK input',()=>{
  const gap=geometry();gap.supports[0].bounds.max.x=2.1;refuses(()=>check(gap),'BODY_SUPPORT_OR_CLEARANCE');
  const thin=geometry();thin.blockers.push({id:'thin',sourceIds:['construction.west'],bounds:{min:{x:1.99,y:.45,h:1.70},max:{x:2.01,y:.55,h:1.76}}});refuses(()=>check(thin),'BODY_SUPPORT_OR_CLEARANCE');
  const lane=geometry();lane.blockers.push({id:'lane-only',sourceIds:['construction.west'],bounds:{min:{x:1.55,y:.45,h:0},max:{x:1.60,y:.55,h:1.7}}});refuses(()=>check(lane),'PORT_LANE_SUPPORT_OR_CLEARANCE');
});
test('inward anchor needs a full lane-width setback and ports stay on the outer collar edge',()=>{
  const close=form();close.anchors[0].position.y=.49;refuses(()=>check(geometry(),close),'PORT_APPROACH_SETBACK');
  const interior=form();interior.ports[0].position.y=.1;refuses(()=>check(geometry(),interior),'PORT_NOT_OUTER_PLANE');
  const normal=form();normal.ports[0].normal={x:.5,y:-.5};refuses(()=>check(geometry(),normal),'PORT_NORMAL');
});
test('empty reserved markers cannot create items or encounter payloads',()=>{
  const a=form();a.reservedZones=[{zoneId:'future',role:'item-reserved',bounds:{min:{x:.4,y:2.2,h:0},max:{x:1,y:2.8,h:.5}},contents:[]}];check(geometry(),a);
  a.reservedZones[0].contents.push({itemId:'invented'});refuses(()=>check(geometry(),a),'RESERVED_ZONE_CONTENTS');
});
