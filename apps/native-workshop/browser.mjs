import {openWorkshopRegistry} from '../../packages/native-workshop/registry.mjs';
import {createWorkshopService,allInstances} from '../../packages/native-workshop/service.mjs';
import {createWorkshopPresenter} from '../../packages/native-workshop/three.mjs';

function checkpointStore() {
  let promise=null;
  const open=()=>promise??=new Promise((resolve,reject)=>{const request=indexedDB.open('revival-native-workshop-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('checkpoint');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  async function transaction(mode,action){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('checkpoint',mode),request=action(tx.objectStore('checkpoint'));let value;request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Checkpoint declined.'));});}
  return {save:async text=>{await transaction('readwrite',store=>store.put(text,'current'));return true;},load:()=>transaction('readonly',store=>store.get('current')),close:async()=>{if(promise)(await promise).close();}};
}
export async function mountNativeWorkshop({root,resourceBase=new URL('../../kit/',import.meta.url),readResource=null}={}) {
  if(!root?.appendChild)throw Error('Supply a workshop root.');
  const owned=[],events=[];let closed=false,service=null,presenter=null,pending=0,palette=null;
  function el(tag,text,parent,props={}){const node=document.createElement(tag);if(text!==null)node.textContent=text;Object.assign(node,props);if(parent)parent.appendChild(node);return node;}
  function listen(node,type,fn){node.addEventListener(type,fn);events.push(()=>node.removeEventListener(type,fn));}
  const shell=el('main',null,root,{className:'workshop'});owned.push(shell);
  const header=el('header',null,shell),title=el('div',null,header);el('p','SEWER DEMONS REVIVAL · AUTHORING',title,{className:'eyebrow'});el('h1','Native parts workshop',title);el('p','Metres · ground floor h0 · native size · quarter turns',title,{className:'subtitle'});
  const toolbar=el('nav',null,header);toolbar.setAttribute('aria-label','Workspace and checkpoint');
  const body=el('div',null,shell,{className:'body'}),library=el('aside',null,body,{className:'library panel'}),centre=el('section',null,body,{className:'centre'}),inspector=el('aside',null,body,{className:'inspector panel'});
  const viewport=el('div',null,centre,{className:'viewport'}),viewbar=el('div',null,centre,{className:'viewbar'});
  const status=el('p','Opening exact selected kit…',shell,{className:'status'});status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  function button(label,parent,fn){const b=el('button',label,parent,{type:'button'});listen(b,'click',fn);return b;}
  const show=text=>{if(!closed)status.textContent=text;};
  const persistence=checkpointStore();
  async function run(command){pending++;shell.setAttribute('aria-busy','true');show('Preparing candidate meshes and materials…');try{const result=await service.dispatch({...command,expectedRevision:service.read().revision});
    if(result.ok){if(command.type==='recipe')presenter.roomView(result.state.origin);else presenter.workspace();show(`Accepted revision ${result.state.revision}. ${result.state.document.instances.length} top-level instances. ${command.type}.`);}else{const reason=result.error.diagnostics[0]?.reason??result.error.message;show(`${result.error.code}: ${reason} Accepted revision ${result.state.revision} retained.`);}return result;
  }catch(error){show(error.message??'Candidate refused.');return {ok:false};}finally{pending--;if(!pending)shell.removeAttribute('aria-busy');}}
  const read=readResource??(async(path,{signal,maximumBytes})=>{const response=await fetch(new URL(path,resourceBase),{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),cache:'no-store'});if(!response.ok)throw Error('Missing selected asset: '+path);const length=response.headers.get('content-length');if(length&&Number(length)>maximumBytes)throw Error('Asset exceeds selected size.');return new Uint8Array(await response.arrayBuffer());});
  try {
    const registry=await openWorkshopRegistry({readResource:read});
    presenter=createWorkshopPresenter({viewport,registry,onPick:id=>run({type:'select',instanceId:id}),onStatus:show});
    service=await createWorkshopService({registry,prepare:presenter.prepare,persistence});
    button('Starter floor',toolbar,()=>run({type:'starter'}));
    for(const [id,label] of [['lime-vault-v2','LimeVault fixture'],['neutral-storage-v2','Neutral fixture']])button(label,toolbar,()=>run({type:'recipe',recipeId:id}));
    button('Save checkpoint',toolbar,async()=>{const result=await service.save();show(result.ok?`Checkpoint saved at revision ${result.state.revision}. History is not serialized.`:`${result.error.code}: ${result.error.message}`);});
    button('Reopen checkpoint',toolbar,async()=>{const result=await service.reopen();if(result.ok){presenter.workspace();show(`Checkpoint reopened at revision ${result.state.revision}; content recompiled and assets verified.`);}else show(`${result.error.code}: ${result.error.message}`);});
    button('Export file',toolbar,()=>{try{const blob=new Blob([service.exportSave()],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a',null,shell,{href:url,download:'native-workshop.json'});a.click();a.remove();URL.revokeObjectURL(url);show('Complete current-state file exported. Session history is not included.');}catch(error){show(error.message);}});
    const file=el('input',null,toolbar,{type:'file',accept:'.json,application/json',id:'load-workshop'});const fileLabel=el('label','Open file',toolbar,{className:'file-label',htmlFor:'load-workshop'});file.className='file-input';
    listen(file,'change',async()=>{const chosen=file.files?.[0];if(chosen){if(chosen.size>8_000_000)show('WORKSHOP_BUDGET: save exceeds 8 MB. Accepted workspace retained.');else await run({type:'load',text:await chosen.text()});}file.value='';});
    el('h2','Parts library',library);const searchLabel=el('label','Find a part',library),search=el('input',null,searchLabel,{type:'search',placeholder:'Shelf, vault, cloth…'});const parts=el('div',null,library,{className:'part-list'});
    const partInfo=el('div',null,library,{className:'part-info'}),partName=el('h3','',partInfo),dimensions=el('p','',partInfo),version=el('p','',partInfo),finishLabel=el('label','Visual finish',partInfo),finish=el('select',null,finishLabel);
    button('Preview selected part',partInfo,()=>presenter.showPreview(palette.id,finish.value).then(result=>{if(result.ok)show('Asset preview only. Nothing has been placed; switch to Workspace to edit.');}));
    const placeForm=el('form',null,partInfo),placeInputs={};
    function numberInput(parent,label,value,step='.1'){const l=el('label',label,parent),input=el('input',null,l,{type:'number',value:String(value),step});return input;}
    el('h3','Place at ground floor',placeForm);for(const [key,label,value] of [['x','x (m)',5],['y','y (m)',6],['h','Floor height h (m)',0]])placeInputs[key]=numberInput(placeForm,label,value);
    const qLabel=el('label','Quarter turns',placeForm),placeTurn=el('select',null,qLabel);for(let i=0;i<4;i++)el('option',`${i} · ${i*90}°`,placeTurn,{value:String(i)});
    const placeParams=el('div',null,placeForm),parameterInputs=new Map();const place=el('button','Place part',placeForm,{type:'submit'});
    function selectPart(c){presenter.cancelPreview();palette=c;partName.textContent=c.label;const b=c.bounds;dimensions.textContent=`${(b.max.x-b.min.x).toFixed(2)} × ${(b.max.y-b.min.y).toFixed(2)} × ${(b.max.h-b.min.h).toFixed(2)} m; local h ${b.min.h.toFixed(2)}…${b.max.h.toFixed(2)}.`;version.textContent=`${c.id} @ ${c.version} · ${c.family}`;
      finish.replaceChildren();for(const v of c.variants)el('option',v.id,finish,{value:v.id});placeParams.replaceChildren();parameterInputs.clear();for(const p of c.parameters){const input=numberInput(placeParams,`${p.id} (${p.unit}; ${p.min}…${p.max})`,p.default);input.min=p.min;input.max=p.max;parameterInputs.set(p.id,input);}for(const b of parts.children)b.setAttribute('aria-pressed',String(b.dataset.partId===c.id));
    }
    function drawParts(){parts.replaceChildren();for(const c of registry.catalogue.filter(c=>(c.label+' '+c.id+' '+c.family).toLowerCase().includes(search.value.toLowerCase()))){const b=el('button',c.label,parts,{type:'button'});b.dataset.partId=c.id;b.setAttribute('aria-pressed',String(palette?.id===c.id));}}
    listen(parts,'click',event=>{const b=event.target.closest('button[data-part-id]');if(b&&parts.contains(b))selectPart(registry.component(b.dataset.partId));});
    listen(finish,'change',()=>presenter.cancelPreview());listen(search,'input',drawParts);drawParts();selectPart(registry.component('lime-kit:shelf'));
    listen(placeForm,'submit',e=>{e.preventDefault();run({type:'place',definitionId:palette.id,finish:finish.value,transform:{x:Number(placeInputs.x.value),y:Number(placeInputs.y.value),h:Number(placeInputs.h.value),quarterTurns:Number(placeTurn.value)},parameters:Object.fromEntries([...parameterInputs].map(([k,v])=>[k,Number(v.value)]))});});
    button('Workspace',viewbar,()=>{presenter.workspace();show('Workspace. Drag to orbit; right-drag to pan; wheel to zoom.');});button('Room entry view',viewbar,()=>presenter.roomView(service.read().origin));button('Fit view',viewbar,()=>presenter.fit());const clayLabel=el('label','Clay inspection ',viewbar),clay=el('input',null,clayLabel,{type:'checkbox'});listen(clay,'change',()=>presenter.setClay(clay.checked));
    el('h2','Authored instances',inspector);const selectedLabel=el('label','Select placed instance',inspector),instances=el('select',null,selectedLabel);listen(instances,'change',()=>run({type:'select',instanceId:instances.value||null}));
    const editForm=el('form',null,inspector),editTitle=el('h3','No instance selected',editForm),editInputs={},editTurn=el('select',null,el('label','Quarter turns',editForm));for(let i=0;i<4;i++)el('option',`${i} · ${i*90}°`,editTurn,{value:String(i)});
    for(const [k,label] of [['x','x (m)'],['y','y (m)'],['h','Floor height h (m)']])editInputs[k]=numberInput(editForm,label,0);
    const editFinish=el('select',null,el('label','Visual finish',editForm)),editParams=el('div',null,editForm),editParameterInputs=new Map(),apply=el('button','Apply edit',editForm,{type:'submit'});
    const turn=button('Turn +90°',inspector,()=>{const state=service.read(),i=allInstances(state.document).find(i=>i.id===state.selection);if(i)run({type:'edit',instanceId:i.id,transform:{...i.transform,quarterTurns:(i.transform.quarterTurns+1)%4}});});
    const remove=button('Delete selected',inspector,()=>{const id=service.read().selection;if(id)run({type:'delete',instanceId:id});});
    const history=el('div',null,inspector,{className:'history'}),undo=button('Undo',history,()=>run({type:'undo'})),redo=button('Redo',history,()=>run({type:'redo'}));button('Clear session history',inspector,()=>run({type:'clear-history'}));
    const warning=el('p','Arbitrary edits do not inherit the original fixture clearance proof. Props and shelves create no standing floor or source action.',inspector,{className:'warning'});
    const details=el('details',null,inspector);el('summary','Compiler and resource evidence',details);const evidence=el('pre','',details);
    const provenance=el('details',null,inspector);el('summary','Source and ownership',provenance);el('p',`Artist ${registry.reference.artistCommit}. Original recipes and source associations are inert provenance. The neutral fixture inherits no original source/rest behavior.`,provenance);el('p','Export/checkpoint saves current authored content, visual choices and selection. Session undo/redo is not serialized; reopening is one undoable replacement in the current session. Camera/clay mode is a temporary inspection setting.',provenance);
    function refresh(state){const rows=allInstances(state.document);instances.replaceChildren();el('option','No selection',instances,{value:''});for(const i of rows)el('option',`${i.id} · ${registry.component(i.definition.id).label}`,instances,{value:i.id});instances.value=state.selection??'';
      const i=rows.find(i=>i.id===state.selection);editForm.hidden=!i;turn.disabled=remove.disabled=!i;undo.disabled=!state.undoDepth;redo.disabled=!state.redoDepth;
      if(i){const c=registry.component(i.definition.id);editTitle.textContent=`${i.id} · ${c.label}`;for(const k of ['x','y','h'])editInputs[k].value=i.transform[k];editTurn.value=i.transform.quarterTurns;editFinish.replaceChildren();for(const v of c.variants)el('option',v.id,editFinish,{value:v.id});editFinish.value=state.choices[i.id];editParams.replaceChildren();editParameterInputs.clear();for(const p of c.parameters){const input=numberInput(editParams,`${p.id} (${p.unit}; ${p.min}…${p.max})`,i.parameters[p.id]??p.default);input.min=p.min;input.max=p.max;editParameterInputs.set(p.id,input);}}
      evidence.textContent=JSON.stringify({revision:state.revision,documentRevision:state.document.revision,compiledId:state.scene.id,definitionLocks:state.scene.definitionLocks,registryId:registry.reference.id,instances:rows.length,selection:state.selection,origin:state.origin,modified:state.modified,history:{undo:state.undoDepth,redo:state.redoDepth,serialized:false},renderer:presenter.inspect()},null,2);
      warning.textContent=state.modified?'Edited workspace: original fixture clearance/contact results do not apply. No new standing floor, route or source permission is granted.':'Original/starter authoring context. Local fixture evidence is separate from this editor; no player movement or source effects run.';
    }
    listen(editForm,'submit',e=>{e.preventDefault();const id=service.read().selection;if(id)run({type:'edit',instanceId:id,transform:{x:Number(editInputs.x.value),y:Number(editInputs.y.value),h:Number(editInputs.h.value),quarterTurns:Number(editTurn.value)},parameters:Object.fromEntries([...editParameterInputs].map(([k,v])=>[k,Number(v.value)])),finish:editFinish.value});});
    const unsubscribe=service.subscribe(refresh);refresh(service.read());presenter.workspace();show('Ready. Select a native part, preview it, then place it over the real starter tiles.');
    const dispose=()=>{if(closed)return;closed=true;unsubscribe();events.splice(0).forEach(off=>off());service.dispose();presenter.dispose();persistence.close().catch(()=>{});owned.forEach(n=>n.remove());};
    const inspection=Object.freeze({inspect:presenter.inspect,workspace:presenter.workspace,roomView:presenter.roomView,fit:presenter.fit,setClay:presenter.setClay,showPreview:presenter.showPreview,cancelPreview:presenter.cancelPreview});
    listen(globalThis,'pagehide',dispose);return Object.freeze({service,registry,presenter:inspection,read:()=>service.read(),dispose});
  }catch(error){service?.dispose();presenter?.dispose();events.splice(0).forEach(off=>off());persistence.close().catch(()=>{});show('Workshop could not open: '+(error.message??'selected resource unavailable'));throw error;}
}
