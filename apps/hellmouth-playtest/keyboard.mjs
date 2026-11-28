// One owned desktop adapter. Touch/pen remain exclusively in phone-ui.
export function mountKeyboard({viewport,read,onMove,onLook,onInteract}) {
  const doc=viewport.ownerDocument,win=doc.defaultView,events=new win.AbortController(),keys=new Set();let pointer=null,retired=false;
  const mapping={w:[0,1],arrowup:[0,1],s:[0,-1],arrowdown:[0,-1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
  const editable=node=>node?.closest?.('input,textarea,select,[contenteditable=true]');
  function sync(){let x=0,y=0;for(const key of keys){x+=mapping[key][0];y+=mapping[key][1];}const n=Math.max(1,Math.hypot(x,y));onMove({x:x/n,y:y/n});}
  function releasePointer(){const old=pointer;pointer=null;if(old)try{if(viewport.hasPointerCapture(old.id))viewport.releasePointerCapture(old.id);}catch{}}
  function reset(){keys.clear();releasePointer();onMove({x:0,y:0});}
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
  on(doc,'keydown',event=>{
    if(retired||event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||editable(event.target)||read().paused||!viewport.parentElement?.contains(doc.activeElement))return;
    const key=event.key.toLowerCase();
    if(mapping[key]){event.preventDefault();keys.add(key);sync();}
    else if(key==='e'&&!event.repeat){const view=read().view,available=view.actions.filter(a=>a.status==='available');if(available.length===1){event.preventDefault();onInteract({actionId:available[0].actionId,view});}}
  });
  on(win,'keyup',event=>{if(keys.delete(event.key.toLowerCase()))sync();});
  on(viewport,'pointerdown',event=>{if(retired||event.pointerType!=='mouse'||event.button!==0||pointer||read().paused)return;viewport.focus({preventScroll:true});pointer={id:event.pointerId,x:event.clientX,y:event.clientY};try{viewport.setPointerCapture(pointer.id);}catch{}event.preventDefault();});
  on(viewport,'pointermove',event=>{if(!pointer||event.pointerId!==pointer.id)return;if(event.buttons===0||read().paused){releasePointer();return;}onLook({dx:event.clientX-pointer.x,dy:event.clientY-pointer.y});pointer={id:pointer.id,x:event.clientX,y:event.clientY};});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(viewport,type,event=>{if(pointer?.id===event.pointerId)releasePointer();});
  on(win,'blur',reset);on(win,'pagehide',reset);on(doc,'visibilitychange',()=>{if(doc.hidden)reset();});
  on(viewport.parentElement,'focusout',event=>{if(!viewport.parentElement.contains(event.relatedTarget))reset();});
  return Object.freeze({reset,dispose(){if(retired)return;retired=true;reset();events.abort();}});
}
