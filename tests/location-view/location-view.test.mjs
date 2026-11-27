import test from 'node:test';
import assert from 'node:assert/strict';
import {
  projectLocation, createWalkIntent, createInteractionIntent, createTraversalIntent,
} from '../../packages/location-view/index.mjs';
import { locationFixture, traversalFixture } from './fixtures/protocol-snapshot.mjs';

function deepFreeze(value) {
  for (const child of Object.values(value)) if (child !== null && typeof child === 'object') deepFreeze(child);
  return Object.freeze(value);
}
const walkOptions = () => ({ commandId: 'walk-1', direction: { x: 0.6, y: 0.8 }, seconds: 0.25 });

test('projects only host-provided passage text, pose, motion and action feedback', () => {
  const snapshot = locationFixture();
  const result = projectLocation(snapshot, { expectedContext: snapshot.context });
  assert.equal(result.ok, true);
  assert.deepEqual(result.view.story, snapshot.story);
  assert.deepEqual(result.view.pose, snapshot.pose);
  assert.deepEqual(result.view.context, snapshot.context);
  assert.deepEqual(result.view.actions, snapshot.actions);
  assert.equal(result.view.currentPlaceId, 'place:Hellmouth');
  assert.equal(result.view.stateRevision, 8);
  assert.equal(result.view.storyRevision, 3);
  assert.equal(result.view.canWalk, true);
  assert.equal(result.view.canAdvanceTraversal, false);
});

test('empty actions and an empty plain description do not invent choices or prose', () => {
  const snapshot = locationFixture();
  snapshot.actions = [];
  snapshot.story.description = '';
  const result = projectLocation(snapshot);
  assert.equal(result.ok, true);
  assert.deepEqual(result.view.actions, []);
  assert.equal(result.view.story.description, '');
  const request = createInteractionIntent(snapshot, { commandId: 'action-1', actionId: 'test:primer' });
  assert.equal(request.error.code, 'missing_action');
  assert.equal(Object.hasOwn(request, 'intent'), false);
});

test('successful data is detached and deeply frozen without editing/freezing the caller', () => {
  const snapshot = locationFixture();
  const before = structuredClone(snapshot);
  const result = projectLocation(snapshot);
  assert.deepEqual(snapshot, before);
  assert.equal(Object.isFrozen(snapshot), false);
  assert.equal(Object.isFrozen(result.view.pose.position), true);
  assert.equal(Object.isFrozen(result.view.actions[0]), true);
  assert.throws(() => { result.view.pose.position.h = 100; }, TypeError);
  snapshot.pose.position.h = 10;
  snapshot.story.description = 'Later input text';
  snapshot.actions[0].label = 'Later input label';
  assert.equal(result.view.pose.position.h, 0);
  assert.notEqual(result.view.story.description, snapshot.story.description);
  assert.notEqual(result.view.actions[0].label, snapshot.actions[0].label);
});

test('unknown host diagnostics, resource data and internal details are not projected', () => {
  const snapshot = locationFixture();
  snapshot.diagnostics = { raw: 'SECRET INTERNAL DIAGNOSTIC' };
  snapshot.resources = { unshown: 'SECRET RESOURCE DATA' };
  snapshot.actions[0].debug = 'SECRET ACTION DEBUG';
  const result = projectLocation(snapshot);
  for (const hidden of ['SECRET INTERNAL DIAGNOSTIC', 'SECRET RESOURCE DATA', 'SECRET ACTION DEBUG']) {
    assert.equal(JSON.stringify(result).includes(hidden), false);
  }
});

test('description, label and reason remain plain text without executing HTML or code', () => {
  const snapshot = locationFixture();
  const text = '<script>globalThis.__u2Executed=true</script><b>Literal text</b>';
  snapshot.story.description = text;
  snapshot.actions[0].label = text;
  snapshot.actions[1].reason = text;
  globalThis.__u2Executed = false;
  try {
    const result = projectLocation(snapshot);
    assert.equal(result.view.story.description, text);
    assert.equal(result.view.actions[0].label, text);
    assert.equal(createInteractionIntent(snapshot, { commandId: 'blocked', actionId: 'test:reach' }).error.message, text);
    assert.equal(globalThis.__u2Executed, false);
  } finally { delete globalThis.__u2Executed; }
});

