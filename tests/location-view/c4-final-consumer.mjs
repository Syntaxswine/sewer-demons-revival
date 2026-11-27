/** Executed only in the empty installed consumer created by capture-c4-final.mjs. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync('.'), imports = [];
const hash = value => createHash('sha256').update(value).digest('hex');
const json = name => JSON.parse(readFileSync(name, 'utf8'));
const literal = name => readFileSync(name, 'utf8').replace(/\n$/, '');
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
const snapshots = json('inputs/snapshots.json'), recipe = json('inputs/commands.json');
const meta = json('proof-context.json');
const expectedSave = literal('inputs/save.json'), expectedStairSave = literal('inputs/stair-save.json');
const initialOptions = { seed: recipe.seed, runId: recipe.runId, life: recipe.initialLife };
const host = createHellmouthHost(initialOptions);
let view = null, uiCommands = 0, hostNoopProbes = 0, walkingGuards = 0;
let firstEntry = null, primerBefore = null, stairStart = null, stairAdvance = null;
const cases = [], seen = new Set(), midRoutes = [], stairStarts = [];

function inspect(current, previous = null) {
  const before = current.save(), snapshot = current.snapshot();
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
  assert.equal(command.kind, 'advance-traversal');
  return UI.createTraversalIntent(snapshot, { ...options, ...command.payload });
}
function quietRefusal(current, command, expectedCode) {
  const before = current.save(), result = current.dispatch(command);
  assert.equal(result.ok, false, 'Probe unexpectedly committed');
  if (expectedCode) assert.equal(result.code, expectedCode);
  assert.deepEqual(result.events, []);
  assert.equal(current.save(), before, 'Refused command changed complete save');
  return result.code;
}
function resumeToLanding(current) {
  const start = current.snapshot().stateRevision;
  let prior = inspect(current), steps = 0;
  while (current.snapshot().pose.motion === 'traversing') {
    const snapshot = current.snapshot(), next = recipe.commands[snapshot.stateRevision];
    assert.equal(next.command.kind, 'advance-traversal');
    const built = build(snapshot, next.command, prior);
    assert.equal(built.ok, true);
    assert.deepEqual(built.intent, next.command);
    assert.deepEqual(Object.keys(built.intent.payload), ['seconds']);
    const result = current.dispatch(built.intent);
    assert.equal(result.ok, true);
    assert.equal(result.stateRevision, next.expected.stateRevision);
    prior = inspect(current, prior);
    assert.ok(++steps <= 12, 'Unexpected route length');
  }
  const arrival = current.snapshot();
  const point = snapshots.snapshots.find(point => point.snapshot.stateRevision === arrival.stateRevision);
  assert.ok(point?.id.endsWith('-arrived'));
  assert.deepEqual(arrival, point.snapshot);
  return { start, steps, arrival, save: current.save() };
}
function checkpoint(current, previousCommand) {
  const snapshot = current.snapshot();
  for (const point of snapshots.snapshots.filter(point => point.snapshot.stateRevision === snapshot.stateRevision)) {
    assert.deepEqual(snapshot, point.snapshot, 'Real snapshot differs: ' + point.id);
    if (seen.has(point.id)) continue;
    seen.add(point.id);
    if (point.id.endsWith('-arrived')) {
      const pending = midRoutes.find(entry => entry.arrivalRevision === snapshot.stateRevision);
      assert.ok(pending);
      assert.equal(hash(current.save()), pending.arrivalSaveSHA256, 'Resumed route differs from uninterrupted host');
    }
    if (!point.id.endsWith('-mid-route')) continue;
    const save = current.save(), prior = inspect(current);
    if (point.id === 'first-down-mid-route') assert.equal(save, expectedStairSave, 'Literal complete mid-route save differs');
    const restored = createHellmouthHost({ saved: save });
    const loaded = createHellmouthHost(initialOptions);
    assert.equal(loaded.load(save).ok, true);
    assert.equal(restored.save(), save);
    assert.equal(loaded.save(), save);
    for (let count = 0; count < 3; count++) {
      assert.deepEqual(inspect(restored, prior), prior);
      const preview = UI.createTraversalIntent(restored.snapshot(), {
        acceptedView: prior, commandId: 'u2:quiet-mid-preview', seconds: 0.25,
      });
      assert.equal(preview.ok, true);
      assert.equal(restored.save(), save, 'Viewing/preparing an advance moved the route');
    }
    const guard = UI.createWalkIntent(restored.snapshot(), {
      acceptedView: prior, commandId: 'u2:mid-walk', direction: { x: 1, y: 0 }, seconds: 0.25,
    });
    assert.equal(guard.error.code, 'walking_unavailable');
    assert.strictEqual(guard.view, prior);
    const hostWalkCode = quietRefusal(restored,
      nativeCommand(restored, 'walk', { direction: { x: 1, y: 0 }, seconds: 0.25 }, 'u2:raw-mid-walk'));
    const retry = restored.dispatch(previousCommand);
    assert.ok(retry.ok && retry.retry);
    assert.deepEqual(retry.events, []);
    assert.equal(restored.save(), save, 'Mid-route receipt retry advanced the route');
    const constructorResume = resumeToLanding(restored), loadResume = resumeToLanding(loaded);
    assert.equal(constructorResume.save, loadResume.save);
    midRoutes.push({ id: point.id, snapshot, saveSHA256: hash(save), saveBytes: Buffer.byteLength(save),
      constructorExact: true, loadExact: true, quietPreview: true, quietRetry: true,
      uiWalkingCode: guard.error.code, directHostWalkingProbeCode: hostWalkCode,
      arrivalRevision: constructorResume.arrival.stateRevision, resumeUiIntentsPerHost: constructorResume.steps,
      arrivalSaveSHA256: hash(constructorResume.save), resumedHostsEqual: true });
    assert.equal(current.save(), save, 'Parallel resume altered original route');
  }
}

view = inspect(host);
checkpoint(host);
for (let index = 0; index < recipe.commands.length; index++) {
  const { command, expected } = recipe.commands[index];
  const before = host.save(), snapshot = host.snapshot();
  const projected = UI.projectLocation(snapshot, { acceptedView: view, expectedContext: snapshot.context });
  assert.equal(projected.ok, true);
  const request = build(snapshot, command, projected.view);
  assert.equal(host.save(), before, 'Preparing UI intent changed host save');
  if (snapshot.pose.motion === 'traversing') {
    const blocked = UI.createWalkIntent(snapshot, {
      acceptedView: projected.view, commandId: 'u2:walking-guard', direction: { x: 1, y: 0 }, seconds: 0.25,
    });
    assert.equal(blocked.error.code, 'walking_unavailable');
    assert.strictEqual(blocked.view, projected.view);
    assert.equal(host.save(), before);
    walkingGuards++;
  }
  let reply, disposition;
  if (request.ok) {
    assert.deepEqual(request.intent, command, 'UI command differs at recipe index ' + index);
    assert.equal(request.intent.stateRevision, snapshot.stateRevision);
    assert.equal(Object.hasOwn(request.intent, 'storyRevision'), false);
    if (command.kind === 'interact' && command.payload.actionId === 'Hellmouth:learn-inscription') primerBefore = before;
    if (!stairStart && command.kind === 'interact' && command.payload.actionId.startsWith('stairs:')) stairStart = { saved: before, command };
    if (!stairAdvance && command.kind === 'advance-traversal') stairAdvance = { saved: before, command };
    reply = host.dispatch(request.intent);
    if (expected.eventKinds.includes('stairs-started')) {
      const travel = host.snapshot().pose.traversal;
      stairStarts.push({ recipeIndex: index, actionId: command.payload.actionId,
        routeId: travel.routeId, direction: travel.direction, hostLabel: snapshot.actions.find(a => a.actionId === command.payload.actionId).label });
    }
    uiCommands++;
    disposition = 'ui-intent';
  } else {
    // Historical source no-op remains a host-only probe; the UI must keep refusing its blocked preview.
    assert.equal(index, 71);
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
  if (!firstEntry && reply.events.some(event => event.kind === 'room-entered' && event.passageId === 'TheArrivals')) firstEntry = { saved: before, command };
  cases.push({ snapshot, command, disposition, expected });
  view = inspect(host, projected.view);
  checkpoint(host, command);
}
assert.equal(uiCommands, 161);
assert.equal(hostNoopProbes, 1);
assert.equal(walkingGuards, 40);
assert.equal(seen.size, 16);
assert.equal(midRoutes.length, 4);
assert.deepEqual(stairStarts.map(entry => [entry.routeId, entry.direction]),
  [['stair.first', 1], ['stair.return', 1], ['stair.return', -1], ['stair.first', -1]]);
assert.equal(host.save(), expectedSave, 'Full literal golden final save differs');
assert.ok(firstEntry && primerBefore && stairStart && stairAdvance);
const save = host.save(), restored = createHellmouthHost({ saved: save });
assert.equal(restored.save(), save);
for (let count = 0; count < 5; count++) assert.deepEqual(inspect(restored, view), view);
const retry = restored.dispatch(recipe.commands.at(-1).command);
assert.ok(retry.ok && retry.retry);
assert.deepEqual(retry.events, []);
assert.equal(restored.save(), save);
const staleCode = quietRefusal(restored, { ...recipe.commands[0].command, commandId: 'u2:stale' }, 'STALE_COMMAND');
const invalidLoad = restored.load('{invalid-json');
assert.equal(invalidLoad.ok, false);
assert.equal(restored.save(), save);
const flatLoad = restored.load(literal('inputs/flat-save.json'));
assert.equal(flatLoad.code, 'SAVE_VERSION');
assert.equal(restored.save(), save);
assert.throws(() => createHellmouthHost({ saved: literal('inputs/flat-save.json') }), { code: 'SAVE_VERSION' });

const failures = [];
for (const [phase, candidate] of [['room-entry', firstEntry], ['stair-start', stairStart], ['stair-advance', stairAdvance]]) {
  for (const policy of ['decline', 'throw', 'promise']) {
    const failed = createHellmouthHost({ saved: candidate.saved, persist: () => {
      if (policy === 'throw') throw Error('U2 declined persistence probe');
      return policy === 'promise' ? Promise.resolve(true) : false;
    } });
    const prior = inspect(failed), request = build(failed.snapshot(), candidate.command, prior);
    assert.equal(request.ok, true);
    const code = quietRefusal(failed, request.intent);
    assert.deepEqual(inspect(failed, prior), prior);
    failures.push({ phase, policy, code });
  }
}
const declinedLoads = [];
for (const policy of ['decline', 'throw', 'promise']) {
  const failed = createHellmouthHost({ ...initialOptions, persist: () => {
    if (policy === 'throw') throw Error('U2 declined load probe');
    return policy === 'promise' ? Promise.resolve(true) : false;
  } });
  const before = failed.save(), prior = inspect(failed), result = failed.load(expectedStairSave);
  assert.equal(result.ok, false);
  assert.deepEqual(result.events, []);
  assert.equal(failed.save(), before);
  assert.deepEqual(inspect(failed, prior), prior);
  declinedLoads.push({ policy, code: result.code });
}
const eligible = createHellmouthHost({ saved: primerBefore });
const preview = UI.createInteractionIntent(eligible.snapshot(), { commandId: 'u2:preview-before-move', actionId: 'Hellmouth:learn-inscription' });
assert.equal(preview.ok, true);
const move = UI.createWalkIntent(eligible.snapshot(), { commandId: 'u2:move-after-preview', direction: { x: 0, y: 1 }, seconds: 0.01 });
assert.equal(move.ok, true);
assert.equal(eligible.dispatch(move.intent).ok, true);
const stalePreviewCode = quietRefusal(eligible, preview.intent, 'STALE_COMMAND');
const outOfReach = createHellmouthHost({ ...initialOptions, runId: 'u2:reach-probe' });
const blocked = outOfReach.snapshot(), forged = structuredClone(blocked);
assert.equal(UI.createInteractionIntent(blocked, { commandId: 'u2:honest-blocked', actionId: 'Hellmouth:learn-inscription' }).error.code, 'action_blocked');
Object.assign(forged.actions.find(action => action.actionId === 'Hellmouth:learn-inscription'), { status: 'available', reason: null });
const forgedRequest = UI.createInteractionIntent(forged, { expectedContext: blocked.context, commandId: 'u2:forged-preview', actionId: 'Hellmouth:learn-inscription' });
assert.equal(forgedRequest.ok, true);
const rangeCode = quietRefusal(outOfReach, forgedRequest.intent, 'ANCHOR_NOT_REACHED');
const foreign = [];
for (const key of ['runId', 'worldId', 'mapId', 'bindingDigest', 'bodyProfileId']) {
  const changed = structuredClone(restored.snapshot());
  changed.context[key] += ':foreign';
  const refusal = UI.projectLocation(changed, { acceptedView: view });
  assert.equal(refusal.error.code, 'context_mismatch');
  assert.strictEqual(refusal.view, view);
  if (key !== 'bodyProfileId') foreign.push({ key, code: quietRefusal(restored, { ...recipe.commands[0].command, [key]: changed.context[key] }, 'COMMAND_CONTEXT') });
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
  scope: 'Final A2/C4 actual authored stairs; pure UI intents, host motion and complete-save proof; no renderer',
  sourceSnapshots: snapshots,
  replay: { uiIntents: uiCommands, directHostNoopProbes: hostNoopProbes, totalCommands: cases.length,
    checkpointIds: [...seen], completeGoldenSaveBytesEqual: true, saveSHA256: hash(save),
    saveFileSHA256: hash(readFileSync('inputs/save.json')), saveBytes: Buffer.byteLength(save), cases },
  checks: { quietInspection: true, quietRetry: true, exactRestoration: true, walkingGuards,
    midRouteGoldenSaveBytesEqual: true, midRouteSaveSHA256: hash(expectedStairSave),
    midRouteSaveFileSHA256: hash(readFileSync('inputs/stair-save.json')),
    midRouteSaveBytes: Buffer.byteLength(expectedStairSave), midRoutes, stairStarts,
    invalidLoadCode: invalidLoad.code, historicalFlatLoadCode: flatLoad.code,
    staleCommandCode: staleCode, staleInteractionPreviewCode: stalePreviewCode,
    forgedReachPreviewCode: rangeCode, declinedCommits: failures, declinedLoads, foreignContext: foreign,
    realTraversalAvailable: true, installedCoreFileHashesVerified: provenance.files.length,
    privateEngineImportRefused: true, testFixturesExcluded: true, allImportsInsideConsumer: true,
    dom: false, renderer: false, imports },
};
writeFileSync('u2-c4-final-evidence.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ uiIntents: uiCommands, hostNoopProbes, midRoutes: midRoutes.length,
  fullSaveSHA256: report.replay.saveSHA256, saveBytes: report.replay.saveBytes,
  midRouteSaveSHA256: report.checks.midRouteSaveSHA256, imports: imports.length }));
