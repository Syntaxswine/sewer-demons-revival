import test from 'node:test';
import assert from 'node:assert/strict';
import { projectOvermap, createTravelIntent } from '../../packages/overmap-view/index.mjs';
import { semanticFixture } from './fixtures/semantic-world.mjs';

function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if (child !== null && typeof child === 'object') deepFreeze(child);
  }
  return Object.freeze(value);
}

function level(view, id) { return view.levels.find(candidate => candidate.levelId === id); }
function route(view, id) { return view.routes.find(candidate => candidate.routeId === id); }

test('projects all nine identities, distinguishes discovery/visits/current and defaults to the current level', () => {
  const { world, snapshot, placeLabels } = semanticFixture();
  const result = projectOvermap(world, snapshot, { placeLabels });
  assert.equal(result.ok, true);
  const { view } = result;
  assert.deepEqual(view.levels.map(entry => entry.levelId), ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9']);
  assert.equal(view.selectedLevelId, 'L5');
  assert.equal(view.currentLevelId, 'L5');
  assert.equal(view.currentPlaceId, 'test-place-5');
  assert.equal(level(view, 'L5').title, 'TEST ONLY level 5');
  assert.equal(level(view, 'L5').band, 'between');
  assert.deepEqual(level(view, 'L5').places[0], {
    placeId: 'test-place-5', label: 'Test threshold', contentId: 'TEST-CONTENT-5',
    passageIds: ['TEST-PASSAGE-5'], tags: ['semantic-fixture'], layout: { x: 28, y: -12 },
    visited: true, current: true,
  });
  assert.equal(level(view, 'L4').places[0].visited, true);
  assert.equal(level(view, 'L4').places[0].current, false);
  assert.equal(level(view, 'L9').places[0].visited, false);
  assert.equal(level(view, 'L9').places[0].current, false);
});

test('undiscovered levels reveal only their stable level identity and an empty view', () => {
  const { world, snapshot, placeLabels } = semanticFixture();
  const result = projectOvermap(world, snapshot, { placeLabels, selectedLevelId: 'L3' });
  assert.equal(result.ok, true);
  assert.equal(result.view.selectedLevelId, 'L3');
  assert.deepEqual(level(result.view, 'L3'), {
    levelId: 'L3', known: false, title: null, band: null, places: [], routeIds: [],
  });
  const serialized = JSON.stringify(result);
  for (const hidden of ['TEST ONLY level 3', 'TEST SECRET LABEL', 'TEST-CONTENT-3',
    'TEST-PASSAGE-3', 'test-place-3', 'test-frontier', 'test-hidden',
    'TEST HIDDEN FRONTIER REASON', 'TEST HIDDEN ROUTE REASON', 'test-authored-gate']) {
    assert.equal(serialized.includes(hidden), false, hidden);
  }
  assert.equal(serialized.includes('"x":14'), false);
});

test('every level can be discovered and selected without changing its narrative identity', () => {
  const { world, snapshot } = semanticFixture();
  snapshot.discoveredPlaceIds = world.levels.flatMap(entry => entry.places.map(place => place.placeId));
  for (const sourceLevel of world.levels) {
    snapshot.currentPlaceId = sourceLevel.places[0].placeId;
    const result = projectOvermap(world, snapshot);
    assert.equal(result.ok, true);
    assert.equal(result.view.currentLevelId, sourceLevel.levelId);
    assert.equal(result.view.selectedLevelId, sourceLevel.levelId);
    assert.ok(result.view.levels.every(entry => entry.known));
    assert.equal(level(result.view, sourceLevel.levelId).title, sourceLevel.title);
    assert.equal(level(result.view, sourceLevel.levelId).band, sourceLevel.band);
  }
});

test('adding or changing hidden content cannot change the accepted player projection', () => {
  const { world, snapshot, placeLabels } = semanticFixture();
  const before = projectOvermap(world, snapshot, { placeLabels });
  world.levels[0].title = 'A totally different secret';
  world.levels[0].places[0].layout = { x: 123456, y: -234567 };
  world.levels[0].places[0].contentId = 'another-secret-content';
  world.levels[0].places.push({
    placeId: 'new-secret', contentId: 'secret', passageIds: ['secret'], tags: ['secret'],
    layout: { x: 500, y: 900 },
  });
  world.routes.push({ routeId: 'new-secret-route', fromPlaceId: 'new-secret',
    toPlaceId: 'test-place-1', kind: 'physical', gateId: null });
  assert.deepEqual(projectOvermap(world, snapshot, { placeLabels }), before);
});

test('a truly empty undiscovered level is presented the same way as a hidden populated level', () => {
  const { world, snapshot } = semanticFixture();
  world.levels[0].places = [];
  const result = projectOvermap(world, snapshot);
  assert.equal(result.ok, true);
  assert.deepEqual({ ...level(result.view, 'L1'), levelId: 'L2' }, level(result.view, 'L2'));
});

test('preserves directed physical and cross-level story routes without inventing reverse edges', () => {
  const { world, snapshot } = semanticFixture();
  const { view } = projectOvermap(world, snapshot);
  assert.deepEqual(view.routes.map(entry => entry.routeId), ['test-outward', 'test-return', 'test-side', 'test-transfer']);
  assert.equal(route(view, 'test-outward').canRequestTravel, true);
  assert.equal(route(view, 'test-return').canRequestTravel, false);
  assert.deepEqual(route(view, 'test-transfer'), {
    routeId: 'test-transfer', fromPlaceId: 'test-place-5', toPlaceId: 'test-place-9',
    fromLevelId: 'L5', toLevelId: 'L9', kind: 'story', label: 'To Unvisited place', status: 'unknown',
    reason: 'You cannot tell where this leads.', canRequestTravel: false,
  });
  assert.ok(level(view, 'L9').routeIds.includes('test-transfer'));
  assert.ok(level(view, 'L5').routeIds.includes('test-transfer'));
  assert.equal(view.routes.some(entry => entry.fromPlaceId === 'test-place-9'), false);
});

test('only the host supplies gate feedback; missing availability remains unknown', () => {
  const { world, snapshot } = semanticFixture();
  snapshot.routeStates = snapshot.routeStates.filter(state => state.routeId !== 'test-outward');
  const first = projectOvermap(world, snapshot);
  assert.equal(route(first.view, 'test-outward').status, 'unknown');
  assert.equal(route(first.view, 'test-outward').canRequestTravel, false);
  assert.equal(route(first.view, 'test-outward').reason, null);
  // A non-null gateId is neither evaluated nor treated as necessarily locked by UI.
  snapshot.routeStates.find(state => state.routeId === 'test-side').status = 'open';
  const second = projectOvermap(world, snapshot);
  assert.equal(route(second.view, 'test-side').canRequestTravel, true);
});

test('uses player labels only for discovered places and supplies readable generic fallbacks', () => {
  const { world, snapshot } = semanticFixture();
  const { view } = projectOvermap(world, snapshot);
  assert.equal(level(view, 'L5').places[0].label, 'Current location');
  assert.equal(level(view, 'L4').places[0].label, 'Visited place');
  assert.equal(level(view, 'L9').places[0].label, 'Unvisited place');
  assert.equal(JSON.stringify(view).includes('ui-fixture-only'), false);
  assert.equal(JSON.stringify(view).includes('generatorVersion'), false);
});

test('tag metadata preserves duplicate/empty strings allowed by the producer schema', () => {
  const { world, snapshot } = semanticFixture();
  world.levels[4].places[0].tags = ['', 'repeated-tag', 'repeated-tag'];
  const result = projectOvermap(world, snapshot);
  assert.equal(result.ok, true);
  assert.deepEqual(result.view.levels[4].places[0].tags, ['', 'repeated-tag', 'repeated-tag']);
});

test('returns detached deeply frozen data without freezing, sorting or editing caller inputs', () => {
  const input = semanticFixture();
  const before = structuredClone(input);
  const result = projectOvermap(input.world, input.snapshot, { placeLabels: input.placeLabels });
  assert.deepEqual(input, before);
  assert.equal(Object.isFrozen(input.world), false);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.view.levels[4].places[0].layout), true);
  assert.throws(() => { result.view.levels[4].places[0].layout.x = 0; }, TypeError);
  input.world.levels[4].places[0].layout.x = 10000;
  input.world.levels[4].places[0].passageIds.push('later-input-change');
  input.snapshot.routeStates[0].status = 'blocked';
  input.placeLabels['test-place-5'] = 'later label';
  assert.equal(result.view.levels[4].places[0].layout.x, 28);
  assert.deepEqual(result.view.levels[4].places[0].passageIds, ['TEST-PASSAGE-5']);
  assert.equal(route(result.view, 'test-outward').status, 'open');
  assert.equal(result.view.levels[4].places[0].label, 'Test threshold');
});

