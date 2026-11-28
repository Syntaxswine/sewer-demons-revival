import {byteLength as __browserByteLength} from "../../apps/hellmouth-playtest/platform.mjs";
// Optional consumer of the exact reviewed public package. No DOM/art decoder.
import {createHash} from "../../apps/hellmouth-playtest/platform.mjs";
import {openWorld,assertWorldCompatible} from '@nautilus-engine/core/world';
import {createInteractionState,openInteractionState,createInteractionActor,openInteractionActor,createInteractionQueries,previewInteraction,applyInteraction,walkActor,advanceTraversal} from '@nautilus-engine/core/interactions';
import {generateCampaign,routeIdFor} from '../campaign/index.mjs';
import {createStoryHost,HELLMOUTH_STORY_PROFILE} from '../story/index.mjs';
import {copy,digest,freeze,requireThat} from '../campaign/data.mjs';
import selection from '../../source/nautilus-selection.json' with {type:'json'};
import {NATIVE_PROFILE,SLIDING_NATIVE_PROFILE,BODY_PROFILE,MAX_SAVE_BYTES,MAX_RECEIPTS,MAX_SLIDING_RECEIPTS,fields,checkedCommand,crossedPortals,canReachAnchor,pathLength,distance,pointIn} from './protocol.mjs';
import {describePlace,unsupportedActions} from './presentation.mjs';
import {SLIDING_PROFILE,createHellmouthSlidingQueries} from './sliding.mjs';
const consumer={id:'revival-hellmouth-walk',contractVersion:1,
  schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],
  capabilities:['nautilus-extended-height-v1','nautilus-world-aabb-v1','nautilus-standard-interactions-v1'].map(id=>({id,versions:[1]}))};
const storyHost = saved => createStoryHost({saved,storyProfile:HELLMOUTH_STORY_PROFILE});
const resultEvents = error => ({ok:false,code:error.code || 'HELLMOUTH_REFUSED',events:[]});

