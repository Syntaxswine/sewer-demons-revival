import policyJSON from '../../source/generation-policy.json' with {type: 'json'};
import {copy, freeze, digest, randomStream, shuffled, sourceExits, requireThat} from './data.mjs';
export const generationPolicy = freeze(policyJSON);
export const PROCEDURAL_PROFILE = generationPolicy.profile;
export const PROCEDURAL_VERSION = 'run-overmap-1.0.0';

export function gateFreeComponents(world) {
  const ids = world.levels.flatMap(level => level.places.map(place => place.placeId));
  const adjacency = new Map(ids.map(id => [id, []]));
  for (const route of world.routes) {
    const exit = sourceExits.get(route.routeId);
    if (exit && route.kind === 'physical' && route.gateId === null && exit.passageId === exit.fromContentId && exit.precedingActionEffects.length === 0) adjacency.get(route.fromPlaceId).push(route.toPlaceId);
  }
  // The source graph is bounded to <2,000 vertices; Tarjan visits each once.
  let count = 0; const indices = new Map(), low = new Map(), stack = [], onStack = new Set(), groups = [], componentOf = new Map();
  function visit(id) {
    indices.set(id, count); low.set(id, count++); stack.push(id); onStack.add(id);
    for (const next of adjacency.get(id)) {
      if (!indices.has(next)) {visit(next); low.set(id, Math.min(low.get(id), low.get(next)));}
      else if (onStack.has(next)) low.set(id, Math.min(low.get(id), indices.get(next)));
    }
    if (low.get(id) === indices.get(id)) {
      const group = []; let next;
      do {next = stack.pop(); onStack.delete(next); group.push(next);} while (next !== id);
      group.sort(); const key = digest(group); groups.push(group); for (const vertex of group) componentOf.set(vertex, key);
    }
  }
  ids.forEach(id => {if (!indices.has(id)) visit(id);});
  return {groups, componentOf};
}
export function connectorCandidates(world) {
  const {componentOf} = gateFreeComponents(world), existing = new Set(world.routes.map(route => `${route.fromPlaceId}|${route.toPlaceId}`)), pairs = [];
  for (const level of world.levels) {
    if (level.levelId === 'L5') continue;
    const places = level.places.slice().sort((a, b) => a.placeId.localeCompare(b.placeId, 'en'));
    for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
      const a = places[i], b = places[j];
      if (componentOf.get(a.placeId) === componentOf.get(b.placeId) && !existing.has(`${a.placeId}|${b.placeId}`) && !existing.has(`${b.placeId}|${a.placeId}`)) pairs.push({levelId: level.levelId, a: a.placeId, b: b.placeId, componentDigest: componentOf.get(a.placeId)});
    }
  }
  return pairs;
}
const connectorId = (level, a, b) => `connector:${level}:${a.slice(6)}:${b.slice(6)}`;
export function addConnectors(sourceWorld, seed) {
  const candidates = connectorCandidates(sourceWorld), result = [];
  for (const level of sourceWorld.levels) {
    const random = randomStream(`${seed}:connectors:${level.levelId}`), available = shuffled(candidates.filter(pair => pair.levelId === level.levelId), random);
    const number = Math.min(available.length, 1 + Math.floor(random.next() * 3));
    for (const {a, b} of available.slice(0, number)) {
      for (const [from, to] of [[a,b],[b,a]]) result.push({routeId: connectorId(level.levelId, from, to), fromPlaceId: from, toPlaceId: to, kind: 'physical', gateId: null});
    }
  }
  return result.sort((a, b) => a.routeId.localeCompare(b.routeId, 'en'));
}
export function layoutLevel(level, seed, {attemptLimit = 32, bounds = 240} = {}) {
  requireThat(Number.isInteger(attemptLimit) && attemptLimit >= 1 && attemptLimit <= 32 && Number.isInteger(bounds) && bounds >= 0 && bounds <= 240, 'GENERATION_BUDGET');
  const random = randomStream(`${seed}:placement:${level.levelId}`), next = copy(level), occupied = new Set();
  if (level.levelId === 'L5') {
    const side = random.next() < .5 ? -1 : 1, spacing = 3 + Math.floor(random.next() * 6);
    const locations = {Hellmouth: [0,0], TheThroat: [0,spacing], TheArrivals: [side * spacing,0], TheIndenture: [side * spacing,spacing]};
    for (const place of next.places) {const [x,y] = locations[place.contentId]; place.layout = {x,y};}
    return next;
  }
  const remaining = new Map(next.places.map(place => [place.contentId, place])), bundles = [];
  for (const group of generationPolicy.bundles) {
    const members = group.filter(id => remaining.has(id));
    if (members.length) {bundles.push(members.map(id => remaining.get(id))); members.forEach(id => remaining.delete(id));}
  }
  bundles.push(...[...remaining.values()].map(place => [place]));
  for (const bundle of shuffled(bundles, random)) {
    let accepted = false;
    const quarter = Math.floor(random.next() * 4);
    const offsets = bundle.map((place, index) => {let x = (index % 2) * 3, y = Math.floor(index / 2) * 3; for (let q = 0; q < quarter; q++) [x,y] = [-y,x]; return {place,x,y};});
    for (let attempt = 0; attempt < attemptLimit; attempt++) {
      const x = Math.floor(random.next() * (2 * bounds + 1)) - bounds, y = Math.floor(random.next() * (2 * bounds + 1)) - bounds;
      const points = offsets.map(offset => ({...offset, x: x + offset.x, y: y + offset.y}));
      if (points.some(point => Math.abs(point.x) > bounds || Math.abs(point.y) > bounds || occupied.has(`${point.x},${point.y}`))) continue;
      for (const point of points) {point.place.layout = {x: point.x, y: point.y}; occupied.add(`${point.x},${point.y}`);}
      accepted = true; break;
    }
    requireThat(accepted, 'PLACEMENT_EXHAUSTED', `${level.levelId}: no placement in ${attemptLimit} bounded attempts for ${bundle[0].contentId}`);
  }
  return next;
}
export function validateConnectorRoutes(world, sourceRoutes) {
  requireThat(world.routes.length >= sourceRoutes.length && digest(world.routes.slice(0, sourceRoutes.length)) === digest(sourceRoutes), 'PROTECTED_SOURCE_ROUTES');
  const candidates = connectorCandidates({...world, routes: sourceRoutes}), lookup = new Set(candidates.flatMap(pair => [`${pair.levelId}|${pair.a}|${pair.b}`, `${pair.levelId}|${pair.b}|${pair.a}`]));
  const additions = world.routes.slice(sourceRoutes.length), perLevel = new Map();
  for (const route of additions) {
    const level = world.levels.find(record => record.places.some(place => place.placeId === route.fromPlaceId))?.levelId;
    requireThat(lookup.has(`${level}|${route.fromPlaceId}|${route.toPlaceId}`) && route.routeId === connectorId(level, route.fromPlaceId, route.toPlaceId) && route.kind === 'physical' && route.gateId === null, 'UNSAFE_CONNECTOR');
    requireThat(additions.some(reverse => reverse.fromPlaceId === route.toPlaceId && reverse.toPlaceId === route.fromPlaceId), 'CONNECTOR_DIRECTION');
    perLevel.set(level, (perLevel.get(level) || 0) + 1);
  }
  for (const count of perLevel.values()) requireThat(count <= 6, 'CONNECTOR_BUDGET');
  return true;
}
export function validateBundleLayouts(world) {
  for (const level of world.levels) {
    const positions = new Map(level.places.map(place => [place.contentId, place.layout]));
    requireThat([...positions.values()].every(point => Math.abs(point.x) <= 240 && Math.abs(point.y) <= 240), 'GENERATED_LAYOUT_BOUNDS');
    if (level.levelId === 'L5') {
      const origin = positions.get('Hellmouth'), throat = positions.get('TheThroat'), arrivals = positions.get('TheArrivals'), indenture = positions.get('TheIndenture');
      const spacing = throat.y;
      requireThat(origin.x === 0 && origin.y === 0 && throat.x === 0 && spacing >= 3 && spacing <= 8 && Math.abs(arrivals.x) === spacing && arrivals.y === 0 && indenture.x === arrivals.x && indenture.y === spacing, 'PROTECTED_HELLMOUTH_LAYOUT');
    } else for (const group of generationPolicy.bundles) {
      const members = group.filter(id => positions.has(id)); if (members.length < 2) continue;
      const origin = positions.get(members[0]);
      const valid = [0,1,2,3].some(quarter => members.every((id, index) => {let x = (index % 2) * 3, y = Math.floor(index / 2) * 3; for (let q = 0; q < quarter; q++) [x,y] = [-y,x]; const actual = positions.get(id); return actual.x - origin.x === x && actual.y - origin.y === y;}));
      requireThat(valid, 'PROTECTED_BUNDLE_LAYOUT');
    }
  }
}
export function connectorLedger(world) {
  const candidates = connectorCandidates(world);
  return world.routes.filter(route => route.routeId.startsWith('connector:')).map(route => {
    const pair = candidates.find(pair => pair.a === route.fromPlaceId && pair.b === route.toPlaceId || pair.b === route.fromPlaceId && pair.a === route.toPlaceId);
    // Candidate discovery ignores generated routes when recovering source groups.
    return {routeId: route.routeId, contentId: 'revival:optional-overmap-corridor-v1', provenance: 'source/generation-policy.json', source: 'Original Revival connector adaptation; no recovered passage or new room.', componentDigest: pair?.componentDigest || gateFreeComponents(world).componentOf.get(route.fromPlaceId)};
  });
}
