// The optional native boundary imports public SDK packages only.
import {openWorld,serializeWorld,compileWorld,worldRequirements,assertWorldCompatible,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,interactionRequirements,walkActor} from '@nautilus-engine/core/interactions';
import {assertRequirements} from '@nautilus-engine/core/capabilities';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';
import {l3BundleNativeSpec,L3_BUNDLE_NATIVE_PROFILE,L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE,L3_BUNDLE_NATIVE_MOVEMENT} from './bundle-native-spec.mjs';
export {L3_BUNDLE_NATIVE_PROFILE,L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE,L3_BUNDLE_NATIVE_MOVEMENT,L3_BUNDLE_NATIVE_LIMITS,L3_BUNDLE_NATIVE_STAGE} from './bundle-native-spec.mjs';
export {L3_BUNDLE_NATIVE_FULL_COVERAGE} from './bundle-native-coverage.mjs';
import {bundleNativeGuards,bundleUnmatchedPort,squareSweep} from './bundle-native-geometry.mjs';
import {data,fields,need,freeze,hashData,hashBytes,canonical,overlap,ROOM_BODY_PROFILE} from './data.mjs';
import {supportCovered} from './geometry.mjs';

const bodyOptions=()=>({heightM:ROOM_BODY_PROFILE.heightM,radiusM:ROOM_BODY_PROFILE.radiusM,speedMps:ROOM_BODY_PROFILE.speedMps});
const consumer=freeze({id:'revival-measured-l3-bundle-query',contractVersion:1,schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],capabilities:['nautilus-extended-height-v1','nautilus-world-aabb-v1','nautilus-standard-interactions-v1'].map(id=>({id,versions:[1]}))});
const cache=new Map(),samePoint=(a,b)=>['x','y','h'].every(k=>a[k]===b[k]),bad=(code,reason)=>({ok:false,code,reason});

export function compileL3RoomBundleNative(options={}){
  const spec=l3BundleNativeSpec(options);if(cache.has(spec.contextId))return cache.get(spec.contextId);
  const world=openWorld(spec.world),encodedWorld=serializeWorld(world),interactions=createInteractionState({worldId:world.id}),requirements=[worldRequirements(world),interactionRequirements(interactions)];
  need(Buffer.byteLength(encodedWorld)<=WORLD_CONTRACT.limits.bytes&&world.surfaces.length<=WORLD_CONTRACT.limits.surfaces&&world.floors.length<=WORLD_CONTRACT.limits.floors,'ROOM_BUNDLE_NATIVE_WORLD_LIMITS','/world');
  assertWorldCompatible(world,consumer);const capabilityReports=requirements.map(r=>assertRequirements(r,consumer));
  const ordinary=createInteractionQueries(world,{movementProfile:L3_BUNDLE_NATIVE_MOVEMENT.sdkProfile});ordinary.validateBindings(interactions);
  const guards=bundleNativeGuards(spec),standing=spec.anchors.filter(a=>a.role==='standing'||a.role==='story');
  for(const a of standing){
    const actor=createInteractionActor({id:spec.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});
    need(guards.check(actor,actor.position,actor.position).ok&&ordinary.landing({actor,landing:{position:a.position,floorId:a.nativeFloorId,surfaceId:a.supportId}}).ok&&ordinary.walk({state:interactions,actor,from:a.position,to:a.position}).ok,'ROOM_BUNDLE_NATIVE_ANCHOR','/anchors/'+a.anchorId);
  }
  const boxQueries=createInteractionQueries(world);boxQueries.validateBindings(interactions);
  const declaredSeams=spec.mates.map(m=>{
    const a=spec.ports.find(p=>p.portId===m.a.portId),b=spec.ports.find(p=>p.portId===m.b.portId),from=spec.anchors.find(x=>x.anchorId===a.approachAnchorId).position,to=spec.anchors.find(x=>x.anchorId===b.approachAnchorId).position;
    const actor=createInteractionActor({id:m.nativeId+'.lane',position:from,floorId:m.nativeFloorId,radiusM:m.widthM/2,heightM:m.heightM,speedMps:ROOM_BODY_PROFILE.speedMps});
    const envelope=squareSweep(from,to,actor.radiusM,actor.heightM);
    need(supportCovered(envelope,spec.queryGeometry.supports,actor.floorId,from.h)&&!spec.queryGeometry.blockers.some(b=>overlap(envelope,b.bounds)),'ROOM_BUNDLE_NATIVE_LANE','/mates/'+m.mateId);
    need(boxQueries.landing({actor,landing:{position:from,floorId:actor.floorId,surfaceId:a.supportId}}).ok&&boxQueries.walk({state:interactions,actor,from,to}).ok&&boxQueries.walk({state:interactions,actor,from:to,to:from}).ok,'ROOM_BUNDLE_NATIVE_LANE','/mates/'+m.mateId);
    return{mateId:m.mateId,widthM:m.widthM,heightM:m.heightM,nativeFloorId:m.nativeFloorId,from,to,envelope,staticFullLaneChecked:true};
  });
  const body={...spec,world,encodedWorld,interactions,requirements,consumer,capabilityReports,providerEvidence:{worldSHA256:hashBytes(encodedWorld),worldBytes:Buffer.byteLength(encodedWorld),worldLimits:WORLD_CONTRACT.limits,surfaces:world.surfaces.length,floors:world.floors.length,staticBindingsValidated:true,standingAnchorsValidated:standing.length,declaredSeams,guardWork:guards.work}};
  const definition=freeze(data({...body,bindingId:'l3-bundle-native:'+hashData(body)}));if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(spec.contextId,definition);return definition;
}
export function validateL3RoomBundleNativeDefinition(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===L3_BUNDLE_NATIVE_PROFILE,'ROOM_BUNDLE_NATIVE_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.contextId===expectedContextId,'ROOM_BUNDLE_NATIVE_CONTEXT','/contextId');
  const expected=compileL3RoomBundleNative(value.request);need(hashData(value)===hashData(expected),'ROOM_BUNDLE_NATIVE_IDENTITY','/');return expected;
}
export const encodeL3RoomBundleNativeDefinition=(input,expectedContextId)=>canonical(validateL3RoomBundleNativeDefinition(input,expectedContextId));
export function decodeL3RoomBundleNativeDefinition(text,expectedContextId){need(typeof text==='string','ROOM_BUNDLE_NATIVE_TEXT','/');return validateL3RoomBundleNativeDefinition(text,expectedContextId);}

