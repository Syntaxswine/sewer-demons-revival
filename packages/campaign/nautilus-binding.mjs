// Optional installed-engine consumer. These are public package imports only.
import {createWorld, openWorld, assertWorldCompatible} from '@nautilus-engine/core/world';
import {negotiateCapabilities} from '@nautilus-engine/core/capabilities';
import {createInteractionState, openInteractionState, createInteractionActor, openInteractionActor, createInteractionQueries, previewInteraction, applyInteraction, walkActor, interactionRequirements} from '@nautilus-engine/core/interactions';
import selection from '../../source/nautilus-selection.json' with {type: 'json'};
import {createStoryHost, initialLife} from '../story/index.mjs';
import {copy, digest, freeze, requireThat} from './data.mjs';
export const INSTALLED_PROFILE = 'revival-installed-semantic-fixture-v2';
export const selectedEngine = freeze(selection);
const SAVE_VERSION = 2, MAX_SAVE_BYTES = 8_000_000;

function fixture() {
  // Semantic conformance geometry, not accepted room art or production maps.
  const world = createWorld({id: 'revival-headless-fixture', name: 'Headless Hellmouth/Arrivals binding fixture', widthM: 10, depthM: 10, floorCount: 1, storyHeightM: 2.12, groundHeightM: 0, heightM: 4});
  world.surfaces = [{id: 'ground', floorId: 'floor-0', role: 'floor', bounds: {min: {x:0,y:0,h:0}, max: {x:10,y:10,h:0}}, supports: true, supportFloorId: 'floor-0'}];
  const state = createInteractionState({worldId: world.id, doors: [{id:'fixture-gate', label:'semantic fixture gate', floorId:'floor-0', position:{x:3,y:5,h:0}, reachM:1.5,
    closedBounds:{min:{x:3,y:4.2,h:0},max:{x:3.1,y:5.8,h:2}},openBounds:null,motionBounds:{min:{x:3,y:4.2,h:0},max:{x:3.1,y:5.8,h:2}},open:true,locked:false}]});
  const actor = createInteractionActor({id:'player', floorId:'floor-0', position:{x:2,y:5,h:0}});
  return {world, interactions:state, actor};
}
const capabilityHost = {
  id:'revival-headless-conformance',contractVersion:1,
  schemas:[{id:'nautilus-extended-world',versions:[1]},{id:'nautilus-standard-interactions',versions:[1]}],
  capabilities:[{id:'nautilus-extended-height-v1',versions:[1]},{id:'nautilus-world-aabb-v1',versions:[1]},{id:'nautilus-standard-interactions-v1',versions:[1]}]
};
function checkedScene(value) {
  requireThat(value && Object.keys(value).sort().join('|') === 'actor|interactions|world', 'SCENE_FIELDS');
  const world = openWorld(value.world), state = openInteractionState(value.interactions), actor = openInteractionActor(value.actor);
  const required = fixture();
  requireThat(digest(world) === digest(required.world) && state.worldId === world.id, 'SCENE_IDENTITY');
  const staticInteractions = ({revision,doors,...fixed}) => ({...fixed,doors:doors.map(({open,locked,...definition}) => definition)});
  const actorIdentity = ({position,revision,...identity}) => identity;
  requireThat(digest(staticInteractions(state)) === digest(staticInteractions(required.interactions)), 'UNSUPPORTED_SCENE_BINDINGS');
  requireThat(digest(actorIdentity(actor)) === digest(actorIdentity(required.actor)), 'UNSUPPORTED_SCENE_ACTOR');
  assertWorldCompatible(world, capabilityHost);
  requireThat(negotiateCapabilities(interactionRequirements(state), capabilityHost).ok, 'MISSING_ENGINE_CAPABILITY');
  const queries = createInteractionQueries(world, {actors: () => [actor]});
  queries.validateBindings(state);
  requireThat(queries.landing({actor,landing:{floorId:actor.floorId,surfaceId:'ground',position:actor.position}}).ok && queries.sweep({state,actor,from:actor.position,to:actor.position}).ok, 'INVALID_SAVED_CONTACT');
  return {world, interactions:state, actor};
}
function checkedCommand(value, context) {
  const command = copy(value);
  requireThat(command && Object.hasOwn(command,'runId') && Object.hasOwn(command,'worldId'), 'INSTALLED_COMMAND_CONTEXT_REQUIRED');
  requireThat(Object.keys(command).sort().join('|') === 'commandId|kind|payload|revision|runId|worldId' && typeof command.commandId === 'string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(command.commandId) && Number.isSafeInteger(command.revision) && command.revision >= 0 && ['walk','interact','story'].includes(command.kind), 'INSTALLED_COMMAND_FIELDS');
  requireThat(command.runId === context.runId && command.worldId === context.worldId, 'INSTALLED_COMMAND_CONTEXT');
  requireThat(command.payload && typeof command.payload === 'object' && !Array.isArray(command.payload), 'INSTALLED_COMMAND_PAYLOAD');
  if (command.kind === 'story') requireThat(command.payload.runId === context.runId && command.payload.worldId === context.worldId, 'INSTALLED_COMMAND_CONTEXT');
  return command;
}
function checkedSave(value) {
  const saved = copy(value);
  requireThat(Buffer.byteLength(JSON.stringify(saved)) <= MAX_SAVE_BYTES, 'SAVE_BUDGET');
  requireThat(saved && Object.keys(saved).sort().join('|') === 'engineIdentity|kind|profile|receipts|revision|scene|storySave|version' && saved.kind === 'revival-installed-headless-save' && saved.version === SAVE_VERSION && saved.profile === INSTALLED_PROFILE && saved.engineIdentity === selection.archiveSHA256, 'INSTALLED_SAVE_VERSION');
  requireThat(Number.isSafeInteger(saved.revision) && saved.revision >= 0 && Array.isArray(saved.receipts) && saved.receipts.length === saved.revision && saved.receipts.length <= 4096, 'INSTALLED_RECEIPTS');
  const context = createStoryHost({saved:saved.storySave}).snapshot();
  const ids = new Set();
  for (let i = 0; i < saved.receipts.length; i++) {
    const receipt = saved.receipts[i];
    requireThat(receipt && Object.keys(receipt).sort().join('|') === 'command|commandId|revision' && receipt.revision === i + 1 && typeof receipt.commandId === 'string' && !ids.has(receipt.commandId) && receipt.command?.commandId === receipt.commandId && receipt.command.revision === i, 'INSTALLED_RECEIPT_ID');
    checkedCommand(receipt.command,context); ids.add(receipt.commandId);
  }
  saved.scene = checkedScene(saved.scene);
  return copy(saved);
}
function decodeSave(text) {
  requireThat(typeof text === 'string' && Buffer.byteLength(text) <= MAX_SAVE_BYTES, 'SAVE_BUDGET');
  let value;
  try {value = JSON.parse(text);} catch {requireThat(false,'INVALID_INSTALLED_SAVE');}
  return checkedSave(value);
}
export function createInstalledHeadlessHost({world,runId,life = initialLife(),saved,persist = () => true} = {}) {
  let retained = saved === undefined ? checkedSave({kind:'revival-installed-headless-save',version:SAVE_VERSION,profile:INSTALLED_PROFILE,engineIdentity:selection.archiveSHA256,revision:0,receipts:[],scene:fixture(),storySave:createStoryHost({world,runId,life}).save()}) : decodeSave(saved);
  let committing = false;
  function accept(next) {
    requireThat(!committing,'REENTRANT_COMMIT'); committing = true;
    try {requireThat(persist({expected:digest(retained),next:copy(next)}) === true,'COMMIT_DECLINED'); retained = copy(next);} finally {committing = false;}
  }
  return Object.freeze({
    inspect() {return freeze(copy({...retained,story:createStoryHost({saved:retained.storySave}).inspect()}));},
    snapshot() {return createStoryHost({saved:retained.storySave}).snapshot();},
    save() {return JSON.stringify(retained);},
    load(text) {try {requireThat(!committing,'REENTRANT_COMMIT'); const next = decodeSave(text); accept(next); return {ok:true,events:[]};} catch(error) {return {ok:false,code:error.code || 'INVALID_INSTALLED_SAVE'};}},
    dispatch(value) {
      try {
        requireThat(!committing,'REENTRANT_COMMIT');
        const context = createStoryHost({saved:retained.storySave}).snapshot();
        const command = checkedCommand(value,context);
        const receipt = retained.receipts.find(record => record.commandId === command.commandId);
        if (receipt) {requireThat(digest(receipt.command) === digest(command),'COMMAND_ID_COLLISION'); return {ok:true,retry:true,events:[]};}
        requireThat(command.revision === retained.revision,'STALE_INSTALLED_COMMAND');
        requireThat(retained.receipts.length < 4096,'RECEIPT_BUDGET');
        const next = copy(retained), scene = checkedScene(next.scene), story = createStoryHost({saved:next.storySave});
        const queries = createInteractionQueries(scene.world,{actors:() => [scene.actor]});
        let events = [];
        if (command.kind === 'interact') {
          const preview = previewInteraction(scene.interactions,scene.actor,command.payload,queries);
          requireThat(preview.ok,'ENGINE_INTERACTION_REFUSED',preview.reason);
          const result = applyInteraction(scene.interactions,scene.actor,preview.command,queries);
          requireThat(result.ok,'ENGINE_INTERACTION_REFUSED',result.reason);
          next.scene.interactions = result.state; next.scene.actor = result.actor; events = result.events;
        } else if (command.kind === 'walk') {
          const result = walkActor(scene.interactions,scene.actor,command.payload,queries);
          requireThat(result.ok,'ENGINE_MOVEMENT_REFUSED',result.reason);
          next.scene.interactions = result.state; next.scene.actor = result.actor; events = result.events;
        } else {
          requireThat(command.kind === 'story','UNSUPPORTED_INSTALLED_ACTION');
          if (command.payload.kind === 'travel') {
            const target = command.payload.routeId === 'route:Hellmouth:exit:2' ? 'TheArrivals' : 'Hellmouth';
            requireThat(target === 'TheArrivals' ? scene.actor.position.x >= 3.5 : scene.actor.position.x <= 2.7,'PORT_NOT_REACHED');
          }
          const result = story.dispatch(command.payload);
          requireThat(result.ok,result.code || 'STORY_REFUSED'); next.storySave = story.save(); events = result.events;
        }
        next.revision++; next.receipts.push({commandId:command.commandId,command,revision:next.revision});
        checkedSave(next); accept(next);
        return freeze({ok:true,revision:retained.revision,events:events.map((event,index) => command.kind === 'story' ? event : {...event,eventId:`installed:${digest({runId:context.runId,worldId:context.worldId,commandId:command.commandId,index})}`} )});
      } catch(error) {return {ok:false,code:error.code || 'INSTALLED_COMMIT_FAILED'};}
    }
  });
}
