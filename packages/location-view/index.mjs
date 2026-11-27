/**
 * Pure Hellmouth walking-boundary v1 presentation and intent builders.
 * No DOM, clocks, RNG, storage, scene queries, movement or story execution.
 */
const CONTEXT_KEYS = ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId'];
const ACTION_STATUSES = new Set(['available', 'blocked', 'unsupported']);
const COMMAND_ID = /^[A-Za-z0-9_.:-]{1,192}$/;

class Refusal extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
function requireInput(condition, code, message) {
  if (!condition) throw new Refusal(code, message);
}
function record(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function identity(value) { return typeof value === 'string' && value.trim().length > 0; }
function revision(value) { return Number.isSafeInteger(value) && value >= 0; }
function freeze(value) {
  for (const child of Object.values(value)) {
    if (child !== null && typeof child === 'object') freeze(child);
  }
  return Object.freeze(value);
}
function refusal(code, message, previous = null) {
  // A refusal must not freeze or edit a caller-owned previous view.
  return Object.freeze({ ok: false, error: Object.freeze({ code, message }), view: previous });
}
function context(value) {
  requireInput(record(value) && CONTEXT_KEYS.every(key => identity(value[key])),
    'invalid_snapshot', 'The location information could not be displayed.');
  return Object.fromEntries(CONTEXT_KEYS.map(key => [key, value[key]]));
}
function sameContext(left, right) { return CONTEXT_KEYS.every(key => left[key] === right[key]); }
function normalizeSnapshot(input) {
  const message = 'The location information could not be displayed.';
  const valid = condition => requireInput(condition, 'invalid_snapshot', message);
  valid(record(input) && input.schemaVersion === 1);
  const acceptedContext = context(input.context);
  valid(revision(input.stateRevision) && revision(input.storyRevision) && identity(input.currentPlaceId));
  valid(record(input.pose) && record(input.pose.position) && identity(input.pose.floorId)
    && ['idle', 'traversing'].includes(input.pose.motion));
  const point = input.pose.position;
  valid(['x', 'y', 'h'].every(key => Number.isFinite(point[key])));
  let traversal = null;
  if (input.pose.motion === 'idle') {
    valid(input.pose.traversal === null);
  } else {
    const route = input.pose.traversal;
    valid(record(route) && identity(route.routeId)
      && (route.direction === 1 || route.direction === -1)
      && Number.isFinite(route.distanceM) && Number.isFinite(route.totalLengthM)
      && route.totalLengthM > 0 && route.distanceM >= 0 && route.distanceM <= route.totalLengthM);
    traversal = {
      routeId: route.routeId, direction: route.direction,
      distanceM: route.distanceM, totalLengthM: route.totalLengthM,
    };
  }
  valid(record(input.story) && identity(input.story.passageId) && identity(input.story.title)
    && typeof input.story.description === 'string');
  valid(Array.isArray(input.actions));
  const actionIds = new Set();
  const actions = [];
  for (const action of input.actions) {
    valid(record(action) && identity(action.actionId) && !actionIds.has(action.actionId)
      && identity(action.label) && ACTION_STATUSES.has(action.status)
      && (action.reason === null || typeof action.reason === 'string'));
    actionIds.add(action.actionId);
    actions.push({
      actionId: action.actionId, label: action.label, status: action.status, reason: action.reason,
    });
  }
  return {
    schemaVersion: 1, context: acceptedContext,
    stateRevision: input.stateRevision, storyRevision: input.storyRevision,
    currentPlaceId: input.currentPlaceId,
    pose: {
      position: { x: point.x, y: point.y, h: point.h },
      floorId: input.pose.floorId, motion: input.pose.motion, traversal,
    },
    story: {
      passageId: input.story.passageId, title: input.story.title, description: input.story.description,
    },
    actions,
  };
}
function readPrevious(options) {
  const previous = options.acceptedView ?? null;
  if (previous === null) return { previous, core: null };
  requireInput(record(previous) && previous.viewVersion === 1, 'invalid_options',
    'The current location view could not be refreshed.');
  try { return { previous, core: normalizeSnapshot(previous) }; }
  catch (error) {
    if (!(error instanceof Refusal)) throw error;
    throw new Refusal('invalid_options', 'The current location view could not be refreshed.');
  }
}

/**
 * Project only the current host snapshot.
 * Options: acceptedView for refresh guards; optional expectedContext for first-view binding.
 * Reset acceptedView only after the host deliberately accepts a new run/load context.
 */
export function projectLocation(snapshot, options = {}) {
  let previous = null;
  try {
    requireInput(record(options), 'invalid_options', 'The location view could not be refreshed.');
    const prior = readPrevious(options);
    previous = prior.previous;
    let expected = null;
    if (options.expectedContext !== undefined) {
      try { expected = context(options.expectedContext); }
      catch (error) {
        if (!(error instanceof Refusal)) throw error;
        throw new Refusal('invalid_options', 'The location context could not be confirmed.');
      }
    }
    const core = normalizeSnapshot(snapshot);
    requireInput((expected === null || sameContext(expected, core.context))
      && (prior.core === null || sameContext(prior.core.context, core.context)),
    'context_mismatch', 'This information belongs to another location or journey. Your current view is unchanged.');
    if (prior.core !== null) {
      requireInput(core.stateRevision >= prior.core.stateRevision,
        'stale_snapshot', 'This location has changed. Refresh it before continuing.');
      requireInput(core.stateRevision !== prior.core.stateRevision
        || JSON.stringify(core) === JSON.stringify(prior.core),
      'revision_conflict', 'The location information needs to be refreshed.');
    }
    return freeze({
      ok: true,
      view: {
        viewVersion: 1, ...core,
        canWalk: core.pose.motion === 'idle',
        canAdvanceTraversal: core.pose.motion === 'traversing',
      },
    });
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return refusal(error.code, error.message, previous);
  }
}
function prepare(snapshot, options) {
  const result = projectLocation(snapshot, options);
  if (!result.ok) return result;
  if (typeof options.commandId !== 'string' || !COMMAND_ID.test(options.commandId)) {
    return refusal('invalid_command', 'This request could not be prepared. Try again.', options.acceptedView ?? null);
  }
  return result;
}
function withIntent(result, options, kind, payload) {
  const { context: current, stateRevision } = result.view;
  return freeze({
    ok: true, view: result.view,
    intent: {
      commandId: options.commandId, runId: current.runId, worldId: current.worldId,
      mapId: current.mapId, bindingDigest: current.bindingDigest, stateRevision, kind, payload,
    },
  });
}
function validSeconds(seconds) { return Number.isFinite(seconds) && seconds > 0 && seconds <= 0.25; }

/** One bounded direction request, never a scene target or a passage teleport. */
export function createWalkIntent(snapshot, options = {}) {
  const result = prepare(snapshot, options);
  if (!result.ok) return result;
  const previous = options.acceptedView ?? null;
  if (!result.view.canWalk) {
    return refusal('walking_unavailable', 'Finish the current traversal before walking.', previous);
  }
  const direction = options.direction;
  if (!record(direction) || Object.keys(direction).length !== 2
    || !Object.hasOwn(direction, 'x') || !Object.hasOwn(direction, 'y')
    || !Number.isFinite(direction.x) || !Number.isFinite(direction.y)
    || Math.hypot(direction.x, direction.y) === 0 || Math.hypot(direction.x, direction.y) > 1) {
    return refusal('invalid_walk', 'Choose a valid walking direction.', previous);
  }
  if (!validSeconds(options.seconds)) {
    return refusal('invalid_duration', 'Use a movement step of at most a quarter second.', previous);
  }
  return withIntent(result, options, 'walk', {
    direction: { x: direction.x, y: direction.y }, seconds: options.seconds,
  });
}

/** Host previews are advisory; only the host can recheck range/gates and commit. */
export function createInteractionIntent(snapshot, options = {}) {
  const result = prepare(snapshot, options);
  if (!result.ok) return result;
  const previous = options.acceptedView ?? null;
  const action = result.view.actions.find(candidate => candidate.actionId === options.actionId);
  if (!action) return refusal('missing_action', 'That action is not available here.', previous);
  if (action.status !== 'available') {
    const fallback = action.status === 'blocked'
      ? 'That action is currently unavailable.' : 'That action is not supported here.';
    const reason = action.reason && action.reason.trim().length > 0 ? action.reason : fallback;
    return refusal(action.status === 'blocked' ? 'action_blocked' : 'action_unsupported', reason, previous);
  }
  return withIntent(result, options, 'interact', { actionId: action.actionId });
}

/** Advance only a host-reported pending route. Projection itself never advances it. */
export function createTraversalIntent(snapshot, options = {}) {
  const result = prepare(snapshot, options);
  if (!result.ok) return result;
  const previous = options.acceptedView ?? null;
  if (!result.view.canAdvanceTraversal) {
    return refusal('traversal_unavailable', 'There is no active traversal to continue.', previous);
  }
  if (!validSeconds(options.seconds)) {
    return refusal('invalid_duration', 'Use a movement step of at most a quarter second.', previous);
  }
  return withIntent(result, options, 'advance-traversal', { seconds: options.seconds });
}
