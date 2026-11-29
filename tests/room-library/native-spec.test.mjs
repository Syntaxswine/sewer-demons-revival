import test from 'node:test';
import assert from 'node:assert/strict';
import {roomNativeSpec,ROOM_NATIVE_MOVEMENT} from '../../packages/room-library/native-spec.mjs';
import {transformPoint} from '../../packages/room-library/geometry.mjs';
const spec=roomNativeSpec();
test('optional native spec selects only the accepted vault and keeps source/visual authority separate',()=>{
  assert.equal(spec.source.geometryRef.sha256,'221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215');
  assert.equal(spec.source.artistCommit,'1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b');assert.equal(spec.world.surfaces.length,183);
  assert.equal(spec.guarantees.sourceEntryBound,false);assert.equal(spec.guarantees.campaignPlacementProved,false);assert.equal(spec.guarantees.renderedGeometryProved,false);
  assert.equal(spec.source.visualScope,'reference-only');assert.deepEqual(spec.ports.flatMap(p=>p.sourceExitIds).sort(),['TheLimeVault:exit:0','TheLimeVault:exit:1']);
  assert.equal(spec.movement.id,ROOM_NATIVE_MOVEMENT.id);assert.equal(spec.body.heightM,1.75);assert.equal(spec.body.radiusM,.25);assert.equal(spec.body.speedMps,2.4);
});
test('every native ID has a complete nontruncated source reverse mapping and fits the SDK cap',()=>{
  assert.ok(spec.reverseIds.every(r=>r.nativeId.length<=96));assert.equal(new Set(spec.reverseIds.map(r=>r.nativeId)).size,spec.reverseIds.length);
  for(const surface of spec.world.surfaces){const r=spec.reverseIds.find(r=>r.nativeId===surface.id);assert.ok(r.localId);assert.ok(r.sourceIds.length);}
  assert.deepEqual(spec.floorMapping.map(f=>f.localFloorId),['floor.dry-bay']);assert.equal(spec.world.floors[0].id,spec.floorMapping[0].nativeFloorId);
  assert.ok(Object.isFrozen(spec.reverseIds[0]));assert.ok(Object.isFrozen(spec.queryGeometry.blockers));
});
test('four explicit proper metre transforms retain exact anchors, floors, normals and context',()=>{
  const ids=[];for(const quarterTurn of [0,1,2,3]){const translation={x:16,y:16,h:2},d=roomNativeSpec({quarterTurn,translation});ids.push(d.world.id);
    assert.deepEqual(d.anchors.find(a=>a.anchorId==='approach.return').position,transformPoint({x:0,y:-3.45,h:0},translation,quarterTurn));
    assert.equal(d.world.floors[0].elevationM,2);assert.equal(d.queryGeometry.supports[0].surfaceH,2);assert.equal(d.world.entities.length,0);assert.equal(d.world.links.length,0);
  }assert.equal(new Set(ids).size,4);
});
test('bad transforms, unreviewed source and undeclared options refuse without getters',()=>{
  for(const o of [{quarterTurn:4},{quarterTurn:.5},{translation:{x:0,y:0,h:2}},{repair:true},{movementProfile:'legacy-box-stop-v1'}])assert.throws(()=>roomNativeSpec(o));
  let reads=0;assert.throws(()=>roomNativeSpec({get quarterTurn(){reads++;return 0;}}));assert.equal(reads,0);
  assert.throws(()=>roomNativeSpec({input:{schemaVersion:1,profile:'reviewed-room-input-v1',originalFiles:[]}}));
});
