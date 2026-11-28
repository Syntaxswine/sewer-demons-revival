// Browser-independent session/input/checkpoint glue. Host and checkpoint store
// are supplied explicitly; this module creates no DOM, scheduler or renderer.
import {projectLocation,createWalkIntent,createInteractionIntent,createTraversalIntent} from 'sewer-demons-revival/location-view';
import {randomUUID} from './platform.mjs';
import {cameraRelative,lookFrom} from './camera-math.mjs';
import {checkpointRecord,validateCheckpoint} from './checkpoint.mjs';
const contextKeys=['runId','worldId','mapId','bindingDigest','bodyProfileId'];
const sameContext=(a,b)=>a&&b&&contextKeys.every(key=>a[key]===b[key]);
const samePoint=(a,b)=>['x','y','h'].every(key=>a[key]===b[key]);
const sameLook=(a,b)=>a&&b&&a.yaw===b.yaw&&a.pitch===b.pitch;
const refusal=(code)=>({ok:false,code,events:[]});
const messages={MAP_DESTINATION_UNSUPPORTED:'The passage beyond this map is not yet connected.',NO_SUPPORT:'There is no clear footing that way.',BLOCKED:'The way is blocked.',RECEIPT_BUDGET:'This playtest session has reached its limit. Save before starting a new journey.',SAVE_BUDGET:'This playtest session has reached its save limit. Your last checkpoint is still available.'};
export function createPhoneSession({createHost,checkpoints,seed=randomUUID(),runId=randomUUID(),life,startPaused=false,onChange=()=>{},onResetInputs=()=>{},yieldForPaint=()=>Promise.resolve()}={}) {
  if(typeof createHost!=='function'||typeof checkpoints?.read!=='function'||typeof checkpoints?.write!=='function')throw Error('PHONE_SESSION_BINDINGS');
  let host=createHost({seed,runId,...(life?{life}:{})}),view,look={yaw:0,pitch:0},move={x:0,y:0},traverseLease=null;
  let retired=false,feedback=null,lastCheckpoint=null,checkpointStatus='unsaved',serial=0,blocked=null,operation=0,hasInput=false,pendingSave=null;
  const nonce=randomUUID().replaceAll('-','').slice(0,8),pauses=new Set(startPaused?['preparing']:[]);
  function project(){const result=projectLocation(host.snapshot());if(!result.ok)throw Error('PHONE_HOST_VIEW');return result.view;}view=project();
  const state=()=>Object.freeze({look:Object.freeze({...look}),feedback,paused:pauses.size>0,checkpoint:Object.freeze({available:!!lastCheckpoint,status:checkpointStatus})});
  const checkpointMatches=record=>record&&record.nativeSave===host.save()&&sameLook(record.look,look);
  function notify(meta={}){if(retired)return;try{onChange(view,state(),meta);}catch{feedback='The display could not be refreshed.';}}
  function resetInputs(){move={x:0,y:0};traverseLease=null;blocked=null;try{onResetInputs();}catch{}}
  function freshOffer(offer){return offer&&offer.stateRevision===view.stateRevision&&sameContext(offer.context,view.context);}
  function intentOptions(offer=view){return {commandId:`p:${nonce}:${(serial++).toString(36)}`,acceptedView:offer,expectedContext:offer.context};}
  function commit(prepared) {
    if(!prepared.ok){feedback=prepared.error.message;notify();return refusal(prepared.error.code);}
    const previous=view,result=host.dispatch(prepared.intent);
    if(!result.ok){feedback=messages[result.code]||'That action could not be completed.';notify();return result;}
    const projected=projectLocation(host.snapshot(),{acceptedView:view});
    if(!projected.ok){pauses.add('view');resetInputs();feedback='The scene needs to be reloaded.';notify();return result;}
    view=projected.view;
    if(!result.retry){hasInput=true;checkpointStatus='unsaved';feedback=null;}
    const arrived=previous.pose.motion==='traversing'&&view.pose.motion==='idle';if(arrived)traverseLease=null;
    notify({previous,result});
    if(!result.retry&&(view.storyRevision!==previous.storyRevision||arrived||prepared.intent.kind==='interact'))void saveCheckpoint();
    return result;
  }
  async function saveCheckpoint() {
    if(retired)return refusal('DISPOSED');
    const record=checkpointRecord(host.save(),look);
    if(pendingSave&&pendingSave.record.nativeSave===record.nativeSave&&sameLook(pendingSave.record.look,record.look))return pendingSave.promise;
    checkpointStatus='unsaved';feedback='Saving checkpoint…';notify();
    const pending={record,promise:null};
    let writing;try{writing=checkpoints.write(record);}catch(error){writing=Promise.reject(error);}
    pending.promise=Promise.resolve(writing).then(()=>{lastCheckpoint=record;checkpointStatus=checkpointMatches(record)?'saved':'unsaved';feedback=checkpointStatus==='saved'?'Checkpoint saved.':'Checkpoint saved. New changes are unsaved.';notify();return {ok:true,events:[]};},()=>{checkpointStatus='error';feedback='The checkpoint could not be saved. Your current journey is still here.';notify();return refusal('CHECKPOINT_WRITE');}).finally(()=>{if(pendingSave===pending)pendingSave=null;});
    pendingSave=pending;return pending.promise;
  }
  function beginOperation(){const token=++operation;pauses.add('operation');resetInputs();return token;}
  function finishOperation(token){if(operation===token){pauses.delete('operation');notify();}}
  async function loadCheckpoint() {
    if(retired)return refusal('DISPOSED');const token=beginOperation();feedback='Loading checkpoint…';notify({reset:true});
    try {
      const found=await checkpoints.read();if(retired||token!==operation)return refusal('CANCELLED');
      if(!found){feedback='There is no checkpoint to continue.';return refusal('CHECKPOINT_EMPTY');}
      const record=validateCheckpoint(found),result=host.load(record.nativeSave);
      if(!result.ok){feedback='That checkpoint could not be loaded. Your current journey is unchanged.';return result;}
      view=project();look={...record.look};lastCheckpoint=record;checkpointStatus='saved';hasInput=true;blocked=null;feedback='Checkpoint continued.';notify({reset:true});return result;
    }catch{feedback='That checkpoint could not be loaded. Your current journey is unchanged.';return refusal('CHECKPOINT_READ');}
    finally{finishOperation(token);}
  }
  async function newRun({seed:nextSeed=randomUUID(),runId:nextRunId=randomUUID()}={}) {
    if(retired)return refusal('DISPOSED');const token=beginOperation();feedback='Preparing a new journey…';notify({reset:true});
    try {
      await yieldForPaint();if(retired||token!==operation)return refusal('CANCELLED');
      const candidate=createHost({seed:nextSeed,runId:nextRunId}),result=projectLocation(candidate.snapshot());if(!result.ok)throw Error('PHONE_HOST_VIEW');
      host=candidate;view=result.view;look={yaw:0,pitch:0};hasInput=true;checkpointStatus='unsaved';feedback='A new journey begins.';notify({reset:true});void saveCheckpoint();return {ok:true,events:[]};
    }catch{feedback='A new journey could not be prepared. Your current one is still here.';return refusal('NEW_RUN_FAILED');}
    finally{finishOperation(token);}
  }
  const ready=(async()=>{try{const found=await checkpoints.read();if(retired)return;if(found&&!lastCheckpoint)lastCheckpoint=validateCheckpoint(found);if(checkpointStatus!=='error')checkpointStatus=checkpointMatches(lastCheckpoint)?'saved':'unsaved';notify();}catch{checkpointStatus='error';feedback='Checkpoint storage is unavailable.';notify();}})();
  const session={
    ready,read:()=>Object.freeze({view,...state()}),nativeSave:()=>host.save(),
    move(vector) {
      if(retired||!vector||!Number.isFinite(vector.x)||!Number.isFinite(vector.y)||Math.hypot(vector.x,vector.y)>1.000001)return false;
      const next=pauses.size?{x:0,y:0}:{x:vector.x,y:vector.y};if(next.x!==move.x||next.y!==move.y)blocked=null;move=next;return true;
    },
    lookBy(delta) {if(retired||pauses.size)return false;const next=lookFrom(look,delta);if(!sameLook(next,look)){if(next.yaw!==look.yaw)blocked=null;look=next;hasInput=true;checkpointStatus='unsaved';feedback=null;notify();}return true;},
    traverse({held,view:offered}) {
      if(!held){traverseLease=null;blocked=null;return true;}
      if(retired||pauses.size||!freshOffer(offered)||!view.canAdvanceTraversal)return false;
      traverseLease={context:{...view.context},routeId:view.pose.traversal.routeId,direction:view.pose.traversal.direction};blocked=null;return true;
    },
    interact({actionId,view:offered}) {
      if(retired)return refusal('DISPOSED');
      if(pauses.size||!freshOffer(offered)){feedback='The action has changed. Try it again.';notify();return refusal('STALE_OFFER');}
      blocked=null;return commit(createInteractionIntent(host.snapshot(),{...intentOptions(offered),actionId}));
    },
    step(seconds=.1) {
      if(retired||pauses.size||!Number.isFinite(seconds)||seconds<=0||seconds>.1)return null;
      const held=move.x!==0||move.y!==0,travel=view.pose.traversal;
      const lease=traverseLease&&travel&&sameContext(traverseLease.context,view.context)&&traverseLease.routeId===travel.routeId&&traverseLease.direction===travel.direction;
      if(!held&&!lease)return null;
      const direction=cameraRelative(move,look.yaw),key=JSON.stringify({context:view.context,revision:view.stateRevision,direction,travel});if(blocked===key)return null;
      const previous=view,result=commit(travel?createTraversalIntent(host.snapshot(),{...intentOptions(),seconds}):createWalkIntent(host.snapshot(),{...intentOptions(),direction,seconds}));
      if(!result.ok||samePoint(previous.pose.position,view.pose.position))blocked=JSON.stringify({context:view.context,revision:view.stateRevision,direction,travel:view.pose.traversal});
      return result;
    },
    setPaused(owner,value,{save=true}={}) {
      if(retired||typeof owner!=='string'||!owner)return;
      const had=pauses.has(owner);if(value)pauses.add(owner);else pauses.delete(owner);if(had===!!value)return;
      if(value)resetInputs();notify({reset:!!value});if(value&&save&&hasInput&&checkpointStatus!=='saved')void saveCheckpoint();
    },
    resetInputs,saveCheckpoint,loadCheckpoint,newRun,
    dispose(){if(retired)return;retired=true;operation++;resetInputs();checkpoints.close?.();}
  };
  notify({reset:true});return Object.freeze(session);
}
