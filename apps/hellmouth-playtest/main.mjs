import {createHellmouthSlidingHost} from 'sewer-demons-revival/hellmouth/nautilus';
import {mountPhoneUi} from 'sewer-demons-revival/phone-ui';
import {createPhoneSession} from './session.mjs';
import {createIndexedCheckpointStore,borrowCheckpointStore} from './checkpoint.mjs';
import {createMotionPresentation} from './motion.mjs';
import {mountKeyboard} from './keyboard.mjs';
import {createHellmouthRenderer} from './renderer.mjs';

export async function mountHellmouthPlaytest({root,assetManifestURL=new URL('../../../asset-manifest.json',import.meta.url),checkpointStore=null,rearFill=true}={}) {
  const doc=root?.ownerDocument,win=doc?.defaultView;if(!win)throw Error('PHONE_APP_ROOT');
  const borrowedStore=checkpointStore===null?null:borrowCheckpointStore(checkpointStore);
  const events=new win.AbortController(),preparing=new win.AbortController(),motion=createMotionPresentation();
  let scene=null,chrome=null,keyboard=null,session=null,raf=null,timer=null,retired=false;
  const inputs={touch:{x:0,y:0},keyboard:{x:0,y:0}},canvas=doc.createElement('canvas'),loading=doc.createElement('p');
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Hellmouth scene');canvas.setAttribute('role','img');canvas.style.touchAction='none';loading.textContent='Opening Hellmouth…';loading.style.cssText='position:absolute;left:16px;top:46%;right:16px;padding:12px;background:#15120fe8;font:16px system-ui;color:#eee5cf';loading.setAttribute('role','status');root.append(canvas,loading);
  function move(owner,vector){inputs[owner]={...vector};const x=inputs.touch.x+inputs.keyboard.x,y=inputs.touch.y+inputs.keyboard.y,n=Math.max(1,Math.hypot(x,y));session?.move({x:x/n,y:y/n});}
  function reset(){motion.clear();inputs.touch=inputs.keyboard={x:0,y:0};keyboard?.reset();chrome?.resetInputs();}
  let checkpoints=borrowedStore;
  if(!checkpoints){let factory;try{factory=win.indexedDB;}catch{}checkpoints=createIndexedCheckpointStore(factory);}
  function dispose(){if(retired)return;retired=true;preparing.abort();if(raf!==null)win.cancelAnimationFrame(raf);if(timer!==null)win.clearInterval(timer);events.abort();session?.dispose();keyboard?.dispose();chrome?.dispose();scene?.dispose();motion.clear();canvas.remove();loading.remove();}
  try {
    session=createPhoneSession({createHost:createHellmouthSlidingHost,checkpoints,startPaused:true,onResetInputs:reset,yieldForPaint:()=>new Promise(resolve=>win.requestAnimationFrame(resolve)),onChange(view,state,meta){
      if(state.paused||meta.reset)motion.clear();else if(meta.result?.motion&&meta.previous)motion.accept(meta.result.motion,meta.previous,view,win.performance.now(),100);else if(meta.previous)motion.clear();
      chrome?.render(view,state);
    }});
    chrome=mountPhoneUi({root,viewport:canvas,onMove:v=>move('touch',v),onLook:delta=>session.lookBy(delta),onInteract:request=>session.interact(request),onTraverse:request=>session.traverse(request),onPause:paused=>session.setPaused('ui',paused),onSave:()=>{void session.saveCheckpoint();},onLoad:()=>{void session.loadCheckpoint();},onNewRun:()=>{void session.newRun();}});
    chrome.render(session.read().view,session.read());
    keyboard=mountKeyboard({viewport:canvas,read:()=>session.read(),onMove:v=>move('keyboard',v),onLook:delta=>session.lookBy(delta),onInteract:request=>session.interact(request)});
    const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
    on(win,'blur',()=>session.setPaused('focus',true));on(win,'focus',()=>session.setPaused('focus',false));
    on(doc,'visibilitychange',()=>session.setPaused('hidden',doc.hidden));
    on(canvas,'webglcontextlost',event=>{event.preventDefault();session.setPaused('scene',true);loading.textContent='The scene was interrupted. Reload to continue.';if(!loading.parentElement)root.append(loading);});
    on(win,'pagehide',()=>{session.setPaused('pagehide',true);dispose();});
    session.setPaused('hidden',doc.hidden,{save:false});
    const response=await fetch(assetManifestURL,{signal:preparing.signal,cache:'no-store'});if(!response.ok)throw Error('PHONE_ASSET_MANIFEST');
    const assets=await response.json();scene=await createHellmouthRenderer({canvas,assets,baseURL:new URL('../../',import.meta.url),signal:preparing.signal,rearFill});
    if(retired){scene.dispose();return {dispose};}
    loading.remove();session.setPaused('preparing',false,{save:false});
    timer=win.setInterval(()=>{if(!retired&&!doc.hidden)session.step(.1);},100);
    function draw(){if(retired)return;const current=session.read();scene.draw(motion.position(current.view,win.performance.now()),current.look);raf=win.requestAnimationFrame(draw);}draw();
    return Object.freeze({read:()=>session.read(),nativeSave:()=>session.nativeSave(),inspect:()=>scene.inspect(),saveCheckpoint:()=>session.saveCheckpoint(),loadCheckpoint:()=>session.loadCheckpoint(),dispose});
  } catch(error) {
    if(retired)return {dispose};
    session?.setPaused('scene',true,{save:false});loading.textContent='Hellmouth could not be opened. Reload to try again.';console.error(error);return Object.freeze({dispose,error:true});
  }
}
if(typeof document!=='undefined') {
  const root=document.querySelector('[data-sdr-autostart="v1"]');
  if(root)await mountHellmouthPlaytest({root});
}