test('repeated frozen inspection/intents consume no clock/RNG and leave pending progress unchanged', () => {
  const snapshot = deepFreeze(traversalFixture());
  const before = structuredClone(snapshot);
  const originalRandom = Math.random, originalNow = Date.now;
  try {
    Math.random = () => { throw Error('UI consumed RNG'); };
    Date.now = () => { throw Error('UI consumed clock'); };
    const first = projectLocation(snapshot);
    const options = { commandId: 'continue-stairs', seconds: 0.25, acceptedView: first.view };
    for (let index = 0; index < 5; index++) {
      const next = projectLocation(snapshot, { acceptedView: first.view });
      assert.deepEqual(next, first);
      assert.notEqual(next.view, first.view);
      assert.deepEqual(createTraversalIntent(snapshot, options), createTraversalIntent(snapshot, options));
    }
    assert.deepEqual(snapshot, before);
    assert.equal(first.view.pose.traversal.distanceM, 1.25);
  } finally { Math.random = originalRandom; Date.now = originalNow; }
});

test('older revisions refuse while newer physical-only revisions refresh without a story entry', () => {
  const snapshot = locationFixture();
  const prior = projectLocation(snapshot).view;
  snapshot.stateRevision--;
  const stale = projectLocation(snapshot, { acceptedView: prior });
  assert.equal(stale.error.code, 'stale_snapshot');
  assert.strictEqual(stale.view, prior);
  snapshot.stateRevision += 2;
  snapshot.pose.position.x += 0.1;
  const advanced = projectLocation(snapshot, { acceptedView: prior });
  assert.equal(advanced.ok, true);
  assert.equal(advanced.view.storyRevision, prior.storyRevision);
  assert.equal(prior.pose.position.x, 0.5);
});

test('every run/world/map/binding/body identity guards refresh and first-view context binding', () => {
  for (const key of ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId']) {
    const snapshot = locationFixture();
    const expectedContext = structuredClone(snapshot.context);
    const prior = projectLocation(snapshot).view;
    snapshot.context[key] += ':foreign';
    snapshot.stateRevision++;
    const refused = projectLocation(snapshot, { acceptedView: prior });
    assert.equal(refused.error.code, 'context_mismatch', key);
    assert.strictEqual(refused.view, prior);
    assert.equal(projectLocation(snapshot, { expectedContext }).error.code, 'context_mismatch');
    assert.equal(projectLocation(snapshot, { acceptedView: null, expectedContext: snapshot.context }).ok, true);
  }
});

test('conflicting snapshots at an equal outer revision preserve the accepted view', () => {
  for (const change of [
    s => { s.currentPlaceId = 'test:another-place'; },
    s => { s.pose.position.h = -0.5; },
    s => { s.pose.floorId = 'test:another-floor'; },
    s => { s.storyRevision++; },
    s => { s.story.passageId = 'test:another-passage'; },
    s => { s.story.title = 'Changed title'; },
    s => { s.story.description = 'Changed description'; },
    s => { s.actions[0].status = 'blocked'; },
    s => { s.actions[0].label = 'Changed label'; },
    s => { s.actions[0].reason = 'Changed feedback'; },
  ]) {
    const snapshot = locationFixture();
    const prior = projectLocation(snapshot).view;
    const before = structuredClone(prior);
    change(snapshot);
    const refused = projectLocation(snapshot, { acceptedView: prior });
    assert.equal(refused.error.code, 'revision_conflict');
    assert.strictEqual(refused.view, prior);
    assert.deepEqual(prior, before);
  }
});

test('traversal distance changes require an outer commit even when story revision stays fixed', () => {
  const snapshot = traversalFixture();
  const prior = projectLocation(snapshot).view;
  snapshot.pose.traversal.distanceM += 0.2;
  assert.equal(projectLocation(snapshot, { acceptedView: prior }).error.code, 'revision_conflict');
  snapshot.stateRevision++;
  assert.equal(projectLocation(snapshot, { acceptedView: prior }).ok, true);
  assert.equal(prior.pose.traversal.distanceM, 1.25);
});

