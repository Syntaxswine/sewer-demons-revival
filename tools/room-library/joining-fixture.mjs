// TEST ONLY. Two selected query shells, not a production bundle schema/export.
// The game package never packs this file. All engine imports are public.
import {compileReviewedRoomNative,validateRoomNativeDefinition,ROOM_NATIVE_MOVEMENT} from 'sewer-demons-revival/room-library/nautilus';
import {canonicalRoomData,digestRoomData,ROOM_BODY_PROFILE} from 'sewer-demons-revival/room-library';
import {openWorld,serializeWorld,compileWorld,worldRequirements,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,interactionRequirements,walkActor} from '@nautilus-engine/core/interactions';
import {assertRequirements} from '@nautilus-engine/core/capabilities';
import {contactShape,boundsContactShape,contactOverlap,moveWithContacts} from '@nautilus-engine/core/traversal';

export const FIXTURE_PROFILE='test-only-two-reviewed-vaults-v1';
export class JoiningFixtureError extends TypeError {constructor(code,message=code){super(message);this.name='JoiningFixtureError';this.code=code;}}
const need=(yes,code,message)=>{if(!yes)throw new JoiningFixtureError(code,message);};
const copy=value=>JSON.parse(canonicalRoomData(value));
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const fields=(v,keys)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),'FIXTURE_FIELDS');
export const rotate=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
const overlap=(a,b)=>['x','y','h'].every(k=>a.min[k]<b.max[k]&&a.max[k]>b.min[k]);
const bodyOptions=()=>({heightM:ROOM_BODY_PROFILE.heightM,radiusM:ROOM_BODY_PROFILE.radiusM,speedMps:ROOM_BODY_PROFILE.speedMps});
const footprint=(from,to,r)=>({min:{x:Math.min(from.x,to.x)-r,y:Math.min(from.y,to.y)-r,h:from.h},max:{x:Math.max(from.x,to.x)+r,y:Math.max(from.y,to.y)+r,h:from.h}});

export function originalPair(quarterTurn=0){
  need(Number.isInteger(quarterTurn)&&quarterTurn>=0&&quarterTurn<4,'FIXTURE_TURN');
  const offset=rotate({x:0,y:8},quarterTurn);
  return [compileReviewedRoomNative({quarterTurn,translation:{x:16,y:16,h:2}}),
    compileReviewedRoomNative({quarterTurn,translation:{x:16+offset.x,y:16+offset.y,h:2}})];
}

// Deliberately strict mating: zero plane/normal/lane tolerance. This accepts no
// repairs, new geometry, arbitrary lane narrowing or source passage authority.
export function checkMating(aInput,bInput,declaration={widthM:1,heightM:2.4}){
  const a=validateRoomNativeDefinition(aInput),b=validateRoomNativeDefinition(bInput),lane=copy(declaration);fields(lane,['widthM','heightM']);
  need(a.source.inputId===b.source.inputId&&a.engineIdentity.archiveSHA256===b.engineIdentity.archiveSHA256,'FIXTURE_SOURCE');
  need(a.floorMapping.length===1&&b.floorMapping.length===1,'FIXTURE_FLOOR_SCOPE');
  const ap=a.ports.find(p=>p.portId==='port.far'),bp=b.ports.find(p=>p.portId==='port.return');
  need(ap.kind==='walk'&&bp.kind==='walk','FIXTURE_PORT_KIND');
  need(['x','y','h'].every(k=>ap.position[k]===bp.position[k]),'FIXTURE_MATING_PLANE');
  need(ap.normal.x===-bp.normal.x&&ap.normal.y===-bp.normal.y,'FIXTURE_MATING_NORMAL');
  need(ap.clearWidthM===bp.clearWidthM&&lane.widthM===ap.clearWidthM,'FIXTURE_MATING_WIDTH');
  need(ap.clearHeightM===bp.clearHeightM&&lane.heightM===ap.clearHeightM,'FIXTURE_MATING_HEADROOM');
  need(a.floorMapping[0].surfaceH===b.floorMapping[0].surfaceH&&ap.position.h===a.floorMapping[0].surfaceH,'FIXTURE_MATING_FLOOR');
  need(!overlap(a.queryGeometry.bounds,b.queryGeometry.bounds),'FIXTURE_GEOMETRY_OVERLAP');
  return {definitions:[a,b],ports:[ap,bp],declaration:lane};
}