function nativeProbe(definition){
  const {world,interactions}=definition,index=compileWorld(world),base=createInteractionQueries(world,{movementProfile:L3_BUNDLE_NATIVE_MOVEMENT.sdkProfile});base.validateBindings(interactions);
  function actor(input){
    const a=openInteractionActor(data(input));
    need(a.id===definition.actorId&&a.traversal===null&&Object.entries(bodyOptions()).every(([k,v])=>a[k]===v),'ROOM_BUNDLE_NATIVE_BODY','/actor');
    need(world.floors.some(f=>f.id===a.floorId&&f.elevationM===a.position.h),'ROOM_BUNDLE_NATIVE_FLOOR','/actor');return a;
  }
  function stand(input){
    const a=actor(input),guard=bundleNativeGuards(definition).check(a,a.position,a.position);if(!guard.ok)return freeze({...guard,events:[]});
    const landing=base.landing({actor:a,landing:{position:a.position,floorId:a.floorId}});if(!landing.ok)return freeze({...landing,events:[]});
    const checked=base.walk({state:interactions,actor:a,from:a.position,to:a.position});return freeze(data(checked.ok?{ok:true,actor:a}:{...checked,events:[]}));
  }
  function solve({state,actor:a,from,to}){
    if(bundleUnmatchedPort(definition,a,from,to))return bad('ROOM_BUNDLE_PORT_UNBOUND','The measured opening has no destination geometry.');
    const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:a.id,points:[from],radiusM:a.radiusM,minH:from.h,maxH:from.h+a.heightM});
    const bounds={min:{x:from.x-a.radiusM-reach,y:from.y-a.radiusM-reach,h:from.h},max:{x:from.x+a.radiusM+reach,y:from.y+a.radiusM+reach,h:from.h+a.heightM}};
    const obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds));if(obstacles.some(o=>contactOverlap(shape,o)))return bad('BLOCKED','The body overlaps measured construction.');
    const moved=moveWithContacts(shape,delta,obstacles),position={x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h};
    const segments=moved.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    need(segments.length<=L3_BUNDLE_NATIVE_MOVEMENT.maxSolverSegments,'ROOM_BUNDLE_NATIVE_SEGMENTS','/motion');
    need(segments.length?samePoint(segments[0].from,from)&&samePoint(segments.at(-1).to,position):samePoint(from,position),'ROOM_BUNDLE_NATIVE_SEGMENT_ENDPOINTS','/motion');
    const guards=bundleNativeGuards(definition);
    for(const [i,s] of segments.entries()){
      if(i)need(samePoint(segments[i-1].to,s.from),'ROOM_BUNDLE_NATIVE_SEGMENT_CHAIN','/motion');
      if(bundleUnmatchedPort(definition,a,s.from,s.to))return bad('ROOM_BUNDLE_PORT_UNBOUND','The measured opening has no destination geometry.');
      const exact=guards.check(a,s.from,s.to);if(!exact.ok)return exact;
      const checked=base.walk({state,actor:a,from:s.from,to:s.to});if(!checked.ok)return checked;
    }
    const final=guards.check(a,position,position);if(!final.ok)return final;
    return{ok:true,position,distanceM:moved.distanceM,contacts:moved.contacts,segments,guardWork:guards.work};
  }
  return Object.freeze({definition,stand,
    actorAt(supplied){
      const ref=data(supplied);fields(ref,['instanceId','anchorId'],'/anchor');
      const a=definition.anchors.find(a=>a.instanceId===ref.instanceId&&a.sourceAnchorId===ref.anchorId&&['standing','story'].includes(a.role));need(a,'ROOM_BUNDLE_NATIVE_ANCHOR','/anchor');
      const value=createInteractionActor({id:definition.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});need(stand(value).ok,'ROOM_BUNDLE_NATIVE_ANCHOR','/anchor');return freeze(value);
    },
    walk(input,supplied){
      const a=actor(input),o=data(supplied);fields(o,['direction','seconds'],'/walk');fields(o.direction,['x','y'],'/walk/direction');
      need(Number.isFinite(o.direction.x)&&Number.isFinite(o.direction.y)&&Number.isFinite(Math.hypot(o.direction.x,o.direction.y)),'ROOM_BUNDLE_NATIVE_DIRECTION','/direction');
      need(Number.isFinite(o.seconds)&&o.seconds>0&&o.seconds<=L3_BUNDLE_NATIVE_MOVEMENT.maxInputSeconds,'ROOM_BUNDLE_NATIVE_STEP','/seconds');
      const ready=stand(a);if(!ready.ok)return ready;let trace=null;
      const result=walkActor(interactions,a,o,{...base,move:value=>(trace=solve(value))});
      if(!result.ok)return freeze({ok:false,code:result.code,reason:result.reason,events:[]});
      need(stand(result.actor).ok,'ROOM_BUNDLE_NATIVE_ACCEPTED_POSE','/actor');
      return freeze(data({...result,contextId:definition.contextId,bindingId:definition.bindingId,sourcePermissionEvaluated:false,sourceEntryBound:false,
        ...(trace?.ok?{motion:{contextId:definition.contextId,bindingId:definition.bindingId,worldId:world.id,actorRevision:result.actor.revision,segments:trace.segments,guardWork:trace.guardWork}}:{})}));
    }
  });
}
export function createL3RoomBundleNativeProbe(input,expectedContextId){return nativeProbe(validateL3RoomBundleNativeDefinition(input,expectedContextId));}

