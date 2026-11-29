import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCampaign,createSourceWorld,worldIdentity,validateWorld,routeIdFor} from '../../packages/campaign/index.mjs';
import {createL3RoomPlacement,validateL3RoomPlacement,encodeL3RoomPlacement,decodeL3RoomPlacement,createL3RoomPlacementStore,deriveL3RoomPlacementTransform,L3_ROOM_PLACEMENT_STAGE} from '../../packages/room-library/placements.mjs';
import {digestRoomData} from '../../packages/room-library/index.mjs';
const world=generateCampaign({seed:'placement-world-0'}),placement=createL3RoomPlacement({world,placementSeed:'l3-placement-0'}),saved=encodeL3RoomPlacement(placement),context=placement.context.contextId;
const reseal=edit=>{const changed=JSON.parse(saved);edit(changed);const{placementId,...body}=changed;changed.placementId='room-placement:'+digestRoomData(body);return changed;};

test('first placement is a complete actual C2 world plus the fixed four-form pure bundle',()=>{
  assert.deepEqual(placement.world,world);assert.equal(placement.context.world.worldId,world.worldId);assert.equal(placement.context.world.generatorVersion,world.generatorVersion);assert.equal(placement.context.world.contentDigest,world.contentDigest);
  assert.equal(placement.instances.length,4);assert.equal(placement.bundle.candidate.geometry.supports.length,20);assert.equal(placement.bundle.candidate.geometry.blockers.length,661);assert.equal(placement.bundle.evidence.paths.length,12);assert.equal(placement.bundle.recipe.sourceLedger.sourceEffects.length,950);assert.equal(placement.bundle.recipe.protectedRelations.length,42);
  assert.equal(L3_ROOM_PLACEMENT_STAGE.seedMatrixComplete,false);assert.equal(placement.guarantees.campaignPlacementProved,false);assert.equal(placement.guarantees.nativeProviderProved,false);assert.equal(placement.guarantees.sourceEntryBound,false);assert.ok(Buffer.byteLength(saved)<8_000_000);
});

test('source policy refuses a resealed gate/topology that structural world validation admits',()=>{
  for(const edit of [w=>w.routes.find(r=>r.routeId===routeIdFor('TheChokedArch:exit:1')).gateId=null,w=>w.routes.shift(),w=>w.levels[0].places[0].tags.push('invented')]){
    const changed=structuredClone(world);edit(changed);changed.worldId=worldIdentity(changed);validateWorld(changed);
    assert.throws(()=>createL3RoomPlacement({world:changed,placementSeed:'l3-placement-0'}),e=>e.code.startsWith('PLACEMENT_CAMPAIGN_'));
  }
  assert.throws(()=>createL3RoomPlacement({world:createSourceWorld(),placementSeed:'l3-placement-0'}),e=>e.code==='PLACEMENT_PROCEDURAL_WORLD_REQUIRED');
});

test('placement frame is independent of world seed while context binds the exact whole world',()=>{
  assert.deepEqual(deriveL3RoomPlacementTransform('l3-placement-0'),{quarterTurn:3,translation:{x:34,y:34,h:6}});assert.deepEqual(placement.frame.bundleToPlacement,placement.bundle.recipe.request);
  for(const map of placement.floorMappings){assert.equal(map.localSurfaceH,0);assert.equal(map.bundleReferenceSurfaceH,0);assert.equal(map.placementSurfaceH,6);assert.equal(map.querySurfaceH,6);assert.equal(placement.bundle.candidate.geometry.floors.find(f=>f.floorId===map.queryFloorId).surfaceH,map.placementSurfaceH);assert.ok(placement.instances.some(i=>i.instanceId===map.instanceId));}
  const other=createL3RoomPlacement({world:generateCampaign({seed:'placement-world-context-only'}),placementSeed:'l3-placement-0'});assert.deepEqual(other.frame,placement.frame);assert.notEqual(other.context.contextId,context);
  const store=createL3RoomPlacementStore({saved,contextId:context});assert.equal(store.load(encodeL3RoomPlacement(other)).code,'PLACEMENT_CONTEXT');assert.equal(store.save(),saved);
});

