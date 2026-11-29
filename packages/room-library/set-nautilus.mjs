// Separately identified per-form public SDK query pilot. Legacy adapter is unchanged.
import {openWorld,serializeWorld,compileWorld,worldRequirements,assertWorldCompatible,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,interactionRequirements,walkActor} from '@nautilus-engine/core/interactions';
import {assertRequirements} from '@nautilus-engine/core/capabilities';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';
import {roomSetNativeSpec} from './set-native-spec.mjs';
import {ROOM_SET_NATIVE_PROFILE,ROOM_SET_NATIVE_MOVEMENT} from './set-identity.mjs';
export {ROOM_SET_NATIVE_FORM_IDS,ROOM_SET_NATIVE_EXAMPLE,ROOM_SET_NATIVE_AVAILABILITY,getRoomNativeSetIdentity} from './set-identity.mjs';
import {data,fields,need,hashData,freeze,ROOM_BODY_PROFILE} from './data.mjs';
import {supportCovered} from './geometry.mjs';
export {ROOM_SET_NATIVE_PROFILE,ROOM_SET_NATIVE_MOVEMENT};
const consumer=freeze({id:'revival-six-set-form-query',contractVersion:1,
  schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],
  capabilities:['nautilus-extended-height-v1','nautilus-world-aabb-v1','nautilus-standard-interactions-v1'].map(id=>({id,versions:[1]}))});
const refusal=(code,reason)=>({ok:false,code,reason});
const rect=(from,to,radius)=>({min:{x:Math.min(from.x,to.x)-radius,y:Math.min(from.y,to.y)-radius,h:from.h},max:{x:Math.max(from.x,to.x)+radius,y:Math.max(from.y,to.y)+radius,h:from.h}});
export function compileReviewedRoomSetNative(options){
  const spec=roomSetNativeSpec(options),world=openWorld(spec.world),interactions=createInteractionState({worldId:world.id});
  const requirements=[worldRequirements(world),interactionRequirements(interactions)];
  assertWorldCompatible(world,consumer);const capabilityReports=requirements.map(r=>assertRequirements(r,consumer));
  const queries=createInteractionQueries(world,{movementProfile:ROOM_SET_NATIVE_MOVEMENT.sdkProfile});queries.validateBindings(interactions);
  const standing=spec.anchors.filter(a=>['standing','story'].includes(a.role));
  for(const anchor of standing){const support=spec.queryGeometry.supports.find(s=>s.id===anchor.supportId),actor=createInteractionActor({id:spec.actorId,position:anchor.position,floorId:support.floorId,...bodyOptions()});
    need(supportCovered(rect(anchor.position,anchor.position,actor.radiusM),spec.queryGeometry.supports,actor.floorId,anchor.position.h)&&queries.landing({actor,landing:{position:anchor.position,floorId:actor.floorId,surfaceId:anchor.supportId}}).ok&&queries.walk({state:interactions,actor,from:actor.position,to:actor.position}).ok,'ROOM_SET_NATIVE_ANCHOR','/anchors/'+anchor.anchorId);}
  const laneQueries=createInteractionQueries(world);laneQueries.validateBindings(interactions);
  const declaredLanes=spec.ports.filter(p=>p.kind==='walk').map(p=>{
    const approach=spec.anchors.find(a=>a.anchorId===p.approachAnchorId),support=spec.queryGeometry.supports.find(s=>s.id===p.supportId);
    const actor=createInteractionActor({id:p.nativeId+'.lane',position:approach.position,floorId:support.floorId,radiusM:p.clearWidthM/2,heightM:p.clearHeightM,speedMps:ROOM_BODY_PROFILE.speedMps});
    const safeEdge={x:p.position.x-p.normal.x*p.clearWidthM/2,y:p.position.y-p.normal.y*p.clearWidthM/2,h:p.position.h};
    need(laneQueries.landing({actor,landing:{position:actor.position,floorId:actor.floorId,surfaceId:p.supportId}}).ok&&laneQueries.walk({state:interactions,actor,from:actor.position,to:safeEdge}).ok,'ROOM_SET_NATIVE_DECLARED_LANE','/ports/'+p.portId);
    return {portId:p.portId,widthM:p.clearWidthM,heightM:p.clearHeightM,nativeFloorId:actor.floorId,approach:actor.position,safeEdge,fullSquareLaneChecked:true};
  });
  const encoded=serializeWorld(world),body={...spec,world,interactions,requirements,consumer,capabilityReports,
    providerEvidence:{worldBytes:Buffer.byteLength(encoded),worldLimits:WORLD_CONTRACT.limits,surfaces:world.surfaces.length,floors:world.floors.length,staticBindingsValidated:true,standingAnchorsValidated:standing.length,declaredLanes}};
  return freeze({...body,bindingId:'room-set-native:'+hashData(body)});
}
function bodyOptions(){return {heightM:ROOM_BODY_PROFILE.heightM,radiusM:ROOM_BODY_PROFILE.radiusM,speedMps:ROOM_BODY_PROFILE.speedMps};}
export function validateRoomSetNativeDefinition(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===ROOM_SET_NATIVE_PROFILE,'ROOM_SET_NATIVE_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.contextId===expectedContextId,'ROOM_SET_NATIVE_CONTEXT','/contextId');
  const expected=compileReviewedRoomSetNative(value.request);
  need(hashData(value)===hashData(expected),'ROOM_SET_NATIVE_IDENTITY','/','Restore the complete unchanged native definition and selected source context.');return expected;
}
export const encodeRoomSetNativeDefinition=(input,expectedContextId)=>JSON.stringify(validateRoomSetNativeDefinition(input,expectedContextId));
export const decodeRoomSetNativeDefinition=(input,expectedContextId)=>{need(typeof input==='string','ROOM_SET_NATIVE_TEXT_REQUIRED','/');return validateRoomSetNativeDefinition(input,expectedContextId);};

