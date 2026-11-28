// Optional actual-installed-core session tests. Test-only schema geometry is
// clearly separate from the actual A2 browser/package replay evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhoneSession} from '../../apps/hellmouth-playtest/session.mjs';
import {bindHellmouthDefinition} from '../../packages/hellmouth/runtime.mjs';
import {fixtureDefinition} from './runtime-fixture.mjs';
import {initialLife} from '../../packages/story/index.mjs';
import {checkpointRecord} from '../../apps/hellmouth-playtest/checkpoint.mjs';
const create=bindHellmouthDefinition(fixtureDefinition,{movementProfile:'disc-slide-v1'});
function memory(){let value=null;return {fail:false,closed:false,read:async()=>value,write(record){if(this.fail)throw Error('quota');value=record;return Promise.resolve();},replace(record){value=record;},close(){this.closed=true;},get value(){return value;}};}
const life=session=>JSON.parse(JSON.parse(session.nativeSave()).storySave).state.life;
function make(options={}){const store=options.checkpoints||memory(),session=createPhoneSession({createHost:create,checkpoints:store,seed:'phone-session',runId:'phone-session',life:initialLife({hp:2}),...options});return {session,store};}
function go(session,x,y){for(let n=0;n<256;n++){const p=session.read().view.pose.position,dx=x-p.x,dy=y-p.y,length=Math.hypot(dx,dy);if(length<1e-7){session.move({x:0,y:0});return;}session.move({x:-dx/length*.9999999999,y:dy/length*.9999999999});const result=session.step(Math.min(.1,length/2.4));assert.equal(result?.ok,true,JSON.stringify(result));}assert.fail('Bounded session approach');}
test('held movement uses explicit bounded input; pause/read/reset cannot replay it',async()=>{
  const {session}=make();await session.ready;const initial=session.nativeSave();for(let i=0;i<4;i++){session.read();session.step();}assert.equal(session.nativeSave(),initial);
  session.move({x:0,y:1});assert.equal(session.step().ok,true);session.setPaused('story',true);const paused=session.nativeSave();assert.equal(session.step(),null);session.setPaused('story',false);assert.equal(session.step(),null);assert.equal(session.nativeSave(),paused);
  const beforeLook=session.nativeSave();session.lookBy({dx:100,dy:100});assert.equal(session.nativeSave(),beforeLook);session.dispose();assert.equal(session.step(),null);
});
test('actual source hint/learning commits through current U2 offers while ordinary held movement survives',async()=>{
  const {session}=make();await session.ready;go(session,10.4,4);go(session,4,4);assert.equal(life(session).heardOfWord,true);assert.equal(life(session).deepTurns,35);
  const stale=session.read().view;session.move({x:.1,y:0});assert.equal(session.step().ok,true);const before=session.nativeSave();assert.equal(session.interact({actionId:'Hellmouth:learn-inscription',view:stale}).code,'STALE_OFFER');assert.equal(session.nativeSave(),before);
  assert.equal(session.interact({actionId:'Hellmouth:learn-inscription',view:session.read().view}).ok,true);assert.equal(life(session).mana,4);assert.equal(session.step().ok,true);
  const learned=session.nativeSave();assert.equal(session.interact({actionId:'Hellmouth:learn-inscription',view:session.read().view}).ok,false);assert.equal(session.nativeSave(),learned);session.dispose();
});
test('failed asynchronous checkpoint writes preserve earlier checkpoint and accepted RAM; load rewinds completely without entry replay',async()=>{
  const {session,store}=make();await session.ready;assert.equal((await session.saveCheckpoint()).ok,true);const saved=store.value;
  session.move({x:.3,y:0});session.step();const current=session.nativeSave();store.fail=true;assert.equal((await session.saveCheckpoint()).ok,false);assert.equal(store.value,saved);assert.equal(session.nativeSave(),current);assert.equal(session.read().checkpoint.available,true);assert.equal(session.read().checkpoint.status,'error');
  store.fail=false;assert.equal((await session.saveCheckpoint()).ok,true);assert.equal(store.value.nativeSave,current);
  store.replace(saved);assert.equal((await session.loadCheckpoint()).ok,true);assert.equal(session.nativeSave(),saved.nativeSave);assert.equal(life(session).deepTurns,5);assert.equal(session.step(),null);session.dispose();assert.equal(store.closed,true);
});
test('invalid native checkpoint leaves the current complete session and camera unchanged',async()=>{
  const {session,store}=make();await session.ready;session.lookBy({dx:100,dy:-50});const before=session.nativeSave(),look=session.read().look,bad=JSON.parse(before);bad.scene.world.surfaces.pop();store.replace(checkpointRecord(JSON.stringify(bad),{yaw:0,pitch:0}));
  assert.equal((await session.loadCheckpoint()).ok,false);assert.equal(session.nativeSave(),before);assert.deepEqual(session.read().look,look);session.dispose();
});
test('held stair continuation pauses/releases, checkpoints mid-route and never changes authored direction',async()=>{
  const {session}=make();await session.ready;go(session,2,4);go(session,2,8);go(session,4,8);const clock=life(session).deepTurns;
  assert.equal(session.interact({actionId:'stairs:flight-a',view:session.read().view}).ok,true);session.move({x:0,y:1});assert.equal(session.step().ok,true);assert.equal(session.read().view.pose.traversal.direction,1);
  session.setPaused('story',true);await session.saveCheckpoint();const saved=session.nativeSave();session.setPaused('story',false);assert.equal(session.step(),null);assert.equal(session.nativeSave(),saved);
  assert.equal((await session.loadCheckpoint()).ok,true);assert.equal(session.nativeSave(),saved);session.traverse({held:true,view:session.read().view});assert.equal(session.step().ok,true);session.traverse({held:false});const stopped=session.nativeSave();assert.equal(session.step(),null);assert.equal(session.nativeSave(),stopped);assert.equal(life(session).deepTurns,clock);session.dispose();
});
test('new run retires old offers/held input and retains current run on preparation failure',async()=>{
  const {session}=make({createHost:opts=>{if(opts.runId==='bad')throw Error('test generation failure');return create(opts);}});await session.ready;const old=session.read().view,before=session.nativeSave();assert.equal((await session.newRun({seed:'bad',runId:'bad'})).ok,false);assert.equal(session.nativeSave(),before);
  session.move({x:1,y:0});assert.equal((await session.newRun({seed:'new-world',runId:'new-run'})).ok,true);assert.equal(session.read().view.context.runId,'new-run');assert.equal(session.step(),null);const current=session.nativeSave();assert.equal(session.interact({actionId:'Hellmouth:learn-inscription',view:old}).code,'STALE_OFFER');assert.equal(session.nativeSave(),current);session.dispose();
});
test('static blocked input stays quiet until a deliberate input change; semantic refusal never becomes axis fallback',async()=>{
  const {session}=make();await session.ready;go(session,1.4,4);session.move({x:1,y:0});const before=session.nativeSave();assert.equal(session.step().code,'NO_SUPPORT');assert.equal(session.nativeSave(),before);for(let n=0;n<10;n++)assert.equal(session.step(),null);assert.equal(session.nativeSave(),before);session.move({x:0,y:1});assert.equal(session.step().ok,true);session.dispose();
});