test('repeat inspection and intent creation work with frozen inputs without clock/RNG/story access', () => {
  const { world, snapshot, placeLabels } = deepFreeze(semanticFixture());
  const originalRandom = Math.random;
  const originalNow = Date.now;
  try {
    Math.random = () => { throw new Error('UI consumed RNG'); };
    Date.now = () => { throw new Error('UI consumed time'); };
    const first = projectOvermap(world, snapshot, { placeLabels });
    for (let index = 0; index < 5; index++) {
      const next = projectOvermap(world, snapshot, { placeLabels, acceptedView: first.view });
      assert.deepEqual(next, first);
      assert.notEqual(next.view, first.view);
    }
    const request = { commandId: 'test-command', routeId: 'test-outward', acceptedView: first.view };
    assert.deepEqual(createTravelIntent(world, snapshot, request), createTravelIntent(world, snapshot, request));
  } finally {
    Math.random = originalRandom;
    Date.now = originalNow;
  }
});

test('older snapshots, foreign worlds and foreign runs preserve the last accepted view', () => {
  for (const [change, code] of [
    [snapshot => { snapshot.stateRevision--; }, 'stale_snapshot'],
    [snapshot => { snapshot.worldId = 'foreign-world'; }, 'world_mismatch'],
    [snapshot => { snapshot.runId = 'foreign-run'; }, 'context_mismatch'],
  ]) {
    const { world, snapshot } = semanticFixture();
    const acceptedView = projectOvermap(world, snapshot).view;
    const preserved = structuredClone(acceptedView);
    change(snapshot);
    const inputBefore = structuredClone({ world, snapshot });
    const result = projectOvermap(world, snapshot, { acceptedView });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, code);
    assert.strictEqual(result.view, acceptedView);
    assert.deepEqual(acceptedView, preserved);
    assert.deepEqual({ world, snapshot }, inputBefore);
  }
});

