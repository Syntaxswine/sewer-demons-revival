// C6.7 FIRST interface/example gate: one actual non-Sump form, not six-form proof.
import assert from 'node:assert/strict';
import {compileReviewedRoomSetNative,createRoomSetNativeProbe,validateRoomSetNativeDefinition,encodeRoomSetNativeDefinition,decodeRoomSetNativeDefinition,ROOM_SET_NATIVE_EXAMPLE,ROOM_SET_NATIVE_FORM_IDS} from 'sewer-demons-revival/room-library/set/nautilus';
import {compileReviewedRoomFormNative,decodeRoomFormNativeDefinition} from 'sewer-demons-revival/room-library/forms/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {createInteractionActor,createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
const near=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h)<1e-7,JSON.stringify({a,b}));
function rejects(fn,expected){let e;try{fn();}catch(error){e=error;}assert.ok(e,'Expected refusal');if(expected)assert.equal(e.code,expected);return e.code;}
// The original early stage is replayed only with its exact retained archive.
// Current compatibility keeps its positive checkpoints, but labels a NEW report.
export function runSetNativeExample({stage='early'}={}){
  assert.ok(['early','complete-compatible'].includes(stage));
  const definition=compileReviewedRoomSetNative({archetypeId:ROOM_SET_NATIVE_EXAMPLE,quarterTurn:0,translation:{x:16,y:16,h:2}}),probe=createRoomSetNativeProbe(definition,definition.contextId);
  const traces=[],paths=[],negative=[],laneTrace=[];let inputs=0;
  function walk(actor,direction,seconds=.25){const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});inputs++;assert.equal(canonicalRoomData(actor),before);assert.deepEqual(r.events,[]);
    if(r.ok){assert.ok(Object.isFrozen(r.motion.segments));assert.equal(r.motion.bindingId,definition.bindingId);assert.equal(r.motion.actorRevision,r.actor.revision);if(r.motion.segments.length){near(r.motion.segments[0].from,actor.position);near(r.motion.segments.at(-1).to,r.actor.position);}for(let i=1;i<r.motion.segments.length;i++)near(r.motion.segments[i-1].to,r.motion.segments[i].from);assert.equal(probe.stand(r.actor).ok,true);}else assert.equal(r.motion,undefined);
    traces.push({from:actor,result:r});return r;
  }
  function to(actor,target){let n=0;while(Math.hypot(actor.position.x-target.x,actor.position.y-target.y)>1e-7){assert.ok(n++<40);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),r=walk(actor,{x:dx/len,y:dy/len},Math.min(.25,len/2.4));assert.equal(r.ok,true,JSON.stringify(r));actor=r.actor;}near(actor.position,target);return actor;}
  assert.equal(definition.world.surfaces.length,150);assert.equal(definition.floorMapping[0].localSurfaceH,0);assert.equal(definition.floorMapping[0].elevationM,2);assert.equal(definition.providerEvidence.declaredLanes[0].heightM,2.4);
  const nodes=definition.anchors.filter(a=>['standing','story'].includes(a.role));for(const a of nodes)for(const b of nodes)if(a!==b){const from=probe.actorAt(a.anchorId),final=to(from,b.position);paths.push({fromAnchorId:a.anchorId,toAnchorId:b.anchorId,stationary:canonicalRoomData(a.position)===canonicalRoomData(b.position),from,final});}
  const port=definition.ports[0],approach=definition.anchors.find(a=>a.anchorId===port.approachAnchorId),sdkBox=createInteractionQueries(definition.world);
  let lane=createInteractionActor({id:port.nativeId+'.lane',position:approach.position,floorId:definition.floorMapping[0].nativeFloorId,radiusM:.5,heightM:2.4,speedMps:2.4});
  const edge={x:port.position.x-port.normal.x*.5,y:port.position.y-port.normal.y*.5,h:port.position.h};
  for(const target of [edge,approach.position]){const dx=target.x-lane.position.x,dy=target.y-lane.position.y,len=Math.hypot(dx,dy),r=walkActor(definition.interactions,lane,{direction:{x:dx/len,y:dy/len},seconds:len/2.4},sdkBox);assert.equal(r.ok,true,JSON.stringify(r));laneTrace.push({from:lane,result:r});lane=r.actor;near(lane.position,target);}
  assert.equal(sdkBox.landing({actor:lane,landing:{position:port.position,floorId:lane.floorId}}).code,'NO_SUPPORT');rejects(()=>probe.stand(lane),'ROOM_SET_NATIVE_BODY');
  const moved=walk(probe.actorAt(port.approachAnchorId),{x:port.normal.x*(.29999/.6),y:port.normal.y*(.29999/.6)});assert.equal(moved.ok,true,JSON.stringify(moved));
  const saved=encodeRoomSetNativeDefinition(definition),restored=createRoomSetNativeProbe(saved,definition.contextId),actor=JSON.parse(JSON.stringify(moved.actor));assert.equal(restored.stand(actor).ok,true);assert.equal(encodeRoomSetNativeDefinition(restored.definition),saved);
  const boundaries=[];for(const magnitude of [.0001,1]){const before=canonicalRoomData(actor),r=restored.walk(actor,{direction:{x:port.normal.x*magnitude,y:port.normal.y*magnitude},seconds:.25});assert.equal(r.code,'ROOM_PORT_UNBOUND');assert.equal(r.motion,undefined);assert.deepEqual(r.events,[]);assert.equal(canonicalRoomData(actor),before);boundaries.push({magnitude,from:actor,result:r});}
  // The real north wall is reached by accepted ordinary walking before a bent
  // public disc solve. No pose or source state is edited to produce a slide.
  const centre=probe.actorAt('standing.centre'),slideStart=to(centre,{...centre.position,y:centre.position.y+.4}),slide=walk(slideStart,{x:1,y:1});assert.equal(slide.ok,true,JSON.stringify(slide));assert.ok(slide.motion.segments.length>=2);assert.ok(slide.movement.contacts.length>0);
  const source=definition.sourceContext;assert.deepEqual(source.sourceExits.find(e=>e.exitId==='TheChokedArch:exit:1').conditions,['not ($archCleared)']);assert.deepEqual(source.sourceExits.find(e=>e.exitId==='TheCounterweight:exit:0').conditions,[]);assert.deepEqual(definition.ports[0].sourceExitIds,['TheCounterweight:exit:0']);
  for(const [kind,edit]of [['set',v=>v.setIdentity.forms.pop()],['context-source',v=>v.sourceContext.sourceExits[0].conditions=[]],['world',v=>v.world.surfaces.pop()],['query',v=>v.queryGeometry.supports.pop()],['body',v=>v.body.radiusM=.2],['limits',v=>v.providerEvidence.worldLimits.bytes*=2],['claim',v=>v.guarantees.sourceEntryBound=true]]){const v=structuredClone(definition);edit(v);const{bindingId,...body}=v;v.bindingId='room-set-native:'+digestRoomData(body);negative.push({kind:'resealed-'+kind,code:rejects(()=>validateRoomSetNativeDefinition(v),'ROOM_SET_NATIVE_IDENTITY')});assert.equal(encodeRoomSetNativeDefinition(definition),saved);}
  negative.push({kind:'wrong-external-context',code:rejects(()=>decodeRoomSetNativeDefinition(saved,'wrong'),'ROOM_SET_NATIVE_CONTEXT')});
  const large=' '.repeat(8_000_001);negative.push({kind:'oversized-decoder',code:rejects(()=>decodeRoomSetNativeDefinition(large),'DATA_BUDGET')});negative.push({kind:'oversized-constructor',code:rejects(()=>createRoomSetNativeProbe(large),'DATA_BUDGET')});
  if(stage==='early')for(const archetypeId of ROOM_SET_NATIVE_FORM_IDS.filter(id=>id!==ROOM_SET_NATIVE_EXAMPLE))negative.push({kind:'deferred-other-form',archetypeId,code:rejects(()=>compileReviewedRoomSetNative({archetypeId}),'ROOM_SET_NATIVE_EVIDENCE_PENDING')});
  const sump=compileReviewedRoomFormNative({archetypeId:'dry-service-cell.sump-vaulted'});negative.push({kind:'old-sump-shape-new-decoder',code:rejects(()=>decodeRoomSetNativeDefinition(JSON.stringify(sump)),'ROOM_SET_NATIVE_PROFILE')});negative.push({kind:'new-set-shape-old-sump-decoder',code:rejects(()=>decodeRoomFormNativeDefinition(saved),'ROOM_FORM_NATIVE_PROFILE')});
  const checkpoints={schemaVersion:1,profile:'native-set-counterweight-example-checkpoints-v1',scope:'one-actual-interface-example-only',definition,paths,traces,laneTrace,restoredActor:actor,boundaries};
  const report={schemaVersion:1,profile:'native-set-counterweight-example-evidence-v1',scope:'one-actual-interface-example-only',setId:definition.setIdentity.setId,contextId:definition.contextId,bindingId:definition.bindingId,source:definition.source,sourceContext:definition.sourceContext,negative,
    totals:{actualForms:1,pathViews:paths.length,stationaryViews:paths.filter(p=>p.stationary).length,walkedViews:paths.filter(p=>!p.stationary).length,bodyInputs:inputs+boundaries.length,acceptedBodyInputs:inputs,refusedBodyInputs:boundaries.length,solverSegments:traces.filter(t=>t.result.ok).reduce((n,t)=>n+t.result.motion.segments.length,0),fullLaneWidthM:1,fullLaneHeightM:2.4,laneInputs:laneTrace.length,actualBentSlides:1,unmatchedPortRefusals:boundaries.length,completeRestores:1,negativeCases:negative.length},
    guarantees:{completeSetInputIdentified:true,completeSetNativeEvidence:false,sourceEntryBound:false,campaignPlacementProved:false,storyExecuted:false,renderedGeometryProved:false},limitations:['Counterweight example only; five other forms on the new entry explicitly refuse until interface review.','Source conditions/effects/machine reservation are immutable data, not executed gates, work, clock or items.','Full1m×2.4m box lane is a separate query actor. The human stays1.75m/r.25/speed2.4.','No assembly, source trigger, neighbour, v4/L6 geometry, renderer or Pages authority.']};
  if(stage==='complete-compatible'){
    report.profile='native-set-counterweight-current-compatibility-v1';
    report.scope='positive-first-checkpoint-compatibility-only';
    report.limitations[0]='Current six-form availability. The five deferred-form negatives belong only to the preserved early report/archive and were not asserted here.';
  }
  return {checkpoints,report};
}