const malformed = [
  ['schema', s => { s.schemaVersion = 2; }],
  ['partial context', s => { delete s.context.bindingDigest; }],
  ['unsafe outer revision', s => { s.stateRevision = Number.MAX_SAFE_INTEGER + 1; }],
  ['string outer revision', s => { s.stateRevision = '8'; }],
  ['negative inner revision', s => { s.storyRevision = -1; }],
  ['missing current place', s => { delete s.currentPlaceId; }],
  ['non-finite position', s => { s.pose.position.x = NaN; }],
  ['missing floor', s => { s.pose.floorId = null; }],
  ['unsupported motion', s => { s.pose.motion = 'flying'; }],
  ['idle with route', s => { s.pose.traversal = traversalFixture().pose.traversal; }],
  ['traversing without route', s => { s.pose.motion = 'traversing'; }],
  ['invalid traversal progress', s => { s.pose = traversalFixture().pose; s.pose.traversal.distanceM = 9; }],
  ['zero route length', s => { s.pose = traversalFixture().pose; s.pose.traversal.totalLengthM = 0; }],
  ['invalid route direction', s => { s.pose = traversalFixture().pose; s.pose.traversal.direction = {}; }],
  ['missing host title', s => { delete s.story.title; }],
  ['non-text description', s => { s.story.description = { html: 'bad' }; }],
  ['duplicate action IDs', s => { s.actions.push(structuredClone(s.actions[0])); }],
  ['unknown action status', s => { s.actions[0].status = 'open'; }],
  ['missing action label', s => { delete s.actions[0].label; }],
  ['non-text reason', s => { s.actions[0].reason = { diagnostic: 'SECRET BAD VALUE' }; }],
  ['sparse actions', s => { s.actions = new Array(1); }],
];
for (const [name, change] of malformed) {
  test('malformed ' + name + ' refuses atomically with safe feedback', () => {
    const snapshot = locationFixture();
    const prior = projectLocation(snapshot).view;
    change(snapshot);
    const before = structuredClone(snapshot);
    const result = projectLocation(snapshot, { acceptedView: prior });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'invalid_snapshot');
    assert.strictEqual(result.view, prior);
    assert.deepEqual(snapshot, before);
    assert.equal(JSON.stringify(result.error).includes('SECRET BAD VALUE'), false);
  });
}

test('bad options/snapshot shapes refuse without throwing or freezing previous input', () => {
  const snapshot = locationFixture();
  for (const input of [null, undefined, [], 'bad', 1]) assert.equal(projectLocation(input).ok, false);
  assert.equal(projectLocation(snapshot, null).error.code, 'invalid_options');
  assert.equal(projectLocation(snapshot, { acceptedView: {} }).error.code, 'invalid_options');
  const prior = structuredClone(projectLocation(snapshot).view);
  const result = projectLocation(snapshot, { acceptedView: prior, expectedContext: {} });
  assert.equal(result.error.code, 'invalid_options');
  assert.strictEqual(result.view, prior);
  assert.equal(Object.isFrozen(prior), false);
});

test('walk emits exactly native context plus outer revision and a bounded vector step', () => {
  const snapshot = locationFixture();
  snapshot.storyRevision = 91; // This counter is never the command authority.
  const options = walkOptions();
  const before = structuredClone(options);
  const result = createWalkIntent(snapshot, options);
  assert.equal(result.ok, true);
  assert.deepEqual(result.intent, {
    commandId: 'walk-1', runId: 'ui-protocol-run', worldId: 'world:protocol-only',
    mapId: 'map:protocol-only', bindingDigest: 'binding:protocol-only', stateRevision: 8,
    kind: 'walk', payload: { direction: { x: 0.6, y: 0.8 }, seconds: 0.25 },
  });
  assert.equal(Object.isFrozen(result.intent.payload.direction), true);
  assert.deepEqual(options, before);
  assert.equal(Object.isFrozen(options.direction), false);
  for (const field of ['storyRevision', 'bodyProfileId', 'currentPlaceId', 'fromPlaceId', 'targetPlaceId']) {
    assert.equal(Object.hasOwn(result.intent, field), false, field);
  }
});

