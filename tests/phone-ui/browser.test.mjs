import test from 'node:test';
import assert from 'node:assert/strict';
import { mountPhoneUi } from '../../packages/phone-ui/browser.mjs';
import { view } from './fixtures.mjs';
import { dom, emit, find, tap } from './dom-harness.mjs';
const control=(d,id)=>find(d.root,'data-phone-control',id);
const action=(d,id='test:primer')=>find(d.root,'data-action-id',id);
function setup(width=390,height=844,initial=view()){
  const d=dom(width,height),events=[];
  const options=Object.fromEntries(['onMove','onLook','onInteract','onTraverse','onPause','onSave','onLoad','onNewRun'].map(key=>[key,value=>events.push({key,value})]));
  const chrome=mountPhoneUi({...d,...options});chrome.render(initial,{checkpoint:{available:false,status:'unsaved'}});
  const move=find(d.root,'data-phone-role','move');move.children[0].rect={left:24,top:680,width:120,height:120};
  return {...d,chrome,events,move,initial};
}
const values=(d,key)=>d.events.filter(e=>e.key===key).map(e=>e.value);
function holdMove(d,id=1){emit(d.move,'pointerdown',{pointerId:id,clientX:84,clientY:740});emit(d.doc,'pointermove',{pointerId:id,clientX:105,clientY:715});}

