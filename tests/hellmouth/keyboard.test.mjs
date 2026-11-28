import test from 'node:test';
import assert from 'node:assert/strict';
import {mountKeyboard} from '../../apps/hellmouth-playtest/keyboard.mjs';
// Actual EventTarget/AbortSignal lifecycle; geometry/focus are test fixtures.
function setup() {
  const win=new EventTarget(),doc=new EventTarget(),viewport=new EventTarget(),child={};
  win.AbortController=AbortController;doc.defaultView=win;doc.hidden=false;
  const root=new EventTarget();root.contains=node=>[viewport,child].includes(node);
  viewport.ownerDocument=doc;viewport.parentElement=root;viewport.closest=()=>null;
  viewport.focus=()=>{doc.activeElement=viewport;};doc.activeElement=viewport;
  const captures=new Set();viewport.setPointerCapture=id=>captures.add(id);viewport.hasPointerCapture=id=>captures.has(id);viewport.releasePointerCapture=id=>captures.delete(id);
  const moves=[],looks=[],actions=[];let paused=false;
  const view={context:{runId:'keyboard-test'},stateRevision:1,actions:[{actionId:'primer',status:'available'}]};
  const keyboard=mountKeyboard({viewport,read:()=>({view,paused}),onMove:value=>moves.push(value),onLook:value=>looks.push(value),onInteract:value=>actions.push(value)});
  const emit=(target,type,fields={})=>{const event=new Event(type,{cancelable:true});for(const [key,value] of Object.entries(fields))Object.defineProperty(event,key,{value});target.dispatchEvent(event);return event;};
  return {win,doc,root,viewport,child,moves,looks,actions,view,keyboard,captures,emit,pause:value=>{paused=value;}};
}
test('desktop keys are normalized and scoped to app focus; releases and blur clear held input',()=>{
  const f=setup(),down=(key,extra={})=>f.emit(f.doc,'keydown',{key,target:f.viewport,...extra});
  down('w');down('d');assert.ok(Math.abs(Math.hypot(f.moves.at(-1).x,f.moves.at(-1).y)-1)<1e-12);
  f.emit(f.win,'keyup',{key:'w'});assert.deepEqual(f.moves.at(-1),{x:1,y:0});
  f.emit(f.win,'blur');assert.deepEqual(f.moves.at(-1),{x:0,y:0});const count=f.moves.length;
  f.doc.activeElement={};down('w');f.doc.activeElement=f.viewport;down('w',{ctrlKey:true});down('w',{target:{closest:()=>({})}});f.pause(true);down('w');assert.equal(f.moves.length,count);
  f.keyboard.dispose();
});
test('desktop look ignores touch/pen and tracks only its own captured mouse pointer',()=>{
  const f=setup(),emit=(type,fields)=>f.emit(f.viewport,type,{button:0,buttons:1,clientX:10,clientY:20,...fields});
  emit('pointerdown',{pointerType:'touch',pointerId:1});emit('pointermove',{pointerId:1,clientX:100});assert.equal(f.looks.length,0);
  emit('pointerdown',{pointerType:'mouse',pointerId:2});assert.equal(f.captures.has(2),true);
  emit('pointermove',{pointerId:3,clientX:500});assert.equal(f.looks.length,0);
  emit('pointermove',{pointerId:2,clientX:25,clientY:18});assert.deepEqual(f.looks,[{dx:15,dy:-2}]);
  emit('pointercancel',{pointerId:2});assert.equal(f.captures.size,0);emit('pointermove',{pointerId:2,clientX:80});assert.equal(f.looks.length,1);f.keyboard.dispose();
});
test('desktop interaction is a non-repeating current offer; disposal removes listeners and captures',()=>{
  const f=setup();f.emit(f.doc,'keydown',{key:'e',target:f.viewport});assert.deepEqual(f.actions,[{actionId:'primer',view:f.view}]);
  f.emit(f.doc,'keydown',{key:'e',target:f.viewport,repeat:true});assert.equal(f.actions.length,1);
  f.view.actions.push({actionId:'second',status:'available'});f.emit(f.doc,'keydown',{key:'e',target:f.viewport});assert.equal(f.actions.length,1);
  f.emit(f.viewport,'pointerdown',{pointerType:'mouse',pointerId:9,button:0,clientX:0,clientY:0});f.keyboard.dispose();assert.equal(f.captures.size,0);
  const count=f.moves.length;f.emit(f.doc,'keydown',{key:'w',target:f.viewport});f.emit(f.win,'blur');assert.equal(f.moves.length,count);f.keyboard.dispose();
});
