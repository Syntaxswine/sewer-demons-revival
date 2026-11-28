import {byteLength as __browserByteLength} from "../../apps/hellmouth-playtest/platform.mjs";
import {catalogue, CONTENT_DIGEST, digest, copy, freeze, requireThat, placeIdFor, routeIdFor, gateIdFor} from './data.mjs';
import {PROCEDURAL_PROFILE, PROCEDURAL_VERSION, layoutLevel, addConnectors, validateConnectorRoutes, validateBundleLayouts} from './generation.mjs';
import {randomUUID} from "../../apps/hellmouth-playtest/platform.mjs";
import {analyzeCampaign} from './feasibility.mjs';
export {catalogue, CONTENT_DIGEST, placeIdFor, routeIdFor} from './data.mjs';
export const SOURCE_REFERENCE_VERSION = 'c1-source-layout-1';
export const GENERATOR_VERSION = PROCEDURAL_VERSION;
export {generationPolicy, connectorLedger} from './generation.mjs';
export {analyzeCampaign} from './feasibility.mjs';
const PROFILE = 'source-topology-reference-v1';
const worldKeys = ['schemaVersion', 'worldId', 'seed', 'generatorVersion', 'contentDigest', 'generationProfile', 'levels', 'routes'];
function exactKeys(record, keys, code) {requireThat(record && typeof record === 'object' && !Array.isArray(record) && Object.keys(record).sort().join('|') === keys.slice().sort().join('|'), code);}
const validId = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(value);
export function worldIdentity(world) {const {worldId, ...body} = world; return `world:${digest(body)}`;}
export function sealWorld(body) {const world = {...copy(body), worldId: ''}; world.worldId = worldIdentity(world); validateWorld(world); return freeze(world);}
export function createSourceWorld({seed = 'source-reference'} = {}) {
  requireThat(typeof seed === 'string' && seed.length > 0 && seed.length <= 128, 'INVALID_SEED');
  const levels = catalogue.levels.map(level => ({...level, places: catalogue.places.filter(place => place.levelId === level.levelId).map((place, i) => ({placeId: placeIdFor(place.contentId), contentId: place.contentId, passageIds: place.passageIds.slice(), tags: place.tags.slice(), layout: {x: (i % 6) * 4, y: Math.floor(i / 6) * 4}}))}));
  const routes = catalogue.exits.filter(exit => exit.fromContentId && exit.toContentId && exit.fromContentId !== exit.toContentId).map(exit => ({routeId: routeIdFor(exit.exitId), fromPlaceId: placeIdFor(exit.fromContentId), toPlaceId: placeIdFor(exit.toContentId), kind: exit.kind, gateId: gateIdFor(exit)}));
  return sealWorld({schemaVersion: 1, seed, generatorVersion: SOURCE_REFERENCE_VERSION, contentDigest: CONTENT_DIGEST, generationProfile: PROFILE, levels, routes});
}
export function generateCampaign({seed = randomUUID(), attemptLimit = 32} = {}) {
  const source = createSourceWorld({seed});
  const levels = source.levels.map(level => layoutLevel(level, seed, {attemptLimit}));
  const world = sealWorld({schemaVersion: 1, seed, generatorVersion: PROCEDURAL_VERSION, contentDigest: CONTENT_DIGEST, generationProfile: PROCEDURAL_PROFILE, levels, routes: [...source.routes, ...addConnectors(source, seed)]});
  validateSourceWorld(world);
  const evidence = analyzeCampaign(world);
  requireThat(evidence.guarantees.structural && evidence.clock.lowerBoundWithinSealLimit, 'PROGRESSION_PROFILE_UNSATISFIED');
  return world;
}
export function validateWorld(input) {
  requireThat(__browserByteLength(JSON.stringify(input) || '') <= 4_000_000, 'WORLD_BUDGET');
  const world = copy(input);
  exactKeys(world, worldKeys, 'WORLD_FIELDS');
  requireThat(world.schemaVersion === 1 && validId(world.worldId) && typeof world.seed === 'string' && world.seed.length > 0 && world.seed.length <= 128, 'WORLD_IDENTITY');
  requireThat(typeof world.generatorVersion === 'string' && world.generatorVersion.length <= 96 && typeof world.generationProfile === 'string' && world.generationProfile.length <= 96 && /^[a-f0-9]{64}$/.test(world.contentDigest), 'WORLD_VERSION');
  requireThat(Array.isArray(world.levels) && world.levels.length === 9 && Array.isArray(world.routes) && world.routes.length <= 4096, 'WORLD_COUNTS');
  const levels = new Set(), places = new Set(), passages = new Set(), routes = new Set();
  for (const level of world.levels) {
    exactKeys(level, ['levelId', 'title', 'band', 'places'], 'LEVEL_FIELDS');
    requireThat(/^L[1-9]$/.test(level.levelId) && !levels.has(level.levelId) && typeof level.title === 'string' && level.title.length <= 120 && ['sewer', 'between', 'hell'].includes(level.band) && Array.isArray(level.places) && level.places.length > 0 && level.places.length <= 128, 'LEVEL_DATA');
    levels.add(level.levelId);
    const occupied = new Set();
    for (const place of level.places) {
      exactKeys(place, ['placeId', 'contentId', 'passageIds', 'tags', 'layout'], 'PLACE_FIELDS');
      exactKeys(place.layout, ['x', 'y'], 'LAYOUT_FIELDS');
      requireThat(validId(place.placeId) && !places.has(place.placeId) && validId(place.contentId), 'PLACE_ID');
      requireThat(Array.isArray(place.passageIds) && place.passageIds.length > 0 && place.passageIds.length <= 16 && place.passageIds.every(validId), 'PASSAGE_IDS');
      requireThat(Array.isArray(place.tags) && place.tags.length <= 32 && place.tags.every(tag => typeof tag === 'string' && tag.length <= 96), 'PLACE_TAGS');
      requireThat(Number.isSafeInteger(place.layout.x) && Number.isSafeInteger(place.layout.y) && Math.abs(place.layout.x) <= 100_000 && Math.abs(place.layout.y) <= 100_000, 'LAYOUT_POSITION');
      const position = `${place.layout.x},${place.layout.y}`;
      requireThat(!occupied.has(position), 'LAYOUT_COLLISION'); occupied.add(position);
      for (const id of place.passageIds) {requireThat(!passages.has(id), 'DUPLICATE_PASSAGE'); passages.add(id);}
      places.add(place.placeId);
    }
  }
  for (const route of world.routes) {
    exactKeys(route, ['routeId', 'fromPlaceId', 'toPlaceId', 'kind', 'gateId'], 'ROUTE_FIELDS');
    requireThat(validId(route.routeId) && !routes.has(route.routeId) && places.has(route.fromPlaceId) && places.has(route.toPlaceId) && route.fromPlaceId !== route.toPlaceId, 'ROUTE_REFERENCE');
    requireThat(['physical', 'story'].includes(route.kind) && (route.gateId === null || validId(route.gateId)), 'ROUTE_SEMANTICS');
    routes.add(route.routeId);
  }
  requireThat(world.worldId === worldIdentity(world), 'WORLD_DIGEST');
  return freeze(world);
}
export function validateSourceWorld(world) {
  validateWorld(world);
  requireThat(world.contentDigest === CONTENT_DIGEST, 'UNSUPPORTED_CONTENT');
  const reference = world.generatorVersion === SOURCE_REFERENCE_VERSION && world.generationProfile === PROFILE;
  const procedural = world.generatorVersion === PROCEDURAL_VERSION && world.generationProfile === PROCEDURAL_PROFILE;
  requireThat(reference || procedural, 'UNSUPPORTED_GENERATOR');
  for (const level of world.levels) {
    const source = catalogue.levels.find(record => record.levelId === level.levelId);
    requireThat(level.title === source.title && level.band === source.band, 'SOURCE_LEVEL');
    const expected = catalogue.places.filter(place => place.levelId === level.levelId).map(place => ({placeId: placeIdFor(place.contentId), contentId: place.contentId, passageIds: place.passageIds, tags: place.tags}));
    requireThat(digest(level.places.map(({layout, ...place}) => place)) === digest(expected), 'SOURCE_PLACES');
  }
  const expectedRoutes = catalogue.exits.filter(exit => exit.fromContentId && exit.toContentId && exit.fromContentId !== exit.toContentId).map(exit => ({routeId: routeIdFor(exit.exitId), fromPlaceId: placeIdFor(exit.fromContentId), toPlaceId: placeIdFor(exit.toContentId), kind: exit.kind, gateId: gateIdFor(exit)}));
  if (reference) requireThat(digest(world.routes) === digest(expectedRoutes), 'SOURCE_ROUTES');
  else {validateConnectorRoutes(world, expectedRoutes); validateBundleLayouts(world);}
  return world;
}
