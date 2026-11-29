// The optional native boundary imports public SDK packages only.
import {openWorld,serializeWorld,compileWorld,worldRequirements,assertWorldCompatible,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,interactionRequirements,walkActor} from '@nautilus-engine/core/interactions';
import {assertRequirements} from '@nautilus-engine/core/capabilities';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';
import {roomCatalogueFormNativeSpec,CATALOGUE_FORMS_NATIVE_PROFILE,CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE,CATALOGUE_FORMS_NATIVE_MOVEMENT} from './catalogue-form-native-spec.mjs';
export {CATALOGUE_FORMS_NATIVE_PROFILE,CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE,CATALOGUE_FORMS_NATIVE_MOVEMENT,CATALOGUE_FORMS_NATIVE_LIMITS,CATALOGUE_FORMS_NATIVE_STAGE,CATALOGUE_FORMS_NATIVE_COVERAGE,CATALOGUE_FORMS_NATIVE_AVAILABILITY,CATALOGUE_FORMS_NATIVE_EXAMPLE,getRoomCatalogueFormsNativeIdentity} from './catalogue-form-native-spec.mjs';
import {exactDiscSegmentObstruction,bundleUnmatchedPort,squareSweep} from './bundle-native-geometry.mjs';
import {data,fields,need,freeze,hashData,hashBytes,canonical,overlap,ROOM_BODY_PROFILE,RoomLibraryError,point} from './data.mjs';
import {supportCovered} from './geometry.mjs';

const bodyOptions=()=>({heightM:ROOM_BODY_PROFILE.heightM,radiusM:ROOM_BODY_PROFILE.radiusM,speedMps:ROOM_BODY_PROFILE.speedMps});
const consumer=freeze({id:'revival-measured-catalogue-form-query',contractVersion:1,schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],capabilities:['nautilus-extended-height-v1','nautilus-world-aabb-v1','nautilus-standard-interactions-v1'].map(id=>({id,versions:[1]}))});
const cache=new Map(),samePoint=(a,b)=>['x','y','h'].every(k=>a[k]===b[k]),bad=(code,reason)=>({ok:false,code,reason});

