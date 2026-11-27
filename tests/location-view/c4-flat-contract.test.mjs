import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  projectLocation, createWalkIntent, createInteractionIntent, createTraversalIntent,
} from '../../packages/location-view/index.mjs';

const bytes = readFileSync(new URL('./fixtures/c4-flat-bridge.json', import.meta.url));
const fixture = JSON.parse(bytes);
const points = fixture.sourceSnapshots.snapshots;
function request(snapshot, command, acceptedView) {
  const options = { commandId: command.commandId, acceptedView, expectedContext: snapshot.context };
  if (command.kind === 'walk') return createWalkIntent(snapshot, { ...options, ...command.payload });
  return createInteractionIntent(snapshot, { ...options, ...command.payload });
}

test('flat bridge provenance binds exact accepted producer, reviewed UI bytes and installed core', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '73be04c49f211b4d2588d59ff1a7c113d58b356845ea33a11e62d9e6486aeec5');
  assert.equal(fixture.provenance.producerCommit, 'c86a866f8fb206f219b7f41a74326be72449a2b1');
  assert.equal(fixture.provenance.uiApiCommit, '5dd93d2706833fcd33c849ee45259a30b4d99946');
  assert.equal(fixture.provenance.coreArchiveSHA256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
  assert.equal(Object.keys(fixture.provenance.producerPayloadHashes).length, 31);
  assert.equal(fixture.checks.installedCoreFileHashesVerified, 463);
  assert.equal(fixture.checks.allImportsInsideConsumer, true);
  assert.equal(fixture.checks.privateEngineImportRefused, true);
  assert.equal(fixture.checks.testFixturesExcluded, true);
  assert.equal(fixture.checks.dom, false);
  assert.equal(fixture.checks.renderer, false);
});

test('all seven real flat-map snapshots project current host text and exact query-world pose', () => {
  let prior = null;
  const before = structuredClone(points);
  for (const { snapshot } of points) {
    const result = projectLocation(snapshot, { acceptedView: prior, expectedContext: points[0].snapshot.context });
    assert.equal(result.ok, true);
    assert.deepEqual(result.view.story, snapshot.story);
    assert.deepEqual(result.view.pose, snapshot.pose);
    assert.deepEqual(result.view.actions, snapshot.actions);
    assert.equal(result.view.canWalk, true);
    assert.equal(result.view.canAdvanceTraversal, false);
    assert.equal(result.view.pose.traversal, null);
    prior = result.view;
  }
  assert.equal(points.length, 7);
  assert.deepEqual(points, before);
});

test('real command inputs generate exactly 71 UI intents while the last blocked request remains refused', () => {
  let prior = null, emitted = 0, refused = 0;
  const before = structuredClone(fixture.replay.cases);
  for (const entry of fixture.replay.cases) {
    const projected = projectLocation(entry.snapshot, { acceptedView: prior });
    assert.equal(projected.ok, true);
    const built = request(entry.snapshot, entry.command, projected.view);
    if (entry.disposition === 'ui-intent') {
      assert.equal(built.ok, true);
      assert.deepEqual(built.intent, entry.command);
      assert.equal(Object.isFrozen(built.intent.payload), true);
      emitted++;
    } else {
      assert.equal(entry.disposition, 'host-noop-probe');
      assert.equal(built.ok, false);
      assert.equal(built.error.code, 'action_blocked');
      assert.strictEqual(built.view, projected.view);
      refused++;
    }
    prior = projected.view;
  }
  assert.equal(emitted, 71);
  assert.equal(refused, 1);
  assert.equal(fixture.replay.totalCommands, 72);
  assert.deepEqual(fixture.replay.cases, before);
});

test('physical-only revisions in the real producer use outer stateRevision, never storyRevision', () => {
  const entry = fixture.replay.cases.find(entry => entry.disposition === 'ui-intent'
    && entry.snapshot.stateRevision !== entry.snapshot.storyRevision);
  assert.ok(entry);
  const built = request(entry.snapshot, entry.command);
  assert.equal(built.ok, true);
  assert.equal(built.intent.stateRevision, entry.snapshot.stateRevision);
  assert.notEqual(built.intent.stateRevision, entry.snapshot.storyRevision);
  assert.equal(Object.hasOwn(built.intent, 'storyRevision'), false);
  assert.deepEqual(Object.keys(built.intent).sort(),
    ['bindingDigest', 'commandId', 'kind', 'mapId', 'payload', 'runId', 'stateRevision', 'worldId']);
});

test('real rear-Throat UI refuses both absent/unsupported stairs and cannot advance a route', () => {
  const snapshot = points.find(point => point.id === 'rear-throat').snapshot;
  const prior = projectLocation(snapshot).view;
  for (const probe of fixture.checks.stairProbes) {
    const built = createInteractionIntent(snapshot, {
      acceptedView: prior, commandId: 'u2:static-stairs', actionId: probe.actionId,
    });
    assert.equal(built.error.code, probe.uiCode);
    assert.strictEqual(built.view, prior);
    assert.equal(probe.hostCode, 'STAIRS_UNAVAILABLE');
  }
  assert.equal(createTraversalIntent(snapshot, {
    acceptedView: prior, commandId: 'u2:static-advance', seconds: 0.25,
  }).error.code, 'traversal_unavailable');
  assert.equal(fixture.checks.realTraversalAvailable, false);
});

test('actual final preview remains blocked even though a direct source no-op can be committed', () => {
  const entry = fixture.replay.cases.at(-1);
  assert.equal(entry.disposition, 'host-noop-probe');
  const action = entry.snapshot.actions.find(action => action.actionId === entry.command.payload.actionId);
  assert.equal(action.status, 'blocked');
  const prior = projectLocation(entry.snapshot).view;
  const result = request(entry.snapshot, entry.command, prior);
  assert.equal(result.error.code, 'action_blocked');
  assert.equal(result.error.message, action.reason);
  assert.strictEqual(result.view, prior);
  assert.deepEqual(entry.expected.eventKinds, []);
  assert.equal(fixture.replay.completeGoldenSaveBytesEqual, true);
  assert.equal(fixture.replay.saveSHA256, 'a3b328dcabcc440cd12ce5782a09d1603ea03dec6708c9d1338a4b6a1c8159c7');
  assert.equal(fixture.replay.saveBytes, 1097315);
});

test('live receipts record quiet restoration/retries and refusal without replacing accepted views', () => {
  for (const key of ['quietInspection', 'quietRetry', 'exactRestoration']) assert.equal(fixture.checks[key], true);
  assert.equal(fixture.checks.invalidLoadCode, 'INVALID_JSON');
  assert.equal(fixture.checks.staleCommandCode, 'STALE_COMMAND');
  assert.equal(fixture.checks.staleInteractionPreviewCode, 'STALE_COMMAND');
  assert.equal(fixture.checks.forgedReachPreviewCode, 'ANCHOR_NOT_REACHED');
  assert.deepEqual(fixture.checks.declinedCommits.map(entry => entry.policy), ['decline', 'throw', 'promise']);
  assert.ok(fixture.checks.foreignContext.every(entry => entry.code === 'COMMAND_CONTEXT'));
  const snapshot = points.at(-1).snapshot;
  const prior = projectLocation(snapshot).view;
  for (const key of ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId']) {
    const foreign = structuredClone(snapshot);
    foreign.context[key] += ':foreign';
    const refused = projectLocation(foreign, { acceptedView: prior });
    assert.equal(refused.error.code, 'context_mismatch');
    assert.strictEqual(refused.view, prior);
  }
});
