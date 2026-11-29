import test from 'node:test';
import assert from 'node:assert/strict';
import {l3BundleNativeSpec,L3_BUNDLE_NATIVE_PROFILE,L3_BUNDLE_NATIVE_MOVEMENT,L3_BUNDLE_NATIVE_STAGE} from '../../packages/room-library/bundle-native-spec.mjs';
import {exactDiscSegmentObstruction,bundleUnmatchedPort,bundleNativeGuards} from '../../packages/room-library/bundle-native-geometry.mjs';
const spec=l3BundleNativeSpec();

test('new bundle spec keeps all four selected forms, original source context and finite query bodies',()=>{
  assert.equal(spec.profile,'l3-room-bundle-native-disc-v1');assert.equal(spec.bundle.candidate.instances.length,4);assert.equal(spec.queryGeometry.supports.length,20);assert.equal(spec.queryGeometry.blockers.length,661);assert.equal(spec.world.surfaces.length,681);
  assert.equal(spec.bundle.sourceAssociations.length,15);assert.equal(spec.bundle.recipe.sourceLedger.sourceEffects.length,950);assert.equal(spec.bundle.recipe.protectedRelations.length,42);
  assert.ok(spec.bundle.sourceAssociations.every(s=>s.permissionStatus==='not-evaluated'&&!s.sourceEntryBound&&!s.effectsExecuted));
  assert.deepEqual(spec.world.entities,[]);assert.deepEqual(spec.world.links,[]);assert.ok(spec.reservedZones.every(z=>z.contents.length===0));
  assert.equal(L3_BUNDLE_NATIVE_STAGE.nativeMatrixComplete,false);assert.equal(L3_BUNDLE_NATIVE_STAGE.remainingNativeMatrix,'pending');
  assert.equal(L3_BUNDLE_NATIVE_MOVEMENT.sdkProfile,'disc-slide-v1');assert.equal(spec.body.radiusM,.25);assert.equal(spec.body.heightM,1.75);assert.equal(spec.body.speedMps,2.4);
});

test('complete bounded native reverse IDs retain local and bundle identities without truncation',()=>{
  assert.equal(spec.reverseIds.length,1442);assert.equal(new Set(spec.reverseIds.map(r=>r.nativeId)).size,spec.reverseIds.length);assert.ok(spec.reverseIds.every(r=>r.nativeId.length<=96));
  const floor=spec.reverseIds.find(r=>r.kind==='floor');assert.equal(floor.origins.length,4);
  for(const s of [...spec.queryGeometry.supports,...spec.queryGeometry.blockers]){
    const r=spec.reverseIds.find(r=>r.nativeId===s.id);assert.ok(r&&r.origins.length===1);const original=[...spec.bundle.candidate.geometry.supports,...spec.bundle.candidate.geometry.blockers].find(s=>s.id===r.bundleId);assert.deepEqual(s.bounds,original.bounds);
    assert.ok(s.sourceIds.every(id=>spec.reverseIds.some(r=>r.nativeId===id&&r.kind==='source-element')));
  }
  const exits=port=>spec.ports.find(p=>p.sourcePortId===port&&p.instanceId==='dry-masonry-vaulted-bay-v1').sourceExitIds;
  assert.deepEqual(exits('port.return'),['TheLimeVault:exit:1']);assert.deepEqual(exits('port.far'),['TheLimeVault:exit:0']);
  assert.deepEqual(spec.ports.filter(p=>!p.matched).map(p=>p.sourceExitIds),[['TheChokedArch:exit:4'],['TheDeadLetterDrain:exit:0']]);
});

test('proper bundle transforms map four local floors through one common SDK floor without translating twice',()=>{
  for(const quarterTurn of [0,1,2,3]){
    const s=l3BundleNativeSpec({quarterTurn,translation:{x:32,y:32,h:5}});assert.equal(s.world.floors.length,1);assert.equal(s.floorMapping.length,4);
    assert.ok(s.floorMapping.every(f=>f.localSurfaceH===0&&f.bundleSurfaceH===5&&f.elevationM===5&&f.nativeFloorIndex===0));
    assert.deepEqual(s.queryGeometry.bounds,s.bundle.candidate.geometry.bounds);
    for(const a of s.anchors){const i=s.bundle.candidate.instances.find(i=>i.instanceId===a.instanceId);assert.deepEqual(a.position,i.anchors.find(b=>b.anchorId===a.anchorId).position);}
    for(const m of s.mates){assert.deepEqual(m.position,s.ports.find(p=>p.portId===m.b.portId).position);assert.equal(m.heightM,2.4);assert.equal(m.widthM,1);}
  }
});

