import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { projectLocation, createWalkIntent, createInteractionIntent, createTraversalIntent } from '../../packages/location-view/index.mjs';

const bytes = readFileSync(new URL('./fixtures/c4-final-bridge.json', import.meta.url));
const fixture = JSON.parse(bytes), points = fixture.sourceSnapshots.snapshots;
const point = id => points.find(entry => entry.id === id).snapshot;
function request(snapshot, command, acceptedView) {
  const options = { commandId: command.commandId, acceptedView, expectedContext: snapshot.context, ...command.payload };
  if (command.kind === 'walk') return createWalkIntent(snapshot, options);
  if (command.kind === 'interact') return createInteractionIntent(snapshot, options);
  return createTraversalIntent(snapshot, options);
}

test('final bridge binds fixed producer, unchanged UI API, exact payload and reviewed core', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '9f31f20f09fc9879c384fb829567e3cde90a6df8a4cb3cdc738b2b5a0c30d0fe');
  assert.equal(fixture.provenance.producerCommit, 'f6a8ba3e45bea501c08f5a91b9caa68c4770b93d');
  assert.equal(fixture.provenance.uiApiCommit, '5dd93d2706833fcd33c849ee45259a30b4d99946');
  assert.equal(fixture.provenance.packedProducerArchiveSHA256, '48fbd143d21755e9eece43f2d9bcfa8ec2a47069693008529f435e52295a5454');
  assert.equal(fixture.provenance.coreArchiveSHA256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
  assert.equal(Object.keys(fixture.provenance.producerPayloadHashes).length, 31);
  assert.equal(fixture.sourceSnapshots.artCommit, 'ea68a3ea93f01449a15c028f5927c68b853bf56b');
  assert.equal(fixture.provenance.producerPayloadHashes['assets/rooms/hellmouth/traversal-v1.json'], 'd5750d7f046d9cf6b3036dcaa114d81b86b15c54e6d3e8a4dfbbc9f4c0a013b8');
  assert.equal(fixture.checks.installedCoreFileHashesVerified, 463);
  for (const key of ['allImportsInsideConsumer', 'privateEngineImportRefused', 'testFixturesExcluded']) assert.equal(fixture.checks[key], true);
  assert.equal(fixture.checks.dom, false);
  assert.equal(fixture.checks.renderer, false);
});

test('all sixteen real flat/stair snapshots preserve safe host text, actions and exact pose without mutation', () => {
  const before = structuredClone(points);
  let prior = null;
  for (const { snapshot } of points) {
    const result = projectLocation(snapshot, { acceptedView: prior, expectedContext: points[0].snapshot.context });
    assert.equal(result.ok, true);
    assert.deepEqual(result.view.story, snapshot.story);
    assert.deepEqual(result.view.pose, snapshot.pose);
    assert.deepEqual(result.view.actions, snapshot.actions);
    assert.equal(result.view.canWalk, snapshot.pose.motion === 'idle');
    assert.equal(result.view.canAdvanceTraversal, snapshot.pose.motion === 'traversing');
    assert.equal(Object.isFrozen(result.view.pose.position), true);
    assert.equal(result.view.context.bindingDigest, '88c422368b2eada7b384a90e8166f732fe715ccc638b348506e636bd3ccbf6cf');
    prior = result.view;
  }
  assert.equal(points.length, 16);
  assert.deepEqual(points, before);
});

test('literal real inputs emit 161 UI intents and refuse the one separately labeled host no-op', () => {
  const before = structuredClone(fixture.replay.cases), counts = {};
  let prior = null, refused = 0;
  for (const entry of fixture.replay.cases) {
    const projected = projectLocation(entry.snapshot, { acceptedView: prior });
    assert.equal(projected.ok, true);
    const built = request(entry.snapshot, entry.command, projected.view);
    if (entry.disposition === 'ui-intent') {
      assert.equal(built.ok, true);
      assert.deepEqual(built.intent, entry.command);
      assert.equal(Object.isFrozen(built.intent.payload), true);
      counts[built.intent.kind] = (counts[built.intent.kind] ?? 0) + 1;
    } else {
      assert.equal(entry.disposition, 'host-noop-probe');
      assert.equal(built.error.code, 'action_blocked');
      assert.strictEqual(built.view, projected.view);
      assert.deepEqual(entry.expected.eventKinds, []);
      refused++;
    }
    prior = projected.view;
  }
  assert.deepEqual(counts, { walk: 116, interact: 5, 'advance-traversal': 40 });
  assert.equal(refused, 1);
  assert.equal(fixture.replay.totalCommands, 162);
  assert.equal(fixture.replay.cases[71].disposition, 'host-noop-probe');
  assert.deepEqual(fixture.replay.cases, before);
});

