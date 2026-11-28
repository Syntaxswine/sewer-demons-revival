// Optional installed-core tests. These small shapes are explicitly test-only;
// production correspondence is separately exercised against the accepted A2.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteractionActor,createInteractionState,createInteractionQueries} from '@nautilus-engine/core/interactions';
import {bindHellmouthDefinition} from '../../packages/hellmouth/runtime.mjs';
import {createHellmouthSlidingQueries} from '../../packages/hellmouth/sliding.mjs';
import {crossedPortals} from '../../packages/hellmouth/protocol.mjs';
import {fixtureDefinition} from './runtime-fixture.mjs';
import {initialLife} from '../../packages/story/index.mjs';
import {createHellmouthHost,createHellmouthSlidingHost} from '../../packages/hellmouth/nautilus.mjs';
import selectedMovement from '../../source/hellmouth-movement-selection.json' with {type:'json'};
import {createHash} from 'node:crypto';
import {canonical} from '../../packages/campaign/data.mjs';

const clone=value=>structuredClone(value),box=(x,y,h,X,Y,H)=>({min:{x,y,h},max:{x:X,y:Y,h:H}});
const bind=definition=>bindHellmouthDefinition(definition,{movementProfile:'disc-slide-v1'});
const options={seed:'c5-sliding',runId:'c5-sliding'};
let serial=0;
function command(host,kind,payload,id=`slide:${serial++}`) {
  const {context,stateRevision}=host.snapshot(),{runId,worldId,mapId,bindingDigest}=context;
  return {commandId:id,runId,worldId,mapId,bindingDigest,stateRevision,kind,payload};
}
const walk=(host,x,y,seconds=.25)=>host.dispatch(command(host,'walk',{direction:{x,y},seconds}));
function at(create,x,y,extra={}) {
  const host=create({...options,...extra}),save=JSON.parse(host.save());save.scene.actor.position={x,y,h:4};
  assert.equal(host.load(JSON.stringify(save)).ok,true);return host;
}
function query(world,from,delta) {
  const state=createInteractionState({worldId:world.id}),actor=createInteractionActor({id:'test-actor',position:from,floorId:'floor-2',heightM:1.75,radiusM:.25,speedMps:2.4});
  const value={state,actor,from,to:{x:from.x+delta.x,y:from.y+delta.y,h:from.h}};
  return {value,actual:createHellmouthSlidingQueries(world).move(value),sdk:createInteractionQueries(world,{movementProfile:'disc-slide-v1'}).move(value)};
}
test('opt-in uses the actual public contact solver: straight, tangent, head-on and closed corner',()=>{
  const world=clone(fixtureDefinition.world);
  world.surfaces.push({id:'corner',floorId:'floor-2',bounds:box(4,3,4,6.1,3.1,6.5),role:'solid',supports:false,supportFloorId:null});
  for(const [from,delta] of [[{x:4,y:4,h:4},{x:.4,y:0}],[{x:5.5,y:2,h:4},{x:.48,y:.24}],[{x:5.749999,y:2,h:4},{x:.6,y:0}],[{x:5.5,y:2.5,h:4},{x:.42,y:.42}]]) {
    const {actual,sdk}=query(world,from,delta);assert.equal(actual.ok,true,JSON.stringify(actual));assert.equal(sdk.ok,true);
    for(const key of ['position','distanceM','contacts'])assert.deepEqual(actual[key],sdk[key]);
    assert.ok(actual.segments.length<=4);assert.ok(actual.distanceM<=Math.hypot(delta.x,delta.y)+1e-7);
  }
  const slide=query(world,{x:5.5,y:2,h:4},{x:.48,y:.24}).actual;
  assert.ok(slide.position.x<5.75&&slide.position.y>2.125);assert.equal(slide.segments.length,2);
  const corner=query(world,{x:5.5,y:2.5,h:4},{x:.42,y:.42}).actual;
  assert.ok(corner.position.x<5.75&&corner.position.y<2.75);
});
test('square swept support refusal is atomic and overhead/secondary thin walls remain solid',()=>{
  const create=bind(fixtureDefinition),edge=at(create,1.4,4),before=edge.save();
  assert.equal(walk(edge,-1,0).code,'NO_SUPPORT');assert.equal(edge.save(),before);
  const overhead=at(create,2.9,5.65);assert.equal(walk(overhead,1,0).ok,true);
  assert.ok(overhead.snapshot().pose.position.x<3.25);
  const world=clone(fixtureDefinition.world);
  world.surfaces.push({id:'thin-second-wall',floorId:'floor-2',bounds:box(5.4,2.6,4,6.1,2.601,6.5),role:'solid',supports:false,supportFloorId:null});
  const result=query(world,{x:5.5,y:2,h:4},{x:.5,y:.59}).actual;
  assert.equal(result.ok,true);assert.ok(result.position.x<5.75&&result.position.y<2.35);
});
function bentDefinition({boundary=false}={}) {
  const def=clone(fixtureDefinition);def.mapId='test-only-bent-source-path';def.spawn.position={x:9.5,y:4,h:4};
  def.world.surfaces.push({id:'slide-source-wall',floorId:'floor-2',bounds:box(9.95,3,4,10.05,6,6.5),role:'solid',supports:false,supportFloorId:null});
  const portal={...def.passages[0],point:{x:9.5,y:4.1,h:4},normal:{x:0,y:1},bounds:box(9.60,4.1,4,9.68,4.1,4)};
  if(boundary)def.boundaries=[{...portal,id:'unbuilt-bent-boundary',unsupported:true,outwardDirection:1}];
  else def.passages=[portal,def.passages[1]];
  return def;
}
test('bent accepted segments commit the source entry a straight endpoint chord misses',()=>{
  const def=bentDefinition(),create=bind(def),host=create({...options,life:initialLife({hp:2})});
  const before=host.snapshot().pose.position,result=walk(host,.8,.6),after=host.snapshot().pose.position;
  assert.equal(result.ok,true,JSON.stringify(result));assert.equal(crossedPortals([def.passages[0]],before,after,'floor-2').length,0);
  assert.equal(host.snapshot().currentPlaceId,'place:TheArrivals');assert.equal(result.events.filter(e=>e.kind==='room-entered').length,1);
  assert.equal(host.inspect().story.state.life.deepTurns,30);assert.equal(host.inspect().story.state.life.hp,12);
  const saved=host.save(),restored=create({saved});assert.equal(restored.save(),saved);
  for(let n=0;n<3;n++)restored.snapshot();assert.equal(restored.save(),saved);
});
test('source refusal during an actual slide rolls back feet, source effects and receipts',()=>{
  const create=bind(bentDefinition()),host=create({...options,life:initialLife({hp:2,deepTurns:999990,sealed:true})}),before=host.save();
  const result=walk(host,.8,.6);assert.equal(result.code,'LIFE_NUMBER');assert.deepEqual(result.events,[]);assert.equal(host.save(),before);assert.equal(result.motion,undefined);
});
test('accepted motion is detached/frozen actual contiguous segments; refusal, retry and old context emit none',()=>{
  let refuse=true;const create=bind(bentDefinition()),host=create({...options,persist:()=>!refuse});
  const request=command(host,'walk',{direction:{x:.8,y:.6},seconds:.25}),before=host.snapshot().pose.position;
  assert.equal(host.dispatch(request).motion,undefined);refuse=false;
  const result=host.dispatch(request),snapshot=host.snapshot(),motion=result.motion;
  assert.equal(result.ok,true);assert.equal(motion.segments.length,2);assert.deepEqual(motion.context,snapshot.context);assert.equal(motion.stateRevision,snapshot.stateRevision);assert.equal(motion.commandId,request.commandId);
  assert.deepEqual(motion.segments[0].from,before);assert.deepEqual(motion.segments.at(-1).to,snapshot.pose.position);
  for(let i=1;i<motion.segments.length;i++)assert.deepEqual(motion.segments[i].from,motion.segments[i-1].to);
  assert.ok(Object.isFrozen(motion)&&Object.isFrozen(motion.segments)&&Object.isFrozen(motion.segments[0].to));
  const accepted=host.save();assert.throws(()=>{motion.segments[0].to.x=99;});assert.equal(host.save(),accepted);assert.equal(host.dispatch(request).motion,undefined);
  assert.equal(host.dispatch({...request,commandId:'old-context',runId:'another-run'}).motion,undefined);assert.equal(host.save(),accepted);
});
test('unbuilt-destination refusal checks the bent segments and never becomes another slide attempt',()=>{
  const create=bind(bentDefinition({boundary:true})),host=create(options),before=host.save();
  const result=walk(host,.8,.6);assert.equal(result.code,'MAP_DESTINATION_UNSUPPORTED');assert.deepEqual(result.events,[]);assert.equal(host.save(),before);
});
test('movement policy is durable identity; legacy C4 and sliding saves refuse each other',()=>{
  const old=createHellmouthHost(options),slide=createHellmouthSlidingHost(options);
  assert.equal(slide.snapshot().context.bindingDigest,selectedMovement.bindingDigest);
  assert.equal(JSON.parse(slide.save()).profile,selectedMovement.optInProfile);
  assert.notEqual(old.snapshot().context.bindingDigest,slide.snapshot().context.bindingDigest);
  for(const [host,foreign] of [[old,slide],[slide,old]]) {
    const before=host.save();assert.equal(host.load(foreign.save()).code,'SAVE_VERSION');assert.equal(host.save(),before);
    assert.equal(host.dispatch(command(foreign,'walk',{direction:{x:1,y:0},seconds:.05})).code,'COMMAND_CONTEXT');assert.equal(host.save(),before);
  }
});
test('declined persistence and legitimate retry keep complete accepted sliding state quiet',()=>{
  let refuse=false;const create=bind(bentDefinition()),host=create({...options,life:initialLife({hp:2}),persist:()=>!refuse});
  const request=command(host,'walk',{direction:{x:.8,y:.6},seconds:.25}),before=host.save();refuse=true;
  assert.equal(host.dispatch(request).code,'COMMIT_DECLINED');assert.equal(host.save(),before);
  refuse=false;assert.equal(host.dispatch(request).ok,true);const saved=host.save();assert.equal(host.dispatch(request).retry,true);assert.equal(host.save(),saved);
  const restored=create({saved});assert.equal(restored.dispatch(request).retry,true);assert.equal(restored.save(),saved);
});
test('round-corner movement admits a square-collision-rejected idle pose and restores it exactly',()=>{
  const create=bind(fixtureDefinition),host=at(create,5.5,3.5);
  assert.equal(walk(host,Math.SQRT1_2*.9999999999,-Math.SQRT1_2*.9999999999).ok,true);
  const scene=host.inspect().scene,p=scene.actor.position;
  assert.equal(createInteractionQueries(scene.world).sweep({state:scene.interactions,actor:scene.actor,from:p,to:p}).ok,false);
  const saved=host.save();assert.equal(create({saved}).save(),saved);assert.equal(host.load(saved).ok,true);assert.equal(host.save(),saved);
});
test('trusted dispatch exactly matches cold full validation across source entries, learning and all four stair directions',()=>{
  const full=bindHellmouthDefinition(fixtureDefinition,{movementProfile:'disc-slide-v1',candidateValidation:'full'});
  let fast=bind(fixtureDefinition)({...options,life:initialLife({hp:2})}),cold=full({...options,life:initialLife({hp:2})});
  const send=(kind,payload)=>{const request=command(fast,kind,payload);assert.deepEqual(fast.dispatch(request),cold.dispatch(request));assert.equal(fast.save(),cold.save());};
  const go=(x,y)=>{for(let n=0;n<200;n++){const p=fast.snapshot().pose.position,dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy);if(len<1e-7)return;send('walk',{direction:{x:dx/len*.9999999999,y:dy/len*.9999999999},seconds:Math.min(.25,len/2.4)});}assert.fail('cold parity route bound');};
  go(10.4,4);go(9.6,4);go(4,4);send('interact',{actionId:'Hellmouth:learn-inscription'});go(2,4);go(2,8);go(4,8);
  for(const route of ['flight-a','flight-b','flight-b','flight-a']) {
    send('interact',{actionId:`stairs:${route}`});send('advance-traversal',{seconds:.25});
    const saved=fast.save();fast=bind(fixtureDefinition)({saved});cold=full({saved});assert.equal(fast.save(),cold.save());
    for(let n=0;n<100&&fast.snapshot().pose.motion==='traversing';n++)send('advance-traversal',{seconds:.25});
    assert.equal(fast.snapshot().pose.motion,'idle');
  }
});
test('cached expected checksum is the exact complete canonical record; callbacks observe only accepted state',()=>{
  let accepted,host,refuse=false;
  const create=bind(bentDefinition());
  host=create({...options,life:initialLife({hp:2}),persist:({expected,save})=>{
    assert.equal(expected,createHash('sha256').update(canonical(JSON.parse(accepted))).digest('hex'));
    assert.equal(host.save(),accepted);assert.equal(host.dispatch(command(host,'walk',{direction:{x:0,y:1},seconds:.01})).code,'REENTRANT_COMMIT');
    if(refuse)return false;accepted=save;return true;
  }});accepted=host.save();
  assert.equal(walk(host,.8,.6).ok,true);assert.equal(host.save(),accepted);
  refuse=true;assert.equal(walk(host,0,1,.01).code,'COMMIT_DECLINED');assert.equal(host.save(),accepted);
});
test('optimized host still fully checks untrusted constructor/load geometry, body, receipts and common byte bound',()=>{
  const create=bind(fixtureDefinition),host=create(options),saved=host.save();
  for(const tamper of [s=>s.scene.world.surfaces.pop(),s=>s.definition.world.surfaces.pop(),s=>s.scene.interactions.stairs.pop(),s=>{s.scene.actor.radiusM=.1;},s=>{s.scene.actor.position.h+=.1;},s=>s.receipts.push({commandId:'fake'})]) {
    const value=JSON.parse(saved);tamper(value);const text=JSON.stringify(value);assert.equal(host.load(text).ok,false);assert.equal(host.save(),saved);assert.throws(()=>create({saved:text}));
  }
  const oversized=saved+' '.repeat(8_000_001);assert.equal(host.load(oversized).code,'SAVE_BUDGET');assert.equal(host.save(),saved);assert.throws(()=>create({saved:oversized}),{code:'SAVE_BUDGET'});
});
test('restored run swaps every accepted cache and rejects old-run input before receipts',()=>{
  const create=bind(fixtureDefinition),a=create(options),b=create({...options,runId:'new-run',seed:'new-world'});
  const old=command(a,'walk',{direction:{x:.1,y:0},seconds:.1});assert.equal(a.dispatch(old).ok,true);
  assert.equal(a.load(b.save()).ok,true);const saved=a.save();assert.equal(a.dispatch(old).code,'COMMAND_CONTEXT');assert.equal(a.save(),saved);
  const fresh=command(a,'walk',{direction:{x:.1,y:0},seconds:.1});assert.equal(a.dispatch(fresh).ok,true);assert.equal(a.snapshot().context.runId,'new-run');assert.equal(create({saved:a.save()}).save(),a.save());
});
for(const failure of ['throw','promise'])test(`optimized persistence ${failure} keeps session/checksum/source quiet`,()=>{
  let refuse=false;const create=bind(bentDefinition()),host=create({...options,persist:()=>{if(!refuse)return true;if(failure==='throw')throw Error('test');return Promise.resolve(true);}}),saved=host.save();refuse=true;
  const result=walk(host,.8,.6);assert.equal(result.ok,false);assert.deepEqual(result.events,[]);assert.equal(host.save(),saved);refuse=false;assert.equal(walk(host,.8,.6).ok,true);
});
