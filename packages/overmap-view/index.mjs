/**
 * Pure consumer of docs/contracts/run-overmap-v1.md.
 * This module has no renderer, host-state authority, clock or random source.
 */

const LEVEL_IDS = Object.freeze(Array.from({ length: 9 }, (_, index) => `L${index + 1}`));
const LEVEL_SET = new Set(LEVEL_IDS);
const BANDS = new Set(['sewer', 'between', 'hell']);
const ROUTE_KINDS = new Set(['physical', 'story']);
const ROUTE_STATUSES = new Set(['open', 'blocked', 'unknown']);

class Refusal extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function requireInput(condition, code, message) {
  if (!condition) throw new Refusal(code, message);
}

function record(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function identity(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function revision(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function stringList(value) {
  return Array.isArray(value) && [...value].every(identity) && new Set(value).size === value.length;
}

function freeze(value) {
  for (const child of Object.values(value)) {
    if (child !== null && typeof child === 'object') freeze(child);
  }
  return Object.freeze(value);
}

function refusal(code, message, acceptedView = null) {
  // Do not deep-freeze a caller-owned previous view as a side effect of refusal.
  return Object.freeze({
    ok: false,
    error: Object.freeze({ code, message }),
    view: acceptedView,
  });
}

function accepted(value) {
  return record(value) && value.viewVersion === 1 && identity(value.runId)
    && identity(value.worldId) && revision(value.stateRevision)
    && presentedState(value) !== null;
}

function presentedState(view) {
  if (!identity(view.currentPlaceId) || !Array.isArray(view.levels) || !Array.isArray(view.routes)) return null;
  const places = [];
  for (const level of view.levels) {
    if (!record(level) || !LEVEL_SET.has(level.levelId) || !Array.isArray(level.places)) return null;
    for (const place of level.places) {
      if (!record(place) || !identity(place.placeId) || typeof place.visited !== 'boolean') return null;
      places.push([level.levelId, place.placeId, place.visited]);
    }
  }
  const routes = [];
  for (const route of view.routes) {
    if (!record(route) || !identity(route.routeId) || !ROUTE_STATUSES.has(route.status)
      || (route.reason !== null && typeof route.reason !== 'string')) return null;
    routes.push([route.routeId, route.status, route.reason]);
  }
  // Visible host state only; labels/selection may change without a host commit.
  return JSON.stringify([view.currentPlaceId, places, routes]);
}

function readOptions(options) {
  requireInput(record(options), 'invalid_options', 'The map could not be displayed.');
  const acceptedView = options.acceptedView ?? null;
  requireInput(acceptedView === null || accepted(acceptedView),
    'invalid_options', 'The map could not be displayed.');
  requireInput(options.selectedLevelId === undefined || LEVEL_SET.has(options.selectedLevelId),
    'unknown_level', 'That level is not available.');
  const placeLabels = options.placeLabels ?? {};
  requireInput(record(placeLabels) && Object.values(placeLabels).every(identity),
    'invalid_options', 'The map labels could not be displayed.');
  return { acceptedView, placeLabels, selectedLevelId: options.selectedLevelId };
}

function indexWorld(world) {
  const invalid = 'The map data could not be displayed.';
  requireInput(record(world) && world.schemaVersion === 1,
    'invalid_world', invalid);
  requireInput(identity(world.worldId) && typeof world.seed === 'string'
    && typeof world.generatorVersion === 'string' && typeof world.contentDigest === 'string'
    && typeof world.generationProfile === 'string'
    && Array.isArray(world.levels) && world.levels.length === LEVEL_IDS.length
    && Array.isArray(world.routes), 'invalid_world', invalid);

  const levels = new Map();
  const places = new Map();
  for (const level of world.levels) {
    requireInput(record(level) && LEVEL_SET.has(level.levelId) && !levels.has(level.levelId)
      && typeof level.title === 'string' && BANDS.has(level.band) && Array.isArray(level.places),
    'invalid_world', invalid);
    levels.set(level.levelId, level);
    for (const place of level.places) {
      requireInput(record(place) && identity(place.placeId) && !places.has(place.placeId)
        && identity(place.contentId) && stringList(place.passageIds)
        && Array.isArray(place.tags) && [...place.tags].every(tag => typeof tag === 'string')
        && record(place.layout) && Number.isFinite(place.layout.x) && Number.isFinite(place.layout.y),
      'invalid_world', invalid);
      places.set(place.placeId, { place, levelId: level.levelId });
    }
  }

  const routes = new Map();
  for (const route of world.routes) {
    requireInput(record(route) && identity(route.routeId) && !routes.has(route.routeId)
      && places.has(route.fromPlaceId) && places.has(route.toPlaceId)
      && ROUTE_KINDS.has(route.kind) && (route.gateId === null || identity(route.gateId)),
    'invalid_world', invalid);
    routes.set(route.routeId, route);
  }
  return { levels, places, routes };
}

function readSnapshot(world, snapshot, index, acceptedView) {
  const invalid = 'The map information could not be refreshed.';
  requireInput(record(snapshot) && identity(snapshot.runId) && identity(snapshot.worldId)
    && revision(snapshot.stateRevision) && identity(snapshot.currentPlaceId)
    && stringList(snapshot.discoveredPlaceIds) && stringList(snapshot.visitedPlaceIds)
    && stringList(snapshot.discoveredRouteIds) && Array.isArray(snapshot.routeStates),
  'invalid_snapshot', invalid);
  requireInput(snapshot.worldId === world.worldId, 'world_mismatch',
    'This map belongs to another world. Your current map is unchanged.');

  if (acceptedView !== null) {
    requireInput(snapshot.runId === acceptedView.runId && snapshot.worldId === acceptedView.worldId,
      'context_mismatch', 'This update belongs to another journey. Your current map is unchanged.');
    requireInput(snapshot.stateRevision >= acceptedView.stateRevision,
      'stale_snapshot', 'The map information is out of date. Refresh it before travelling.');
  }

  const discovered = new Set(snapshot.discoveredPlaceIds);
  const visited = new Set(snapshot.visitedPlaceIds);
  const discoveredRoutes = new Set(snapshot.discoveredRouteIds);
  requireInput([...discovered].every(id => index.places.has(id))
    && [...visited].every(id => discovered.has(id))
    && discovered.has(snapshot.currentPlaceId)
    && [...discoveredRoutes].every(id => index.routes.has(id)),
  'invalid_snapshot', invalid);

  const routeStates = new Map();
  for (const state of snapshot.routeStates) {
    requireInput(record(state) && index.routes.has(state.routeId) && !routeStates.has(state.routeId)
      && ROUTE_STATUSES.has(state.status)
      && (state.reason === undefined || typeof state.reason === 'string'),
    'invalid_snapshot', invalid);
    routeStates.set(state.routeId, state);
  }
  return { discovered, visited, discoveredRoutes, routeStates };
}

function compareIds(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function placeLabel(placeId, currentPlaceId, visited, placeLabels) {
  if (Object.hasOwn(placeLabels, placeId)) return placeLabels[placeId];
  return placeId === currentPlaceId ? 'Current location'
    : visited.has(placeId) ? 'Visited place' : 'Unvisited place';
}

/**
 * @param {object} world Serializable WorldManifest v1; validated by its producer.
 * @param {object} snapshot Host snapshot with a nonnegative safe-integer stateRevision.
 * @param {object} [options] acceptedView, selectedLevelId, and safe placeLabels keyed by placeId.
 * @returns {{ok: true, view: object} | {ok: false, view: object|null, error: object}}
 * Pass the last accepted view to reject older revisions and foreign run updates.
 * Start a deliberately accepted new run with acceptedView omitted (or null).
 */
export function projectOvermap(world, snapshot, options = {}) {
  const previous = record(options) && accepted(options.acceptedView) ? options.acceptedView : null;
  try {
    const { acceptedView, selectedLevelId, placeLabels } = readOptions(options);
    const index = indexWorld(world);
    const { discovered, visited, discoveredRoutes, routeStates } =
      readSnapshot(world, snapshot, index, acceptedView);

    const routes = [];
    for (const routeId of [...discoveredRoutes].sort(compareIds)) {
      const route = index.routes.get(routeId);
      // Discovery of an exit alone is not authority to reveal its other endpoint.
      if (!discovered.has(route.fromPlaceId) || !discovered.has(route.toPlaceId)) continue;
      const state = routeStates.get(routeId);
      const status = state?.status ?? 'unknown';
      routes.push({
        routeId,
        fromPlaceId: route.fromPlaceId,
        toPlaceId: route.toPlaceId,
        fromLevelId: index.places.get(route.fromPlaceId).levelId,
        toLevelId: index.places.get(route.toPlaceId).levelId,
        kind: route.kind,
        label: `To ${placeLabel(route.toPlaceId, snapshot.currentPlaceId, visited, placeLabels)}`,
        status,
        reason: state?.reason ?? null,
        canRequestTravel: status === 'open' && route.fromPlaceId === snapshot.currentPlaceId,
      });
    }

    const currentLevelId = index.places.get(snapshot.currentPlaceId).levelId;
    const levels = LEVEL_IDS.map(levelId => {
      const level = index.levels.get(levelId);
      const places = level.places.filter(place => discovered.has(place.placeId))
        .map(place => {
          const current = place.placeId === snapshot.currentPlaceId;
          const wasVisited = visited.has(place.placeId);
          return {
            placeId: place.placeId,
            label: placeLabel(place.placeId, snapshot.currentPlaceId, visited, placeLabels),
            contentId: place.contentId,
            passageIds: [...place.passageIds],
            tags: [...place.tags],
            layout: { x: place.layout.x, y: place.layout.y },
            visited: wasVisited,
            current,
          };
        }).sort((left, right) => compareIds(left.placeId, right.placeId));
      const known = places.length > 0;
      return {
        levelId,
        known,
        title: known ? level.title : null,
        band: known ? level.band : null,
        places,
        routeIds: routes.filter(route => route.fromLevelId === levelId || route.toLevelId === levelId)
          .map(route => route.routeId),
      };
    });

    const view = {
      viewVersion: 1,
      runId: snapshot.runId,
      worldId: snapshot.worldId,
      stateRevision: snapshot.stateRevision,
      currentPlaceId: snapshot.currentPlaceId,
      currentLevelId,
      selectedLevelId: selectedLevelId ?? currentLevelId,
      levels,
      routes,
    };
    requireInput(acceptedView === null || snapshot.stateRevision !== acceptedView.stateRevision
      || presentedState(view) === presentedState(acceptedView),
    'revision_conflict', 'The map information has changed. Refresh it before travelling.');
    return freeze({ ok: true, view });
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return refusal(error.code, error.message, previous);
  }
}

/**
 * Build one directed, currently open route request. The host must still revalidate
 * all identities, origin, revision, gate and costs before committing any effects.
 * commandId comes from the caller; this function never creates entropy or time.
 */
export function createTravelIntent(world, snapshot, options = {}) {
  const previous = record(options) && accepted(options.acceptedView) ? options.acceptedView : null;
  if (!record(options) || !identity(options.commandId) || !identity(options.routeId)) {
    return refusal('invalid_selection', 'Choose a route before travelling.', previous);
  }
  const result = projectOvermap(world, snapshot, options);
  if (!result.ok) return result;
  const route = result.view.routes.find(candidate => candidate.routeId === options.routeId);
  if (!route) return refusal('route_unavailable', 'That route is not available on your map.', previous);
  if (route.fromPlaceId !== result.view.currentPlaceId) {
    return refusal('wrong_origin', 'Choose a route from your current location.', previous);
  }
  if (route.status !== 'open') {
    return refusal(route.status === 'blocked' ? 'route_blocked' : 'route_unknown',
      route.reason || (route.status === 'blocked' ? 'This route is blocked.' : 'This route is not yet confirmed.'),
      previous);
  }
  return freeze({
    ok: true,
    view: result.view,
    intent: {
      kind: 'travel',
      commandId: options.commandId,
      runId: result.view.runId,
      worldId: result.view.worldId,
      stateRevision: result.view.stateRevision,
      routeId: route.routeId,
      fromPlaceId: route.fromPlaceId,
    },
  });
}
