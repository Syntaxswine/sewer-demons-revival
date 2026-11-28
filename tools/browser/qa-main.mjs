// Explicit visible test controls. No global host handle, evaluate mutations or
// alternative simulation. Fixture load/save use the mounted real app boundary.
import {mountHellmouthPlaytest} from 'sewer-demons-revival/phone-playtest';
import {checkpointRecord,validateCheckpoint} from '../game/apps/hellmouth-playtest/checkpoint.mjs';
import {runPhoneBrowserChecks} from './phone-browser-checks.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),panel=$('qa-panel'),status=$('qa-status'),inspector=$('qa-inspector'),start=$('qa-start');
const manifest=await (await fetch('./starts.json',{cache:'no-store'})).json();
if(manifest.kind!=='sdr-phone-qa-starts')throw Error('QA_START_MANIFEST');
for(const entry of manifest.starts){const option=document.createElement('option');option.value=entry.id;option.textContent=`${entry.label} · ${entry.placeId} · r${entry.stateRevision}`;start.append(option);}
let app=null,store=null,retired=false,busy=false,openedMenu=false,loaded='fresh normal game',lastReport=null,runController=null;
const syntheticRuns=[];
function memory(initial=null){let value=initial,closed=false;return {read:async()=>value,write:async record=>{if(closed)throw Error('QA_STORE_CLOSED');value=validateCheckpoint(record);},replace(record){value=validateCheckpoint(record);},close(){closed=true;},get closed(){return closed;}};}
const report=message=>{status.textContent=message;};
function openPanel(){if(app&&!app.read().paused){stage.querySelector('[data-phone-control="menu"]')?.click();openedMenu=true;}stage.inert=true;panel.hidden=false;$('qa-open').setAttribute('aria-expanded','true');update();}
function closePanel(){stage.inert=false;panel.hidden=true;$('qa-open').setAttribute('aria-expanded','false');if(openedMenu){openedMenu=false;stage.querySelector('[data-phone-control="resume"]')?.click();}stage.querySelector('canvas')?.focus({preventScroll:true});}
function checkMode(){ $('qa-run-pointers').disabled=$('qa-mode').value==='inspect'; }
$('qa-mode').addEventListener('change',checkMode);
function update(){
  if(!app?.read)return;const state=app.read(),scene=app.inspect(),rect=stage.querySelector('canvas').getBoundingClientRect();
  lastReport={kind:'sdr-actual-browser-qa',productionSourceCommit:manifest.productionSourceCommit,productionSourceDirty:manifest.productionSourceDirty,productionPacketSHA256:manifest.productionPacketSHA256,
    fixtureLabel:loaded,storage:'isolated memory (no production IndexedDB)',sourcePlace:state.view.currentPlaceId,sourcePassage:state.view.story.passageId,
    context:state.view.context,stateRevision:state.view.stateRevision,storyRevision:state.view.storyRevision,
    nativePose:state.view.pose,cameraLook:state.look,paused:state.paused,checkpoint:state.checkpoint,feedback:state.feedback,
    scene,viewport:{width:innerWidth,height:innerHeight},drawable:{width:rect.width,height:rect.height},devicePixelRatio};
  const text=JSON.stringify(lastReport,null,2);if(inspector.textContent!==text)inspector.textContent=text;
}
async function mount(record=null){
  if(app){app.dispose();if(store.closed)throw Error('BORROWED_STORE_WAS_CLOSED');store.close();}app=null;
  store=memory(record);app=await mountHellmouthPlaytest({root:stage,assetManifestURL:new URL('../asset-manifest.json',import.meta.url),checkpointStore:store,rearFill:$('qa-rear-fill').checked});
  if(app.error)throw Error('QA_APP_MOUNT');if(record){const result=await app.loadCheckpoint();if(!result.ok)throw Error('QA_COMMON_DECODER: '+result.code);}
  if(!panel.hidden){stage.inert=false;openedMenu=false;openPanel();}update();
}
async function operation(run){if(busy||retired)return;busy=true;try{await run();update();}catch(error){report(String(error.message||error));}finally{busy=false;}}
$('qa-open').addEventListener('click',()=>{if(runController){runController.abort();report('Cancelling the bounded synthetic sequence…');}else openPanel();});$('qa-close').addEventListener('click',closePanel);
$('qa-load-start').addEventListener('click',()=>operation(async()=>{
  const entry=manifest.starts.find(item=>item.id===start.value);const response=await fetch(new URL(entry.path,import.meta.url),{cache:'no-store'});if(!response.ok)throw Error('QA_START_FETCH');
  const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==entry.bytes||hash!==entry.sha256)throw Error('QA_START_IDENTITY');
  const record=validateCheckpoint(JSON.parse(new TextDecoder().decode(bytes)));loaded=`${entry.id}; ${entry.source.kind}; ${entry.source.commandCount} accepted prefix commands; run ${entry.context.runId}`;
  await app.saveCheckpoint();store.replace(record);const result=await app.loadCheckpoint();if(!result.ok)throw Error('QA_COMMON_DECODER: '+result.code);
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(app.nativeSave()))),b=>b.toString(16).padStart(2,'0')).join('');if(actual!==entry.nativeSaveSHA256)throw Error('QA_RESTORE_BYTES');
  if(entry.syntheticCheck){$('qa-mode').value=entry.syntheticCheck.mode;$('qa-vector-x').value=String(entry.syntheticCheck.vector.x);$('qa-vector-y').value=String(entry.syntheticCheck.vector.y);$('qa-action-id').value=entry.syntheticCheck.actionId;}
  else if(entry.id.startsWith('primer-')){$('qa-mode').value='inspect';$('qa-vector-x').value='0';$('qa-vector-y').value='0';}
  else {$('qa-mode').value=entry.pose.motion==='traversing'?'traversal':'walk';$('qa-vector-x').value='0';$('qa-vector-y').value='1';}
  checkMode();report('Loaded genuine replay checkpoint through the common decoder; complete native save SHA256 matches. Camera is a labelled presentation preset.'+(entry.syntheticCheck?' Moving Action defaults have a headless two-tick plus spare-tick reach check.':entry.id.startsWith('primer-')?' Stationary primer start: use the real controls to learn or inspect. Select primer moving action for synthetic Action checks.':''));
}));
$('qa-apply-light').addEventListener('click',()=>operation(async()=>{const state=app.read(),record=checkpointRecord(app.nativeSave(),state.look);await mount(record);report('Same complete native state and camera restored; only local rear fill changed.');}));
function download(bytes,type,name){const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('qa-report').addEventListener('click',()=>{update();download(JSON.stringify(lastReport,null,2)+'\n','application/json','hellmouth-qa-state.json');});
$('qa-export-results').addEventListener('click',()=>download(JSON.stringify(syntheticRuns,null,2)+'\n','application/json','hellmouth-synthetic-results.json'));
$('qa-run-pointers').addEventListener('click',()=>operation(async()=>{
  const mode=$('qa-mode').value,vector={x:Number($('qa-vector-x').value),y:Number($('qa-vector-y').value)},actionId=mode==='action'?$('qa-action-id').value:undefined;
  if(mode==='inspect'){report('Inspect mode runs no synthetic events. Return to real controls for stationary story interactions.');return;}
  const before=app.read();closePanel();runController=new AbortController();const entries=[];
  try{const result=await runPhoneBrowserChecks({root:stage,viewport:stage.querySelector('canvas'),read:()=>app.read(),mode,vector,actionId,signal:runController.signal,report:entry=>entries.push(entry)});
    syntheticRuns.push({fixtureLabel:loaded,mode,vector,viewport:{width:innerWidth,height:innerHeight},before,after:app.read(),result});
  }catch(error){syntheticRuns.push({fixtureLabel:loaded,mode,vector,error:String(error.message||error),entries});}
  finally{runController=null;openPanel();$('qa-results').textContent=JSON.stringify(syntheticRuns,null,2);report('Synthetic sequence finished. See all passed/failed cases and limitations below.');}
}));
const poll=setInterval(()=>{if(!retired&&!panel.hidden)update();},250);
addEventListener('pagehide',()=>{retired=true;runController?.abort();clearInterval(poll);app?.dispose();store?.close();});
await operation(async()=>{await mount();report('Real app ready. Open QA for read-only telemetry and authentic replay starts.');});