test('mount has no global DOM import side effects and validates borrowed surfaces before mutation',()=>{
  assert.equal(typeof globalThis.document,'undefined');assert.throws(()=>mountPhoneUi(),TypeError);
  const d=dom();assert.throws(()=>mountPhoneUi({root:d.root}),TypeError);assert.deepEqual(d.root.children,[d.viewport,d.sentinel]);
});
for(const [width,height] of [[390,844],[360,800]])test('real event adapter routes two pointers in the '+width+'x'+height+' coordinate frame',()=>{
  const d=setup(width,height);holdMove(d);
  emit(d.viewport,'pointerdown',{pointerId:2,clientX:width-40,clientY:300});
  emit(d.doc,'pointermove',{pointerId:2,clientX:width-25,clientY:290});
  assert.deepEqual(values(d,'onLook'),[{dx:15,dy:-10}]);assert.equal(values(d,'onMove').length,1);
  emit(d.doc,'pointercancel',{pointerId:2});assert.equal(values(d,'onMove').length,1);
  emit(d.doc,'pointerup',{pointerId:1});assert.deepEqual(values(d,'onMove').at(-1),{x:0,y:0});
  assert.equal(d.viewport.captures.size,0);assert.equal(d.move.captures.size,0);d.chrome.dispose();
});
test('left-side background and mouse drag do not enter phone look or steal Coder pointer events',()=>{
  const d=setup();
  assert.equal(emit(d.viewport,'pointerdown',{clientX:20,clientY:100}).defaultPrevented,false);
  assert.equal(emit(d.viewport,'pointerdown',{pointerType:'mouse',clientX:300,clientY:100}).defaultPrevented,false);
  emit(d.doc,'pointermove',{clientX:330,clientY:130});assert.equal(values(d,'onLook').length,0);d.chrome.dispose();
});
test('keyed action button survives movement renders and secondary pointer-up commits exactly once',()=>{
  const d=setup(),button=action(d);holdMove(d);
  const box=button.getBoundingClientRect(),point={pointerId:2,clientX:box.left+10,clientY:box.top+10};
  emit(button,'pointerdown',point);
  const latest=view(s=>{s.stateRevision++;s.pose.position.x++;});
  for(let i=0;i<5;i++)d.chrome.render(latest);
  assert.strictEqual(action(d),button);assert.equal(button.moves,0);
  emit(button,'pointerup',point);emit(button,'click',{...point,detail:1});
  assert.equal(values(d,'onInteract').length,1);assert.strictEqual(values(d,'onInteract')[0].view,latest);
  assert.equal(values(d,'onMove').length,1);d.chrome.dispose();
});
test('keyboard/assistive click uses latest view while disabled actions preserve their reason',()=>{
  const d=setup();
  emit(action(d),'click',{detail:0,pointerType:''});assert.equal(values(d,'onInteract').length,1);
  const blocked=action(d,'test:reach');assert.equal(blocked.disabled,true);assert.ok(blocked.textContent.includes('Move closer'));
  tap(blocked);assert.equal(values(d,'onInteract').length,1);d.chrome.dispose();
});
test('story reading releases movement, pauses, displays literal text and restores focus on close',()=>{
  const d=setup(390,844,view(s=>{s.story.description='<script>no execution</script>\nLong plain story';}));
  holdMove(d);const opener=control(d,'story');opener.focus();tap(opener);
  assert.deepEqual(values(d,'onMove').at(-1),{x:0,y:0});assert.deepEqual(values(d,'onPause'),[true]);
  const panel=d.root.children.find(n=>n.className==='sdr-phone-ui').children.find(n=>n.getAttribute('aria-label')==='Current story');
  assert.equal(panel.hidden,false);assert.ok(panel.textContent.includes('<script>no execution</script>'));
  assert.equal(d.doc.activeElement.textContent,'Back to walking');
  emit(d.doc,'keydown',{key:'Tab',shiftKey:false});assert.equal(d.doc.activeElement.className,'sdr-story-text');
  emit(d.doc,'keydown',{key:'Escape'});assert.deepEqual(values(d,'onPause'),[true,false]);assert.strictEqual(d.doc.activeElement,opener);d.chrome.dispose();
});
test('pause/checkpoint controls report safe availability, call host callbacks, and reset held input',()=>{
  const d=setup();holdMove(d);tap(control(d,'menu'));
  assert.equal(control(d,'load').disabled,true);
  d.chrome.render(d.initial,{paused:true,checkpoint:{available:true,status:'error'},feedback:'Save failed; previous checkpoint kept.'});
  assert.equal(control(d,'load').disabled,false);
  for(const id of ['save','load','new-run'])tap(control(d,id));
  assert.equal(values(d,'onSave').length,1);assert.equal(values(d,'onLoad').length,1);assert.equal(values(d,'onNewRun').length,1);
  assert.ok(d.root.textContent.includes('earlier save available'));assert.ok(d.root.textContent.includes('previous checkpoint kept'));d.chrome.dispose();
});
for(const lifecycle of ['blur','pagehide','hidden','cancel','capture-lost','reset','new-context','rollback','paused'])test(lifecycle+' retires movement, look and captures',()=>{
  const d=setup();holdMove(d);emit(d.viewport,'pointerdown',{pointerId:2,clientX:300,clientY:200});
  if(lifecycle==='blur'||lifecycle==='pagehide')emit(d.win,lifecycle);
  if(lifecycle==='hidden'){d.doc.hidden=true;d.doc.visibilityState='hidden';emit(d.doc,'visibilitychange');}
  if(lifecycle==='cancel'){emit(d.doc,'pointercancel',{pointerId:1});emit(d.doc,'pointercancel',{pointerId:2});}
  if(lifecycle==='capture-lost'){emit(d.move,'lostpointercapture',{pointerId:1});emit(d.viewport,'lostpointercapture',{pointerId:2});}
  if(lifecycle==='reset')d.chrome.resetInputs();
  if(lifecycle==='new-context')d.chrome.render(view(s=>s.context.runId+=':new'));
  if(lifecycle==='rollback')d.chrome.render(view(s=>s.stateRevision--));
  if(lifecycle==='paused')d.chrome.render(d.initial,{paused:true});
  const before=d.events.length;emit(d.doc,'pointermove',{pointerId:2,clientX:350,clientY:250});emit(d.doc,'pointermove',{pointerId:1,clientX:120,clientY:700});
  assert.equal(d.events.length,before);assert.deepEqual(values(d,'onMove').at(-1),{x:0,y:0});
  assert.equal(d.move.captures.size,0);assert.equal(d.viewport.captures.size,0);
  d.chrome.dispose();
});
test('hold button and keyboard hold release quietly on cancel, blur, context change and arrival',()=>{
  const d=setup(390,844,view(()=>{},true)),button=control(d,'traverse');
  assert.equal(button.hidden,false);tap(button);assert.deepEqual(values(d,'onTraverse').map(v=>v.held),[true,false]);
  emit(button,'keydown',{key:' ',repeat:false});emit(button,'keydown',{key:' ',repeat:true});
  assert.equal(values(d,'onTraverse').length,3);emit(button,'blur');assert.equal(values(d,'onTraverse').at(-1).held,false);
  emit(button,'keydown',{key:'Enter'});d.chrome.render(view(s=>s.stateRevision+=4));
  assert.equal(values(d,'onTraverse').at(-1).held,false);assert.equal(button.hidden,true);d.chrome.dispose();
});
test('pending action is canceled on foreign context, outside release and DOM removal',()=>{
  for(const mode of ['foreign','outside','removed']){
    const d=setup(),button=action(d),r=button.getBoundingClientRect(),point={pointerId:4,clientX:r.left+10,clientY:r.top+10};
    emit(button,'pointerdown',point);
    if(mode==='foreign')d.chrome.render(view(s=>s.context.bindingDigest+=':foreign'));
    if(mode==='removed')d.chrome.render(view(s=>{s.stateRevision++;s.actions=[];}));
    emit(d.doc,'pointerup',{...point,...(mode==='outside'?{clientX:0,clientY:0}:{})});
    assert.equal(values(d,'onInteract').length,0);d.chrome.dispose();
  }
});
test('dispose removes only owned nodes/listeners and leaves app canvas/content/style intact',()=>{
  const d=setup();let coderEvents=0;const coder=()=>coderEvents++;d.viewport.addEventListener('pointerdown',coder);
  const priorStyle={...d.viewport.style};holdMove(d);emit(d.viewport,'pointerdown',{pointerId:2,clientX:300,clientY:250});
  d.chrome.dispose();d.chrome.dispose();
  assert.deepEqual(d.root.children,[d.viewport,d.sentinel]);assert.deepEqual(d.viewport.style,priorStyle);
  assert.equal(d.doc.listenerCount,0);assert.equal(d.win.listenerCount,0);
  for(const node of d.doc.nodes)assert.equal(node.listenerCount,node===d.viewport?1:0);
  const count=d.events.length;emit(d.viewport,'pointerdown',{clientX:300,clientY:100});assert.equal(d.events.length,count);assert.equal(coderEvents,2);
});
test('malformed render preserves accepted host text and supplies safe feedback without HTML or raw diagnostics',()=>{
  const d=setup();d.chrome.render({bad:'internal:secret'},{feedback:{code:'RAW_DIAGNOSTIC'}});
  assert.ok(d.root.textContent.includes(d.initial.story.title));assert.ok(d.root.textContent.includes('could not be displayed'));
  assert.equal(d.root.textContent.includes('RAW_DIAGNOSTIC'),false);d.chrome.dispose();
});