// Exact support union, independent of the SDK's declared reference tolerance.
// Partition into open x slabs and merge closed y intervals without an epsilon.
export function exactSupport(world,rect,floorId){
  const panels=world.surfaces.filter(s=>s.supports&&s.supportFloorId===floorId&&s.bounds.max.h===rect.min.h&&s.bounds.min.x<rect.max.x&&s.bounds.max.x>rect.min.x);
  const cuts=[...new Set([rect.min.x,rect.max.x,...panels.flatMap(s=>[Math.max(rect.min.x,s.bounds.min.x),Math.min(rect.max.x,s.bounds.max.x)])])].filter(x=>x>=rect.min.x&&x<=rect.max.x).sort((a,b)=>a-b);
  need(cuts.length*Math.max(1,panels.length)<=5_000_000,'FIXTURE_SUPPORT_WORK');
  for(let i=1;i<cuts.length;i++){
    const spans=panels.filter(s=>s.bounds.min.x<=cuts[i-1]&&s.bounds.max.x>=cuts[i]).map(s=>[s.bounds.min.y,s.bounds.max.y]).sort((a,b)=>a[0]-b[0]);
    let end=rect.min.y;for(const [a,b]of spans){if(a>end)break;end=Math.max(end,b);}if(end<rect.max.y)return false;
  }return true;
}

export function checkSeam(input,mating){
  const world=openWorld(input),rect=footprint(mating.fromApproach,mating.toApproach,mating.widthM/2);
  need(world.floors.some(f=>f.id===mating.physicalFloorId&&f.elevationM===rect.min.h),'FIXTURE_SEAM_FLOOR');
  need(exactSupport(world,rect,mating.physicalFloorId),'FIXTURE_SEAM_SUPPORT');
  const envelope={min:rect.min,max:{...rect.max,h:rect.min.h+mating.heightM}};
  for(const s of world.surfaces)if(overlap(envelope,s.bounds))need(false,s.bounds.min.h<rect.min.h+ROOM_BODY_PROFILE.heightM?'FIXTURE_SEAM_BLOCKED':'FIXTURE_SEAM_HEADROOM',s.id);
  const boxQueries=createInteractionQueries(world),state=createInteractionState({worldId:world.id});boxQueries.validateBindings(state);
  const lane=createInteractionActor({id:'fixture-lane-query',position:mating.fromApproach,floorId:mating.physicalFloorId,radiusM:mating.widthM/2,heightM:mating.heightM,speedMps:2.4});
  for(const position of [mating.fromApproach,mating.plane,mating.toApproach])need(boxQueries.landing({actor:lane,landing:{position,floorId:lane.floorId}}).ok,'FIXTURE_SDK_LANE_LANDING');
  for(const [from,to]of [[mating.fromApproach,mating.toApproach],[mating.toApproach,mating.fromApproach]])need(boxQueries.walk({state,actor:lane,from,to}).ok,'FIXTURE_SDK_LANE_SWEEP');
  return {widthM:mating.widthM,heightM:mating.heightM,envelope,exactSquareSupport:true,exactPositiveVolumeClearance:true,sdkBoxLandings:3,sdkDirectedBoxSweeps:2};
}

