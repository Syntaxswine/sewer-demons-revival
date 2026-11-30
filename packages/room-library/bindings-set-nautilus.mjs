// The optional native boundary imports public SDK packages only.
import {openWorld,serializeWorld,compileWorld,worldRequirements,assertWorldCompatible,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,interactionRequirements,walkActor} from '@nautilus-engine/core/interactions';
import {assertRequirements} from '@nautilus-engine/core/capabilities';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';
import {roomBindingSetNativeSpec,ROOM_BINDING_SET_NATIVE_PROFILE,ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE,ROOM_BINDING_SET_NATIVE_MOVEMENT} from './bindings-set-native-spec.mjs';
export {getRoomBindingNativeSet,ROOM_BINDING_SET_GEOMETRY_POLICY,ROOM_BINDING_SET_NATIVE_PROFILE,ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE,ROOM_BINDING_SET_NATIVE_MOVEMENT,ROOM_BINDING_SET_NATIVE_LIMITS,ROOM_BINDING_SET_NATIVE_STAGE,ROOM_BINDING_SET_NATIVE_AVAILABILITY,getRoomBindingSetNativeIdentity} from './bindings-set-native-spec.mjs';
import {exactDiscSegmentObstruction,bundleUnmatchedPort,squareSweep} from './bundle-native-geometry.mjs';
import {data,fields,need,freeze,hashData,hashBytes,canonical,overlap,ROOM_BODY_PROFILE,RoomLibraryError,point} from './data.mjs';
import {supportCovered} from './geometry.mjs';
import {isProxy,isNativeError} from 'node:util/types';

const bodyOptions=()=>({heightM:ROOM_BODY_PROFILE.heightM,radiusM:ROOM_BODY_PROFILE.radiusM,speedMps:ROOM_BODY_PROFILE.speedMps});
const consumer=freeze({id:'revival-source-binding-set-query',contractVersion:1,schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],capabilities:['nautilus-extended-height-v1','nautilus-world-aabb-v1','nautilus-standard-interactions-v1'].map(id=>({id,versions:[1]}))});
const cache=new Map(),samePoint=(a,b)=>['x','y','h'].every(k=>a[k]===b[k]),bad=(code,reason)=>({ok:false,code,reason});