test('real stair starts use only host-available actions and retain host labels', () => {
  assert.deepEqual(fixture.checks.stairStarts.map(entry => [entry.routeId, entry.direction]),
    [['stair.first', 1], ['stair.return', 1], ['stair.return', -1], ['stair.first', -1]]);
  for (const start of fixture.checks.stairStarts) {
    const entry = fixture.replay.cases[start.recipeIndex];
    const action = entry.snapshot.actions.find(action => action.actionId === start.actionId);
    assert.equal(action.status, 'available');
    assert.equal(action.label, start.hostLabel);
    assert.notEqual(action.label, action.actionId);
    assert.equal(request(entry.snapshot, entry.command).ok, true);
    assert.deepEqual(entry.expected.eventKinds, ['stairs-started']);
  }
});

test('both signed directions retain positive along-trip progress and require explicit bounded advances', () => {
  const advances = fixture.replay.cases.filter(entry => entry.command.kind === 'advance-traversal');
  assert.equal(advances.length, 40);
  let signature = null, previous = -1, groups = 0;
  for (const entry of advances) {
    const traversal = entry.snapshot.pose.traversal;
    const current = traversal.routeId + ':' + traversal.direction;
    if (current !== signature) { signature = current; previous = -1; groups++; }
    assert.ok(traversal.direction === 1 || traversal.direction === -1);
    assert.ok(traversal.distanceM > previous && traversal.distanceM < traversal.totalLengthM);
    previous = traversal.distanceM;
    const built = request(entry.snapshot, entry.command);
    assert.equal(built.ok, true);
    assert.deepEqual(built.intent.payload, { seconds: 0.25 });
    assert.equal(built.intent.stateRevision, entry.snapshot.stateRevision);
    assert.notEqual(built.intent.stateRevision, entry.snapshot.storyRevision);
    assert.equal(Object.hasOwn(built.intent, 'storyRevision'), false);
  }
  assert.equal(groups, 4);
});

test('walking remains refused on every real in-flight snapshot while inspection and advance preview stay quiet', () => {
  const before = structuredClone(fixture.replay.cases);
  const inFlight = fixture.replay.cases.filter(entry => entry.snapshot.pose.motion === 'traversing');
  assert.equal(inFlight.length, 40);
  for (const { snapshot } of inFlight) {
    const prior = projectLocation(snapshot).view;
    const walk = createWalkIntent(snapshot, { acceptedView: prior, commandId: 'u2:static-walk', direction: { x: 1, y: 0 }, seconds: 0.25 });
    assert.equal(walk.error.code, 'walking_unavailable');
    assert.strictEqual(walk.view, prior);
    for (let count = 0; count < 3; count++) {
      assert.deepEqual(projectLocation(snapshot, { acceptedView: prior }).view, prior);
      assert.equal(createTraversalIntent(snapshot, { acceptedView: prior, commandId: 'u2:static-advance', seconds: 0.25 }).ok, true);
    }
  }
  assert.equal(fixture.checks.walkingGuards, 40);
  assert.deepEqual(fixture.replay.cases, before);
});

test('all four mid-route constructors and loads resume with UI intents to the uninterrupted landing save', () => {
  assert.equal(fixture.checks.midRoutes.length, 4);
  for (const mid of fixture.checks.midRoutes) {
    for (const key of ['constructorExact', 'loadExact', 'quietPreview', 'quietRetry', 'resumedHostsEqual']) assert.equal(mid[key], true);
    assert.equal(mid.uiWalkingCode, 'walking_unavailable');
    assert.equal(mid.directHostWalkingProbeCode, 'IN_TRANSIT');
    assert.equal(mid.resumeUiIntentsPerHost, 8);
    const arrival = points.find(point => point.snapshot.stateRevision === mid.arrivalRevision).snapshot;
    assert.equal(projectLocation(mid.snapshot).view.canAdvanceTraversal, true);
    assert.equal(projectLocation(arrival).view.canWalk, true);
    assert.equal(arrival.pose.traversal, null);
    assert.match(mid.arrivalSaveSHA256, /^[a-f0-9]{64}$/);
  }
  assert.equal(fixture.checks.midRouteGoldenSaveBytesEqual, true);
  assert.equal(fixture.replay.completeGoldenSaveBytesEqual, true);
  assert.equal(fixture.replay.saveSHA256, '6e59ae63d96796f85bbfaa31735d9d38bb4051e7abede318517d19bc05fe82a6');
  assert.equal(fixture.checks.midRouteSaveSHA256, 'b2cf65202375a4a923ea0d5e657f2a935526680668111889ac3b9dc1c25bfeac');
});

