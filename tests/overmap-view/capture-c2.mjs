/** Fixed-producer development proof; no production/runtime import uses this file. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { projectOvermap, createTravelIntent } from '../../packages/overmap-view/index.mjs';

const { values } = parseArgs({ options: {
  'producer-root': { type: 'string' },
  'producer-commit': { type: 'string' },
  'output-dir': { type: 'string' },
} });
const pin = values['producer-commit'];
assert.match(pin ?? '', /^[a-f0-9]{40}$/);
assert.ok(values['producer-root'] && values['output-dir']);
const producerRoot = resolve(values['producer-root']);
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const outputDir = resolve(values['output-dir']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bytesByPath = new Map();
const sourceHashes = {};
for (const path of [
  'package.json', 'source/catalogue.json', 'source/generation-policy.json',
  'packages/campaign/index.mjs', 'packages/campaign/data.mjs',
  'packages/campaign/generation.mjs', 'packages/campaign/feasibility.mjs',
  'packages/campaign/predicates.mjs', 'packages/story/index.mjs',
  'packages/story/first-slice.mjs', 'source/evidence/c2-world.json',
  'source/evidence/c2-connectors.json',
]) {
  const bytes = await readFile(resolve(producerRoot, path));
  assert.deepEqual(bytes, execFileSync('git', ['show', `${pin}:${path}`], {
    cwd: repositoryRoot, maxBuffer: 4_000_000,
  }), `Snapshot byte drift at ${path}`);
  sourceHashes[path] = hash(bytes);
  bytesByPath.set(path, bytes);
}

const { generateCampaign, connectorLedger } =
  await import(pathToFileURL(resolve(producerRoot, 'packages/campaign/index.mjs')));
const { createStoryHost } = await import(pathToFileURL(resolve(producerRoot, 'packages/story/index.mjs')));
const world = generateCampaign({ seed: 'sewer-0' });
const worldBytes = bytesByPath.get('source/evidence/c2-world.json');
const connectorBytes = bytesByPath.get('source/evidence/c2-connectors.json');
assert.deepEqual(Buffer.from(`${JSON.stringify(world, null, 2)}\n`), worldBytes);
assert.deepEqual(Buffer.from(`${JSON.stringify(connectorLedger(world), null, 2)}\n`), connectorBytes);

const host = createStoryHost({ world, runId: 'ui-c2-bridge-run' });
const placeLabels = { 'place:Hellmouth': 'The Hellmouth', 'place:TheArrivals': 'Arrivals' };
const initialSnapshot = host.snapshot();
const before = host.save();
const first = projectOvermap(world, initialSnapshot, { placeLabels });
assert.equal(first.ok, true);
assert.deepEqual(projectOvermap(world, host.snapshot(), { placeLabels, acceptedView: first.view }), first);
const request = createTravelIntent(world, initialSnapshot, {
  placeLabels, acceptedView: first.view, routeId: 'route:Hellmouth:exit:2', commandId: 'ui-c2-arrivals',
});
assert.equal(request.ok, true);
assert.equal(host.save(), before, 'UI inspection/intent changed authoritative state.');
const committed = host.dispatch(request.intent);
assert.equal(committed.ok, true);
const afterTravelSnapshot = host.snapshot();
assert.equal(afterTravelSnapshot.currentPlaceId, 'place:TheArrivals');
const after = projectOvermap(world, afterTravelSnapshot, { placeLabels, acceptedView: first.view });
assert.equal(after.ok, true);
const saved = host.save();
const retry = host.dispatch(request.intent);
assert.ok(retry.ok && retry.retry && retry.events.length === 0);
assert.equal(host.save(), saved);
const stale = host.dispatch({ ...request.intent, commandId: 'ui-c2-stale' });
assert.equal(stale.code, 'STALE_COMMAND');
assert.equal(host.save(), saved);
const restored = createStoryHost({ saved, runId: 'unused-restored-id' });
assert.deepEqual(restored.snapshot(), afterTravelSnapshot);
assert.deepEqual(restored.inspect().world, world);
assert.deepEqual(projectOvermap(world, restored.snapshot(), { placeLabels }), after);
const rejectedLoad = host.load('{invalid-save');
assert.equal(rejectedLoad.ok, false);
assert.equal(host.save(), saved);

const rejectedNewRun = host.newRun({ seed: 'sewer-1', runId: 'ui-c2-failed-run', attemptLimit: 0 });
assert.equal(rejectedNewRun.ok, false);
assert.equal(host.save(), saved, 'Failed generation changed the active run.');
const newRun = host.newRun({ seed: 'sewer-1', runId: 'ui-c2-next-run', profileMode: 'fresh' });
assert.equal(newRun.ok, true);
const nextWorld = host.inspect().world;
const nextSnapshot = host.snapshot();
const foreignContext = projectOvermap(nextWorld, nextSnapshot, { acceptedView: after.view });
assert.equal(foreignContext.error.code, 'context_mismatch');
assert.strictEqual(foreignContext.view, after.view);
assert.equal(projectOvermap(nextWorld, nextSnapshot, { acceptedView: null }).ok, true);
const newRunSave = host.save();
assert.equal(host.dispatch(request.intent).code, 'COMMAND_WORLD');
assert.equal(host.save(), newRunSave);

const fixture = {
  fixtureVersion: 1,
  provenance: {
    kind: 'Accepted C2 generated artifact; executable host proof limited to its two-place profile',
    producerCommit: pin, sourceHashes, producer: 'generateCampaign', seed: world.seed,
    worldFile: 'c2-world.json', connectorsFile: 'c2-connectors.json',
    worldFileSha256: hash(worldBytes), connectorsFileSha256: hash(connectorBytes),
    placeLabels: 'UI test presentation of discovered endpoints; no source choice labels',
  },
  initialSnapshot, afterTravelSnapshot, placeLabels, travelIntent: request.intent,
  hostEvidence: {
    committedRevision: committed.stateRevision, inspectionAndIntentQuiet: true,
    retryQuiet: retry.ok && retry.retry && retry.events.length === 0,
    staleCode: stale.code, invalidLoadCode: rejectedLoad.code,
    exactWorldAndStateRestoration: true, failedNewRunCode: rejectedNewRun.code,
    failedNewRunPreservesSave: true, explicitNewRunContextAdoption: true,
    oldRunIntentCode: 'COMMAND_WORLD',
  },
};
const bridgeBytes = Buffer.from(`${JSON.stringify(fixture, null, 2)}\n`);
await mkdir(outputDir, { recursive: true });
await writeFile(resolve(outputDir, 'c2-world.json'), worldBytes);
await writeFile(resolve(outputDir, 'c2-connectors.json'), connectorBytes);
await writeFile(resolve(outputDir, 'c2-bridge.json'), bridgeBytes);
console.log(JSON.stringify({
  pin, levels: world.levels.length, places: world.levels.flatMap(level => level.places).length,
  routes: world.routes.length, connectors: connectorLedger(world).length,
  worldSha256: hash(worldBytes), connectorsSha256: hash(connectorBytes),
  bridgeSha256: hash(bridgeBytes), hostEvidence: fixture.hostEvidence,
}));