test('hidden document cannot start fresh input or dispatch a late button click',()=>{
  const d=setup();d.doc.hidden=true;d.doc.visibilityState='hidden';emit(d.doc,'visibilitychange');
  holdMove(d);emit(d.viewport,'pointerdown',{pointerId:2,clientX:300,clientY:200});
  emit(action(d),'click',{detail:0,pointerType:''});assert.equal(d.events.length,0);d.chrome.dispose();
});
test('route completion releases native hold capture while ordinary movement ticks preserve their owner',()=>{
  const d=setup(390,844,view(()=>{},true)),button=control(d,'traverse'),b=button.getBoundingClientRect();
  emit(button,'pointerdown',{pointerId:9,clientX:b.left+5,clientY:b.top+5});assert.equal(button.captures.size,1);
  d.chrome.render(view(s=>s.stateRevision+=5));assert.equal(button.captures.size,0);assert.equal(values(d,'onTraverse').at(-1).held,false);d.chrome.dispose();
});
test('disposal still retires all owned listeners/nodes when a release callback throws',()=>{
  const d=dom();let fail=false;const chrome=mountPhoneUi({...d,onMove:()=>{if(fail)throw Error('consumer release failed');}});
  chrome.render(view());const move=find(d.root,'data-phone-role','move');move.children[0].rect={left:0,top:0,width:120,height:120};
  emit(move,'pointerdown',{pointerId:1,clientX:60,clientY:60});emit(d.doc,'pointermove',{pointerId:1,clientX:80,clientY:40});fail=true;
  assert.throws(()=>chrome.dispose(),/consumer release failed/);assert.deepEqual(d.root.children,[d.viewport,d.sentinel]);
  assert.equal(d.doc.listenerCount,0);assert.equal(d.win.listenerCount,0);assert.equal(d.viewport.listenerCount,0);
});

test('pen hover after contact retires its native look capture without affecting a held thumb',()=>{
  const d=setup();holdMove(d);emit(d.viewport,'pointerdown',{pointerId:3,pointerType:'pen',clientX:300,clientY:200});
  assert.equal(d.viewport.captures.size,1);
  emit(d.doc,'pointermove',{pointerId:3,pointerType:'pen',buttons:0,clientX:310,clientY:210});
  assert.equal(d.viewport.captures.size,0);assert.equal(values(d,'onLook').length,0);assert.equal(values(d,'onMove').length,1);d.chrome.dispose();
});