// Internal factory: production calls it with the fixed accepted definition only.
// Test-only schema fixtures do not become a selectable production map profile.
export function bindHellmouthDefinition(definition,{movementProfile='legacy-box-stop-v1',candidateValidation=movementProfile===SLIDING_PROFILE?'delta':'full'}={}) {
  requireThat(['legacy-box-stop-v1',SLIDING_PROFILE].includes(movementProfile),'MOVEMENT_PROFILE_UNSUPPORTED');
  requireThat(['full','delta'].includes(candidateValidation)&&(movementProfile===SLIDING_PROFILE||candidateValidation==='full'),'CANDIDATE_VALIDATION_PROFILE');
  const sliding=movementProfile===SLIDING_PROFILE,profile=sliding?SLIDING_NATIVE_PROFILE:NATIVE_PROFILE;
  const receiptLimit=sliding?MAX_SLIDING_RECEIPTS:MAX_RECEIPTS;
  const fixed=freeze(copy(definition)), fixedWorld=openWorld(fixed.world);
  assertWorldCompatible(fixedWorld,consumer);
  const fixedInteractions=createInteractionState({worldId:fixedWorld.id,stairs:fixed.stairRoutes});
  const fixedDefinitionDigest=digest(fixed),fixedWorldDigest=digest(fixedWorld);
  const {revision:unusedRevision,...fixedStaticInteractions}=fixedInteractions;
  const fixedInteractionDigest=digest(fixedStaticInteractions);
  const initialActor=createInteractionActor({id:'hellmouth-player',position:fixed.spawn.position,floorId:fixed.spawn.floorId,
    heightM:BODY_PROFILE.heightM,radiusM:BODY_PROFILE.radiusM,speedMps:BODY_PROFILE.speedMps});
  const bindingDigest=digest({definition:fixed,engineIdentity:selection.archiveSHA256,...(sliding?{movementProfile,sourceCrossings:'accepted-segments-v1',receiptLimit}:{})});
  function contextFor(story) {const snapshot=story.snapshot();return {runId:snapshot.runId,worldId:snapshot.worldId,mapId:fixed.mapId,bindingDigest,bodyProfileId:BODY_PROFILE.id};}
  const slidingQueries=sliding?createHellmouthSlidingQueries(fixedWorld,fixed.boundaries):null;
  const queriesFor = scene => slidingQueries || createInteractionQueries(scene.world,{actors:()=>[scene.actor]});
  function checkedScene(input) {
    fields(input,['world','interactions','actor'],'SCENE_FIELDS');
    const scene={world:openWorld(input.world),interactions:openInteractionState(input.interactions),actor:openInteractionActor(input.actor)};
    const {revision,...staticInteractions}=scene.interactions;
    requireThat(digest(scene.world)===fixedWorldDigest && digest(staticInteractions)===fixedInteractionDigest,'GEOMETRY_IDENTITY');
    const {actor}=scene;
    requireThat(actor.id===initialActor.id && actor.heightM===BODY_PROFILE.heightM && actor.radiusM===BODY_PROFILE.radiusM && actor.speedMps===BODY_PROFILE.speedMps,'BODY_IDENTITY');
    for(const boundary of fixed.boundaries) if(actor.floorId===boundary.floorId) {
      const signed=(actor.position.x-boundary.point.x)*boundary.normal.x+(actor.position.y-boundary.point.y)*boundary.normal.y;
      const projected={...actor.position,x:actor.position.x-signed*boundary.normal.x,y:actor.position.y-signed*boundary.normal.y};
      requireThat(!(signed*boundary.outwardDirection>1e-7&&pointIn(projected,boundary.bounds)),'UNSUPPORTED_DESTINATION_POSE');
    }
    const queries=queriesFor(scene);
    if(!actor.traversal) {
      const landing={floorId:actor.floorId,position:actor.position};
      requireThat(queries.landing({actor,landing}).ok && (sliding?queries.move({state:scene.interactions,actor,from:actor.position,to:actor.position}):queries.sweep({state:scene.interactions,actor,from:actor.position,to:actor.position})).ok,'INVALID_SAVED_CONTACT');
    } else {
      const travel=actor.traversal, stairs=scene.interactions.stairs.find(route=>route.id===travel.stairId);
      requireThat(stairs,'MISSING_ROUTE');
      // The SDK checks exact authored path, floor, progress interpolation, body
      // dimensions and current sweep. Restore additionally checks the complete
      // retained approach/path, not only the next millimetre of movement.
      const from=travel.direction===1?stairs.from:stairs.to, to=travel.direction===1?stairs.to:stairs.from;
      const startActor={...actor,position:travel.path[0],traversal:null};
      requireThat(queries.landing({actor,landing:from}).ok && queries.landing({actor,landing:to}).ok &&
        queries.walk({state:scene.interactions,actor:startActor,from:travel.path[0],to:from.position}).ok,'INVALID_SAVED_ROUTE');
      for(let i=1;i<travel.path.length;i++) requireThat(queries.sweep({state:scene.interactions,actor,from:travel.path[i-1],to:travel.path[i]}).ok,'INVALID_SAVED_ROUTE');
      requireThat(advanceTraversal(scene.interactions,actor,{seconds:1e-10},queries).ok,'INVALID_SAVED_ROUTE');
    }
    return scene;
  }
  // Fixed geometry correspondence/landing validation is done once per binding.
  queriesFor({world:fixedWorld,actor:initialActor}).validateBindings(fixedInteractions);
  checkedScene({world:fixedWorld,interactions:fixedInteractions,actor:initialActor});
  function matchingPlace(actor, placeId) {
    if(fixed.regions) return fixed.regions.some(region=>region.placeId===placeId&&region.floorIds.includes(actor.floorId)&&region.bounds.some(bounds=>pointIn(actor.position,bounds)));
    // Half-spaces come from the accepted source boundaries, never the jaw seam.
    // At the exact shared plane either adjacent passage may own the feet.
    if(actor.floorId!==fixed.spawn.floorId || actor.traversal) return placeId==='place:TheThroat';
    const signed=portal=>(actor.position.x-portal.point.x)*portal.normal.x+(actor.position.y-portal.point.y)*portal.normal.y;
    const side=fixed.passages.find(p=>p.positivePlaceId==='place:TheArrivals'), rear=fixed.passages.find(p=>p.positivePlaceId==='place:TheThroat');
    if(placeId==='place:TheArrivals') return signed(side)>=-1e-7;
    if(placeId==='place:TheThroat') return signed(rear)>=-1e-7 && signed(side)<=1e-7;
    return placeId==='place:Hellmouth' && signed(side)<=1e-7 && signed(rear)<=1e-7;
  }
  function checkedSave(value) {
    requireThat(__browserByteLength(JSON.stringify(value) || '')<=MAX_SAVE_BYTES,'SAVE_BUDGET');
    fields(value,['kind','schemaVersion','profile','engineIdentity','bindingDigest','definition','stateRevision','receipts','scene','storySave'],'SAVE_VERSION');
    requireThat(value.kind==='revival-hellmouth-native-save' && value.schemaVersion===1 && value.profile===profile && value.engineIdentity===selection.archiveSHA256 && value.bindingDigest===bindingDigest,'SAVE_VERSION');
    requireThat(digest(value.definition)===fixedDefinitionDigest,'GEOMETRY_IDENTITY');
    requireThat(Number.isSafeInteger(value.stateRevision) && value.stateRevision>=0 && Array.isArray(value.receipts) && value.receipts.length===value.stateRevision && value.receipts.length<=receiptLimit,'RECEIPT_DATA');
    const story=storyHost(value.storySave), context=contextFor(story), ids=new Set();
    for(const [i,receipt] of value.receipts.entries()) {
      fields(receipt,['commandId','command','revision'],'RECEIPT_DATA');
      const command=checkedCommand(receipt.command,context);
      requireThat(command.stateRevision===i && receipt.revision===i+1 && receipt.commandId===command.commandId && !ids.has(command.commandId),'RECEIPT_DATA');
      ids.add(command.commandId);
    }
    const scene=checkedScene(value.scene);
    requireThat(scene.actor.revision<=value.stateRevision && scene.interactions.revision<=2*value.stateRevision && story.snapshot().stateRevision<=value.stateRevision,'STATE_REVISIONS');
    requireThat(matchingPlace(scene.actor,story.snapshot().currentPlaceId),'PASSAGE_POSE_MISMATCH');
    return copy({...value,scene});
  }
  function decode(text) {
    requireThat(typeof text==='string' && __browserByteLength(text)<=MAX_SAVE_BYTES,'SAVE_BUDGET');
    let value;try {value=JSON.parse(text);} catch {requireThat(false,'INVALID_JSON');}
    return checkedSave(value);
  }
  function actionsFor(retained,story,acceptedLife) {
    const {actor,interactions}=retained.scene, currentPlaceId=story.snapshot().currentPlaceId;
    if(actor.traversal) return [];
    const actions=copy(unsupportedActions[currentPlaceId] || []);
    if(currentPlaceId==='place:Hellmouth') {
      const anchor=fixed.anchors.find(item=>item.actionId==='Hellmouth:learn-inscription');
      const life=acceptedLife || story.inspect().state.life;
      const reason=life.magicKnown?'You already know the Word.':!canReachAnchor(actor,anchor)?'Stand beneath the inward script to reach it.':!story.previewInscription().available?'You cannot yet make sense of the script.':null;
      actions.unshift({actionId:anchor.actionId,label:'Trace the script with your finger',status:reason?'blocked':'available',reason});
    }
    if(currentPlaceId==='place:TheThroat') {
      for(const stair of fixed.unavailableStairs||[]) if(stair.floorIds.includes(actor.floorId))
        actions.unshift({actionId:`stairs:${stair.id}`,label:stair.label,status:'unsupported',reason:stair.reason});
      for(const stairs of interactions.stairs) if([stairs.from.floorId,stairs.to.floorId].includes(actor.floorId)) {
        const preview=previewInteraction(interactions,actor,{targetId:stairs.id},queriesFor(retained.scene));
        actions.unshift({actionId:`stairs:${stairs.id}`,label:stairs.label,status:preview.ok?'available':'blocked',reason:preview.ok?null:'Move to the clear stair landing.'});
      }
      if(fixed.boundaries.some(boundary=>boundary.actionId==='TheThroat:exit:0' && distance(actor.position,boundary.point)<=1.5))
        actions.push({actionId:'TheThroat:exit:0',label:'Continue into the Shambles',status:'unsupported',reason:'The passage beyond this map is not yet connected.'});
    }
    return actions;
  }
  return function createBoundHost({world,seed,runId,life,saved,persist=()=>true}={}) {
    let retained=saved===undefined?checkedSave({kind:'revival-hellmouth-native-save',schemaVersion:1,profile,engineIdentity:selection.archiveSHA256,bindingDigest,definition:fixed,stateRevision:0,receipts:[],
      scene:{world:fixedWorld,interactions:fixedInteractions,actor:initialActor},storySave:createStoryHost({world:world || generateCampaign({seed}),runId,life,storyProfile:HELLMOUTH_STORY_PROFILE}).save()}):decode(saved);
    // Opt-in profile only: private static state was fully validated above. SDK
    // operations return copied dynamic candidates; no caller receives these
    // references. Complete untrusted restores still use checkedSave/decode.
    let acceptedStory=sliding?storyHost(retained.storySave):null;
    let acceptedStorySave=sliding?acceptedStory.save():null;
    let acceptedLife=sliding?JSON.parse(retained.storySave).state.life:null;
    let acceptedText=sliding?JSON.stringify(retained):null;
    const textHash=text=>createHash('sha256').update(text).digest('hex');
    let acceptedHash=sliding?textHash(acceptedText):null;
    let committing=false;
    function accept(candidate,{trusted=false,sourceCandidate}={}) {
      requireThat(!committing,'REENTRANT_COMMIT');
      const next=sliding&&trusted?candidate:checkedSave(candidate),text=JSON.stringify(next);
      requireThat(__browserByteLength(text)<=MAX_SAVE_BYTES,'SAVE_BUDGET');
      const nextSource=sliding?(sourceCandidate || storyHost(next.storySave)):null;
      if(sliding&&trusted) {
        requireThat(next.stateRevision===retained.stateRevision+1&&next.receipts.length===next.stateRevision&&next.receipts.length<=receiptLimit,'RECEIPT_DATA');
        requireThat(next.scene.actor.revision<=next.stateRevision&&next.scene.interactions.revision<=2*next.stateRevision&&nextSource.snapshot().stateRevision<=next.stateRevision,'STATE_REVISIONS');
        requireThat(matchingPlace(next.scene.actor,nextSource.snapshot().currentPlaceId),'PASSAGE_POSE_MISMATCH');
      }
      const nextHash=sliding?textHash(text):null;
      const nextSourceSave=sliding?(nextSource===acceptedStory?acceptedStorySave:nextSource.save()):null;
      const nextLife=sliding&&nextSource!==acceptedStory?JSON.parse(next.storySave).state.life:acceptedLife;
      committing=true;
      try {
        requireThat(persist({expected:sliding?acceptedHash:digest(retained),save:text})===true,'COMMIT_DECLINED');
        if(sliding) {
          acceptedLife=nextLife;acceptedStory=nextSource;acceptedStorySave=nextSourceSave;acceptedText=text;acceptedHash=nextHash;
        }
        retained=next;
      } finally {committing=false;}
    }
    function innerCommand(story,outer,index,fields) {
      const snap=story.snapshot();
      return {commandId:`c4:${digest({commandId:outer.commandId,runId:outer.runId,worldId:outer.worldId,mapId:outer.mapId,bindingDigest,index})}`,
        runId:snap.runId,worldId:snap.worldId,stateRevision:snap.stateRevision,fromPlaceId:snap.currentPlaceId,...fields};
    }
    return Object.freeze({
      inspect() {return freeze(copy({...retained,story:(acceptedStory || storyHost(retained.storySave)).inspect()}));},
      save() {return sliding?acceptedText:JSON.stringify(retained);},
      snapshot() {
        const story=acceptedStory || storyHost(retained.storySave), snap=story.snapshot(), actor=retained.scene.actor, traversal=actor.traversal;
        return freeze(copy({schemaVersion:1,context:contextFor(story),stateRevision:retained.stateRevision,storyRevision:snap.stateRevision,currentPlaceId:snap.currentPlaceId,
          pose:{position:actor.position,floorId:actor.floorId,motion:traversal?'traversing':'idle',traversal:traversal?{routeId:traversal.stairId,direction:traversal.direction,distanceM:traversal.distanceM,totalLengthM:pathLength(traversal.path)}:null},
          story:describePlace(snap.currentPlaceId),actions:actionsFor(retained,story,acceptedLife)}));
      },
      load(text) {try {requireThat(!committing,'REENTRANT_COMMIT');accept(decode(text));return {ok:true,events:[]};} catch(error) {return resultEvents(error);}},
      dispatch(input) {
        try {
          requireThat(!committing,'REENTRANT_COMMIT');
          let story=acceptedStory || storyHost(retained.storySave),sourceForked=false;
          const context=contextFor(story), command=checkedCommand(input,context);
          const stageSource=()=>{if(sliding&&!sourceForked){story=storyHost(retained.storySave);sourceForked=true;}};
          const receipt=retained.receipts.find(item=>item.commandId===command.commandId);
          if(receipt) {requireThat(digest(command)===digest(receipt.command),'COMMAND_ID_COLLISION');return {ok:true,retry:true,stateRevision:receipt.revision,events:[]};}
          requireThat(command.stateRevision===retained.stateRevision,'STALE_COMMAND');
          requireThat(retained.receipts.length<receiptLimit,'RECEIPT_BUDGET');
          const next=sliding?{...retained,receipts:[...retained.receipts],scene:{...retained.scene}}:copy(retained), scene=next.scene, queries=queriesFor(scene), before=copy(scene.actor.position);
          let result,events=[],walkSegments=null;
          if(command.kind==='walk') {
            // The unbuilt destination is a declared capability boundary, not
            // fabricated supporting ground or an invisible permanent wall.
            // Use the SDK's actual displacement, including short vectors. The
            // capability check runs before its supporting-floor/body queries.
            const movementQueries=sliding?{...queries,move(value) {
              const moved=queries.move(value);if(moved.ok)walkSegments=moved.segments;return moved;
            }}:{...queries,walk(value) {
              for(const {portal,direction} of crossedPortals(fixed.boundaries,value.from,value.to,value.actor.floorId))
                if(direction===portal.outwardDirection)return {ok:false,code:'MAP_DESTINATION_UNSUPPORTED',reason:'The passage beyond this map is not yet connected.'};
              return queries.walk(value);
            }};
            result=walkActor(scene.interactions,scene.actor,command.payload,movementQueries);
          }
          else if(command.kind==='advance-traversal') {
            requireThat(scene.actor.traversal,'NOT_TRAVERSING');
            result=advanceTraversal(scene.interactions,scene.actor,command.payload,queries);
          } else {
            const actionId=command.payload.actionId;
            requireThat(!scene.actor.traversal,'IN_TRANSIT');
            if(actionId==='Hellmouth:learn-inscription') {
              const anchor=fixed.anchors.find(item=>item.actionId===actionId);
              requireThat(story.snapshot().currentPlaceId==='place:Hellmouth' && canReachAnchor(scene.actor,anchor),'ANCHOR_NOT_REACHED');
              stageSource();
              const learned=story.dispatch(innerCommand(story,command,0,{kind:'action',actionId}));
              requireThat(learned.ok,learned.code || 'STORY_REFUSED'); events.push(...learned.events);
            } else if(actionId.startsWith('stairs:')) {
              requireThat(story.snapshot().currentPlaceId==='place:TheThroat','STAIR_PASSAGE');
              requireThat(!(fixed.unavailableStairs||[]).some(stair=>`stairs:${stair.id}`===actionId),'STAIRS_UNAVAILABLE');
              const preview=previewInteraction(scene.interactions,scene.actor,{targetId:actionId.slice(7)},queries);
              requireThat(preview.ok,preview.code || 'STAIR_UNAVAILABLE');
              result=applyInteraction(scene.interactions,scene.actor,preview.command,queries);
            } else requireThat(false,'UNSUPPORTED_STORY_EFFECT');
          }
          if(result) {
            requireThat(result.ok,result.code || 'MOVEMENT_REFUSED'); scene.actor=sliding?copy(result.actor):result.actor;scene.interactions=sliding?copy(result.state):result.state;
            events.push(...result.events.map((event,index)=>({...event,eventId:`hellmouth:${digest({...context,commandId:command.commandId,index})}`})));
            const segments=walkSegments || [{from:before,to:scene.actor.position}];
            const crossings=segments.flatMap(segment=>crossedPortals([...fixed.passages,...fixed.boundaries],segment.from,segment.to,retained.scene.actor.floorId));
            requireThat(crossings.length<=8,'PASSAGE_CROSSING_BUDGET');
            for(const [index,{portal,direction}] of crossings.entries()) {
              if(portal.unsupported) {
                requireThat(direction!==portal.outwardDirection,'MAP_DESTINATION_UNSUPPORTED');continue;
              }
              const fromPlaceId=direction===1?portal.negativePlaceId:portal.positivePlaceId;
              if(story.snapshot().currentPlaceId!==fromPlaceId) continue;
              const exitId=direction===1?portal.forwardExitId:portal.backExitIds.find(id=>id!=='TheArrivals:exit:0' || !story.inspect().state.life.sneakedOut);
              stageSource();
              const entered=story.dispatch(innerCommand(story,command,index,{kind:'travel',routeId:routeIdFor(exitId)}));
              requireThat(entered.ok,entered.code || 'STORY_REFUSED');events.push(...entered.events);
            }
          }
          next.storySave=sliding&&!sourceForked?acceptedStorySave:story.save();next.stateRevision++;
          const addedReceipt={commandId:command.commandId,command,revision:next.stateRevision};next.receipts.push(sliding?copy(addedReceipt):addedReceipt);
          accept(next,{trusted:sliding&&candidateValidation==='delta',sourceCandidate:story});
          const response={ok:true,stateRevision:retained.stateRevision,events};
          if(sliding&&walkSegments?.length)response.motion={schemaVersion:1,context:contextFor(story),stateRevision:retained.stateRevision,commandId:command.commandId,segments:walkSegments};
          return sliding?freeze(copy(response)):freeze(response);
        } catch(error) {return resultEvents(error);}
      }
    });
  };
}
