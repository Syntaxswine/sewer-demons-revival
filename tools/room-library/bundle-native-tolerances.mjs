// Explicit modified-geometry diagnostics only. No fixture is a native definition.
import assert from 'node:assert/strict';
import {queryRoomBundleSegment} from 'sewer-demons-revival/room-library/bundles';
import {createInteractionActor,createInteractionQueries} from '@nautilus-engine/core/interactions';
import {openWorld} from '@nautilus-engine/core/world';
import {addBundleTestBlocker} from './bundle-test-fixtures.mjs';

export function measureBundleSdkTolerances(d){
  const mate=d.mates.find(m=>m.mateId==='hub-lime-return'),floorId=mate.nativeFloorId,bundleFloorId=mate.bundleFloorId,position=mate.position;
  const lane=createInteractionActor({id:'test-only.tolerance-lane',position,floorId,radiusM:.5,heightM:2.4,speedMps:2.4}),body=createInteractionActor({id:'test-only.tolerance-body',position,floorId,radiusM:.25,heightM:1.75,speedMps:2.4});
  const query=(candidate,actor,from=position,to=position)=>queryRoomBundleSegment(candidate,{from,to,bundleFloorId,profileId:actor===lane?'declared-lane-square-100-240-v1':'ordinary-standing-square-v1'});
  const records=[];
  // Pull only one actual collar's support back1nm, leaving original planes exact.
  const gapCandidate=structuredClone(d.bundle.candidate),support=gapCandidate.geometry.supports.find(s=>s.id.startsWith('choked-arch-approach-v1.')&&s.bounds.max.x===position.x&&s.bounds.min.y<=position.y&&s.bounds.max.y>=position.y);assert.ok(support);
  const gapM=1e-9;support.bounds.max.x-=gapM;
  const nativeSupport=d.reverseIds.find(r=>r.kind==='support'&&r.bundleId===support.id),gapWorld=structuredClone(d.world);gapWorld.surfaces.find(s=>s.id===nativeSupport.nativeId).bounds.max.x=support.bounds.max.x;
  const literalGap=createInteractionQueries(openWorld(gapWorld)).landing({actor:lane,landing:{position,floorId}}),exactGap=query(gapCandidate,lane);assert.equal(exactGap.clear,false);assert.ok(exactGap.diagnosticCodes.includes('NO_SUPPORT'));
  records.push({kind:'test-only-one-nanometre-collar-gap',gapM,sourceSupportId:support.id,nativeSupportId:nativeSupport.nativeId,measurementActor:lane,literalPublicSdk:literalGap,exactPureCandidate:exactGap,nativeDefinitionAdopted:false});
  const a=d.anchors.find(a=>a.anchorId===d.ports.find(p=>p.portId===mate.a.portId).approachAnchorId).position,b=d.anchors.find(a=>a.anchorId===d.ports.find(p=>p.portId===mate.b.portId).approachAnchorId).position;
  for(const plan of [
    {kind:'test-only-one-nanometre-thin-seam-wall',actor:body,bounds:{min:{x:position.x-5e-10,y:position.y-1,h:position.h},max:{x:position.x+5e-10,y:position.y+1,h:position.h+3}},from:a,to:b},
    {kind:'test-only-one-nanometre-full-lane-headroom-deficit',actor:lane,bounds:{min:{x:position.x-.2,y:position.y-1,h:position.h+2.4-1e-9},max:{x:position.x+.2,y:position.y+1,h:position.h+3}},from:position,to:position},
    {kind:'test-only-one-nanometre-human-headroom-deficit',actor:body,bounds:{min:{x:position.x-.2,y:position.y-1,h:position.h+1.75-1e-9},max:{x:position.x+.2,y:position.y+1,h:position.h+3}},from:position,to:position}
  ]){
    const candidate=addBundleTestBlocker(structuredClone(d.bundle.candidate),mate.a.instanceId,plan.bounds),world=structuredClone(d.world);world.surfaces.push({id:'test-only.tolerance-blocker',floorId,role:'solid',bounds:plan.bounds,supports:false,supportFloorId:null});
    const literal=createInteractionQueries(openWorld(world)).sweep({state:d.interactions,actor:plan.actor,from:plan.from,to:plan.to}),exact=query(candidate,plan.actor,plan.from,plan.to);assert.equal(exact.clear,false);assert.ok(exact.diagnosticCodes.includes('OBSTRUCTED'));
    records.push({kind:plan.kind,measurementActor:plan.actor,from:plan.from,to:plan.to,fixtureBounds:plan.bounds,literalPublicSdk:literal,exactPureCandidate:exact,nativeDefinitionAdopted:false});
  }
  return records;
}