test('unit-or-shorter directions and positive steps at both bounds are preserved without normalization', () => {
  const snapshot = locationFixture();
  for (const direction of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0.2, y: -0.3 }]) {
    for (const seconds of [0.00001, 0.25]) {
      const result = createWalkIntent(snapshot, { commandId: 'walk', direction, seconds });
      assert.equal(result.ok, true);
      assert.deepEqual(result.intent.payload.direction, direction);
      assert.equal(result.intent.payload.seconds, seconds);
    }
  }
});

test('zero/long/non-numeric vectors and scene points cannot become a walk or teleport', () => {
  const snapshot = locationFixture();
  for (const direction of [undefined, null, [], { x: 0, y: 0 }, { x: 1, y: 1 },
    { x: NaN, y: 0 }, { x: Infinity, y: 0 }, { x: 0, y: '1' }, { x: 0.1, y: 0.2, h: 0 }]) {
    assert.equal(createWalkIntent(snapshot, { commandId: 'walk', direction, seconds: 0.25 }).error.code, 'invalid_walk');
  }
  assert.equal(createWalkIntent(snapshot, { commandId: 'map-click', targetPlaceId: 'place:TheThroat', seconds: 0.25 }).ok, false);
  const bounded = createWalkIntent(snapshot, { ...walkOptions(), targetPlaceId: 'place:TheThroat', kind: 'travel' });
  assert.equal(bounded.intent.kind, 'walk');
  assert.deepEqual(Object.keys(bounded.intent.payload).sort(), ['direction', 'seconds']);
});

test('walk and traversal reject durations outside 0 < seconds <= .25', () => {
  for (const seconds of [0, -0, -1, 0.250001, NaN, Infinity, '0.25', undefined, null]) {
    assert.equal(createWalkIntent(locationFixture(), { ...walkOptions(), seconds }).error.code, 'invalid_duration');
    assert.equal(createTraversalIntent(traversalFixture(), { commandId: 'stairs', seconds }).error.code, 'invalid_duration');
  }
});

test('walking is guarded while a route is active and traversal cannot start from idle', () => {
  const moving = traversalFixture();
  const prior = projectLocation(moving).view;
  const walk = createWalkIntent(moving, { ...walkOptions(), acceptedView: prior });
  assert.equal(walk.error.code, 'walking_unavailable');
  assert.strictEqual(walk.view, prior);
  assert.equal(createTraversalIntent(locationFixture(), { commandId: 'stairs', seconds: 0.25 }).error.code, 'traversal_unavailable');
});

test('advance-traversal includes only seconds, keeps host direction/progress and has no automatic advance', () => {
  const snapshot = deepFreeze(traversalFixture());
  const result = createTraversalIntent(snapshot, { commandId: 'stairs-1', seconds: 0.25 });
  assert.equal(result.ok, true);
  assert.equal(result.intent.kind, 'advance-traversal');
  assert.deepEqual(result.intent.payload, { seconds: 0.25 });
  assert.equal(result.intent.stateRevision, 9);
  assert.equal(result.view.pose.traversal.direction, 1);
  assert.equal(result.view.pose.traversal.distanceM, 1.25);
  assert.equal(snapshot.pose.traversal.distanceM, 1.25);
  const signed = structuredClone(snapshot);
  signed.pose.traversal.direction = -1;
  assert.equal(projectLocation(signed).view.pose.traversal.direction, -1);
});

test('available interaction uses a host-listed action and emits no story/reward effects', () => {
  const snapshot = locationFixture();
  const before = structuredClone(snapshot);
  const result = createInteractionIntent(snapshot, { commandId: 'inspect-1', actionId: 'test:primer' });
  assert.equal(result.ok, true);
  assert.equal(result.intent.kind, 'interact');
  assert.deepEqual(result.intent.payload, { actionId: 'test:primer' });
  assert.equal(result.intent.stateRevision, snapshot.stateRevision);
  assert.deepEqual(snapshot, before);
  assert.equal(Object.hasOwn(result, 'events'), false);
});

