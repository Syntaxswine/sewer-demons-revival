// Frozen FIRST example scope: one directed real mate, not the native matrix.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileL3RoomBundleNative,createL3RoomBundleNativeProbe,encodeL3RoomBundleNativeDefinition,decodeL3RoomBundleNativeDefinition,createL3RoomBundleNativeCheckpoint,encodeL3RoomBundleNativeCheckpoint,decodeL3RoomBundleNativeCheckpoint,validateL3RoomBundleNativeDefinition} from 'sewer-demons-revival/room-library/bundles/nautilus';
import {createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
const hash=s=>createHash('sha256').update(s).digest('hex');
const refused=(make,code)=>{let error;try{make();}catch(e){error=e;}assert.ok(error);if(code)assert.equal(error.code,code);return{code:error.code,path:error.path};};

export function runL3BundleNativeFirst(){
  const definition=compileL3RoomBundleNative(),savedDefinition=encodeL3RoomBundleNativeDefinition(definition),probe=createL3RoomBundleNativeProbe(savedDefinition,definition.contextId);
  assert.equal(encodeL3RoomBundleNativeDefinition(decodeL3RoomBundleNativeDefinition(savedDefinition,definition.contextId)),savedDefinition);
  assert.equal(definition.world.surfaces.length,681);assert.equal(definition.world.floors.length,1);assert.equal(definition.floorMapping.length,4);
  assert.ok(definition.floorMapping.every(f=>f.localSurfaceH===0&&f.bundleSurfaceH===2&&f.elevationM===2&&f.nativeFloorIndex===0));
  assert.equal(definition.providerEvidence.declaredSeams.length,3);assert.ok(definition.providerEvidence.declaredSeams.every(s=>s.widthM===1&&s.heightM===2.4));
  const mate=definition.mates.find(m=>m.mateId==='hub-lime-return'),fromPort=definition.ports.find(p=>p.portId===mate.a.portId),toPort=definition.ports.find(p=>p.portId===mate.b.portId),toAnchor=definition.anchors.find(a=>a.anchorId===toPort.approachAnchorId),fromAnchor=definition.anchors.find(a=>a.anchorId===fromPort.approachAnchorId);
  const initial=probe.actorAt({instanceId:fromPort.instanceId,anchorId:fromAnchor.sourceAnchorId});assert.deepEqual(initial.position,fromAnchor.position);
  const traces=[];
  function to(activeProbe,actor,target){
    const before=canonicalRoomData(actor),dx=target.x-actor.position.x,dy=target.y-actor.position.y,distance=Math.hypot(dx,dy),options={direction:{x:dx/distance,y:dy/distance},seconds:distance/actor.speedMps};assert.ok(options.seconds<=.25);
    const result=activeProbe.walk(actor,options);assert.equal(result.ok,true,JSON.stringify(result));assert.deepEqual(result.events,[]);assert.equal(canonicalRoomData(actor),before);assert.deepEqual(result.actor.position,target);
    assert.equal(result.motion.contextId,definition.contextId);assert.equal(result.motion.bindingId,definition.bindingId);assert.equal(result.motion.actorRevision,result.actor.revision);assert.ok(Object.isFrozen(result.motion.segments));
    assert.deepEqual(result.motion.segments[0].from,actor.position);assert.deepEqual(result.motion.segments.at(-1).to,result.actor.position);
    for(let i=1;i<result.motion.segments.length;i++)assert.deepEqual(result.motion.segments[i-1].to,result.motion.segments[i].from);
    const raw=walkActor(definition.interactions,actor,options,createInteractionQueries(definition.world,{movementProfile:'disc-slide-v1'}));assert.equal(raw.ok,true);assert.deepEqual(raw.actor,result.actor);assert.deepEqual(raw.movement,result.movement);
    assert.equal(activeProbe.stand(result.actor).ok,true);traces.push({from:actor,options,result,literalPublicSdk:{actor:raw.actor,movement:raw.movement,events:raw.events}});return result.actor;
  }
  const seamActor=to(probe,initial,mate.position),checkpoint=createL3RoomBundleNativeCheckpoint(definition,seamActor,definition.contextId),savedCheckpoint=encodeL3RoomBundleNativeCheckpoint(checkpoint);
  const restored=decodeL3RoomBundleNativeCheckpoint(savedCheckpoint,definition.contextId);assert.equal(encodeL3RoomBundleNativeCheckpoint(restored),savedCheckpoint);assert.deepEqual(restored.actor,seamActor);
  const restoredProbe=createL3RoomBundleNativeProbe(restored.definition,definition.contextId),final=to(restoredProbe,restored.actor,toAnchor.position);
  const negative=[];
  negative.push({name:'wrong external context',...refused(()=>decodeL3RoomBundleNativeCheckpoint(savedCheckpoint,'other'),'ROOM_BUNDLE_NATIVE_CONTEXT')});
  for(const[name,edit]of [['source',v=>v.bundle.sourceAssociations[0].originalExit.conditions.push('invented')],['world',v=>v.world.surfaces.pop()],['reverse ID',v=>v.reverseIds[0].nativeId+='x'],['authority',v=>v.guarantees.sourceEntryBound=true]]){
    const changed=structuredClone(definition);edit(changed);const{bindingId,...body}=changed;changed.bindingId='l3-bundle-native:'+digestRoomData(body);negative.push({name:'resealed '+name,...refused(()=>validateL3RoomBundleNativeDefinition(changed),'ROOM_BUNDLE_NATIVE_IDENTITY')});
  }
  const badBody=structuredClone(seamActor);badBody.heightM=2;negative.push({name:'changed actor body',...refused(()=>createL3RoomBundleNativeCheckpoint(definition,badBody),'ROOM_BUNDLE_NATIVE_BODY')});
  assert.equal(encodeL3RoomBundleNativeDefinition(definition),savedDefinition);assert.equal(encodeL3RoomBundleNativeCheckpoint(checkpoint),savedCheckpoint);
  assert.ok(definition.bundle.sourceAssociations.every(s=>s.permissionStatus==='not-evaluated'&&!s.sourceEntryBound&&!s.effectsExecuted));assert.equal(definition.world.entities.length,0);assert.equal(definition.world.links.length,0);
  const report={schemaVersion:1,profile:'l3-bundle-native-first-evidence-v1',scope:'first-directed-seam-and-restore-only',contextId:definition.contextId,bindingId:definition.bindingId,source:definition.source,engineIdentity:definition.engineIdentity,
    definition:{bytes:Buffer.byteLength(savedDefinition),sha256:hash(savedDefinition)},checkpoint:{bytes:Buffer.byteLength(savedCheckpoint),sha256:hash(savedCheckpoint)},mateId:mate.mateId,fromInstanceId:fromPort.instanceId,toInstanceId:toPort.instanceId,initial,seamActor,final,traces,negative,
    totals:{completeWorldSurfaces:681,supports:20,blockers:661,explicitLocalFloorMaps:4,nativeFloors:1,nativeReverseIds:definition.reverseIds.length,matchedSeamsWalked:1,directionsWalked:1,bodyInputs:traces.length,actualSolverSegments:traces.reduce((n,t)=>n+t.result.motion.segments.length,0),staticFullLaneMeasurements:3,completeDefinitionRestore:true,completeCheckpointRestore:true,negativeCases:negative.length,sourceEvents:0},
    nativeMatrixComplete:false,remainingNativeMatrix:'pending',sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,campaignPlacementProved:false,renderedGeometryProved:false,
    limitations:['Frozen first example only: default proper transform and one hub-to-Lime mate direction. Other join directions, proper turns, bent slides, driven full lanes and broader contact/refusal matrix await this interface review.','Static full1x2.4m box measurements are separate from the ordinary1.75m/r.25 disc body.','Stateless admitted-pose validation is not authenticated traversal or source history. No source condition, clock, gate, mechanism, item or event executes.','All unmatched/low/wet/terminal/Crawl/external capabilities remain unbound; this is no rendered or campaign adoption.']};
  return{definition:savedDefinition,checkpoint:savedCheckpoint,report};
}