function nativeGuards(definition){
 const g=definition.queryGeometry,work={pathChecks:0,coverageWork:0};return{work,check(actor,from,to){point(from,'/motion/from');point(to,'/motion/to');need(++work.pathChecks<=definition.limits.pathChecks,'ROOM_BINDING_SET_NATIVE_WORK','/motion');work.coverageWork+=g.supports.length*(2*g.supports.length+2)+g.blockers.length;need(work.coverageWork<=definition.limits.coverageWork,'ROOM_BINDING_SET_NATIVE_WORK','/motion');
 if(from.h!==to.h||!g.floors.some(f=>f.floorId===actor.floorId&&f.surfaceH===from.h))return bad('ROOM_BINDING_SET_NATIVE_FLOOR','A measured local floor must support this body.');
 if(!supportCovered(squareSweep(from,to,actor.radiusM),g.supports,actor.floorId,from.h))return bad('NO_SUPPORT','The complete square footprint needs finite measured support.');
 const obstructionId=exactDiscSegmentObstruction(from,to,actor.radiusM,actor.heightM,g.blockers);return obstructionId?{...bad('BLOCKED','The body meets measured construction.'),obstructionId}:{ok:true};}};
}
export function compileRoomBindingSetNative(options={}){
 const spec=roomBindingSetNativeSpec(options);if(cache.has(spec.contextId))return cache.get(spec.contextId);
 const world=openWorld(spec.world),encodedWorld=serializeWorld(world),interactions=createInteractionState({worldId:world.id}),requirements=[worldRequirements(world),interactionRequirements(interactions)];
 need(Buffer.byteLength(encodedWorld)<=WORLD_CONTRACT.limits.bytes&&world.surfaces.length<=WORLD_CONTRACT.limits.surfaces&&world.floors.length<=WORLD_CONTRACT.limits.floors,'ROOM_BINDING_SET_NATIVE_WORLD_LIMITS','/world');
 assertWorldCompatible(world,consumer);const capabilityReports=requirements.map(r=>assertRequirements(r,consumer)),ordinary=createInteractionQueries(world,{movementProfile:ROOM_BINDING_SET_NATIVE_MOVEMENT.sdkProfile});ordinary.validateBindings(interactions);
 const guards=nativeGuards(spec),standing=spec.anchors.filter(a=>['standing','story'].includes(a.role));
 for(const a of standing){const actor=createInteractionActor({id:spec.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});need(guards.check(actor,actor.position,actor.position).ok&&ordinary.landing({actor,landing:{position:a.position,floorId:a.nativeFloorId,surfaceId:a.supportId}}).ok&&ordinary.walk({state:interactions,actor,from:a.position,to:a.position}).ok,'ROOM_BINDING_SET_NATIVE_ANCHOR','/anchors/'+a.anchorId);}
 const boxQueries=createInteractionQueries(world);boxQueries.validateBindings(interactions);
 const declaredLanes=spec.ports.filter(p=>p.kind==='walk').map(p=>{const from=spec.anchors.find(a=>a.anchorId===p.approachAnchorId).position,to={x:p.position.x-p.normal.x*p.clearWidthM/2,y:p.position.y-p.normal.y*p.clearWidthM/2,h:p.position.h},actor=createInteractionActor({id:p.nativeId+'.lane',position:from,floorId:p.nativeFloorId,radiusM:p.clearWidthM/2,heightM:p.clearHeightM,speedMps:ROOM_BODY_PROFILE.speedMps}),envelope=squareSweep(from,to,actor.radiusM,actor.heightM);
  need(supportCovered(envelope,spec.queryGeometry.supports,actor.floorId,from.h)&&!spec.queryGeometry.blockers.some(b=>overlap(envelope,b.bounds)),'ROOM_BINDING_SET_NATIVE_LANE','/ports/'+p.portId);
  need(boxQueries.landing({actor,landing:{position:from,floorId:actor.floorId,surfaceId:p.supportId}}).ok&&boxQueries.walk({state:interactions,actor,from,to}).ok&&boxQueries.walk({state:interactions,actor,from:to,to:from}).ok,'ROOM_BINDING_SET_NATIVE_LANE','/ports/'+p.portId);
  return{portId:p.portId,widthM:p.clearWidthM,heightM:p.clearHeightM,nativeFloorId:p.nativeFloorId,from,to,envelope,staticFullLaneChecked:true};
 });
 const body={...spec,world,encodedWorld,interactions,requirements,consumer,capabilityReports,providerEvidence:{worldSHA256:hashBytes(encodedWorld),worldBytes:Buffer.byteLength(encodedWorld),worldLimits:WORLD_CONTRACT.limits,surfaces:world.surfaces.length,floors:world.floors.length,staticBindingsValidated:true,standingAnchorsValidated:standing.length,declaredLanes,guardWork:guards.work}};
 const definition=freeze(data({...body,bindingId:'room-binding-set-native:'+hashData(body)}));if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(spec.contextId,definition);return definition;
}
export function validateRoomBindingSetNativeDefinition(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===ROOM_BINDING_SET_NATIVE_PROFILE,'ROOM_BINDING_SET_NATIVE_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.contextId===expectedContextId,'ROOM_BINDING_SET_NATIVE_CONTEXT','/contextId');
  const expected=compileRoomBindingSetNative(value.request);need(hashData(value)===hashData(expected),'ROOM_BINDING_SET_NATIVE_IDENTITY','/');return expected;
}
export const encodeRoomBindingSetNativeDefinition=(input,expectedContextId)=>canonical(validateRoomBindingSetNativeDefinition(input,expectedContextId));
export function decodeRoomBindingSetNativeDefinition(text,expectedContextId){need(typeof text==='string','ROOM_BINDING_SET_NATIVE_TEXT','/');return validateRoomBindingSetNativeDefinition(text,expectedContextId);}