test('newer revisions refresh the view; intentional new-run adoption needs an explicit context reset', () => {
  const { world, snapshot } = semanticFixture();
  const previous = projectOvermap(world, snapshot).view;
  snapshot.stateRevision++;
  snapshot.currentPlaceId = 'test-place-4';
  const advanced = projectOvermap(world, snapshot, { acceptedView: previous });
  assert.equal(advanced.ok, true);
  assert.equal(advanced.view.currentPlaceId, 'test-place-4');
  assert.equal(previous.currentPlaceId, 'test-place-5');
  snapshot.runId = 'deliberately-started-new-run';
  assert.equal(projectOvermap(world, snapshot, { acceptedView: advanced.view }).ok, false);
  assert.equal(projectOvermap(world, snapshot, { acceptedView: null }).ok, true);
});

test('conflicting visible state at an equal revision is refused without mutating the accepted view', () => {
  for (const change of [
    snapshot => { snapshot.currentPlaceId = 'test-place-4'; },
    snapshot => { snapshot.visitedPlaceIds.push('test-side-room'); },
    snapshot => { snapshot.discoveredPlaceIds.push('test-place-3'); },
    snapshot => { snapshot.discoveredRouteIds = snapshot.discoveredRouteIds.filter(id => id !== 'test-outward'); },
    snapshot => { snapshot.routeStates[0].status = 'blocked'; },
    snapshot => { snapshot.routeStates[0].reason = 'Changed feedback'; },
  ]) {
    const { world, snapshot } = semanticFixture();
    const acceptedView = projectOvermap(world, snapshot).view;
    change(snapshot);
    const result = projectOvermap(world, snapshot, { acceptedView });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'revision_conflict');
    assert.strictEqual(result.view, acceptedView);
  }
});

test('label and level selection changes at an equal revision are quiet presentation changes', () => {
  const { world, snapshot } = semanticFixture();
  const acceptedView = projectOvermap(world, snapshot).view;
  const result = projectOvermap(world, snapshot, {
    acceptedView, selectedLevelId: 'L4', placeLabels: { 'test-place-5': 'Translated label' },
  });
  assert.equal(result.ok, true);
  assert.equal(result.view.selectedLevelId, 'L4');
  assert.equal(result.view.levels[4].places[0].label, 'Translated label');
});