test('TEST-ONLY strict disc primitives preserve round corners while refusing thin walls and tiny headroom penetration',()=>{
  const blocker={id:'test-only.wall',bounds:{min:{x:0,y:0,h:0},max:{x:1,y:1,h:2}}},hit=(a,b,box=blocker)=>exactDiscSegmentObstruction(a,b,.25,1.75,[box]);
  assert.equal(hit({x:1.2,y:1.2,h:0},{x:1.2,y:1.2,h:0}),null,'round-safe corner is not rejected as a square body');
  assert.equal(hit({x:1.1,y:1.1,h:0},{x:1.1,y:1.1,h:0}),'test-only.wall');
  assert.equal(hit({x:1.25,y:.5,h:0},{x:1.25,y:.5,h:0}),null,'exact tangent is permitted');
  const thin={id:'test-only.thin',bounds:{min:{x:.5,y:-1,h:0},max:{x:.500000001,y:1,h:2}}};assert.equal(hit({x:-1,y:0,h:0},{x:2,y:0,h:0},thin),'test-only.thin');
  const ceiling={id:'test-only.ceiling',bounds:{min:{x:-1,y:-1,h:1.75-1e-9},max:{x:1,y:1,h:2}}};assert.equal(hit({x:0,y:0,h:0},{x:0,y:0,h:0},ceiling),'test-only.ceiling');
  ceiling.bounds.min.h=1.75;assert.equal(hit({x:0,y:0,h:0},{x:0,y:0,h:0},ceiling),null,'exact vertical tangent is permitted');
});

test('unmatched preflight checks representable tiny outward displacement and preserves tangential/inward directions',()=>{
  for(const p of spec.ports.filter(p=>!p.matched)){
    const from={x:p.position.x-p.normal.x*.25,y:p.position.y-p.normal.y*.25,h:p.position.h},actor={radiusM:.25,floorId:p.nativeFloorId};
    for(const d of [1e-9,.6])assert.equal(bundleUnmatchedPort(spec,actor,from,{x:from.x+p.normal.x*d,y:from.y+p.normal.y*d,h:from.h}).nativeId,p.nativeId);
    assert.equal(bundleUnmatchedPort(spec,actor,from,{x:from.x-p.normal.x*.1,y:from.y-p.normal.y*.1,h:from.h}),null);
    assert.equal(bundleUnmatchedPort(spec,actor,from,{x:from.x-p.normal.y*.1,y:from.y+p.normal.x*.1,h:from.h}),null);
  }
  const p=spec.ports.find(p=>p.matched),actor={radiusM:.25,floorId:p.nativeFloorId};assert.equal(bundleUnmatchedPort(spec,actor,p.position,{x:p.position.x+p.normal.x*.1,y:p.position.y+p.normal.y*.1,h:p.position.h}),null);
});

test('options and charged guard work are bounded without caller getters or profile reinterpretation',()=>{
  let reads=0;assert.throws(()=>l3BundleNativeSpec({get translation(){reads++;return null;}}));assert.equal(reads,0);
  for(const o of [{quarterTurn:4},{scale:2},{input:{}},{translation:{x:0,y:0,h:2}}])assert.throws(()=>l3BundleNativeSpec(o));
  const a=spec.anchors.find(a=>a.role==='story'),actor={floorId:a.nativeFloorId,radiusM:.25,heightM:1.75};
  assert.equal(bundleNativeGuards(spec).check(actor,a.position,a.position).ok,true);
  const limited={...spec,limits:{...spec.limits,pathChecks:0}};assert.throws(()=>bundleNativeGuards(limited).check(actor,a.position,a.position),e=>e.code==='ROOM_BUNDLE_NATIVE_WORK');
  assert.ok(Object.isFrozen(spec.reverseIds[0]));assert.equal(L3_BUNDLE_NATIVE_PROFILE,spec.profile);
});
