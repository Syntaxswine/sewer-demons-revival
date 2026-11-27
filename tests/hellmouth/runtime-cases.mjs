// Opt-in public-core tests: npm run test:hellmouth-kernel after offline core install.
// These test fixtures do not claim art correspondence or A2 clearance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixtureHost as create,fixtureDefinition} from './runtime-fixture.mjs';
import {bindHellmouthDefinition} from '../../packages/hellmouth/runtime.mjs';
import {initialLife} from '../../packages/story/index.mjs';
let serial=0;
const intent=(host,kind,payload,id=`probe-${serial++}`)=>{
  const s=host.snapshot(),{runId,worldId,mapId,bindingDigest}=s.context;
  return {commandId:id,runId,worldId,mapId,bindingDigest,stateRevision:s.stateRevision,kind,payload};
};
const walk=(host,x,y,seconds=.25)=>host.dispatch(intent(host,'walk',{direction:{x,y},seconds}));
function go(host,x,y) {
  for(let i=0;i<200;i++) {
    const p=host.snapshot().pose.position,dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy);
    if(len<1e-7)return;
    const r=walk(host,dx/len*.9999999999,dy/len*.9999999999,Math.min(.25,len/2.4));
    assert.equal(r.ok,true,JSON.stringify(r));
  }
  assert.fail('Fixture path exceeded its bound');
}
const interact=(host,actionId)=>host.dispatch(intent(host,'interact',{actionId}));
function finish(host) {for(let i=0;i<100;i++){if(host.snapshot().pose.motion==='idle')return;assert.equal(host.dispatch(intent(host,'advance-traversal',{seconds:.25})).ok,true);}assert.fail('Route did not finish');}
const make=(options={})=>create({seed:'kernel-proof',runId:'kernel-proof',...options});

