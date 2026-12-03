// Headless lifecycle doubles, real public Three/kit geometry. No browser/GPU/touch claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '@nautilus-engine/renderer/render-effects/three';
import {openWorkshopRegistry} from '../../packages/native-workshop/registry.mjs';
import {createWorkshopService} from '../../packages/native-workshop/service.mjs';
import {createWorkshopPresenter} from '../../packages/native-workshop/three.mjs';
const root=new URL('../../',import.meta.url);
test('borrowed renderer/canvas survive scene replacement, context-loss refusal, preview cancellation and disposal',async()=>{
  const saved=new Map(),set=(k,v)=>{saved.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});};
  const frames=new Map();let frameId=0,observers=0,bitmaps=0,rendererDisposals=0,painted=0;
  class Canvas extends EventTarget {constructor(){super();this.attrs=new Map([['aria-label','borrowed canvas'],['tabindex','4']]);this.parentNode=null;this.nextSibling=null;}getAttribute(k){return this.attrs.get(k)??null;}setAttribute(k,v){this.attrs.set(k,String(v));}removeAttribute(k){this.attrs.delete(k);}set tabIndex(v){this.setAttribute('tabindex',v);}getBoundingClientRect(){return {x:0,y:0,left:0,top:0,width:800,height:600};}hasPointerCapture(){return false;}releasePointerCapture(){}remove(){this.parentNode?.removeChild(this);}}
  class Container {constructor(){this.children=[];}appendChild(n){n.parentNode?.removeChild(n);this.children.push(n);n.parentNode=this;}removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parentNode=null;}insertBefore(n,b){n.parentNode?.removeChild(n);const i=this.children.indexOf(b);this.children.splice(i<0?this.children.length:i,0,n);n.parentNode=this;}getBoundingClientRect(){return {width:800,height:600};}}
  const canvas=new Canvas(),parent=new Container(),viewport=new Container();parent.appendChild(canvas);let ratio=1.75;const size=new T.Vector2(330,200),events=new EventTarget();
  const renderer={domElement:canvas,outputColorSpace:T.LinearSRGBColorSpace,toneMapping:T.NoToneMapping,toneMappingExposure:.7,getPixelRatio:()=>ratio,setPixelRatio:v=>{ratio=v;},getSize:out=>out.copy(size),setSize:(x,y)=>size.set(x,y),render:()=>{painted++;},info:{render:{calls:0,triangles:0}},dispose:()=>{rendererDisposals++;}};
  let presenter,service;
  try{
    set('requestAnimationFrame',fn=>{const id=++frameId;frames.set(id,fn);return id;});set('cancelAnimationFrame',id=>frames.delete(id));
    set('ResizeObserver',class{constructor(fn){this.fn=fn;observers++;}observe(){}disconnect(){observers--;}});
    set('createImageBitmap',async()=>{bitmaps++;let closed=false;return {width:1,height:1,close(){if(closed)return;closed=true;bitmaps--;}};});
    set('addEventListener',events.addEventListener.bind(events));set('removeEventListener',events.removeEventListener.bind(events));
    const registry=await openWorkshopRegistry({readResource:p=>readFileSync(new URL(p,root))});
    presenter=createWorkshopPresenter({viewport,registry,renderer});let loseOnActivate=false;
    service=await createWorkshopService({registry,prepare:async(...args)=>{const lease=await presenter.prepare(...args);if(loseOnActivate)canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));return lease;}});
    const send=(type,values={})=>service.dispatch({type,expectedRevision:service.read().revision,...values});
    for(let n=0;n<4;n++){assert.equal((await send('place',{definitionId:'lime-kit:shelf',transform:{x:4,y:4,h:0,quarterTurns:n}})).ok,true);assert.equal(presenter.inspect().sceneLeases,1);}
    const before=service.read();loseOnActivate=true;assert.equal((await send('place',{definitionId:'lime-kit:weighted-burst',transform:{x:5,y:5,h:0,quarterTurns:0},parameters:{mountH:.2}})).ok,false);
    assert.equal(service.read(),before);assert.equal(presenter.inspect().lost,true);assert.equal(presenter.inspect().sceneLeases,1);assert.equal(frames.size,0);
    loseOnActivate=false;canvas.dispatchEvent(new Event('webglcontextrestored'));assert.equal(presenter.inspect().lost,false);assert.equal(frames.size,1);
    const preview=presenter.showPreview('lime-kit:weighted-burst','weighted-burst-finish-0');presenter.cancelPreview();assert.equal((await preview).ok,false);assert.equal(presenter.inspect().mode,'workspace');
    assert.equal((await presenter.showPreview('lime-kit:shelf','shelf-finish-0')).ok,true);presenter.cancelPreview();presenter.setClay(true);presenter.setClay(false);
    service.dispose();presenter.dispose();presenter.dispose();assert.equal(presenter.inspect().templates,0);assert.equal(presenter.inspect().textures,0);assert.equal(presenter.inspect().listeners,0);assert.equal(presenter.inspect().sceneLeases,0);assert.equal(frames.size,0);assert.equal(observers,0);assert.equal(bitmaps,0);assert.equal(rendererDisposals,0);assert.ok(painted>=2);
    assert.equal(canvas.parentNode,parent);assert.equal(canvas.getAttribute('aria-label'),'borrowed canvas');assert.equal(canvas.getAttribute('tabindex'),'4');assert.equal(ratio,1.75);assert.deepEqual(size,new T.Vector2(330,200));assert.equal(renderer.outputColorSpace,T.LinearSRGBColorSpace);assert.equal(renderer.toneMapping,T.NoToneMapping);assert.equal(renderer.toneMappingExposure,.7);
  }finally{service?.dispose();presenter?.dispose();for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});