function nativeGuards(definition){
 const g=definition.queryGeometry,work={pathChecks:0,coverageWork:0};return{work,check(actor,from,to){point(from,'/motion/from');point(to,'/motion/to');need(++work.pathChecks<=definition.limits.pathChecks,'CATALOGUE_FORMS_NATIVE_WORK','/motion');work.coverageWork+=g.supports.length*(2*g.supports.length+2)+g.blockers.length;need(work.coverageWork<=definition.limits.coverageWork,'CATALOGUE_FORMS_NATIVE_WORK','/motion');
 if(from.h!==to.h||!g.floors.some(f=>f.floorId===actor.floorId&&f.surfaceH===from.h))return bad('CATALOGUE_FORMS_NATIVE_FLOOR','A measured local floor must support this body.');
 if(!supportCovered(squareSweep(from,to,actor.radiusM),g.supports,actor.floorId,from.h))return bad('NO_SUPPORT','The complete square footprint needs finite measured support.');
 const obstructionId=exactDiscSegmentObstruction(from,to,actor.radiusM,actor.heightM,g.blockers);return obstructionId?{...bad('BLOCKED','The body meets measured construction.'),obstructionId}:{ok:true};}};
}
export function compileRoomCatalogueFormNative(options={}){
 const spec=roomCatalogueFormNativeSpec(options);if(cache.has(spec.contextId))return cache.get(spec.contextId);
 const world=openWorld(spec.world),encodedWorld=serializeWorld(world),interactions=createInteractionState({worldId:world.id}),requirements=[worldRequirements(world),interactionRequirements(interactions)];
 need(Buffer.byteLength(encodedWorld)<=WORLD_CONTRACT.limits.bytes&&world.surfaces.length<=WORLD_CONTRACT.limits.surfaces&&world.floors.length<=WORLD_CONTRACT.limits.floors,'CATALOGUE_FORMS_NATIVE_WORLD_LIMITS','/world');
 assertWorldCompatible(world,consumer);const capabilityReports=requirements.map(r=>assertRequirements(r,consumer)),ordinary=createInteractionQueries(world,{movementProfile:CATALOGUE_FORMS_NATIVE_MOVEMENT.sdkProfile});ordinary.validateBindings(interactions);
 const guards=nativeGuards(spec),standing=spec.anchors.filter(a=>['standing','story'].includes(a.role));
 for(const a of standing){const actor=createInteractionActor({id:spec.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});need(guards.check(actor,actor.position,actor.position).ok&&ordinary.landing({actor,landing:{position:a.position,floorId:a.nativeFloorId,surfaceId:a.supportId}}).ok&&ordinary.walk({state:interactions,actor,from:a.position,to:a.position}).ok,'CATALOGUE_FORMS_NATIVE_ANCHOR','/anchors/'+a.anchorId);}
 const boxQueries=createInteractionQueries(world);boxQueries.validateBindings(interactions);
 const declaredLanes=spec.ports.filter(p=>p.kind==='walk').map(p=>{const from=spec.anchors.find(a=>a.anchorId===p.approachAnchorId).position,to={x:p.position.x-p.normal.x*p.clearWidthM/2,y:p.position.y-p.normal.y*p.clearWidthM/2,h:p.position.h},actor=createInteractionActor({id:p.nativeId+'.lane',position:from,floorId:p.nativeFloorId,radiusM:p.clearWidthM/2,heightM:p.clearHeightM,speedMps:ROOM_BODY_PROFILE.speedMps}),envelope=squareSweep(from,to,actor.radiusM,actor.heightM);
  need(supportCovered(envelope,spec.queryGeometry.supports,actor.floorId,from.h)&&!spec.queryGeometry.blockers.some(b=>overlap(envelope,b.bounds)),'CATALOGUE_FORMS_NATIVE_LANE','/ports/'+p.portId);
  need(boxQueries.landing({actor,landing:{position:from,floorId:actor.floorId,surfaceId:p.supportId}}).ok&&boxQueries.walk({state:interactions,actor,from,to}).ok&&boxQueries.walk({state:interactions,actor,from:to,to:from}).ok,'CATALOGUE_FORMS_NATIVE_LANE','/ports/'+p.portId);
  return{portId:p.portId,widthM:p.clearWidthM,heightM:p.clearHeightM,nativeFloorId:p.nativeFloorId,from,to,envelope,staticFullLaneChecked:true};
 });
 const body={...spec,world,encodedWorld,interactions,requirements,consumer,capabilityReports,providerEvidence:{worldSHA256:hashBytes(encodedWorld),worldBytes:Buffer.byteLength(encodedWorld),worldLimits:WORLD_CONTRACT.limits,surfaces:world.surfaces.length,floors:world.floors.length,staticBindingsValidated:true,standingAnchorsValidated:standing.length,declaredLanes,guardWork:guards.work}};
 const definition=freeze(data({...body,bindingId:'catalogue-form-native:'+hashData(body)}));if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(spec.contextId,definition);return definition;
}
export function validateRoomCatalogueFormNativeDefinition(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===CATALOGUE_FORMS_NATIVE_PROFILE,'CATALOGUE_FORMS_NATIVE_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.contextId===expectedContextId,'CATALOGUE_FORMS_NATIVE_CONTEXT','/contextId');
  const expected=compileRoomCatalogueFormNative(value.request);need(hashData(value)===hashData(expected),'CATALOGUE_FORMS_NATIVE_IDENTITY','/');return expected;
}
export const encodeRoomCatalogueFormNativeDefinition=(input,expectedContextId)=>canonical(validateRoomCatalogueFormNativeDefinition(input,expectedContextId));
export function decodeRoomCatalogueFormNativeDefinition(text,expectedContextId){need(typeof text==='string','CATALOGUE_FORMS_NATIVE_TEXT','/');return validateRoomCatalogueFormNativeDefinition(text,expectedContextId);}