test('kernel actual-engine walk commits original Arrivals effects with feet, retries and exact restore',()=>{
  const host=make({life:initialLife({hp:2})});go(host,10.4,4);
  assert.equal(host.snapshot().currentPlaceId,'place:TheArrivals');
  assert.equal(host.inspect().story.state.life.deepTurns,30);assert.equal(host.inspect().story.state.life.hp,12);
  const saved=host.save(),loaded=create({saved});assert.equal(loaded.save(),saved);
  for(let n=0;n<5;n++){loaded.inspect();loaded.snapshot();}assert.equal(loaded.save(),saved);
  go(loaded,9.6,4);assert.equal(loaded.inspect().story.state.life.sneakedOut,true);
  go(loaded,10.4,4);go(loaded,9.6,4);assert.equal(loaded.inspect().story.state.life.deepTurns,45);
  const cmd=intent(loaded,'walk',{direction:{x:-1,y:0},seconds:.25});assert.equal(loaded.dispatch(cmd).ok,true);
  const before=loaded.save();assert.equal(loaded.dispatch(cmd).retry,true);assert.equal(loaded.save(),before);
});
test('kernel source-gate and physical-range checks are fresh; learning grants once',()=>{
  const host=make();assert.equal(interact(host,'Hellmouth:learn-inscription').code,'INSCRIPTION_UNREADABLE');
  go(host,10.4,4);go(host,9.6,4);assert.equal(interact(host,'Hellmouth:learn-inscription').code,'ANCHOR_NOT_REACHED');
  go(host,4,4);assert.equal(interact(host,'Hellmouth:learn-inscription').events[0].manaGranted,4);
  assert.deepEqual(interact(host,'Hellmouth:learn-inscription').events,[]);assert.equal(host.inspect().story.state.life.mana,4);
});
test('kernel refused source entry rolls back candidate physical position and receipts',()=>{
  const host=make({life:initialLife({hp:2,deepTurns:999990,sealed:true})});go(host,9.8,4);
  const before=host.save(),r=walk(host,1,0);assert.equal(r.code,'LIFE_NUMBER');assert.equal(host.save(),before);
});
for(const policy of ['decline','throw','promise'])test(`kernel persistence ${policy} emits nothing and preserves whole accepted save`,()=>{
  let refuse=false;const host=make({life:initialLife({hp:2}),persist:()=>{if(!refuse)return true;if(policy==='throw')throw Error('test');return policy==='promise'?Promise.resolve(true):false;}});
  go(host,9.8,4);refuse=true;const before=host.save(),r=walk(host,1,0);assert.equal(r.ok,false);assert.deepEqual(r.events,[]);assert.equal(host.save(),before);
});
test('kernel context precedes receipt lookup across load, preserving current accepted run',()=>{
  const a=make(),b=make({runId:'other-run',seed:'other-world'}),cmd=intent(a,'walk',{direction:{x:1,y:0},seconds:.25},'same');
  assert.equal(a.dispatch(cmd).ok,true);assert.equal(a.load(b.save()).ok,true);const before=a.save();
  assert.equal(a.dispatch(cmd).code,'COMMAND_CONTEXT');assert.equal(a.save(),before);
  for(const change of [{mapId:'old-map'},{bindingDigest:'old-binding'}]){assert.equal(a.dispatch({...cmd,...change}).code,'COMMAND_CONTEXT');assert.equal(a.save(),before);}
});
test('kernel missing/redefined geometry, route and standing-body identity refuse atomically',()=>{
  const host=make(),before=host.save();
  for(const change of [s=>s.scene.world.surfaces.pop(),s=>s.definition.world.surfaces.pop(),s=>s.scene.interactions.stairs.pop(),s=>{s.scene.actor.heightM=1;},s=>{s.scene.actor.id='foreign';},s=>{s.scene.actor.position={x:0,y:0,h:4};}]) {
    const save=JSON.parse(before);change(save);const text=JSON.stringify(save);
    assert.equal(host.load(text).ok,false);assert.equal(host.save(),before);assert.throws(()=>create({saved:text}));
  }
});
test('kernel shared constructor/load decoder applies the same outer byte bound and version refusal',()=>{
  const host=make(),before=host.save(),save=JSON.parse(before);save.receipts=[{payload:'x'.repeat(8_100_000)}];const text=JSON.stringify(save);
  assert.throws(()=>create({saved:text}),{code:'SAVE_BUDGET'});assert.equal(host.load(text).code,'SAVE_BUDGET');assert.equal(host.save(),before);
  const old=JSON.stringify({kind:'revival-installed-headless-save',version:2});assert.throws(()=>create({saved:old}),{code:'SAVE_VERSION'});assert.equal(host.load(old).code,'SAVE_VERSION');
});
test('kernel actual public stair provider restores midroute and completes both flights in both directions',()=>{
  let host=make();go(host,2,4);go(host,2,8);go(host,4,8);const entryClock=host.inspect().story.state.life.deepTurns;
  for(const [route,direction] of [['flight-a',1],['flight-b',1],['flight-b',-1],['flight-a',-1]]) {
    assert.equal(interact(host,`stairs:${route}`).ok,true);assert.equal(host.snapshot().pose.traversal.direction,direction);
    assert.equal(walk(host,1,0).code,'IN_TRANSIT');assert.equal(host.dispatch(intent(host,'advance-traversal',{seconds:.25})).ok,true);
    const saved=host.save();host=create({saved});assert.equal(host.save(),saved);finish(host);
    assert.equal(host.inspect().story.state.life.deepTurns,entryClock);
  }
  go(host,2,8);go(host,2,4);assert.equal(host.snapshot().currentPlaceId,'place:Hellmouth');
});
test('kernel square footprint, floor edges and overhead obstruction use actual public geometry queries',()=>{
  for(const [position,direction,code] of [[{x:5.3,y:2,h:4},{x:1,y:0},'BLOCKED'],[{x:1.4,y:4,h:4},{x:-1,y:0},'NO_SUPPORT'],[{x:2.7,y:5.65,h:4},{x:1,y:0},'BLOCKED']]) {
    const host=make(),saved=JSON.parse(host.save());saved.scene.actor.position=position;assert.equal(host.load(JSON.stringify(saved)).ok,true);
    const before=host.save();assert.equal(walk(host,direction.x,direction.y).code,code);assert.equal(host.save(),before);
  }
});
test('unsupported-destination preflight uses actual SDK short-vector displacement before support queries',()=>{
  const createBoundaryHost=bindHellmouthDefinition({...fixtureDefinition,mapId:'test-only-capability-boundary',boundaries:[{id:'unbuilt-test-destination',floorId:'floor-2',point:{x:2,y:1.3,h:4},normal:{x:0,y:-1},bounds:{min:{x:1,y:1.3,h:4},max:{x:18,y:1.3,h:4}},unsupported:true,outwardDirection:1,actionId:'Hellmouth:exit:1'}]});
  for(const [position,direction,seconds,expected] of [[1.45,-.1,.25,true],[1.45,-.5,.25,false],[1.45,-1,.25,false],[1.3005,-1,.001,false]]) {
    const host=createBoundaryHost({seed:'boundary-proof',runId:'boundary-proof'});go(host,2,4);go(host,2,position);
    const before=host.save(),r=walk(host,0,direction,seconds);assert.equal(r.ok,expected,JSON.stringify(r));
    if(expected)assert.ok(Math.abs(host.snapshot().pose.position.y-(position+2.4*direction*seconds))<1e-7);
    else {assert.equal(r.code,'MAP_DESTINATION_UNSUPPORTED');assert.equal(host.save(),before);}
  }
});