const invalidWorldCases = [
  ['unsupported schema', world => { world.schemaVersion = 2; }],
  ['missing header', world => { delete world.contentDigest; }],
  ['non-string seed', world => { world.seed = 123; }],
  ['missing generation profile', world => { delete world.generationProfile; }],
  ['eight levels', world => { world.levels.pop(); }],
  ['duplicate level', world => { world.levels[0].levelId = 'L2'; }],
  ['unknown level', world => { world.levels[0].levelId = 'L10'; }],
  ['invalid band', world => { world.levels[0].band = 'spoiler-band'; }],
  ['missing level title', world => { delete world.levels[0].title; }],
  ['duplicate place across levels', world => { world.levels[0].places[0].placeId = 'test-place-5'; }],
  ['missing passage ids', world => { delete world.levels[0].places[0].passageIds; }],
  ['invalid tags', world => { world.levels[0].places[0].tags = ['test', 5]; }],
  ['sparse tags', world => { world.levels[0].places[0].tags = new Array(1); }],
  ['invalid coordinate', world => { world.levels[0].places[0].layout.x = Infinity; }],
  ['invalid coordinate type', world => { world.levels[0].places[0].layout.y = '0'; }],
  ['duplicate route', world => { world.routes.push(structuredClone(world.routes[0])); }],
  ['dangling route', world => { world.routes[0].toPlaceId = 'TEST SECRET MISSING ENDPOINT'; }],
  ['invalid route kind', world => { world.routes[0].kind = 'teleport-script'; }],
  ['missing gate identity', world => { delete world.routes[0].gateId; }],
];
for (const [name, change] of invalidWorldCases) {
  test(`malformed world: ${name} refuses atomically without leaking details`, () => {
    const { world, snapshot } = semanticFixture();
    const acceptedView = projectOvermap(world, snapshot).view;
    change(world);
    const before = structuredClone(world);
    const result = projectOvermap(world, snapshot, { acceptedView });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'invalid_world');
    assert.strictEqual(result.view, acceptedView);
    assert.deepEqual(world, before);
    assert.equal(JSON.stringify(result.error).includes('TEST SECRET'), false);
  });
}

const invalidSnapshotCases = [
  ['missing run', snapshot => { delete snapshot.runId; }],
  ['negative revision', snapshot => { snapshot.stateRevision = -1; }],
  ['fractional revision', snapshot => { snapshot.stateRevision = 1.5; }],
  ['unsafe revision', snapshot => { snapshot.stateRevision = Number.MAX_SAFE_INTEGER + 1; }],
  ['null current place', snapshot => { snapshot.currentPlaceId = null; }],
  ['unknown current place', snapshot => { snapshot.currentPlaceId = 'missing-current'; }],
  ['hidden current place', snapshot => { snapshot.currentPlaceId = 'test-place-3'; }],
  ['unknown discovered place', snapshot => { snapshot.discoveredPlaceIds.push('missing-discovery'); }],
  ['duplicate discovery', snapshot => { snapshot.discoveredPlaceIds.push('test-place-5'); }],
  ['visited but undiscovered', snapshot => { snapshot.visitedPlaceIds.push('test-place-3'); }],
  ['unknown route', snapshot => { snapshot.discoveredRouteIds.push('missing-route'); }],
  ['duplicate route discovery', snapshot => { snapshot.discoveredRouteIds.push('test-outward'); }],
  ['unknown route feedback', snapshot => { snapshot.routeStates.push({ routeId: 'missing-route', status: 'open' }); }],
  ['duplicate route feedback', snapshot => { snapshot.routeStates.push(structuredClone(snapshot.routeStates[0])); }],
  ['invalid status', snapshot => { snapshot.routeStates[0].status = 'probably-open'; }],
  ['non-text feedback', snapshot => { snapshot.routeStates[0].reason = { unsafe: 'markup' }; }],
];
for (const [name, change] of invalidSnapshotCases) {
  test(`malformed snapshot: ${name} preserves the accepted view and input`, () => {
    const { world, snapshot } = semanticFixture();
    const acceptedView = projectOvermap(world, snapshot).view;
    change(snapshot);
    const before = structuredClone(snapshot);
    const result = projectOvermap(world, snapshot, { acceptedView });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'invalid_snapshot');
    assert.strictEqual(result.view, acceptedView);
    assert.deepEqual(snapshot, before);
  });
}

test('invalid selection or options produce structured refusals without replacing an accepted view', () => {
  const { world, snapshot } = semanticFixture();
  const acceptedView = projectOvermap(world, snapshot).view;
  const result = projectOvermap(world, snapshot, { acceptedView, selectedLevelId: 'L10' });
  assert.equal(result.error.code, 'unknown_level');
  assert.strictEqual(result.view, acceptedView);
  assert.equal(projectOvermap(world, snapshot, null).error.code, 'invalid_options');
  assert.equal(projectOvermap(world, snapshot, { placeLabels: { x: 12 } }).error.code, 'invalid_options');
  assert.equal(projectOvermap(world, snapshot, { acceptedView: {} }).error.code, 'invalid_options');
  for (const invalid of [null, undefined, [], '', 3]) {
    assert.equal(projectOvermap(invalid, snapshot).ok, false);
    assert.equal(projectOvermap(world, invalid).ok, false);
  }
});