test('look-only changes mark the checkpoint unsaved and notify without changing native state',async()=>{
  const observed=[],{session,store}=make({onChange:(_view,state)=>observed.push(state)});await session.ready;
  await session.saveCheckpoint();const before=session.nativeSave(),saved=store.value;
  assert.equal(session.read().checkpoint.status,'saved');session.lookBy({dx:25,dy:-20});
  assert.equal(session.nativeSave(),before);assert.equal(store.value,saved);assert.equal(life(session).deepTurns,5);
  assert.equal(session.read().checkpoint.status,'unsaved');assert.equal(session.read().feedback,null);assert.equal(observed.at(-1).checkpoint.status,'unsaved');
  assert.notDeepEqual(session.read().look,saved.look);
  await session.saveCheckpoint();assert.equal(session.read().checkpoint.status,'saved');assert.deepEqual(store.value.look,session.read().look);session.dispose();
});

test('look changed during a pending save stays unsaved when that earlier camera checkpoint completes',async()=>{
  let stored=null;const writes=[],store={read:async()=>stored,write(record){return new Promise(resolve=>writes.push(()=>{stored=record;resolve();}));}};
  const {session}=make({checkpoints:store});await session.ready;const native=session.nativeSave(),initialLook=session.read().look;
  const saving=session.saveCheckpoint();session.lookBy({dx:40,dy:0});const changed=session.read().look;
  writes.shift()();await saving;assert.equal(session.nativeSave(),native);assert.equal(session.read().checkpoint.status,'unsaved');
  assert.deepEqual(stored.look,initialLook);assert.match(session.read().feedback,/New changes are unsaved/);
  const latest=session.saveCheckpoint();writes.shift()();await latest;assert.equal(session.read().checkpoint.status,'saved');assert.deepEqual(stored.look,changed);session.dispose();
});

test('pause preserves untouched Continue data but checkpoints deliberate look-only input',async()=>{
  const seed=make();await seed.session.ready;const native=seed.session.nativeSave();seed.session.dispose();
  const previous=checkpointRecord(native,{yaw:.6,pitch:.2});let stored=previous,writes=0;
  const {session}=make({checkpoints:{read:async()=>stored,write:async record=>{writes++;stored=record;}}});await session.ready;
  assert.equal(session.read().checkpoint.available,true);assert.equal(session.read().checkpoint.status,'unsaved');
  for(let i=0;i<3;i++)session.read();session.lookBy({dx:0,dy:0});session.lookBy({dx:NaN,dy:0});
  session.setPaused('story',true);await Promise.resolve();assert.equal(writes,0);assert.equal(stored,previous);
  session.setPaused('story',false);session.lookBy({dx:0,dy:-40});const changed=session.read().look;
  session.setPaused('story',true);await session.saveCheckpoint();assert.equal(writes,1);assert.equal(stored.nativeSave,native);assert.deepEqual(stored.look,changed);
  assert.equal(session.read().checkpoint.status,'saved');session.dispose();
});
