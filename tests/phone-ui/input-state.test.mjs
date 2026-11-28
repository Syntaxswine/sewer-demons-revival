import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhoneInputState } from '../../packages/phone-ui/input-state.mjs';
import { createWalkIntent } from '../../packages/location-view/index.mjs';
import { view, pointer as p } from './fixtures.mjs';
function setup(initial = view()) {
  const events = [];
  const ui = createPhoneInputState(Object.fromEntries(['onMove','onLook','onInteract','onTraverse','onControl'].map(key => [key,value => events.push({ key, value })])));
  ui.acceptView(initial);
  return { ui, events, initial };
}
const only = (events, key) => events.filter(event => event.key === key).map(event => event.value);

test('imports are headless; movement is camera-relative, finite, unit-bounded and explicitly released', () => {
  const { ui, events, initial } = setup();
  assert.equal(typeof globalThis.document, 'undefined');
  assert.ok(ui.pointerDown('move',p(1,50,50),{x:50,y:50,radius:52}));
  assert.equal(events.length,0);
  for (const [i,[x,y]] of [[90,10],[1000,500],[0,10000],[-81,-29],[50,50]].entries()) {
    ui.pointerMove(p(1,x,y));
    const vector=ui.snapshot().vector;
    assert.ok(Number.isFinite(vector.x)&&Number.isFinite(vector.y)&&Math.hypot(vector.x,vector.y)<=1);
    if (vector.x||vector.y) assert.equal(createWalkIntent(initial,{commandId:'phone:'+i,direction:vector,seconds:0.25}).ok,true);
  }
  ui.pointerMove(p(1,50,0));
  assert.ok(ui.snapshot().vector.y>0);
  ui.pointerUp(p(1,50,0));
  assert.deepEqual(only(events,'onMove').at(-1),{x:0,y:0});
});
test('simultaneous movement and CSS-pixel look have independent owners and cancellation', () => {
  const {ui,events}=setup();
  ui.pointerDown('move',p(1),{radius:52});ui.pointerMove(p(1,30,-30));
  assert.ok(ui.pointerDown('look',p(2,300,200)));
  assert.equal(ui.pointerDown('look',p(3,310,210)),false);
  ui.pointerMove(p(2,320,185));
  assert.deepEqual(only(events,'onLook'),[{dx:20,dy:-15}]);
  ui.pointerCancel(2);assert.equal(ui.snapshot().moving,true);
  ui.pointerMove(p(2,800,800));assert.equal(only(events,'onLook').length,1);
  ui.pointerCancel(1);assert.deepEqual(ui.snapshot().vector,{x:0,y:0});
});
test('mouse look/movement stay with Coder and a pointer cannot own two roles',()=>{
  const {ui}=setup();
  assert.equal(ui.pointerDown('look',p(1,10,10,'mouse')),false);
  assert.equal(ui.pointerDown('move',p(1,10,10,'mouse')),false);
  assert.ok(ui.pointerDown('move',p(2)));
  assert.equal(ui.pointerDown('look',p(2)),false);
});
test('only host-available actions activate, carrying the exact accepted view',()=>{
  const {ui,events,initial}=setup();
  for(const id of ['test:reach','test:destination','missing'])assert.equal(ui.activate('action',id),false);
  assert.equal(ui.activate('action','test:primer'),true);
  assert.deepEqual(only(events,'onInteract'),[{actionId:'test:primer',view:initial}]);
  assert.strictEqual(only(events,'onInteract')[0].view,initial);
});
test('ordinary movement renders preserve a tap and activate against the latest accepted view',()=>{
  const {ui,events}=setup();ui.pointerDown('move',p(1));ui.pointerMove(p(1,25,-25));
  ui.pointerDown('action',p(2,200,500),{key:'test:primer'});
  let latest;
  for(let n=1;n<=20;n++){latest=view(s=>{s.stateRevision+=n;s.pose.position.x+=n/10;});ui.acceptView(latest);}
  ui.pointerUp(p(2,200,500));
  assert.strictEqual(only(events,'onInteract')[0].view,latest);
  assert.equal(ui.snapshot().moving,true);
  assert.equal(only(events,'onMove').length,1);
});
test('new blocked or removed action feedback cancels pending activation',()=>{
  for(const remove of [false,true]){
    const {ui,events}=setup();ui.pointerDown('action',p(2),{key:'test:primer'});
    ui.acceptView(view(s=>{s.stateRevision++;if(remove)s.actions.shift();else s.actions[0].status='blocked';}));
    ui.pointerUp(p(2));assert.equal(only(events,'onInteract').length,0);
  }
});
for(const key of ['runId','worldId','mapId','bindingDigest','bodyProfileId'])test('new '+key+' cancels all prior gesture owners',()=>{
  const {ui,events,initial}=setup(view(()=>{},true));
  ui.pointerDown('move',p(1));ui.pointerMove(p(1,20,-20));ui.pointerDown('look',p(2));ui.pointerDown('traverse',p(3));
  const replacement=view(s=>{s.context[key]+=':next';},true);
  assert.equal(ui.acceptView(replacement).reset,true);
  assert.deepEqual(ui.snapshot().vector,{x:0,y:0});assert.equal(ui.snapshot().looking,false);
  const release=only(events,'onTraverse').at(-1);assert.equal(release.held,false);assert.strictEqual(release.view,initial);
  const count=events.length;ui.pointerMove(p(1,100,100));ui.pointerUp(p(3));assert.equal(events.length,count);
});
test('trusted rollback/equal-revision replacement can load but cancels pending old taps',()=>{
  for(const change of [s=>s.stateRevision--,s=>s.pose.position.x++]){
    const {ui,events}=setup();ui.pointerDown('action',p(1),{key:'test:primer'});
    const loaded=view(change);assert.equal(ui.acceptView(loaded).reset,true);
    assert.strictEqual(ui.snapshot().view,loaded);ui.pointerUp(p(1));assert.equal(events.length,0);
  }
});
test('repeated equal accepted inspection is quiet and never starts traversal',()=>{
  const {ui,events,initial}=setup(view(()=>{},true));
  for(let n=0;n<8;n++)assert.equal(ui.acceptView(initial).ok,true);
  assert.equal(events.length,0);assert.equal(ui.snapshot().traversalHeld,false);
});
test('malformed views preserve the prior display and retire inputs until a valid refresh',()=>{
  const {ui,events,initial}=setup();ui.pointerDown('move',p(1));ui.pointerMove(p(1,25,25));
  for(const malformed of [null,{...initial,viewVersion:2},{...initial,canAdvanceTraversal:true},{...initial,pose:{}}]){
    assert.equal(ui.acceptView(malformed).ok,false);assert.strictEqual(ui.snapshot().view,initial);
    assert.equal(ui.pointerDown('look',p(2)),false);
  }
  assert.deepEqual(only(events,'onMove').at(-1),{x:0,y:0});
  ui.acceptView(initial);assert.ok(ui.pointerDown('look',p(2)));
});
test('pause releases gestures and denies gameplay inputs while allowing explicit menu controls',()=>{
  const {ui,events}=setup(view(()=>{},true));ui.pointerDown('traverse',p(2));ui.pointerDown('look',p(1));
  ui.setPaused(true);assert.equal(only(events,'onTraverse').at(-1).held,false);
  assert.equal(ui.pointerDown('move',p(3)),false);assert.equal(ui.activate('action','test:primer'),false);
  assert.equal(ui.activate('control','save'),true);assert.deepEqual(only(events,'onControl'),['save']);
  ui.setPaused(false);assert.ok(ui.pointerDown('move',p(3)));
});
test('hold/release uses accepted progress, stops on arrival, and never chooses a direction',()=>{
  const {ui,events}=setup(view(()=>{},true));assert.ok(ui.pointerDown('traverse',p(1)));
  const progressed=view(s=>{s.stateRevision++;s.pose.traversal.distanceM+=0.5;},true);
  ui.acceptView(progressed);assert.equal(only(events,'onTraverse').length,1);
  const arrived=view(s=>{s.stateRevision+=3;});ui.acceptView(arrived);
  assert.equal(only(events,'onTraverse').length,2);assert.equal(only(events,'onTraverse')[1].held,false);
  assert.strictEqual(only(events,'onTraverse')[1].view,progressed);
  ui.pointerUp(p(1));assert.equal(only(events,'onTraverse').length,2);
});
test('a held movement request survives an already-started route; the host decides advance versus walk',()=>{
  const {ui,events}=setup();ui.pointerDown('move',p(1));ui.pointerMove(p(1,20,-20));
  ui.acceptView(view(()=>{},true));assert.equal(ui.snapshot().moving,true);
  assert.equal(only(events,'onMove').length,1);assert.equal(only(events,'onTraverse').length,0);
});
test('pointer cancel, outside release, drag and malformed input never commit a tap',()=>{
  const {ui,events}=setup();
  assert.equal(ui.pointerDown('move',{...p(1),clientX:NaN}),false);
  assert.equal(ui.pointerDown('look',{...p(1),button:2}),false);
  ui.pointerDown('action',p(1),{key:'test:primer'});ui.pointerCancel(1);ui.pointerUp(p(1));
  ui.pointerDown('action',p(2),{key:'test:primer'});ui.pointerUp(p(2),{inside:false});
  ui.pointerDown('action',p(3),{key:'test:primer'});ui.pointerMove(p(3,40,40));ui.pointerUp(p(3));
  ui.pointerDown('action',p(4),{key:'test:primer'});ui.pointerUp({pointerId:4});
  assert.equal(events.length,0);
});
test('keyboard stair hold releases on key-up/pause without repeated starts',()=>{
  const {ui,events}=setup(view(()=>{},true));assert.ok(ui.beginTraversalKey());assert.equal(ui.beginTraversalKey(),false);
  ui.endTraversalKey();assert.deepEqual(only(events,'onTraverse').map(x=>x.held),[true,false]);
  ui.beginTraversalKey();ui.setPaused(true);ui.endTraversalKey();assert.equal(only(events,'onTraverse').length,4);
});
test('dispose is idempotent, releases ownership and makes later input quiet',()=>{
  const {ui,events}=setup(view(()=>{},true));ui.pointerDown('move',p(1));ui.pointerMove(p(1,20,20));ui.beginTraversalKey();
  ui.dispose();const count=events.length;ui.dispose();ui.resetInputs();ui.acceptView(view());ui.pointerMove(p(1,50,50));
  assert.equal(events.length,count);assert.equal(ui.snapshot().disposed,true);assert.equal(ui.snapshot().view,null);
});
test('consumer failure during release does not retain the other input latch',()=>{
  const releases=[];let fail=false;
  const ui=createPhoneInputState({onMove:v=>{if(fail)throw Error('release failure');},onTraverse:v=>releases.push(v.held)});
  ui.acceptView(view(()=>{},true));ui.pointerDown('move',p(1));ui.pointerMove(p(1,20,20));ui.beginTraversalKey();fail=true;
  assert.throws(()=>ui.resetInputs(),/release failure/);
  assert.deepEqual(releases,[true,false]);assert.equal(ui.snapshot().moving,false);assert.equal(ui.snapshot().traversalHeld,false);
});