function nativeProbe(definition){
  const {world,interactions}=definition,index=compileWorld(world),base=createInteractionQueries(world,{movementProfile:CATALOGUE_FORMS_NATIVE_MOVEMENT.sdkProfile});base.validateBindings(interactions);
  function actor(input){
    const a=openInteractionActor(data(input));
    need(a.id===definition.actorId&&a.traversal===null&&Object.entries(bodyOptions()).every(([k,v])=>a[k]===v),'CATALOGUE_FORMS_NATIVE_BODY','/actor');
    need(world.floors.some(f=>f.id===a.floorId&&f.elevationM===a.position.h),'CATALOGUE_FORMS_NATIVE_FLOOR','/actor');return a;
  }
  function stand(input){
    const a=actor(input),guard=nativeGuards(definition).check(a,a.position,a.position);if(!guard.ok)return freeze({...guard,events:[]});
    const landing=base.landing({actor:a,landing:{position:a.position,floorId:a.floorId}});if(!landing.ok)return freeze({...landing,events:[]});
    const checked=base.walk({state:interactions,actor:a,from:a.position,to:a.position});return freeze(data(checked.ok?{ok:true,actor:a}:{...checked,events:[]}));
  }
  function solve({state,actor:a,from,to}){
    if(bundleUnmatchedPort(definition,a,from,to))return bad('CATALOGUE_FORM_PORT_UNBOUND','The measured opening has no destination geometry.');
    const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:a.id,points:[from],radiusM:a.radiusM,minH:from.h,maxH:from.h+a.heightM});
    const bounds={min:{x:from.x-a.radiusM-reach,y:from.y-a.radiusM-reach,h:from.h},max:{x:from.x+a.radiusM+reach,y:from.y+a.radiusM+reach,h:from.h+a.heightM}};
    const obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds));if(obstacles.some(o=>contactOverlap(shape,o)))return bad('BLOCKED','The body overlaps measured construction.');
    const moved=moveWithContacts(shape,delta,obstacles),position={x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h};
    const segments=moved.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    need(segments.length<=CATALOGUE_FORMS_NATIVE_MOVEMENT.maxSolverSegments,'CATALOGUE_FORMS_NATIVE_SEGMENTS','/motion');
    need(segments.length?samePoint(segments[0].from,from)&&samePoint(segments.at(-1).to,position):samePoint(from,position),'CATALOGUE_FORMS_NATIVE_SEGMENT_ENDPOINTS','/motion');
    const guards=nativeGuards(definition);
    for(const [i,s] of segments.entries()){
      if(i)need(samePoint(segments[i-1].to,s.from),'CATALOGUE_FORMS_NATIVE_SEGMENT_CHAIN','/motion');
      if(bundleUnmatchedPort(definition,a,s.from,s.to))return bad('CATALOGUE_FORM_PORT_UNBOUND','The measured opening has no destination geometry.');
      const exact=guards.check(a,s.from,s.to);if(!exact.ok)return exact;
      const checked=base.walk({state,actor:a,from:s.from,to:s.to});if(!checked.ok)return checked;
    }
    const final=guards.check(a,position,position);if(!final.ok)return final;
    return{ok:true,position,distanceM:moved.distanceM,contacts:moved.contacts,segments,guardWork:guards.work};
  }
  return Object.freeze({definition,stand,
    actorAt(anchorId){
      need(typeof anchorId==='string','CATALOGUE_FORMS_NATIVE_ANCHOR','/anchor');const a=definition.anchors.find(a=>a.anchorId===anchorId&&['standing','story'].includes(a.role));need(a,'CATALOGUE_FORMS_NATIVE_ANCHOR','/anchor');
      const value=createInteractionActor({id:definition.actorId,position:a.position,floorId:a.nativeFloorId,...bodyOptions()});need(stand(value).ok,'CATALOGUE_FORMS_NATIVE_ANCHOR','/anchor');return freeze(value);
    },
    walk(input,supplied){
      const a=actor(input),o=data(supplied);fields(o,['direction','seconds'],'/walk');fields(o.direction,['x','y'],'/walk/direction');
      need(Number.isFinite(o.direction.x)&&Number.isFinite(o.direction.y)&&Number.isFinite(Math.hypot(o.direction.x,o.direction.y)),'CATALOGUE_FORMS_NATIVE_DIRECTION','/direction');
      need(Number.isFinite(o.seconds)&&o.seconds>0&&o.seconds<=CATALOGUE_FORMS_NATIVE_MOVEMENT.maxInputSeconds,'CATALOGUE_FORMS_NATIVE_STEP','/seconds');
      const ready=stand(a);if(!ready.ok)return ready;let trace=null;
      const result=walkActor(interactions,a,o,{...base,move:value=>(trace=solve(value))});
      if(!result.ok)return freeze({ok:false,code:result.code,reason:result.reason,events:[]});
      need(stand(result.actor).ok,'CATALOGUE_FORMS_NATIVE_ACCEPTED_POSE','/actor');
      // Public walkActor can retain the exact old pose/revision for a small
      // solver displacement. That candidate is not admitted movement.
      const committed=!samePoint(a.position,result.actor.position);
      if(trace?.ok&&committed)need(trace.segments.length&&samePoint(trace.segments.at(-1).to,result.actor.position),'CATALOGUE_FORMS_NATIVE_SEGMENT_ENDPOINTS','/motion');
      return freeze(data({...result,contextId:definition.contextId,bindingId:definition.bindingId,sourcePermissionEvaluated:false,sourceEntryBound:false,
        ...(trace?.ok&&committed?{motion:{contextId:definition.contextId,bindingId:definition.bindingId,worldId:world.id,actorRevision:result.actor.revision,segments:trace.segments,guardWork:trace.guardWork}}:{})}));
    }
  });
}
export function createRoomCatalogueFormNativeProbe(input,expectedContextId){return nativeProbe(validateRoomCatalogueFormNativeDefinition(input,expectedContextId));}