function nativeProbe(definition){
  const {world,interactions}=definition,index=compileWorld(world),base=createInteractionQueries(world,{movementProfile:ROOM_BINDING_SET_NATIVE_MOVEMENT.sdkProfile});base.validateBindings(interactions);
  function actor(input){
    const a=openInteractionActor(data(input));
    need(a.id===definition.actorId&&a.traversal===null&&Object.entries(bodyOptions()).every(([k,v])=>a[k]===v),'ROOM_BINDING_SET_NATIVE_BODY','/actor');
    need(world.floors.some(f=>f.id===a.floorId&&f.elevationM===a.position.h),'ROOM_BINDING_SET_NATIVE_FLOOR','/actor');return a;
  }
  function stand(input){
    const a=actor(input),guard=nativeGuards(definition).check(a,a.position,a.position);if(!guard.ok)return freeze({...guard,events:[]});
    const landing=base.landing({actor:a,landing:{position:a.position,floorId:a.floorId}});if(!landing.ok)return freeze({...landing,events:[]});
    const checked=base.walk({state:interactions,actor:a,from:a.position,to:a.position});return freeze(data(checked.ok?{ok:true,actor:a}:{...checked,events:[]}));
  }
  function solve({state,actor:a,from,to}){
    if(bundleUnmatchedPort(definition,a,from,to))return bad('ROOM_BINDING_PORT_UNBOUND','The measured opening has no destination geometry.');
    const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:a.id,points:[from],radiusM:a.radiusM,minH:from.h,maxH:from.h+a.heightM});
    const bounds={min:{x:from.x-a.radiusM-reach,y:from.y-a.radiusM-reach,h:from.h},max:{x:from.x+a.radiusM+reach,y:from.y+a.radiusM+reach,h:from.h+a.heightM}};
    const obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds));if(obstacles.some(o=>contactOverlap(shape,o)))return bad('BLOCKED','The body overlaps measured construction.');
    const moved=moveWithContacts(shape,delta,obstacles),position={x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h};
    const segments=moved.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    need(segments.length<=ROOM_BINDING_SET_NATIVE_MOVEMENT.maxSolverSegments,'ROOM_BINDING_SET_NATIVE_SEGMENTS','/motion');
    need(segments.length?samePoint(segments[0].from,from)&&samePoint(segments.at(-1).to,position):samePoint(from,position),'ROOM_BINDING_SET_NATIVE_SEGMENT_ENDPOINTS','/motion');
    const guards=nativeGuards(definition);
    for(const [i,s] of segments.entries()){
      if(i)need(samePoint(segments[i-1].to,s.from),'ROOM_BINDING_SET_NATIVE_SEGMENT_CHAIN','/motion');
      if(bundleUnmatchedPort(definition,a,s.from,s.to))return bad('ROOM_BINDING_PORT_UNBOUND','The measured opening has no destination geometry.');
      const exact=guards.check(a,s.from,s.to);if(!exact.ok)return exact;
      const checked=base.walk({state,actor:a,from:s.from,to:s.to});if(!checked.ok)return checked;
    }
    const final=guards.check(a,position,position);if(!final.ok)return final;
    return{ok:true,position,distanceM:moved.distanceM,contacts:moved.contacts,segments,guardWork:guards.work};
  }
  return Object.freeze({definition,stand,
    actorAt(anchorId){
      need(typeof anchorId==='string','ROOM_BINDING_SET_NATIVE_ANCHOR','/anchor');const a=definition.anchors.find(a=>a.anchorId===anchorId&&['standing','story'].includes(a.role));need(a,'ROOM_BINDING_SET_NATIVE_ANCHOR','/anchor');
      const value=createInteractionActor({id:definition.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});need(stand(value).ok,'ROOM_BINDING_SET_NATIVE_ANCHOR','/anchor');return freeze(value);
    },
    walk(input,supplied){
      const a=actor(input),o=data(supplied);fields(o,['direction','seconds'],'/walk');fields(o.direction,['x','y'],'/walk/direction');
      need(Number.isFinite(o.direction.x)&&Number.isFinite(o.direction.y)&&Number.isFinite(Math.hypot(o.direction.x,o.direction.y)),'ROOM_BINDING_SET_NATIVE_DIRECTION','/direction');
      need(Number.isFinite(o.seconds)&&o.seconds>0&&o.seconds<=ROOM_BINDING_SET_NATIVE_MOVEMENT.maxInputSeconds,'ROOM_BINDING_SET_NATIVE_STEP','/seconds');
      const ready=stand(a);if(!ready.ok)return ready;let trace=null;
      const result=walkActor(interactions,a,o,{...base,move:value=>(trace=solve(value))});
      if(!result.ok)return freeze({ok:false,code:result.code,reason:result.reason,events:[]});
      need(stand(result.actor).ok,'ROOM_BINDING_SET_NATIVE_ACCEPTED_POSE','/actor');
      // Public walkActor can retain the exact old pose/revision for a small
      // solver displacement. That candidate is not admitted movement.
      const committed=!samePoint(a.position,result.actor.position);
      if(trace?.ok&&committed)need(trace.segments.length&&samePoint(trace.segments.at(-1).to,result.actor.position),'ROOM_BINDING_SET_NATIVE_SEGMENT_ENDPOINTS','/motion');
      return freeze(data({...result,contextId:definition.contextId,bindingId:definition.bindingId,sourcePermissionEvaluated:false,sourceEntryBound:false,
        ...(trace?.ok?{solverDiagnostic:{candidatePosition:trace.position,segments:trace.segments,committedPose:committed,scope:'raw-public-solver-candidate'}}:{}),
        ...(trace?.ok&&committed?{motion:{contextId:definition.contextId,bindingId:definition.bindingId,worldId:world.id,actorRevision:result.actor.revision,segments:trace.segments,guardWork:trace.guardWork}}:{})}));
    }
  });
}
export function createRoomBindingSetNativeProbe(input,expectedContextId){return nativeProbe(validateRoomBindingSetNativeDefinition(input,expectedContextId));}

