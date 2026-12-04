import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {installDom,descendants,byLabel,emit,formSubmit,settled} from './numeric-harness.mjs';
const browserUrl=import.meta.resolve('sewer-demons-revival/native-workshop/browser');
const hooks=registerHooks({resolve(spec,context,next){if(context.parentURL===browserUrl&&spec.endsWith('/three.mjs'))return {url:new URL('./numeric-harness.mjs',import.meta.url).href,shortCircuit:true};return next(spec,context);}});
let mountNativeWorkshop;
try{({mountNativeWorkshop}=await import(browserUrl));}finally{hooks.deregister();}
const resourceRoot=new URL('../../',import.meta.url);
async function mounted(fn){const d=installDom();let app;try{app=await mountNativeWorkshop({root:d.root,readResource:p=>readFileSync(new URL(p,resourceRoot))});await fn(d,app);}finally{app?.dispose();assert.equal(d.root.children.length,0);d.restore();}}
const forms=root=>descendants(root).filter(n=>n.tagName==='FORM');
const numbers=form=>descendants(form).filter(n=>n.tagName==='INPUT'&&n.type==='number');
const part=(root,id)=>descendants(root).find(n=>n.dataset.partId===id);
const status=root=>descendants(root).find(n=>n.getAttribute('role')==='status').textContent;
const selected=app=>app.read().document.instances.find(i=>i.id===app.read().selection);
const send=(app,type,values={})=>app.service.dispatch({type,expectedRevision:app.read().revision,...values});

test('mounted 2.12 floor edit reaches the actual public compiler and preserves exact prior workspace',async()=>mounted(async(d,app)=>{
  const [place,edit]=forms(d.root);assert.equal(formSubmit(place),true);await settled(d.root);
  const before=app.read(),height=byLabel(edit,'Floor height h (m)'),originalStep=height.step;assert.equal(originalStep,'any');height.value='2.12';
  // Reproduce the former .1 constraint independently of the production helper.
  height.step='.1';assert.equal(height.validity.stepMismatch,true);assert.equal(formSubmit(edit),false);assert.equal(app.read(),before);
  height.step=originalStep;assert.equal(height.validity.stepMismatch,false);
  assert.ok(numbers(place).every(n=>n.step==='any'));assert.ok(numbers(edit).every(n=>n.step==='any'));
  assert.equal(formSubmit(edit),true);await settled(d.root);assert.equal(app.read(),before);assert.match(status(d.root),/WORKSHOP_COMPILE:.*floor/i);
  const result=await send(app,'edit',{instanceId:before.selection,transform:{...selected(app).transform,h:2.12}});
  assert.equal(result.ok,false);assert.ok(result.error.diagnostics.some(d=>d.code==='MISSING_PART_FLOOR'));assert.equal(result.state,before);assert.equal(app.read(),before);
}));

test('mounted placement/edit preserves supported fractional metres and mountH without snapping',async()=>mounted(async(d,app)=>{
  emit(part(d.root,'lime-kit:weighted-burst'),'click');const [place,edit]=forms(d.root),component=app.registry.component('lime-kit:weighted-burst'),parameter=component.parameters.find(p=>p.id==='mountH');
  const x=4.300000190734863,y=4.900000095367432,mountH=.20000000298023224;
  byLabel(place,'x (m)').value=String(x);byLabel(place,'y (m)').value=String(y);const mount=byLabel(place,`mountH (${parameter.unit}; ${parameter.min}…${parameter.max})`);mount.value=String(mountH);
  assert.equal(formSubmit(place),true);await settled(d.root);assert.equal(selected(app).transform.x,x);assert.equal(selected(app).transform.y,y);assert.equal(selected(app).parameters.mountH,mountH);
  const instance=JSON.stringify(selected(app));assert.equal(formSubmit(edit),true);await settled(d.root);assert.equal(JSON.stringify(selected(app)),instance);
  byLabel(edit,'x (m)').value='4.35';byLabel(edit,`mountH (${parameter.unit}; ${parameter.min}…${parameter.max})`).value='1.2000000476837158';
  assert.equal(formSubmit(edit),true);await settled(d.root);assert.equal(selected(app).transform.x,4.35);assert.equal(selected(app).parameters.mountH,1.2000000476837158);
  const turns=byLabel(edit,'Quarter turns');assert.deepEqual(turns.children.map(n=>n.value),['0','1','2','3']);assert.equal(turns.tagName,'SELECT');
}));

test('actual loaded recipe fields can be submitted unchanged and native parameter min/max still constrain forms',async()=>mounted(async(d,app)=>{
  assert.equal((await send(app,'recipe',{recipeId:'neutral-storage-v2'})).ok,true);
  const instance=app.read().document.instances.find(i=>i.definition.id==='lime-kit:weighted-burst');assert.ok(instance);
  assert.equal((await send(app,'select',{instanceId:instance.id})).ok,true);const [,edit]=forms(d.root),before=JSON.stringify(selected(app));
  assert.ok(numbers(edit).every(n=>n.step==='any'));assert.equal(formSubmit(edit),true);await settled(d.root);assert.equal(JSON.stringify(selected(app)),before);
  const component=app.registry.component(instance.definition.id),parameter=component.parameters.find(p=>p.id==='mountH'),mount=byLabel(edit,`mountH (${parameter.unit}; ${parameter.min}…${parameter.max})`);
  assert.equal(Number(mount.min),parameter.min);assert.equal(Number(mount.max),parameter.max);
  for(const [value,flag] of [[parameter.min-.01,'rangeUnderflow'],[parameter.max+.01,'rangeOverflow']]){const prior=app.read();mount.value=String(value);assert.equal(mount.validity[flag],true);assert.equal(formSubmit(edit),false);assert.equal(app.read(),prior);}
  const prior=app.read(),forced=await send(app,'edit',{instanceId:instance.id,parameters:{...selected(app).parameters,mountH:parameter.max+.01}});assert.equal(forced.ok,false);assert.equal(app.read(),prior);
}));
