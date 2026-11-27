/** Copied into an isolated installed consumer by capture-c4-flat.mjs. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync('.');
const imports = [];
const hash = value => createHash('sha256').update(value).digest('hex');
const json = name => JSON.parse(readFileSync(name, 'utf8'));
registerHooks({ resolve(specifier, context, next) {
  const result = next(specifier, context);
  if (result.url.startsWith('file:')) {
    const file = realpathSync(fileURLToPath(result.url));
    assert.ok(file.startsWith(root + sep), 'Import escaped isolated installed consumer');
    imports.push({ specifier, file: relative(root, file).replaceAll('\\', '/') });
  }
  return result;
} });
assert.equal(typeof globalThis.document, 'undefined');
assert.equal(typeof globalThis.window, 'undefined');
const UI = await import('./location-view.mjs');
const { createHellmouthHost } = await import('sewer-demons-revival/hellmouth/nautilus');
const snapshots = json('inputs/snapshots.json');
const recipe = json('inputs/commands.json');
const meta = json('proof-context.json');
const expectedSaveFile = readFileSync('inputs/save.json', 'utf8');
const expectedSave = expectedSaveFile.endsWith('\n') ? expectedSaveFile.slice(0, -1) : expectedSaveFile;
const host = createHellmouthHost({ seed: recipe.seed, runId: recipe.runId, life: recipe.initialLife });
let view = null, uiCommands = 0, hostNoopProbes = 0;
let firstEntry = null, primerBefore = null, rearSave = null;
const cases = [];
const seen = new Set();

function inspect(current, previous = null) {
  const before = current.save();
  const snapshot = current.snapshot();
  const result = UI.projectLocation(snapshot, { acceptedView: previous, expectedContext: snapshot.context });
  assert.equal(result.ok, true, JSON.stringify(result.error));
  assert.equal(current.save(), before, 'Projection changed complete host save');
  return result.view;
}
function nativeCommand(current, kind, payload, commandId) {
  const { context, stateRevision } = current.snapshot();
  return { commandId, runId: context.runId, worldId: context.worldId,
    mapId: context.mapId, bindingDigest: context.bindingDigest, stateRevision, kind, payload };
}
function build(snapshot, command, acceptedView = null) {
  const options = { acceptedView, expectedContext: snapshot.context, commandId: command.commandId };
  if (command.kind === 'walk') return UI.createWalkIntent(snapshot, { ...options, ...command.payload });
  if (command.kind === 'interact') return UI.createInteractionIntent(snapshot, { ...options, ...command.payload });
  return UI.createTraversalIntent(snapshot, { ...options, ...command.payload });
}
function checkpoints(current) {
  const snapshot = current.snapshot();
  for (const point of snapshots.snapshots.filter(point => point.snapshot.stateRevision === snapshot.stateRevision)) {
    assert.deepEqual(snapshot, point.snapshot, 'Real checkpoint snapshot differs: ' + point.id);
    seen.add(point.id);
    if (point.id === 'rear-throat') rearSave = current.save();
  }
}
function quietRefusal(current, command, expectedCode) {
  const before = current.save();
  const result = current.dispatch(command);
  assert.equal(result.ok, false, 'Probe unexpectedly committed');
  if (expectedCode) assert.equal(result.code, expectedCode);
  assert.deepEqual(result.events, []);
  assert.equal(current.save(), before, 'Refused command changed complete save');
  return result.code;
}

view = inspect(host);
checkpoints(host);
for (let index = 0; index < recipe.commands.length; index++) {
  const { command, expected } = recipe.commands[index];
  const before = host.save();
  const snapshot = host.snapshot();
  const projected = UI.projectLocation(snapshot, { acceptedView: view, expectedContext: snapshot.context });
  assert.equal(projected.ok, true);
  const request = build(snapshot, command, projected.view);
  assert.equal(host.save(), before, 'UI intent preparation changed host save');
  let reply, disposition;
  if (request.ok) {
    assert.deepEqual(request.intent, command, 'UI command differs at recipe index ' + index);
    assert.equal(request.intent.stateRevision, snapshot.stateRevision);
    assert.equal(Object.hasOwn(request.intent, 'storyRevision'), false);
    if (command.kind === 'interact') primerBefore = before;
    reply = host.dispatch(request.intent);
    uiCommands++;
    disposition = 'ui-intent';
  } else {
    // Golden recipe's last command tests an already-known source no-op. The UI
    // correctly refuses the real blocked preview, so this is a separate host probe.
    assert.equal(index, recipe.commands.length - 1);
    assert.equal(command.kind, 'interact');
    assert.equal(command.payload.actionId, 'Hellmouth:learn-inscription');
    assert.equal(request.error.code, 'action_blocked');
    assert.strictEqual(request.view, projected.view);
    const life = host.inspect().story.state.life;
    reply = host.dispatch(command);
    assert.deepEqual(reply.events, []);
    assert.deepEqual(host.inspect().story.state.life, life);
    hostNoopProbes++;
    disposition = 'host-noop-probe';
  }
  assert.equal(reply.ok, expected.ok);
  assert.equal(reply.stateRevision, expected.stateRevision);
  assert.deepEqual(reply.events.map(event => event.kind || event.type), expected.eventKinds);
  if (!firstEntry && reply.events.some(event => event.kind === 'room-entered' && event.passageId === 'TheArrivals')) {
    firstEntry = { saved: before, command };
  }
  cases.push({ snapshot, command, disposition, expected });
  view = inspect(host, projected.view);
  checkpoints(host);
}
assert.equal(uiCommands, 71);
assert.equal(hostNoopProbes, 1);
assert.equal(seen.size, 7);
assert.equal(host.save(), expectedSave, 'Full literal golden save bytes differ');
assert.ok(firstEntry && primerBefore && rearSave);
const save = host.save();
const restored = createHellmouthHost({ saved: save });
assert.equal(restored.save(), save);
for (let index = 0; index < 5; index++) {
  assert.deepEqual(inspect(restored, view), view);
  assert.equal(restored.save(), save);
}
const retry = restored.dispatch(recipe.commands.at(-1).command);
assert.ok(retry.ok && retry.retry);
assert.deepEqual(retry.events, []);
assert.equal(restored.save(), save);
const staleCode = quietRefusal(restored, {
  ...recipe.commands[0].command, commandId: 'u2:stale',
});
const invalidLoad = restored.load('{invalid-json');
assert.equal(invalidLoad.ok, false);
assert.equal(restored.save(), save);

const rear = createHellmouthHost({ saved: rearSave });
const rearView = inspect(rear);
const stairProbes = [];
for (const actionId of ['stairs:stair.first', 'stairs:stair.return']) {
  const request = UI.createInteractionIntent(rear.snapshot(), {
    acceptedView: rearView, commandId: 'u2:stairs-preview', actionId,
  });
  assert.equal(request.ok, false);
  assert.ok(['action_unsupported', 'missing_action'].includes(request.error.code));
  assert.strictEqual(request.view, rearView);
  const code = quietRefusal(rear, nativeCommand(rear, 'interact', { actionId }, 'u2:stairs:' + actionId), 'STAIRS_UNAVAILABLE');
  stairProbes.push({ actionId, uiCode: request.error.code, hostCode: code });
}
assert.equal(UI.createTraversalIntent(rear.snapshot(), {
  acceptedView: rearView, commandId: 'u2:no-route', seconds: 0.25,
}).error.code, 'traversal_unavailable');
assert.equal(rear.snapshot().pose.motion, 'idle');
assert.equal(rear.snapshot().pose.traversal, null);
assert.equal(rear.save(), rearSave);

const failures = [];
for (const policy of ['decline', 'throw', 'promise']) {
  const failed = createHellmouthHost({ saved: firstEntry.saved, persist: () => {
    if (policy === 'throw') throw Error('U2 declined persistence probe');
    return policy === 'promise' ? Promise.resolve(true) : false;
  } });
  const prior = inspect(failed);
  const request = build(failed.snapshot(), firstEntry.command, prior);
  assert.equal(request.ok, true);
  const code = quietRefusal(failed, request.intent);
  assert.deepEqual(inspect(failed, prior), prior);
  failures.push({ policy, code });
}
const eligible = createHellmouthHost({ saved: primerBefore });
const preview = UI.createInteractionIntent(eligible.snapshot(), {
  commandId: 'u2:preview-before-move', actionId: 'Hellmouth:learn-inscription',
});
assert.equal(preview.ok, true);
const move = UI.createWalkIntent(eligible.snapshot(), {
  commandId: 'u2:move-after-preview', direction: { x: 0, y: 1 }, seconds: 0.01,
});
assert.equal(move.ok, true);
assert.equal(eligible.dispatch(move.intent).ok, true);
const stalePreviewCode = quietRefusal(eligible, preview.intent);

const outOfReach = createHellmouthHost({ seed: recipe.seed, runId: 'u2:reach-probe', life: recipe.initialLife });
const actualBlocked = outOfReach.snapshot();
assert.equal(UI.createInteractionIntent(actualBlocked, {
  commandId: 'u2:honest-blocked', actionId: 'Hellmouth:learn-inscription',
}).error.code, 'action_blocked');
// Adversarial client preview only: the server must not trust UI availability.
const forged = structuredClone(actualBlocked);
Object.assign(forged.actions.find(action => action.actionId === 'Hellmouth:learn-inscription'), { status: 'available', reason: null });
const forgedRequest = UI.createInteractionIntent(forged, {
  expectedContext: actualBlocked.context, commandId: 'u2:forged-preview', actionId: 'Hellmouth:learn-inscription',
});
assert.equal(forgedRequest.ok, true);
const rangeCode = quietRefusal(outOfReach, forgedRequest.intent);

const foreign = [];
for (const key of ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId']) {
  const changed = structuredClone(restored.snapshot());
  changed.context[key] += ':foreign';
  const result = UI.projectLocation(changed, { acceptedView: view });
  assert.equal(result.error.code, 'context_mismatch');
  assert.strictEqual(result.view, view);
  if (key !== 'bodyProfileId') {
    const old = { ...recipe.commands[0].command, [key]: changed.context[key] };
    foreign.push({ key, code: quietRefusal(restored, old, 'COMMAND_CONTEXT') });
  }
}
assert.equal(restored.save(), save);
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
const coreRoot = realpathSync('node_modules/@nautilus-engine/core');
const provenance = json(resolve(coreRoot, 'package-provenance.json'));
assert.equal(provenance.source.commit, '5d19e6198b25e14ef98caf8dbad04ba739f96506');
assert.equal(provenance.source.tree, '4504277cc6576a7c425c1c6668aa82041403c4bc');
assert.equal(provenance.source.dirty, false);
for (const record of provenance.files) {
  const file = realpathSync(resolve(coreRoot, record.path));
  assert.ok(file.startsWith(coreRoot + sep));
  assert.equal(hash(readFileSync(file)), record.sha256);
}
assert.equal(provenance.files.length, 463);
assert.equal(existsSync('node_modules/sewer-demons-revival/tests/hellmouth/runtime-fixture.mjs'), false);
assert.ok(imports.every(record => !record.file.includes('three.module') && !record.file.includes('three.core')));
const report = {
  fixtureVersion: 1, provenance: meta,
  scope: 'Accepted A2/C4 flat map; real stairs unavailable; final traversal bridge pending',
  sourceSnapshots: snapshots,
  replay: { uiIntents: uiCommands, directHostNoopProbes: hostNoopProbes, totalCommands: cases.length,
    checkpointIds: [...seen], completeGoldenSaveBytesEqual: true, saveSHA256: hash(save),
    saveFileSHA256: hash(expectedSaveFile), saveBytes: Buffer.byteLength(save), cases },
  checks: { quietInspection: true, quietRetry: true, exactRestoration: true,
    invalidLoadCode: invalidLoad.code, staleCommandCode: staleCode,
    staleInteractionPreviewCode: stalePreviewCode, forgedReachPreviewCode: rangeCode,
    declinedCommits: failures, foreignContext: foreign, stairProbes,
    realTraversalAvailable: false, installedCoreFileHashesVerified: provenance.files.length,
    privateEngineImportRefused: true, testFixturesExcluded: true, allImportsInsideConsumer: true,
    dom: false, renderer: false, imports },
};
writeFileSync('u2-c4-flat-evidence.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ uiIntents: uiCommands, hostNoopProbes, fullSaveSHA256: report.replay.saveSHA256,
  saveBytes: report.replay.saveBytes, checks: { ...report.checks, imports: imports.length } }));