export function createRoomBindingSetNativeCheckpoint(input,actor,expectedContextId){
  const definition=validateRoomBindingSetNativeDefinition(input,expectedContextId),checked=nativeProbe(definition).stand(actor);need(checked.ok,'ROOM_BINDING_SET_NATIVE_CHECKPOINT_ACTOR','/actor');
  const body={schemaVersion:1,profile:ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE,contextId:definition.contextId,bindingId:definition.bindingId,definition,actor:checked.actor,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
  return freeze(data({...body,checkpointId:'room-binding-set-native-checkpoint:'+hashData(body)}));
}
export function validateRoomBindingSetNativeCheckpoint(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE,'ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE','/');
  if(expectedContextId!==undefined)need(value.contextId===expectedContextId,'ROOM_BINDING_SET_NATIVE_CONTEXT','/contextId');
  const expected=createRoomBindingSetNativeCheckpoint(value.definition,value.actor,expectedContextId);need(hashData(value)===hashData(expected),'ROOM_BINDING_SET_NATIVE_CHECKPOINT_IDENTITY','/');return expected;
}
export const encodeRoomBindingSetNativeCheckpoint=(input,expectedContextId)=>canonical(validateRoomBindingSetNativeCheckpoint(input,expectedContextId));
export function decodeRoomBindingSetNativeCheckpoint(text,expectedContextId){need(typeof text==='string','ROOM_BINDING_SET_NATIVE_TEXT','/');return validateRoomBindingSetNativeCheckpoint(text,expectedContextId);}

function safeNativeError(value){let code='ROOM_BINDING_SET_NATIVE_REFUSED',path='/',message=code;if(!isProxy(value)&&isNativeError(value)){const own=k=>{const d=Object.getOwnPropertyDescriptor(value,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;},c=own('code');if(own('name')==='RoomLibraryError'&&typeof c==='string'&&c.length<=128&&/^[A-Z0-9_]+$/.test(c)){code=c;const p=own('path'),m=own('message');path=typeof p==='string'&&p.length<=2048?p:'/';message=typeof m==='string'&&m.length<=2048?m:c;}}return new RoomLibraryError(code,path,message);}
/** Common bounded restoration of the complete definition or admitted actor. */
export function validateRoomBindingSetNativeArtifact(value,expectedContextId){try{const v=data(value);if(v?.profile===ROOM_BINDING_SET_NATIVE_PROFILE)return validateRoomBindingSetNativeDefinition(v,expectedContextId);if(v?.profile===ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE)return validateRoomBindingSetNativeCheckpoint(v,expectedContextId);need(false,'ROOM_BINDING_SET_NATIVE_PROFILE');}catch(e){throw safeNativeError(e);}}
export const encodeRoomBindingSetNativeArtifact=(value,expectedContextId)=>canonical(validateRoomBindingSetNativeArtifact(value,expectedContextId));
export function decodeRoomBindingSetNativeArtifact(text,expectedContextId){need(typeof text==='string','ROOM_BINDING_SET_NATIVE_TEXT');return validateRoomBindingSetNativeArtifact(text,expectedContextId);}
/** Memory-only checkpoint replacement. No callback or source-state execution. */
export function createRoomBindingSetNativeStore(options={}){try{
 need(options&&!isProxy(options)&&[Object.prototype,null].includes(Object.getPrototypeOf(options))&&!Array.isArray(options),'PLAIN_DATA_REQUIRED');const detached=Object.create(null);for(const key of Reflect.ownKeys(options)){need(typeof key==='string'&&['saved','contextId'].includes(key),'PLAIN_DATA_REQUIRED');const d=Object.getOwnPropertyDescriptor(options,key);need(d.enumerable&&Object.hasOwn(d,'value'),'PLAIN_DATA_REQUIRED');detached[key]=d.value;}
 const contextId=detached.contextId;need(contextId===undefined||(typeof contextId==='string'&&contextId.length<=192),'ROOM_BINDING_SET_NATIVE_CONTEXT');const decode=text=>{const v=decodeRoomBindingSetNativeArtifact(text,contextId);need(v.profile===ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE,'ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE');return v;};let accepted=detached.saved===undefined||detached.saved===null?null:decode(detached.saved);
 const commit=make=>{try{const next=make();accepted=next;return freeze({ok:true,checkpoint:accepted});}catch(e){const error=safeNativeError(e);return freeze({ok:false,code:error.code,diagnostics:error.diagnostics});}};
 return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,load:text=>commit(()=>decode(text)),accept:(definition,actor)=>commit(()=>createRoomBindingSetNativeCheckpoint(definition,actor,contextId))});
 }catch(e){throw safeNativeError(e);}
}