export function compileJoiningFixture(quarterTurn=0){
  const paired=checkMating(...originalPair(quarterTurn)),defs=paired.definitions;
  const context=digestRoomData({profile:FIXTURE_PROFILE,definitions:defs.map(d=>d.bindingId),declaration:paired.declaration,body:ROOM_BODY_PROFILE,movement:ROOM_NATIVE_MOVEMENT});
  const reverseIds=[],ids=new Map();
  const derived=(kind,key,sourceRefs=[])=>{const name=kind+':'+key;if(ids.has(name))return ids.get(name);const nativeId='rj.'+kind+'.'+digestRoomData({context,kind,key});need(!reverseIds.some(r=>r.nativeId===nativeId),'FIXTURE_ID_COLLISION');ids.set(name,nativeId);reverseIds.push({nativeId,kind,key,sourceRefs});return nativeId;};
  const ref=(i,id)=>{const r=defs[i].reverseIds.find(r=>r.nativeId===id);need(r,'FIXTURE_REVERSE_SOURCE');return {instanceKey:['a','b'][i],originalNativeId:id,localId:r.localId,sourceKind:r.kind,sourceIds:r.sourceIds};};
  const worldId=derived('world','joined-query',defs.map((d,i)=>ref(i,d.world.id))),physicalFloorId=derived('floor','common-physical-floor',defs.map((d,i)=>ref(i,d.floorMapping[0].nativeFloorId))),actorId=derived('actor','test-standing-body');
  const floorMapping=[],instances=[],surfaces=[],anchors=[],ports=[];
  for(const [i,d]of defs.entries()){
    const instanceKey=['a','b'][i],instanceId=derived('instance',instanceKey,[ref(i,d.world.id)]),surface=id=>derived('surface',instanceKey+':'+id,[ref(i,id)]);
    instances.push({instanceKey,instanceId,kind:'geometry-test-copy',definition:d,sourceEntryBound:false});
    floorMapping.push({instanceKey,instanceId,localFloorId:d.floorMapping[0].localFloorId,originalNativeFloorId:d.floorMapping[0].nativeFloorId,physicalFloorId,elevationM:d.floorMapping[0].surfaceH});
    surfaces.push(...d.world.surfaces.map(s=>({...s,id:surface(s.id),floorId:physicalFloorId,supportFloorId:s.supports?physicalFloorId:null})));
    anchors.push(...d.anchors.map(a=>({...a,instanceKey,nativeId:derived('anchor',instanceKey+':'+a.nativeId,[ref(i,a.nativeId)]),supportId:a.supportId===null?null:surface(a.supportId),floorId:physicalFloorId})));
    ports.push(...d.ports.map(p=>({...p,instanceKey,nativeId:derived('port',instanceKey+':'+p.nativeId,[ref(i,p.nativeId)]),supportId:surface(p.supportId),floorId:physicalFloorId,sourceEntryBound:false})));
  }
  const ap=ports.find(p=>p.instanceKey==='a'&&p.portId==='port.far'),bp=ports.find(p=>p.instanceKey==='b'&&p.portId==='port.return');
  const mating={aPortId:ap.nativeId,bPortId:bp.nativeId,plane:ap.position,normal:ap.normal,widthM:ap.clearWidthM,heightM:ap.clearHeightM,physicalFloorId,
    fromApproach:anchors.find(a=>a.instanceKey==='a'&&a.anchorId===ap.approachAnchorId).position,toApproach:anchors.find(a=>a.instanceKey==='b'&&a.anchorId===bp.approachAnchorId).position};
  const bounds=defs.map(d=>d.queryGeometry.bounds),world=openWorld({kind:'nautilus-extended-world',version:1,id:worldId,name:'TEST ONLY two reviewed vault copies',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(Math.max(...bounds.map(b=>b.max.x))+1),depthM:Math.ceil(Math.max(...bounds.map(b=>b.max.y))+1),minHeightM:Math.min(0,...bounds.map(b=>b.min.h)),heightM:Math.ceil(Math.max(...bounds.map(b=>b.max.h))+1)},
    floors:[{id:physicalFloorId,index:0,label:'Fixture common physical floor',elevationM:mating.plane.h}],surfaces,entities:[],links:[]});
  const interactions=createInteractionState({worldId}),requirements=[worldRequirements(world),interactionRequirements(interactions)],consumer=defs[0].consumer;
  const capabilityReports=requirements.map(r=>assertRequirements(r,consumer));createInteractionQueries(world,{movementProfile:ROOM_NATIVE_MOVEMENT.sdkProfile}).validateBindings(interactions);
  const encodedWorld=serializeWorld(world),body={schemaVersion:1,profile:FIXTURE_PROFILE,scope:'geometry-fixture-only',quarterTurn,instances,body:ROOM_BODY_PROFILE,movement:ROOM_NATIVE_MOVEMENT,
    actorId,floorMapping,reverseIds,anchors,ports,mating,unmatchedPortIds:ports.filter(p=>p!==ap&&p!==bp).map(p=>p.nativeId),world,encodedWorld,interactions,
    guards:{matingToleranceM:0,supportToleranceM:0,clearanceToleranceM:0,geometryRepair:false},
    providerEvidence:{worldBytes:Buffer.byteLength(encodedWorld),worldLimits:WORLD_CONTRACT.limits,capabilityReports,seam:checkSeam(world,mating)},
    guarantees:{geometryTestCopiesOnly:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,itemsCreated:false,storyExecuted:false}};
  return freeze({...body,fixtureId:'fixture-vault-join:'+digestRoomData(body)});
}