test('blocked/unsupported/missing actions preserve the prior view and use host-safe reasons', () => {
  const snapshot = locationFixture();
  const prior = projectLocation(snapshot).view;
  for (const [actionId, code, message] of [
    ['test:reach', 'action_blocked', 'Move closer to read this.'],
    ['test:destination', 'action_unsupported', 'This destination is not available yet.'],
    ['test:missing', 'missing_action', 'That action is not available here.'],
  ]) {
    const result = createInteractionIntent(snapshot, { commandId: 'action-1', actionId, acceptedView: prior });
    assert.equal(result.error.code, code);
    assert.equal(result.error.message, message);
    assert.strictEqual(result.view, prior);
    assert.equal(Object.hasOwn(result, 'intent'), false);
  }
});

test('missing safe reasons use generic words rather than raw action identities', () => {
  const snapshot = locationFixture();
  snapshot.actions[1].reason = null;
  snapshot.actions[2].reason = '';
  assert.equal(createInteractionIntent(snapshot, { commandId: 'x', actionId: 'test:reach' }).error.message,
    'That action is currently unavailable.');
  assert.equal(createInteractionIntent(snapshot, { commandId: 'x', actionId: 'test:destination' }).error.message,
    'That action is not supported here.');
});

test('fresh host feedback rechecks preview availability; UI does not infer range or blanket-disable interactions', () => {
  const snapshot = locationFixture();
  const prior = projectLocation(snapshot).view;
  snapshot.actions[0] = { ...snapshot.actions[0], status: 'blocked', reason: 'The host no longer permits this.' };
  snapshot.stateRevision++;
  const changed = createInteractionIntent(snapshot, { commandId: 'x', actionId: 'test:primer', acceptedView: prior });
  assert.equal(changed.error.message, 'The host no longer permits this.');
  assert.strictEqual(changed.view, prior);
  const moving = traversalFixture();
  moving.actions[0].status = 'available'; // Only the host can decide this is supported.
  assert.equal(createInteractionIntent(moving, { commandId: 'x', actionId: 'test:primer' }).ok, true);
});

test('caller-supplied ASCII command IDs are stable and bounded for every intent kind', () => {
  for (const commandId of ['x', 'Request_1:a-b.c', 'x'.repeat(192)]) {
    const options = { ...walkOptions(), commandId };
    const a = createWalkIntent(locationFixture(), options);
    assert.equal(a.ok, true);
    assert.deepEqual(a, createWalkIntent(locationFixture(), options));
  }
  for (const commandId of ['', ' ', 'bad\n', 'bad\r', 'bad\t', 'bad/id', 'not-ascii-é', 'x'.repeat(193), 12, null]) {
    for (const result of [
      createWalkIntent(locationFixture(), { ...walkOptions(), commandId }),
      createInteractionIntent(locationFixture(), { commandId, actionId: 'test:primer' }),
      createTraversalIntent(traversalFixture(), { commandId, seconds: 0.25 }),
    ]) assert.equal(result.error.code, 'invalid_command', String(commandId));
  }
});

test('all intent builders enforce snapshot context/freshness before preparing a command', () => {
  const snapshot = locationFixture();
  const prior = projectLocation(snapshot).view;
  snapshot.context.bindingDigest += ':old';
  snapshot.stateRevision--;
  for (const result of [
    createWalkIntent(snapshot, { ...walkOptions(), acceptedView: prior }),
    createInteractionIntent(snapshot, { commandId: '', actionId: 'test:primer', acceptedView: prior }),
    createTraversalIntent(snapshot, { commandId: '', seconds: 0.25, acceptedView: prior }),
  ]) {
    assert.equal(result.error.code, 'context_mismatch');
    assert.strictEqual(result.view, prior);
  }
});

test('missing requests produce structured refusals rather than exceptions', () => {
  const snapshot = locationFixture();
  for (const build of [createWalkIntent, createInteractionIntent, createTraversalIntent]) {
    assert.equal(build(snapshot).error.code, 'invalid_command');
    assert.equal(build(snapshot, null).error.code, 'invalid_options');
  }
});

test('only authored-route direction 1 or -1 is valid; other scalar/object values refuse', () => {
  for (const direction of [0, 2, -2, '1', 'forward', NaN, Infinity, {}, null]) {
    const snapshot = traversalFixture();
    const prior = projectLocation(snapshot).view;
    snapshot.pose.traversal.direction = direction;
    const result = projectLocation(snapshot, { acceptedView: prior });
    assert.equal(result.error.code, 'invalid_snapshot');
    assert.strictEqual(result.view, prior);
  }
});