export function createRoomSetNativeProbe(input,expectedContextId){
  const definition=validateRoomSetNativeDefinition(input,expectedContextId),{world,interactions,queryGeometry:g}=definition,index=compileWorld(world);
  const base=createInteractionQueries(world,{movementProfile:ROOM_SET_NATIVE_MOVEMENT.sdkProfile});base.validateBindings(interactions);
  function checkedActor(input){
    const actor=openInteractionActor(data(input));
    need(actor.id===definition.actorId&&actor.traversal===null&&Object.entries(bodyOptions()).every(([key,value])=>actor[key]===value),'ROOM_SET_NATIVE_BODY','/actor');
    need(world.floors.some(f=>f.id===actor.floorId&&f.elevationM===actor.position.h),'ROOM_SET_NATIVE_FLOOR','/actor/floorId');return actor;
  }
  function exactSupport(actor,from,to){return supportCovered(rect(from,to,actor.radiusM),g.supports,actor.floorId,from.h);}
  function unmatedPort(actor,segment){
    for(const p of definition.ports){
      const support=g.supports.find(s=>s.id===p.supportId);if(support.floorId!==actor.floorId)continue;
      // A port plane is not a standing centre. Refuse a whole step before any
      // portion of its full foot crosses the unsupported outer collar edge.
      const signed=q=>(q.x-p.position.x)*p.normal.x+(q.y-p.position.y)*p.normal.y+actor.radiusM;
      const a=signed(segment.from),b=signed(segment.to);if(b<=0||b<=a)continue;
      const t=a<0?-a/(b-a):0,at={x:segment.from.x+(segment.to.x-segment.from.x)*t,y:segment.from.y+(segment.to.y-segment.from.y)*t};
      const lateral=Math.abs((at.x-p.position.x)*p.normal.y-(at.y-p.position.y)*p.normal.x);
      if(lateral<=p.clearWidthM/2+actor.radiusM)return p;
    }return null;
  }
  function solve({state,actor,from,to}){
    const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM});
    const bounds={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}};
    const obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds));
    const initial=obstacles.find(o=>contactOverlap(shape,o));if(initial)return refusal('BLOCKED','The body overlaps '+initial.id+'.');
    const moved=moveWithContacts(shape,delta,obstacles),segments=moved.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    for(const segment of segments){
      if(unmatedPort(actor,segment))return refusal('ROOM_PORT_UNBOUND','The measured collar has no connected destination geometry.');
      if(!exactSupport(actor,segment.from,segment.to))return refusal('NO_SUPPORT','The complete square footprint needs measured support.');
      const checked=base.walk({state,actor,from:segment.from,to:segment.to});if(!checked.ok)return checked;
    }
    return {ok:true,position:{x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h},distanceM:moved.distanceM,contacts:moved.contacts,segments};
  }
  function stand(input){
    const actor=checkedActor(input);if(!exactSupport(actor,actor.position,actor.position))return freeze(refusal('NO_SUPPORT','The complete square footprint needs measured support.'));
    const landing=base.landing({actor,landing:{position:actor.position,floorId:actor.floorId}});if(!landing.ok)return freeze(landing);
    const result=solve({state:interactions,actor,from:actor.position,to:actor.position});return freeze(data(result.ok?{ok:true,actor}:result));
  }
  return Object.freeze({definition,
    actorAt(anchorId){const a=definition.anchors.find(a=>a.anchorId===anchorId&&['standing','story'].includes(a.role));need(a,'ROOM_SET_NATIVE_ANCHOR','/anchorId');const s=g.supports.find(s=>s.id===a.supportId);
      const actor=createInteractionActor({id:definition.actorId,position:a.position,floorId:s.floorId,...bodyOptions()});need(stand(actor).ok,'ROOM_SET_NATIVE_ANCHOR','/anchorId');return freeze(actor);},
    stand,
    walk(input,options){
      const actor=checkedActor(input),o=data(options);fields(o,['direction','seconds'],'/walk');fields(o.direction,['x','y'],'/walk/direction');
      need(Number.isFinite(o.seconds)&&o.seconds>0&&o.seconds<=ROOM_SET_NATIVE_MOVEMENT.maxInputSeconds,'ROOM_SET_NATIVE_STEP','/walk/seconds');
      const ready=stand(actor);if(!ready.ok)return freeze({...ready,events:[]});let trace=null;
      const queries={...base,move:value=>{trace=solve(value);return trace;}};
      const result=walkActor(interactions,actor,o,queries);
      if(!result.ok)return freeze({ok:false,code:result.code,reason:result.reason,events:[]});
      return freeze(data({...result,bindingId:definition.bindingId,...(trace?.ok?{motion:{bindingId:definition.bindingId,actorRevision:result.actor.revision,segments:trace.segments}}:{})}));
    }
  });
}