export function createRoomCatalogueFormNativeCheckpoint(input,actor,expectedContextId){
  const definition=validateRoomCatalogueFormNativeDefinition(input,expectedContextId),checked=nativeProbe(definition).stand(actor);need(checked.ok,'CATALOGUE_FORMS_NATIVE_CHECKPOINT_ACTOR','/actor');
  const body={schemaVersion:1,profile:CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE,contextId:definition.contextId,bindingId:definition.bindingId,definition,actor:checked.actor,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
  return freeze(data({...body,checkpointId:'catalogue-form-native-checkpoint:'+hashData(body)}));
}
export function validateRoomCatalogueFormNativeCheckpoint(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE,'CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE','/');
  if(expectedContextId!==undefined)need(value.contextId===expectedContextId,'CATALOGUE_FORMS_NATIVE_CONTEXT','/contextId');
  const expected=createRoomCatalogueFormNativeCheckpoint(value.definition,value.actor,expectedContextId);need(hashData(value)===hashData(expected),'CATALOGUE_FORMS_NATIVE_CHECKPOINT_IDENTITY','/');return expected;
}
export const encodeRoomCatalogueFormNativeCheckpoint=(input,expectedContextId)=>canonical(validateRoomCatalogueFormNativeCheckpoint(input,expectedContextId));
export function decodeRoomCatalogueFormNativeCheckpoint(text,expectedContextId){need(typeof text==='string','CATALOGUE_FORMS_NATIVE_TEXT','/');return validateRoomCatalogueFormNativeCheckpoint(text,expectedContextId);}

/** Atomic memory-only complete admitted-actor checkpoint. */
export function createRoomCatalogueFormNativeStore(supplied={}){
 need(supplied&&[Object.prototype,null].includes(Object.getPrototypeOf(supplied))&&Reflect.ownKeys(supplied).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(supplied,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(supplied,k),'value')),'PLAIN_DATA_REQUIRED','/store');fields(supplied,[],'/store',['saved','contextId']);
 const contextId=supplied.contextId;need(contextId===undefined||typeof contextId==='string','CATALOGUE_FORMS_NATIVE_CONTEXT','/contextId');let accepted=supplied.saved===undefined||supplied.saved===null?null:decodeRoomCatalogueFormNativeCheckpoint(supplied.saved,contextId);
 function commit(make){try{const candidate=make();accepted=candidate;return freeze({ok:true,checkpoint:accepted});}catch(e){const error=e instanceof RoomLibraryError?e:new RoomLibraryError('CATALOGUE_FORMS_NATIVE_REFUSED','/');return freeze({ok:false,code:error.code,diagnostics:error.diagnostics});}}
 return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,load:text=>commit(()=>decodeRoomCatalogueFormNativeCheckpoint(text,contextId)),accept:(definition,actor)=>commit(()=>createRoomCatalogueFormNativeCheckpoint(definition,actor,contextId))});
}
