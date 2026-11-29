// TEST ONLY installed two-vault joining scenario. No game/source travel host.
import assert from 'node:assert/strict';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {compileReviewedRoomNative,validateRoomNativeDefinition} from 'sewer-demons-revival/room-library/nautilus';
import {serializeWorld} from '@nautilus-engine/core/world';
import {createInteractionActor,createInteractionState,createInteractionQueries} from '@nautilus-engine/core/interactions';
import {compileJoiningFixture,validateJoiningFixture,encodeJoiningFixture,decodeJoiningFixture,createJoiningProbe,encodeJoiningCheckpoint,decodeJoiningCheckpoint,originalPair,checkMating,checkSeam,rotate} from './joining-fixture.mjs';

const copy=structuredClone,near=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h)<1e-7,JSON.stringify({a,b}));
const refusal=(fn,expected)=>{let error;try{fn();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(expected)assert.equal(error.code,expected);return error.code;};
function reseal(v){v.encodedWorld=serializeWorld(v.world);v.providerEvidence.worldBytes=Buffer.byteLength(v.encodedWorld);const{fixtureId,...body}=v;v.fixtureId='fixture-vault-join:'+digestRoomData(body);return v;}
function rawLane(world,mating){
  const state=createInteractionState({worldId:world.id}),queries=createInteractionQueries(world),actor=createInteractionActor({id:'unaccepted-raw-sdk-lane',position:mating.fromApproach,floorId:mating.physicalFloorId,radiusM:.5,heightM:2.4,speedMps:2.4});
  return {landing:queries.landing({actor,landing:{position:mating.plane,floorId:actor.floorId}}),sweep:queries.walk({state,actor,from:mating.fromApproach,to:mating.toApproach})};
}
function shiftedB(f,gap){const world=copy(f.world),ids=new Set(f.reverseIds.filter(r=>r.kind==='surface'&&r.sourceRefs[0].instanceKey==='b').map(r=>r.nativeId));for(const s of world.surfaces)if(ids.has(s.id))for(const side of ['min','max']){s.bounds[side].x+=f.mating.normal.x*gap;s.bounds[side].y+=f.mating.normal.y*gap;}return world;}
function seamSolid(f,kind,deficit=.01){
  const world=copy(f.world),m=f.mating,axis=m.normal.x?'x':'y',other=axis==='x'?'y':'x',h=m.plane.h;
  const box={min:{...m.plane},max:{...m.plane}};
  box.min[axis]-=kind==='wall'?5e-10:.1;box.max[axis]+=kind==='wall'?5e-10:.1;box.min[other]-=.5;box.max[other]+=.5;
  box.min.h=kind==='wall'?h:h+m.heightM-deficit;box.max.h=kind==='wall'?h+.1:h+m.heightM+.1;
  world.surfaces.push({id:'negative.seam-'+kind,floorId:m.physicalFloorId,role:'solid',bounds:box,supports:false,supportFloorId:null});return world;
}

export function runJoiningScenario(){
  const checkpoints=[],cases=[],negatives=[];let inputs=0,totalSegments=0;
  function walk(probe,actor,direction,seconds=.25){
    const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});inputs++;assert.equal(canonicalRoomData(actor),before);assert.equal(r.events.length,0);
    if(!r.ok){assert.equal(r.motion,undefined);return r;}
    assert.equal(r.state.revision,0);assert.equal(r.actor.floorId,probe.fixture.mating.physicalFloorId);
    if(r.motion){const ss=r.motion.segments;assert.equal(r.motion.fixtureId,probe.fixture.fixtureId);assert.equal(r.motion.actorRevision,r.actor.revision);if(ss.length){near(ss[0].from,actor.position);near(ss.at(-1).to,r.actor.position);}for(let i=1;i<ss.length;i++)assert.deepEqual(ss[i].from,ss[i-1].to);assert.ok(Object.isFrozen(ss)&&ss.every(s=>Object.isFrozen(s.from)&&Object.isFrozen(s.to)));totalSegments+=ss.length;}
    return r;
  }
  function go(probe,initial,target){let actor=initial;const trace=[];while(Math.hypot(actor.position.x-target.x,actor.position.y-target.y)>1e-7){assert.ok(trace.length<100,'bounded real movement');const dx=target.x-actor.position.x,dy=target.y-actor.position.y,n=Math.hypot(dx,dy),r=walk(probe,actor,{x:dx/n,y:dy/n},Math.min(.25,n/2.4));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(Math.hypot(actor.position.x-r.actor.position.x,actor.position.y-r.actor.position.y)>1e-8);trace.push({from:actor.position,to:r.actor.position,seconds:Math.min(.25,n/2.4),direction:{x:dx/n,y:dy/n},motion:r.motion});actor=r.actor;}near(actor.position,target);return {actor,trace};}
  for(const quarterTurn of [0,1,2,3]){
    const f=compileJoiningFixture(quarterTurn),probe=createJoiningProbe(f),m=f.mating;
    assert.equal(f.world.floors.length,1);assert.equal(f.world.surfaces.length,366);assert.equal(f.world.entities.length,0);assert.equal(f.world.links.length,0);assert.equal(f.unmatchedPortIds.length,2);
    assert.equal(new Set(f.floorMapping.map(m=>m.originalNativeFloorId)).size,2);assert.equal(new Set(f.floorMapping.map(m=>m.physicalFloorId)).size,1);assert.ok(f.floorMapping.every(m=>m.localFloorId==='floor.dry-bay'));
    assert.ok(f.reverseIds.every(r=>r.nativeId.length<=96));assert.equal(new Set(f.reverseIds.map(r=>r.nativeId)).size,f.reverseIds.length);
    assert.equal(refusal(()=>validateRoomNativeDefinition(f)),'ROOM_NATIVE_PROFILE');
    const complete=encodeJoiningFixture(f);assert.equal(encodeJoiningFixture(decodeJoiningFixture(complete)),complete);
    assert.equal(f.encodedWorld,serializeWorld(decodeJoiningFixture(complete).world));
    const first=probe.actorAt('a','standing.centre'),last=probe.actorAt('b','standing.centre'),forward=[];
    let travel=go(probe,first,m.fromApproach);forward.push(...travel.trace);travel=go(probe,travel.actor,m.plane);forward.push(...travel.trace);
    assert.deepEqual(travel.actor.position,m.plane,'actual SDK input must reach the exact seam, no pose edit');
    const seamActor=travel.actor,save=encodeJoiningCheckpoint(f,seamActor),restored=decodeJoiningCheckpoint(save),resume=createJoiningProbe(restored.fixture);
    assert.equal(encodeJoiningCheckpoint(restored.fixture,restored.actor),save);assert.deepEqual(restored.actor,seamActor);for(let n=0;n<3;n++)assert.equal(resume.stand(restored.actor).ok,true);
    const direct=createInteractionQueries(f.world,{movementProfile:'disc-slide-v1'}),landing=direct.landing({actor:seamActor,landing:{position:m.plane,floorId:m.physicalFloorId,surfaceId:f.ports.find(p=>p.nativeId===m.aPortId).supportId}});assert.equal(landing.ok,true);
    travel=go(resume,restored.actor,m.toApproach);forward.push(...travel.trace);travel=go(resume,travel.actor,last.position);forward.push(...travel.trace);near(travel.actor.position,last.position);
    const back=[];travel=go(resume,travel.actor,m.toApproach);back.push(...travel.trace);travel=go(resume,travel.actor,m.plane);back.push(...travel.trace);assert.deepEqual(travel.actor.position,m.plane);
    const backwards=decodeJoiningCheckpoint(encodeJoiningCheckpoint(f,travel.actor));travel=go(resume,backwards.actor,m.fromApproach);back.push(...travel.trace);travel=go(resume,travel.actor,first.position);back.push(...travel.trace);
    near(travel.actor.position,first.position);assert.ok(travel.actor.revision>seamActor.revision);checkpoints.push(restored);
    // Prove actual bent public solver segments still operate in the joined world.
    const offset=rotate({x:1.5,y:0},quarterTurn),wall=go(probe,first,{x:first.position.x+offset.x,y:first.position.y+offset.y,h:2}).actor,direction=rotate({x:.8,y:.6},quarterTurn),sliding=walk(probe,wall,direction);
    assert.equal(sliding.ok,true);assert.equal(sliding.motion.segments.length,2);assert.ok(sliding.movement.contacts.length>0);assert.equal(probe.stand(sliding.actor).ok,true);
    const rawMove=direct.move({state:f.interactions,actor:wall,from:wall.position,to:{x:wall.position.x+direction.x*.6,y:wall.position.y+direction.y*.6,h:2}});
    assert.equal(rawMove.ok,true);for(const key of ['position','distanceM','contacts'])assert.deepEqual(key==='position'?sliding.actor.position:sliding.movement[key],rawMove[key]);
    const ends=[];for(const port of f.ports.filter(p=>f.unmatchedPortIds.includes(p.nativeId))){const actor=probe.actorAt(port.instanceKey,port.approachAnchorId),r=walk(probe,actor,port.normal);assert.equal(r.code,'ROOM_PORT_UNBOUND');ends.push({instanceKey:port.instanceKey,portId:port.portId,from:actor.position,code:r.code});}
    cases.push({quarterTurn,fixtureId:f.fixtureId,worldId:f.world.id,body:f.body,movement:f.movement,sourceBindings:f.instances.map(i=>({instanceKey:i.instanceKey,definitionBindingId:i.definition.bindingId,geometryRef:i.definition.source.geometryRef,artistCommit:i.definition.source.artistCommit})),
      floorMapping:f.floorMapping,worldBytes:f.providerEvidence.worldBytes,surfaces:f.world.surfaces.length,reverseIdCount:f.reverseIds.length,seam:m,fullDeclaredLane:f.providerEvidence.seam,seamActor,forward,back,slide:{from:wall.position,to:sliding.actor.position,motion:sliding.motion,contacts:sliding.movement.contacts},unmatchedEnds:ends});

    const [a,b]=originalPair(quarterTurn),normal=m.normal,normalAxis=normal.x?'x':'y',opposite=(quarterTurn+2)%4;
    for(const gapM of [.01,1e-9]){
      const translation={...b.request.translation,x:b.request.translation.x+normal.x*gapM,y:b.request.translation.y+normal.y*gapM};
      const bad=compileReviewedRoomNative({quarterTurn,translation});assert.equal(refusal(()=>checkMating(a,bad)),'FIXTURE_MATING_PLANE');
      const world=shiftedB(f,gapM),raw=rawLane(world,m),observedGapM=(world.surfaces.find(s=>s.id===f.ports.find(p=>p.nativeId===m.bPortId).supportId).bounds[normal[normalAxis]>0?'min':'max'][normalAxis]-m.plane[normalAxis])*normal[normalAxis];
      assert.ok(observedGapM>0);if(gapM===1e-9){assert.equal(raw.landing.ok,true);assert.equal(raw.sweep.ok,true);}else assert.equal(raw.sweep.ok,false);
      const code=refusal(()=>checkSeam(world,m),'FIXTURE_SEAM_SUPPORT'),tampered=copy(f);tampered.world=world;
      assert.equal(refusal(()=>validateJoiningFixture(reseal(tampered))),code);
      negatives.push({quarterTurn,kind:'separated-unchanged-copies',requestedGapM:gapM,observedGapM,rawSdk:raw,matingCode:'FIXTURE_MATING_PLANE',exactGuardCode:code,selfResealedRestoreCode:code});
    }
    const sameFacing=compileReviewedRoomNative({quarterTurn:opposite,translation:a.request.translation});assert.equal(refusal(()=>checkMating(a,sameFacing)),'FIXTURE_MATING_NORMAL');
    const lateral={...b.request.translation,x:b.request.translation.x-normal.y*.01,y:b.request.translation.y+normal.x*.01};assert.equal(refusal(()=>checkMating(a,compileReviewedRoomNative({quarterTurn,translation:lateral}))),'FIXTURE_MATING_PLANE');
    negatives.push({quarterTurn,kind:'same-facing-normal',code:'FIXTURE_MATING_NORMAL'},{quarterTurn,kind:'lateral-plane-misalignment',code:'FIXTURE_MATING_PLANE'});
    for(const [declaration,code]of [[{widthM:.5,heightM:2.4},'FIXTURE_MATING_WIDTH'],[{widthM:1,heightM:2.39},'FIXTURE_MATING_HEADROOM']]){assert.equal(refusal(()=>checkMating(a,b,declaration)),code);negatives.push({quarterTurn,kind:'mismatched-declared-lane',declaration,code});}
    for(const [kind,deficitM,expected]of [['wall',.01,'FIXTURE_SEAM_BLOCKED'],['headroom',.01,'FIXTURE_SEAM_HEADROOM'],['headroom',1e-9,'FIXTURE_SEAM_HEADROOM']]){
      const world=seamSolid(f,kind,deficitM),raw=rawLane(world,m),v=copy(f);v.world=world;
      assert.equal(refusal(()=>checkSeam(world,m)),expected);assert.equal(refusal(()=>validateJoiningFixture(reseal(v))),expected);
      assert.equal(raw.sweep.ok,kind==='headroom'&&deficitM===1e-9);
      negatives.push({quarterTurn,kind:'fault-injected-'+kind,requestedHeadroomDeficitM:kind==='headroom'?deficitM:null,rawSdk:raw,exactGuardCode:expected,selfResealedRestoreCode:expected});
    }
  }
  const f=checkpoints[0].fixture,base=copy(f);
  for(const index of [0,1]){const v=copy(f),d=v.instances[index].definition;d.world.surfaces.pop();const{bindingId,...body}=d;d.bindingId='room-native:'+digestRoomData(body);negatives.push({kind:'resealed-original-definition',instanceIndex:index,code:refusal(()=>validateJoiningFixture(reseal(v)),'ROOM_NATIVE_IDENTITY')});}
  for(const [kind,mutate]of [['missing-original',v=>v.instances.pop()],['floor-map',v=>v.floorMapping[1].physicalFloorId=v.instances[1].definition.floorMapping[0].nativeFloorId],['reverse-source',v=>v.reverseIds[0].sourceRefs.pop()],['body',v=>v.body.heightM=1.7],['movement',v=>v.movement.sdkProfile='legacy-box-stop-v1'],['guard-weakening',v=>v.guards.supportToleranceM=1e-7],['source-authority',v=>v.guarantees.sourceEntryBound=true],['unmatched-ends',v=>v.unmatchedPortIds=[]],['saved-mating-width',v=>v.mating.widthM=.5],['world-away-from-seam',v=>v.world.surfaces.splice(0,1)]]){
    const v=copy(f);mutate(v);negatives.push({kind:'resealed-'+kind,code:refusal(()=>validateJoiningFixture(reseal(v)))});
  }
  {const v=copy(f);v.encodedWorld+=' ';const{fixtureId,...body}=v;v.fixtureId='fixture-vault-join:'+digestRoomData(body);negatives.push({kind:'resealed-world-encoding',code:refusal(()=>validateJoiningFixture(v),'FIXTURE_WORLD_ENCODING')});}
  const snapshot=checkpoints[0],saved=canonicalRoomData(snapshot);
  for(const [kind,mutate]of [['context',v=>v.context.worldId='other-world'],['context-extra',v=>v.context.extra='unsupported'],['body',v=>v.actor.radiusM=.2],['floor',v=>v.actor.floorId=v.fixture.instances[1].definition.floorMapping[0].nativeFloorId],['unsupported-pose',v=>v.actor.position=v.fixture.ports.find(p=>v.fixture.unmatchedPortIds.includes(p.nativeId)).position]]){
    const v=copy(snapshot);mutate(v);const{checkpointId,...body}=v;v.checkpointId='fixture-seam-save:'+digestRoomData(body);negatives.push({kind:'resealed-checkpoint-'+kind,code:refusal(()=>decodeJoiningCheckpoint(v))});assert.equal(canonicalRoomData(snapshot),saved);
  }
  for(const input of [{...f,oversize:'x'.repeat(8_000_001)},JSON.stringify({...f,oversize:'x'.repeat(8_000_001)})])negatives.push({kind:typeof input==='string'?'oversize-fixture-json':'oversize-fixture-object',code:refusal(()=>decodeJoiningFixture(input),'DATA_BUDGET')});
  assert.equal(canonicalRoomData(f),canonicalRoomData(base));
  return {checkpoints,report:{schemaVersion:1,profile:'test-only-two-vault-joining-evidence-v1',scope:'installed-geometry-fixture-only',cases,negatives,
    totals:{properTurns:cases.length,directedOrdinaryBodyRoutes:cases.length*2,retainedSeamRestores:cases.length*2,fullDeclaredLaneSweeps:cases.length*2,fullDeclaredLaneLandings:cases.length*3,bentSlides:cases.length,unmatchedEndRefusals:cases.length*2,nativeInputs:inputs,actualSolverSegments:totalSegments,negativeCases:negatives.length},
    guarantees:{geometryCopiesOnly:true,canonicalPlacesAdded:0,campaignInstancesAdded:0,sourceEntryBound:false,itemsCreated:false,storyExecuted:false,publicSingleVaultValidatorUnchanged:true},
    limitations:['Test tools only; no public production bundle schema/runtime export.','Two unchanged selected query copies, not two canonical LimeVault places or invented neighbours.','Raw SDK reference tolerances may admit nanometre support/headroom defects; exact fixture guards refuse them.','Fault injections are negative untrusted worlds, never repaired/accepted fixture geometry.','No renderer, service-v2/measured-L3 import, campaign source trigger, gameplay or disk-durability proof.']}};
}
