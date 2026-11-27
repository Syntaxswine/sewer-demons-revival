import test from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../assets/rooms/hellmouth/traversal-v1.json' with {type:'json'};
import {hellmouthDefinition as definition,hellmouthSelection as selection,ROOT_TRANSFORM,toQueryPoint,toArtPoint} from '../../packages/hellmouth/index.mjs';
import {compileSidecar} from '../../packages/hellmouth/sidecar.mjs';
const identity={sourceCommit:selection.productionGeometry.commit,sidecarSHA256:selection.productionGeometry.sidecar.sha256,enableStairs:true};
test('fixed final A2 declarations bind exact source geometry with one positive translation',()=>{
  assert.equal(definition.scope,'flat-and-authored-stairs');assert.equal(definition.world.surfaces.length,1891);
  assert.equal(definition.sourceMeshRefs.length,raw.supports.length+raw.blockers.length+raw.anchors.length+raw.passages.length+raw.stairRoutes.length+raw.boundaries.length);
  assert.deepEqual(ROOT_TRANSFORM,{translation:{x:8,y:8,h:4},yawRadians:0,determinant:1});
  for(const p of [{x:-3.15,y:1.15,h:-.1},{x:1.325,y:9.05,h:-2.7}]) {
    const returned=toArtPoint(toQueryPoint(p));for(const axis of ['x','y','h'])assert.ok(Math.abs(returned[axis]-p[axis])<1e-12);
  }
  assert.ok(Object.isFrozen(definition.world.surfaces));assert.ok(Object.isFrozen(selection));
});
test('source passage/region correspondence preserves front branch and co-located Indenture',()=>{
  const side=definition.passages.find(p=>p.forwardExitId==='Hellmouth:exit:2'),rear=definition.passages.find(p=>p.forwardExitId==='Hellmouth:exit:0');
  assert.equal(toArtPoint(side.point).x,3.75);assert.equal(toArtPoint(rear.point).y,6.65);
  assert.deepEqual(side.backExitIds,['TheArrivals:exit:0','TheArrivals:exit:2']);assert.deepEqual(rear.backExitIds,['TheThroat:exit:2']);
  assert.deepEqual(definition.regions.find(r=>r.placeId==='place:TheArrivals').coLocatedPassageIds,['TheIndenture']);
});
test('source support volumes are obstruction only; actual authored stair routes retain measured lanes',()=>{
  assert.equal(definition.world.surfaces.filter(s=>s.supports).length,10);
  assert.ok(definition.world.surfaces.filter(s=>s.id.startsWith('blocker.')).every(s=>!s.supports&&s.supportFloorId===null));
  assert.equal(definition.stairRoutes.length,2);assert.equal(definition.unavailableStairs.length,0);
  assert.ok(definition.stairRoutes.every(route=>route.widthM===1&&route.clearanceM>=1.75&&route.path.length===20));
  const draft=structuredClone(raw);draft.stairRoutes[0].points=[];
  assert.throws(()=>compileSidecar(draft,identity),{code:'STAIRS_UNAVAILABLE'});
});
test('floor normalization is explicit and bounded; source points remain untouched',()=>{
  const changes=definition.source.pathNormalization;assert.equal(changes.length,2);
  for(const change of changes) {
    assert.ok(Math.abs(change.deltaM)<=1e-7);assert.equal(raw.stairRoutes.find(s=>s.id===change.routeId).points[change.pointIndex].h,change.originalHeightM);
    assert.equal(change.queryArtHeightM,raw.supports.find(s=>s.floorId===change.floorId).surfaceH);
  }
  assert.equal(definition.source.sceneComposition.path,'assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf');
  assert.deepEqual(definition.source.sceneComposition.omittedAcceptedMeshIds,['gullet-shadow-shell']);
  assert.ok(!definition.sourceMeshRefs.some(ref=>ref.id.startsWith('blocker.')&&ref.sourceMeshIds.includes('gullet-shadow-shell')));
});
test('safe centre stop preserves original destination and physical support without a wall',()=>{
  const boundary=definition.boundaries[0];assert.ok(Math.abs(toArtPoint(boundary.point).y-8.8)<1e-12);assert.equal(toArtPoint(boundary.sourcePoint).y,8.5);
  assert.equal(boundary.sourceSafeCenterStop.bodyProfileId,'human-standing-175-v1');
  assert.ok(!definition.world.surfaces.some(surface=>surface.id===boundary.id));
});
for(const [name,mutate,code] of [
  ['body resize',v=>{v.bodyProfile.heightM=1.6;},'BODY_IDENTITY'],
  ['unknown solid kind',v=>{v.blockers[0].kind='mesh';},'SIDECAR_BLOCKER'],
  ['support/height mismatch',v=>{v.supports[0].surfaceH=0;},'SIDECAR_SUPPORT'],
  ['source exit substitution',v=>{v.passages[0].positiveSourceExitId='Hellmouth:exit:1';},'SIDECAR_SOURCE_EXIT'],
  ['outward primer approach',v=>{v.anchors.find(a=>a.id==='interaction.primer').approachVolume.min.y=.2;},'SIDECAR_PRIMER'],
  ['unsafe centre stop',v=>{v.boundaries.find(b=>b.safeCenterStop).safeCenterStop.coordinate=8.5;},'SIDECAR_CAPABILITY_STOP'],
  ['missing replacement semantics',v=>{v.sceneComposition.omittedAcceptedMeshIds=[];},'SIDECAR_COMPOSITION']
])test(`unsupported sidecar ${name} refuses without modifying the input`,()=>{
  const value=structuredClone(raw);mutate(value);const before=JSON.stringify(value);
  assert.throws(()=>compileSidecar(value,identity),{code});assert.equal(JSON.stringify(value),before);
});