test('an error does not freeze a caller-owned previous view', () => {
  const { world, snapshot } = semanticFixture();
  const previous = structuredClone(projectOvermap(world, snapshot).view);
  const result = projectOvermap(world, snapshot, { acceptedView: previous, selectedLevelId: 'L99' });
  assert.strictEqual(result.view, previous);
  assert.equal(Object.isFrozen(previous), false);
});

test('emits only the agreed travel identities for one adjacent directed route', () => {
  const { world, snapshot } = deepFreeze(semanticFixture());
  const result = createTravelIntent(world, snapshot, { routeId: 'test-outward', commandId: 'command-17' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.intent, {
    kind: 'travel', commandId: 'command-17', runId: 'test-run', worldId: 'ui-semantic-world',
    stateRevision: 4, routeId: 'test-outward', fromPlaceId: 'test-place-5',
  });
  assert.equal(Object.isFrozen(result.intent), true);
  assert.equal(snapshot.currentPlaceId, 'test-place-5');
});

test('blocked/unknown routes use host feedback and cannot produce travel intents', () => {
  const { world, snapshot } = semanticFixture();
  for (const [routeId, code, message] of [
    ['test-side', 'route_blocked', 'The mud has jammed this door.'],
    ['test-transfer', 'route_unknown', 'You cannot tell where this leads.'],
    ['test-return', 'wrong_origin', 'Choose a route from your current location.'],
    ['test-hidden', 'route_unavailable', 'That route is not available on your map.'],
    ['test-frontier', 'route_unavailable', 'That route is not available on your map.'],
    ['does-not-exist', 'route_unavailable', 'That route is not available on your map.'],
  ]) {
    const result = createTravelIntent(world, snapshot, { routeId, commandId: 'command' });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, code);
    assert.equal(result.error.message, message);
    assert.equal(Object.hasOwn(result, 'intent'), false);
  }
});

test('a missing route state refuses travel with useful generic feedback', () => {
  const { world, snapshot } = semanticFixture();
  snapshot.routeStates = [];
  const result = createTravelIntent(world, snapshot, { routeId: 'test-outward', commandId: 'command' });
  assert.equal(result.error.code, 'route_unknown');
  assert.equal(result.error.message, 'This route is not yet confirmed.');
});

test('an open story transfer remains a single host-validated intent', () => {
  const { world, snapshot } = semanticFixture();
  snapshot.routeStates.find(state => state.routeId === 'test-transfer').status = 'open';
  const result = createTravelIntent(world, snapshot, { routeId: 'test-transfer', commandId: 'story-command' });
  assert.equal(result.ok, true);
  assert.equal(result.intent.routeId, 'test-transfer');
  assert.equal(result.intent.fromPlaceId, 'test-place-5');
  assert.equal(Object.hasOwn(result.intent, 'gateId'), false);
  assert.equal(Object.hasOwn(result.intent, 'path'), false);
  assert.equal(Object.hasOwn(result.intent, 'cost'), false);
});

test('travel rechecks current projection and preserves the accepted view on stale/error responses', () => {
  const { world, snapshot } = semanticFixture();
  const acceptedView = projectOvermap(world, snapshot).view;
  const options = { routeId: 'test-outward', commandId: 'command', acceptedView };
  snapshot.stateRevision--;
  const stale = createTravelIntent(world, snapshot, options);
  assert.equal(stale.error.code, 'stale_snapshot');
  assert.strictEqual(stale.view, acceptedView);
  snapshot.stateRevision += 2;
  snapshot.routeStates[0] = { routeId: 'test-outward', status: 'blocked', reason: 'The gate just closed.' };
  const blocked = createTravelIntent(world, snapshot, options);
  assert.equal(blocked.error.message, 'The gate just closed.');
  assert.strictEqual(blocked.view, acceptedView);
  assert.equal(route(acceptedView, 'test-outward').status, 'open');
});

test('command identity is supplied by the caller; blank commands and route lists are rejected', () => {
  const { world, snapshot } = semanticFixture();
  for (const options of [null, {}, { routeId: 'test-outward' },
    { routeId: 'test-outward', commandId: ' ' },
    { routeId: ['test-outward', 'test-transfer'], commandId: 'command' }]) {
    const result = createTravelIntent(world, snapshot, options);
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'invalid_selection');
    assert.equal(Object.hasOwn(result, 'intent'), false);
  }
});