export function validateJoiningFixture(input){
  const v=copy(input);need(v.schemaVersion===1&&v.profile===FIXTURE_PROFILE&&v.scope==='geometry-fixture-only','FIXTURE_PROFILE');
  need(Array.isArray(v.instances)&&v.instances.length===2,'FIXTURE_ORIGINALS');checkMating(v.instances[0].definition,v.instances[1].definition);
  const expected=compileJoiningFixture(v.quarterTurn),world=openWorld(v.world);
  need(world.id===expected.world.id,'FIXTURE_WORLD_CONTEXT');need(serializeWorld(world)===v.encodedWorld,'FIXTURE_WORLD_ENCODING');checkSeam(world,expected.mating);
  createInteractionQueries(world,{movementProfile:ROOM_NATIVE_MOVEMENT.sdkProfile}).validateBindings(v.interactions);
  need(canonicalRoomData(v)===canonicalRoomData(expected),'FIXTURE_IDENTITY','Retain both unchanged original definitions and the complete exact fixture.');return freeze(v);
}
export const encodeJoiningFixture=input=>canonicalRoomData(validateJoiningFixture(input));
export const decodeJoiningFixture=input=>validateJoiningFixture(input);

export function createJoiningProbe(input){
  const fixture=validateJoiningFixture(input),{world,interactions}=fixture,index=compileWorld(world),base=createInteractionQueries(world,{movementProfile:ROOM_NATIVE_MOVEMENT.sdkProfile});
  base.validateBindings(interactions);
  function actorChecked(input){const actor=openInteractionActor(copy(input));need(actor.id===fixture.actorId&&actor.floorId===fixture.mating.physicalFloorId&&actor.position.h===fixture.mating.plane.h&&actor.traversal===null&&Object.entries(bodyOptions()).every(([k,v])=>actor[k]===v),'FIXTURE_BODY_CONTEXT');return actor;}
  function support(actor,from,to){return exactSupport(world,footprint(from,to,actor.radiusM),actor.floorId);}
  function solve({state,actor,from,to}){
    const delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM});
    const envelope={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}};
    const obstacles=index.queryBounds(envelope).surfaces.map(s=>boundsContactShape(s.id,s.bounds));if(obstacles.some(o=>contactOverlap(shape,o)))return {ok:false,code:'BLOCKED',reason:'A measured body contact blocks this fixture pose.'};
    const moved=moveWithContacts(shape,delta,obstacles),segments=moved.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));
    for(const s of segments){
      for(const p of fixture.ports.filter(p=>fixture.unmatchedPortIds.includes(p.nativeId))){
        const signed=v=>(v.x-p.position.x)*p.normal.x+(v.y-p.position.y)*p.normal.y+actor.radiusM,a=signed(s.from),b=signed(s.to);
        if(b<=0||b<=a)continue;const t=a<0?-a/(b-a):0,at={x:s.from.x+(s.to.x-s.from.x)*t,y:s.from.y+(s.to.y-s.from.y)*t};
        if(Math.abs((at.x-p.position.x)*p.normal.y-(at.y-p.position.y)*p.normal.x)<=p.clearWidthM/2+actor.radiusM)return {ok:false,code:'ROOM_PORT_UNBOUND',reason:'The unmatched fixture end has no destination geometry.'};
      }
      if(!support(actor,s.from,s.to))return {ok:false,code:'NO_SUPPORT',reason:'The complete square foot needs exact support.'};const r=base.walk({state,actor,from:s.from,to:s.to});if(!r.ok)return r;
    }
    return {ok:true,position:{x:from.x+moved.delta.x,y:from.y+moved.delta.y,h:from.h},distanceM:moved.distanceM,contacts:moved.contacts,segments};
  }
  function stand(input){const actor=actorChecked(input);if(!support(actor,actor.position,actor.position))return freeze({ok:false,code:'NO_SUPPORT'});const landing=base.landing({actor,landing:{position:actor.position,floorId:actor.floorId}});if(!landing.ok)return freeze(landing);const r=solve({state:interactions,actor,from:actor.position,to:actor.position});return freeze(copy(r.ok?{ok:true,actor}:r));}
  return Object.freeze({fixture,stand,
    actorAt(instanceKey,anchorId){const a=fixture.anchors.find(a=>a.instanceKey===instanceKey&&a.anchorId===anchorId&&['standing','story'].includes(a.role));need(a,'FIXTURE_ANCHOR');const actor=createInteractionActor({id:fixture.actorId,position:a.position,floorId:a.floorId,...bodyOptions()});need(stand(actor).ok,'FIXTURE_ANCHOR');return freeze(actor);},
    walk(input,options){const actor=actorChecked(input),o=copy(options);fields(o,['direction','seconds']);fields(o.direction,['x','y']);need(Number.isFinite(o.seconds)&&o.seconds>0&&o.seconds<=ROOM_NATIVE_MOVEMENT.maxInputSeconds,'FIXTURE_STEP');
      const ready=stand(actor);if(!ready.ok)return freeze({...ready,events:[]});let trace;
      const result=walkActor(interactions,actor,o,{...base,move:value=>{trace=solve(value);return trace;}});
      if(!result.ok)return freeze({ok:false,code:result.code,reason:result.reason,events:[]});return freeze(copy({...result,fixtureId:fixture.fixtureId,...(trace?.ok?{motion:{fixtureId:fixture.fixtureId,actorRevision:result.actor.revision,segments:trace.segments}}:{})}));}
  });
}

