// Actual reviewed first-vault geometry; no source/story execution or neighbours.
import assert from 'node:assert/strict';
import {compileReviewedRoomNative,createRoomNativeProbe,encodeRoomNativeDefinition,decodeRoomNativeDefinition} from 'sewer-demons-revival/room-library/nautilus';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {createInteractionQueries} from '@nautilus-engine/core/interactions';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h);
const turn=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
const near=(a,b)=>assert.ok(distance(a,b)<1e-7,JSON.stringify({a,b}));
export function runNativeRoomScenario(){
  const paths=[],definitions=[],boundaries=[],slides=[];let commands=0,segments=0;
  function walk(probe,actor,direction,seconds){
    const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});commands++;assert.equal(canonicalRoomData(actor),before,'query mutated input');
    if(r.ok){assert.equal(r.events.length,0);if(r.motion){assert.equal(r.motion.bindingId,probe.definition.bindingId);assert.equal(r.motion.actorRevision,r.actor.revision);
      if(r.motion.segments.length){near(r.motion.segments[0].from,actor.position);near(r.motion.segments.at(-1).to,r.actor.position);}
      for(let i=1;i<r.motion.segments.length;i++)assert.deepEqual(r.motion.segments[i].from,r.motion.segments[i-1].to);segments+=r.motion.segments.length;}}
    else assert.equal(r.motion,undefined);return r;
  }
  function to(probe,start,point){let actor=start,n=0,lengthM=0;while(distance(actor.position,point)>1e-7){assert.ok(n++<100,'bounded local path');const d={x:point.x-actor.position.x,y:point.y-actor.position.y},length=Math.hypot(d.x,d.y),r=walk(probe,actor,{x:d.x/length,y:d.y/length},Math.min(.25,length/2.4));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(distance(actor.position,r.actor.position)>1e-8,'path stalled');lengthM+=r.movement.distanceM;actor=r.actor;}return {actor,steps:n,lengthM};}
  for(const q of [0,1,2,3]){
    const d=compileReviewedRoomNative({quarterTurn:q,translation:{x:16,y:16,h:2}}),probe=createRoomNativeProbe(d);
    assert.equal(d.providerEvidence.surfaces,183);assert.equal(d.providerEvidence.staticBindingsValidated,true);assert.equal(d.providerEvidence.standingAnchorsValidated,4);
    assert.ok(d.capabilityReports.every(r=>r.ok));assert.equal(canonicalRoomData(decodeRoomNativeDefinition(encodeRoomNativeDefinition(d))),canonicalRoomData(d));
    const nodes=d.anchors.filter(a=>['standing','story'].includes(a.role));
    for(const from of nodes)for(const target of nodes)if(from!==target){
      const result=to(probe,probe.actorAt(from.anchorId),target.position);assert.equal(probe.stand(result.actor).ok,true);near(result.actor.position,target.position);
      paths.push({quarterTurn:q,fromAnchorId:from.anchorId,toAnchorId:target.anchorId,nativeFloorId:result.actor.floorId,steps:result.steps,lengthM:result.lengthM,finalPosition:result.actor.position});
    }
    for(const p of d.ports){const actor=probe.actorAt(p.approachAnchorId),before=canonicalRoomData(actor),r=walk(probe,actor,p.normal,.25);
      assert.equal(r.ok,false);assert.equal(r.code,'ROOM_PORT_UNBOUND');assert.equal(canonicalRoomData(actor),before);assert.deepEqual(r.events,[]);
      const onPlane={...actor,position:p.position};assert.equal(probe.stand(onPlane).code,'NO_SUPPORT');
      boundaries.push({quarterTurn:q,portId:p.portId,approach:actor.position,requestedDirection:p.normal,code:r.code,isolatedPlaneCode:'NO_SUPPORT',sourceEntryBound:false});
    }
    // Reach the real right sidewall using only public accepted walking.
    const start=probe.actorAt('standing.centre'),offset=turn({x:1.5,y:0},q),nearWall=to(probe,start,{x:start.position.x+offset.x,y:start.position.y+offset.y,h:start.position.h}).actor;
    const direction=turn({x:.8,y:.6},q),r=walk(probe,nearWall,direction,.25);assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.motion.segments.length,2);assert.ok(r.movement.contacts.length>0);
    const delta={x:direction.x*.6,y:direction.y*.6},sdk=createInteractionQueries(d.world,{movementProfile:'disc-slide-v1'}).move({state:d.interactions,actor:nearWall,from:nearWall.position,to:{x:nearWall.position.x+delta.x,y:nearWall.position.y+delta.y,h:nearWall.position.h}});
    for(const key of ['position','distanceM','contacts'])assert.deepEqual(key==='position'?r.actor.position:r.movement[key],sdk[key]);
    assert.ok(Object.isFrozen(r.motion.segments[0].to));assert.throws(()=>{r.motion.segments[0].to.x=0;});
    slides.push({quarterTurn:q,from:nearWall.position,actor:r.actor,motion:r.motion,contacts:r.movement.contacts});
    definitions.push({quarterTurn:q,bindingId:d.bindingId,worldId:d.world.id,worldBytes:d.providerEvidence.worldBytes,floorMapping:d.floorMapping,source:d.source,body:d.body,movement:d.movement});
  }
  return {schemaVersion:1,profile:'room-native-query-evidence-v1',scope:'reviewed-first-vault-local-sdk-only',definitions,paths,boundaries,slides,
    actualSdk:{commands,segments,localPaths:paths.length,wallSlides:slides.length,unsupportedPortRefusals:boundaries.length},
    guarantees:{actualInstalledPublicSdkRequired:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,storyExecuted:false},
    limitations:['No protected campaign placement or source-route binding.','No source/story actions, clocks, items or host persistence.','One flat measured form; no stairs or service-v2 forms.','Visual manifest reference is not rendered geometry adoption.']};
}