test('all source/world/gate/generated inventories remain distinct without granted permission',()=>{
  assert.equal(placement.sourceExits.length,688);assert.equal(placement.worldRoutes.length,542);assert.equal(placement.worldRoutes.filter(r=>r.sourceExitId!==null).length,508);assert.equal(placement.worldRoutes.filter(r=>r.generatedProvenance!==null).length,34);assert.equal(placement.gates.length,142);
  assert.ok(placement.worldRoutes.every(r=>r.permissionStatus==='not-evaluated'&&!r.sourceEntryBound&&!r.effectsExecuted));assert.ok(placement.worldRoutes.filter(r=>r.generatedProvenance).every(r=>r.sourceExitId===null&&r.geometry===null&&r.geometryStatus==='unbound'&&r.generatedProvenance.routeId===r.routeId));
  assert.deepEqual(placement.worldRoutes.map(({routeId,fromPlaceId,toPlaceId,kind,gateId})=>({routeId,fromPlaceId,toPlaceId,kind,gateId})),world.routes);
  const entry=placement.worldRoutes.find(r=>r.sourceExitId==='TheChokedArch:exit:1'),back=placement.worldRoutes.find(r=>r.sourceExitId==='TheCounterweight:exit:0');assert.deepEqual(entry.conditions,['not ($archCleared)']);assert.notEqual(entry.gateId,null);assert.deepEqual(back.conditions,[]);assert.equal(back.gateId,null);assert.equal(entry.geometryStatus,'witnessed-candidate');assert.equal(back.geometryStatus,'witnessed-candidate');
  const low=placement.worldRoutes.find(r=>r.sourceExitId==='TheChokedArch:exit:2');assert.equal(low.geometryStatus,'unsupported');assert.equal(low.geometry,null);assert.deepEqual(low.precedingActionEffects,['"head" "filth" 12']);assert.ok(low.passageEffectIds.length>0);
});

test('six exact source directions resolve body/lane paths including finite Drain elbows',()=>{
  const routes=placement.worldRoutes.filter(r=>r.geometry);assert.equal(routes.length,6);
  for(const route of routes){const g=route.geometry,from=placement.instances.find(i=>i.instanceId===g.fromInstanceId),to=placement.instances.find(i=>i.instanceId===g.toInstanceId),original=placement.bundle.sourceAssociations.find(a=>a.sourceExitId===route.sourceExitId);assert.equal(original.fromInstanceId,from.bundleInstanceId);assert.equal(original.toInstanceId,to.bundleInstanceId);
    assert.deepEqual(g.witnesses.map(w=>w.witnessId),original.geometryWitnessIds);for(const witness of g.witnesses){const p=placement.bundle.evidence.paths.find(p=>p.witnessId===witness.witnessId);assert.ok(p);assert.equal(p.fromAnchorId,from.storyAnchorId);assert.equal(p.toAnchorId,to.storyAnchorId);assert.equal(p.bundleFloorId,g.queryFloorId);assert.ok(p.points.every(point=>point.h===6));}
  }
  const far=routes.find(r=>r.sourceExitId==='TheLimeVault:exit:0'),near=routes.find(r=>r.sourceExitId==='TheLimeVault:exit:1');assert.notEqual(far.geometry.fromPortId,near.geometry.fromPortId);assert.ok(placement.bundle.evidence.paths.some(p=>p.toInstanceId==='dead-letter-drain-v1'&&p.profileId==='declared-lane-square-100-240-v1'&&p.points.length>=6));
  assert.ok(placement.bundle.unavailableCapabilities.every(c=>!c.sourcePermissionEvaluated&&!c.sourceEntryBound));
});