test('real landing availability stays host-owned and idle snapshots cannot advance a route', () => {
  const rear = point('rear-throat'), prior = projectLocation(rear).view;
  const action = rear.actions.find(action => action.actionId === 'stairs:stair.first');
  assert.equal(action.status, 'blocked');
  const blocked = createInteractionIntent(rear, { acceptedView: prior, commandId: 'u2:static-blocked', actionId: action.actionId });
  assert.equal(blocked.error.code, 'action_blocked');
  assert.equal(blocked.error.message, action.reason);
  assert.strictEqual(blocked.view, prior);
  assert.equal(createTraversalIntent(rear, { acceptedView: prior, commandId: 'u2:static-no-traversal', seconds: 0.25 }).error.code, 'traversal_unavailable');
  const mid = point('first-down-mid-route');
  assert.equal(createInteractionIntent(mid, { commandId: 'u2:static-missing', actionId: action.actionId }).error.code, 'missing_action');
  const unsupported = rear.actions.find(action => action.status === 'unsupported');
  assert.equal(createInteractionIntent(rear, { commandId: 'u2:static-unsupported', actionId: unsupported.actionId }).error.code, 'action_unsupported');
});

test('real active progress refuses malformed signs, stale snapshots and equal-revision edits without replacing the view', () => {
  const snapshot = point('return-up-mid-route'), prior = projectLocation(snapshot).view;
  for (const direction of [0, 2, -2, '1', null, NaN]) {
    const changed = structuredClone(snapshot);
    changed.pose.traversal.direction = direction;
    const result = projectLocation(changed, { acceptedView: prior });
    assert.equal(result.error.code, 'invalid_snapshot');
    assert.strictEqual(result.view, prior);
  }
  const stale = structuredClone(snapshot);
  stale.stateRevision--;
  assert.equal(projectLocation(stale, { acceptedView: prior }).error.code, 'stale_snapshot');
  const conflict = structuredClone(snapshot);
  conflict.pose.traversal.distanceM += 0.1;
  const result = projectLocation(conflict, { acceptedView: prior });
  assert.equal(result.error.code, 'revision_conflict');
  assert.strictEqual(result.view, prior);
  assert.deepEqual(prior.pose, snapshot.pose);
});

test('a historical flat binding and foreign contexts cannot replace the accepted final view', () => {
  const historical = JSON.parse(readFileSync(new URL('./fixtures/c4-flat-bridge.json', import.meta.url)));
  const snapshot = point('initial'), prior = projectLocation(snapshot).view;
  const old = historical.sourceSnapshots.snapshots[0].snapshot;
  assert.notEqual(old.context.bindingDigest, snapshot.context.bindingDigest);
  assert.equal(projectLocation(old, { acceptedView: prior }).error.code, 'context_mismatch');
  for (const key of ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId']) {
    const changed = structuredClone(snapshot);
    changed.context[key] += ':foreign';
    const result = projectLocation(changed, { acceptedView: prior });
    assert.equal(result.error.code, 'context_mismatch');
    assert.strictEqual(result.view, prior);
  }
  assert.equal(fixture.checks.historicalFlatLoadCode, 'SAVE_VERSION');
  assert.ok(fixture.checks.foreignContext.every(entry => entry.code === 'COMMAND_CONTEXT'));
});

test('actual host failure receipts preserve room entry, stair start/advance and pending-route load atomically', () => {
  const expected = ['COMMIT_DECLINED', 'HELLMOUTH_REFUSED', 'COMMIT_DECLINED'];
  assert.equal(fixture.checks.declinedCommits.length, 9);
  for (const phase of ['room-entry', 'stair-start', 'stair-advance']) {
    assert.deepEqual(fixture.checks.declinedCommits.filter(entry => entry.phase === phase).map(entry => entry.code), expected);
  }
  assert.deepEqual(fixture.checks.declinedLoads.map(entry => entry.code), expected);
  assert.equal(fixture.checks.staleCommandCode, 'STALE_COMMAND');
  assert.equal(fixture.checks.staleInteractionPreviewCode, 'STALE_COMMAND');
  assert.equal(fixture.checks.forgedReachPreviewCode, 'ANCHOR_NOT_REACHED');
  assert.equal(fixture.checks.invalidLoadCode, 'INVALID_JSON');
  for (const key of ['quietInspection', 'quietRetry', 'exactRestoration']) assert.equal(fixture.checks[key], true);
});