export function createL3RoomBundleNativeCheckpoint(input,actor,expectedContextId){
  const definition=validateL3RoomBundleNativeDefinition(input,expectedContextId),checked=nativeProbe(definition).stand(actor);need(checked.ok,'ROOM_BUNDLE_NATIVE_CHECKPOINT_ACTOR','/actor');
  const body={schemaVersion:1,profile:L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE,contextId:definition.contextId,bindingId:definition.bindingId,definition,actor:checked.actor,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
  return freeze(data({...body,checkpointId:'l3-bundle-native-checkpoint:'+hashData(body)}));
}
export function validateL3RoomBundleNativeCheckpoint(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE,'ROOM_BUNDLE_NATIVE_CHECKPOINT_PROFILE','/');
  if(expectedContextId!==undefined)need(value.contextId===expectedContextId,'ROOM_BUNDLE_NATIVE_CONTEXT','/contextId');
  const expected=createL3RoomBundleNativeCheckpoint(value.definition,value.actor,expectedContextId);need(hashData(value)===hashData(expected),'ROOM_BUNDLE_NATIVE_CHECKPOINT_IDENTITY','/');return expected;
}
export const encodeL3RoomBundleNativeCheckpoint=(input,expectedContextId)=>canonical(validateL3RoomBundleNativeCheckpoint(input,expectedContextId));
export function decodeL3RoomBundleNativeCheckpoint(text,expectedContextId){need(typeof text==='string','ROOM_BUNDLE_NATIVE_TEXT','/');return validateL3RoomBundleNativeCheckpoint(text,expectedContextId);}