export function encodeJoiningCheckpoint(fixture,actor){const f=validateJoiningFixture(fixture),checked=createJoiningProbe(f).stand(actor);need(checked.ok,'FIXTURE_CHECKPOINT_POSE');const body={schemaVersion:1,profile:'test-only-joined-seam-checkpoint-v1',context:{fixtureId:f.fixtureId,worldId:f.world.id},fixture:f,actor:checked.actor};return canonicalRoomData({...body,checkpointId:'fixture-seam-save:'+digestRoomData(body)});}
export function decodeJoiningCheckpoint(input){const v=copy(input);fields(v,['schemaVersion','profile','context','fixture','actor','checkpointId']);fields(v.context,['fixtureId','worldId']);need(v.schemaVersion===1&&v.profile==='test-only-joined-seam-checkpoint-v1','FIXTURE_CHECKPOINT_PROFILE');const f=validateJoiningFixture(v.fixture);need(v.context.fixtureId===f.fixtureId&&v.context.worldId===f.world.id,'FIXTURE_CHECKPOINT_CONTEXT');const checked=createJoiningProbe(f).stand(v.actor);need(checked.ok,'FIXTURE_CHECKPOINT_POSE');const{checkpointId,...body}=v;need(checkpointId==='fixture-seam-save:'+digestRoomData(body),'FIXTURE_CHECKPOINT_IDENTITY');return freeze(v);}
