import {byteLength as __browserByteLength} from "../../apps/hellmouth-playtest/platform.mjs";
import {randomUUID} from "../../apps/hellmouth-playtest/platform.mjs";
import {validateSourceWorld, generateCampaign, placeIdFor, routeIdFor, CONTENT_DIGEST} from '../campaign/index.mjs';
import {copy, digest, freeze, requireThat, fail, sourceExits} from '../campaign/data.mjs';
import {initialLife, validateLife, enterPlace, learnInscription, canReadInscription, STORY_PROFILE, HELLMOUTH_STORY_PROFILE, storyPlaces} from './first-slice.mjs';
export {initialLife, STORY_PROFILE, HELLMOUTH_STORY_PROFILE} from './first-slice.mjs';
function permittedFor(profile) {
  storyPlaces(profile);
  return new Set(['Hellmouth:exit:2', 'TheArrivals:exit:0', 'TheArrivals:exit:2', ...(profile === HELLMOUTH_STORY_PROFILE ? ['Hellmouth:exit:0', 'TheThroat:exit:2'] : [])]);
}
function validateState(state, world, storyProfile) {
  requireThat(state && Object.keys(state).sort().join('|') === ['runId','stateRevision','currentPlaceId','life','profile','discoveredPlaceIds','visitedPlaceIds','discoveredRouteIds','rng','receipts'].sort().join('|'), 'STATE_FIELDS');
  requireThat(typeof state.runId === 'string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(state.runId) && Number.isSafeInteger(state.stateRevision) && state.stateRevision >= 0 && state.stateRevision <= 1_000_000, 'STATE_IDENTITY');
  validateLife(state.life);
  requireThat(storyPlaces(storyProfile).map(placeIdFor).includes(state.currentPlaceId), 'UNSUPPORTED_STORY_PLACE');
  const places = new Set(world.levels.flatMap(level => level.places.map(place => place.placeId))), routes = new Set(world.routes.map(route => route.routeId));
  for (const [key, valid] of [['discoveredPlaceIds', places], ['visitedPlaceIds', places], ['discoveredRouteIds', routes]]) requireThat(Array.isArray(state[key]) && state[key].length <= valid.size && new Set(state[key]).size === state[key].length && state[key].every(id => valid.has(id)), 'DISCOVERY_REFERENCE');
  requireThat(state.visitedPlaceIds.every(id => state.discoveredPlaceIds.includes(id)) && state.visitedPlaceIds.includes(state.currentPlaceId), 'CURRENT_DISCOVERY');
  requireThat(state.profile && Object.keys(state.profile).sort().join('|') === 'discoveredPassageIds|marks' && Array.isArray(state.profile.discoveredPassageIds) && state.profile.discoveredPassageIds.every(id => storyPlaces(storyProfile).includes(id)) && new Set(state.profile.discoveredPassageIds).size === state.profile.discoveredPassageIds.length && Object.keys(state.profile.marks).length === 0, 'UNSUPPORTED_PROFILE');
  requireThat(state.rng && Object.keys(state.rng).join('|') === 'story' && Number.isInteger(state.rng.story) && state.rng.story >= 0 && state.rng.story <= 4294967295, 'RNG_STATE');
  requireThat(Array.isArray(state.receipts) && state.receipts.length <= 4096, 'RECEIPT_BUDGET');
  const ids = new Set();
  for (const receipt of state.receipts) {
    requireThat(receipt && Object.keys(receipt).sort().join('|') === 'command|commandId|revision' && typeof receipt.commandId === 'string' && !ids.has(receipt.commandId) && receipt.command.commandId === receipt.commandId && receipt.command.runId === state.runId && receipt.command.worldId === world.worldId && Number.isInteger(receipt.revision) && receipt.revision > 0 && receipt.revision <= state.stateRevision, 'RECEIPT_DATA');
    ids.add(receipt.commandId);
  }
  return state;
}
function envelope(world, state, storyProfile) {return {schemaVersion: 1, kind: 'sewer-revival-save', storyProfile, contentDigest: CONTENT_DIGEST, world, state};}
function decode(save, storyProfile) {
  requireThat(typeof save === 'string' && __browserByteLength(save) <= 8_000_000, 'SAVE_BUDGET');
  let data;
  try {data = JSON.parse(save);} catch {fail('INVALID_JSON');}
  requireThat(data && Object.keys(data).sort().join('|') === 'contentDigest|kind|schemaVersion|state|storyProfile|world' && data.schemaVersion === 1 && data.kind === 'sewer-revival-save' && data.storyProfile === storyProfile && data.contentDigest === CONTENT_DIGEST, 'SAVE_VERSION');
  validateSourceWorld(data.world); validateState(data.state, data.world, storyProfile);
  return data;
}
export function createStoryHost({world, runId = randomUUID(), life = initialLife(), saved, persist = () => true, storyProfile = STORY_PROFILE} = {}) {
  const permitted = permittedFor(storyProfile);
  let currentWorld, state, committing = false;
  if (saved !== undefined) {const data = decode(saved, storyProfile); currentWorld = copy(data.world); state = copy(data.state);}
  else {
    validateSourceWorld(world); currentWorld = copy(world);
    const entered = enterPlace(validateLife(life), 'Hellmouth', storyProfile);
    state = {runId, stateRevision: 0, currentPlaceId: placeIdFor('Hellmouth'), life: entered.life, profile: {marks: {}, discoveredPassageIds: ['Hellmouth']}, discoveredPlaceIds: [placeIdFor('Hellmouth')], visitedPlaceIds: [placeIdFor('Hellmouth')], discoveredRouteIds: [], rng: {story: 1947}, receipts: []};
    discover(state, currentWorld, permitted); validateState(state, currentWorld, storyProfile);
  }
  function saveFor(nextWorld = currentWorld, next = state) {return JSON.stringify(envelope(nextWorld, next, storyProfile));}
  function accept(nextWorld, next) {
    requireThat(!committing, 'REENTRANT_COMMIT'); committing = true;
    try {
      const result = persist({expected: digest(envelope(currentWorld, state, storyProfile)), save: saveFor(nextWorld, next)});
      requireThat(result === true, 'COMMIT_DECLINED', 'Persistence must synchronously confirm an atomic commit.');
      currentWorld = copy(nextWorld); state = copy(next);
    } finally {committing = false;}
  }
  function routeStatus(route) {
    const exit = sourceExits.get(route.routeId);
    if (!exit || !permitted.has(exit.exitId)) return {status: 'unknown', reason: 'This route requires a later story handler.'};
    if (exit.exitId === 'TheArrivals:exit:0' && (state.life.workCursed || state.life.sneakedOut)) return {status: 'blocked', reason: 'The first departure has already happened.'};
    if (exit.exitId === 'TheArrivals:exit:2' && !state.life.workCursed && !state.life.sneakedOut) return {status: 'blocked', reason: 'Choose the first departure.'};
    return {status: 'open'};
  }
  return Object.freeze({
    inspect() {return freeze(copy({world: currentWorld, state}));},
    save() {return saveFor();},
    snapshot() {return freeze(copy({runId: state.runId, worldId: currentWorld.worldId, stateRevision: state.stateRevision, currentPlaceId: state.currentPlaceId, discoveredPlaceIds: state.discoveredPlaceIds, visitedPlaceIds: state.visitedPlaceIds, discoveredRouteIds: state.discoveredRouteIds, routeStates: currentWorld.routes.filter(route => state.discoveredRouteIds.includes(route.routeId)).map(route => ({routeId: route.routeId, ...routeStatus(route)}))}));},
    previewInscription() {return freeze({available: state.currentPlaceId === placeIdFor('Hellmouth') && canReadInscription(state.life) && !state.life.magicKnown, stateRevision: state.stateRevision});},
    load(save) {try {requireThat(!committing, 'REENTRANT_COMMIT'); const data = decode(save, storyProfile); accept(data.world, data.state); return {ok: true, events: []};} catch (error) {return {ok: false, code: error.code || 'PERSISTENCE_FAILURE'};}},
    newRun({seed, runId: nextRunId = randomUUID(), attemptLimit = 32, profileMode = 'fresh'} = {}) {
      try {
        requireThat(!committing, 'REENTRANT_COMMIT');
        requireThat(['fresh','carry'].includes(profileMode) && nextRunId !== state.runId, 'NEW_RUN_POLICY');
        const candidateWorld = generateCampaign({seed, attemptLimit});
        const candidate = createStoryHost({world: candidateWorld, runId: nextRunId, storyProfile}).inspect().state;
        const next = copy(candidate);
        if (profileMode === 'carry') next.profile.discoveredPassageIds = [...new Set([...state.profile.discoveredPassageIds, ...next.profile.discoveredPassageIds])];
        validateState(next, candidateWorld, storyProfile);
        accept(candidateWorld, next);
        return {ok: true, worldId: currentWorld.worldId, runId: state.runId, events: []};
      } catch (error) {return {ok: false, code: error.code || 'GENERATION_FAILED'};}
    },
    dispatch(input) {
      try {
        requireThat(!committing, 'REENTRANT_COMMIT');
        requireThat(__browserByteLength(JSON.stringify(input) || '') <= 4096, 'COMMAND_BUDGET');
        const command = copy(input);
        const fields = command.kind === 'travel' ? ['kind','commandId','runId','worldId','stateRevision','routeId','fromPlaceId'] : ['kind','commandId','runId','worldId','stateRevision','actionId','fromPlaceId'];
        requireThat(Object.keys(command).sort().join('|') === fields.sort().join('|') && typeof command.commandId === 'string' && /^[A-Za-z0-9_.:-]{1,192}$/.test(command.commandId), 'COMMAND_FIELDS');
        requireThat(command.runId === state.runId && command.worldId === currentWorld.worldId, 'COMMAND_WORLD');
        const receipt = state.receipts.find(item => item.commandId === command.commandId);
        if (receipt) {requireThat(digest(command) === digest(receipt.command), 'COMMAND_ID_COLLISION'); return {ok: true, retry: true, stateRevision: receipt.revision, events: []};}
        requireThat(command.stateRevision === state.stateRevision && command.fromPlaceId === state.currentPlaceId, 'STALE_COMMAND');
        requireThat(state.receipts.length < 4096, 'RECEIPT_BUDGET');
        const next = copy(state); let result;
        if (command.kind === 'travel') {
          const route = currentWorld.routes.find(item => item.routeId === command.routeId);
          requireThat(route && route.fromPlaceId === state.currentPlaceId, 'ROUTE_ORIGIN');
          requireThat(routeStatus(route).status === 'open', 'ROUTE_UNAVAILABLE');
          if (command.routeId === routeIdFor('TheArrivals:exit:0')) next.life.sneakedOut = true;
          const target = currentWorld.levels.flatMap(level => level.places).find(place => place.placeId === route.toPlaceId);
          result = enterPlace(next.life, target.contentId, storyProfile);
          next.currentPlaceId = target.placeId;
          if (!next.profile.discoveredPassageIds.includes(target.contentId)) next.profile.discoveredPassageIds.push(target.contentId);
          discover(next, currentWorld, permitted);
        } else {
          requireThat(command.kind === 'action' && command.actionId === 'Hellmouth:learn-inscription' && next.currentPlaceId === placeIdFor('Hellmouth'), 'UNSUPPORTED_ACTION');
          result = learnInscription(next.life); // Fresh eligibility at commit, never trust a UI preview.
        }
        next.life = result.life; next.stateRevision++;
        next.receipts.push({commandId: command.commandId, command, revision: next.stateRevision});
        validateState(next, currentWorld, storyProfile);
        const events = result.events.map((event, i) => ({...event, eventId: `${state.runId}:${command.commandId}:${i}`}));
        accept(currentWorld, next);
        return freeze({ok: true, stateRevision: state.stateRevision, events});
      } catch (error) {return {ok: false, code: error.code || 'PERSISTENCE_FAILURE'};}
    }
  });
}
function discover(state, world, permitted) {
  const current = state.currentPlaceId;
  if (!state.visitedPlaceIds.includes(current)) state.visitedPlaceIds.push(current);
  if (!state.discoveredPlaceIds.includes(current)) state.discoveredPlaceIds.push(current);
  for (const route of world.routes.filter(route => route.fromPlaceId === current && permitted.has(sourceExits.get(route.routeId)?.exitId))) {
    if (!state.discoveredRouteIds.includes(route.routeId)) state.discoveredRouteIds.push(route.routeId);
    if (!state.discoveredPlaceIds.includes(route.toPlaceId)) state.discoveredPlaceIds.push(route.toPlaceId);
  }
}