test('245 source dispositions and transitive root resolution create only four instances',()=>{
  assert.equal(placement.aliases.length,187);assert.equal(placement.totals.directAliasDeclarations,15);assert.equal(placement.totals.rootResolutionRecords,187);assert.equal(placement.totals.physicalRoots,172);
  assert.deepEqual(placement.aliases.find(a=>a.contentId==='TheVentMouth').chain,['TheVentMouth','TheNineVents','TheVentField']);assert.equal(placement.aliases.find(a=>a.contentId==='TheVentMouth').rootWorldPlaceId,'place:TheVentField');
  const won=placement.passages.find(p=>p.passageId==='TheCleanPoolWon');assert.equal(won.sourceClassification,'state-variant');assert.equal(won.worldPlaceId,'place:TheCleanPool');assert.equal(won.disposition,'same-place-state-view');
  assert.equal(placement.passages.length,245);assert.ok(placement.passages.filter(p=>['ending','system-or-action','widget'].includes(p.sourceClassification)).every(p=>p.worldPlaceId===null&&p.instanceId===null));assert.equal(placement.placeBindings.filter(p=>p.instanceId).length,4);
});

test('complete detached restore and resealed data refuse atomically against the accepted context',()=>{
  assert.equal(encodeL3RoomPlacement(decodeL3RoomPlacement(saved,context)),saved);const store=createL3RoomPlacementStore({saved,contextId:context});
  for(const edit of [p=>p.context.world.digest='0'.repeat(64),p=>p.worldRoutes[0].gateId='invented',p=>p.aliases[0].physicalLocationId='TheLimeVault',p=>p.floorMappings[0].querySurfaceH++,p=>p.context.limits.extentM++,p=>p.instances[0].quarterTurn=0,p=>p.bundle.evidence.paths[0].points[0].x++,p=>p.guarantees.sourceEntryBound=true]){const value=reseal(edit);assert.throws(()=>validateL3RoomPlacement(value),e=>e.code==='PLACEMENT_IDENTITY');assert.equal(store.load(JSON.stringify(value)).code,'PLACEMENT_IDENTITY');assert.equal(store.save(),saved);}
  const mutable=structuredClone(world),candidate=createL3RoomPlacement({world:mutable,placementSeed:'l3-placement-0'});mutable.levels[0].places[0].layout.x++;assert.equal(encodeL3RoomPlacement(candidate),saved);assert.ok(Object.isFrozen(candidate.aliases[0].chain));assert.ok(Object.isFrozen(candidate.bundle.candidate.geometry.supports[0].bounds.min));
});

test('constructor/load share exact text budgets and failed query/input candidates preserve accepted bytes',()=>{
  const padded=saved+' '.repeat(8_000_000-Buffer.byteLength(saved)),constructor=createL3RoomPlacementStore({saved:padded,contextId:context}),store=createL3RoomPlacementStore({saved,contextId:context});assert.equal(constructor.save(),saved);assert.equal(store.load(padded).ok,true);assert.equal(store.save(),saved);
  const oversized=padded+' ';assert.throws(()=>createL3RoomPlacementStore({saved:oversized,contextId:context}),e=>e.code==='DATA_BUDGET');assert.equal(store.load(oversized).code,'DATA_BUDGET');assert.equal(store.generate({world,placementSeed:'l3-placement-0',queryLimits:{pathChecks:1}}).code,'BUNDLE_PATH_BUDGET');assert.equal(store.save(),saved);
  let calls=0;assert.throws(()=>createL3RoomPlacementStore({get saved(){calls++;return saved;}}),e=>e.code==='PLAIN_DATA_REQUIRED');assert.equal(calls,0);assert.throws(()=>createL3RoomPlacementStore({persist:()=>true}),e=>e.code==='RECORD_FIELDS');
  for(const seed of ['', 'x'.repeat(129),null])assert.throws(()=>deriveL3RoomPlacementTransform(seed));assert.equal(store.load('{').code,'INVALID_JSON');assert.equal(store.save(),saved);
});
