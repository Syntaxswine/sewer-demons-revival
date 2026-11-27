/** Development evidence utility; not imported by the pure UI runtime or test suite. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { projectOvermap, createTravelIntent } from '../../packages/overmap-view/index.mjs';

const { values } = parseArgs({ options: {
  'producer-root': { type: 'string' },
  'producer-commit': { type: 'string' },
  output: { type: 'string' },
} });
const pin = values['producer-commit'];
assert.match(pin ?? '', /^[a-f0-9]{40}$/, 'Supply the full fixed producer commit.');
assert.ok(values['producer-root'] && values.output, 'Supply --producer-root and --output.');
const producerRoot = resolve(values['producer-root']);
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const producerFiles = [
  'package.json', 'source/catalogue.json', 'packages/campaign/index.mjs',
  'packages/campaign/data.mjs', 'packages/story/index.mjs', 'packages/story/first-slice.mjs',
];
const sourceHashes = {};
for (const path of producerFiles) {
  const bytes = await readFile(resolve(producerRoot, path));
  const gitBytes = execFileSync('git', ['show', `${pin}:${path}`], {
    cwd: repositoryRoot, maxBuffer: 4_000_000,
  });
  assert.equal(sha256(bytes), sha256(gitBytes), `Producer snapshot differs at ${path}`);
  sourceHashes[path] = sha256(bytes);
}

const { createSourceWorld } = await import(pathToFileURL(resolve(producerRoot, 'packages/campaign/index.mjs')));
const { createStoryHost } = await import(pathToFileURL(resolve(producerRoot, 'packages/story/index.mjs')));
const seed = 'ui-c1-bridge-v1';
const runId = 'ui-c1-bridge-run';
const world = createSourceWorld({ seed });
const host = createStoryHost({ world, runId });
const initialSnapshot = host.snapshot();
const placeLabels = { 'place:Hellmouth': 'The Hellmouth', 'place:TheArrivals': 'Arrivals' };
const initialSave = host.save();
const first = projectOvermap(world, initialSnapshot, { placeLabels });
assert.equal(first.ok, true);
assert.deepEqual(projectOvermap(world, host.snapshot(), { placeLabels, acceptedView: first.view }), first);
const travel = createTravelIntent(world, host.snapshot(), {
  routeId: 'route:Hellmouth:exit:2', commandId: 'ui-visit-arrivals',
  acceptedView: first.view, placeLabels,
});
assert.equal(travel.ok, true);
assert.equal(host.save(), initialSave, 'Inspection or intent creation changed host state.');

const committed = host.dispatch(travel.intent);
assert.equal(committed.ok, true, 'The actual C1 host rejected the UI intent.');
const afterTravelSnapshot = host.snapshot();
assert.equal(afterTravelSnapshot.currentPlaceId, 'place:TheArrivals');
const next = projectOvermap(world, afterTravelSnapshot, { placeLabels, acceptedView: first.view });
assert.equal(next.ok, true);
const afterSave = host.save();
const retry = host.dispatch(travel.intent);
assert.equal(retry.ok, true);
assert.equal(retry.retry, true);
assert.deepEqual(retry.events, []);
assert.equal(host.save(), afterSave, 'Retry applied an effect again.');
const stale = host.dispatch({ ...travel.intent, commandId: 'ui-stale-selection' });
assert.equal(stale.ok, false);
assert.equal(stale.code, 'STALE_COMMAND');
assert.equal(host.save(), afterSave, 'Stale intent changed host state.');

const restored = createStoryHost({ saved: afterSave, runId: 'unused-restored-id' });
assert.deepEqual(restored.snapshot(), afterTravelSnapshot);
assert.deepEqual(projectOvermap(world, restored.snapshot(), { placeLabels }), next);
const invalidLoad = host.load('{invalid-save');
assert.equal(invalidLoad.ok, false);
assert.equal(host.save(), afterSave, 'Rejected load changed the accepted host state.');

const fixture = {
  fixtureVersion: 1,
  provenance: {
    kind: 'C1 producer/host contract evidence; source topology, not procedural production maps',
    producerCommit: pin,
    sourceHashes,
    producer: 'createSourceWorld',
    seed,
    runId,
    worldJSONSha256: sha256(JSON.stringify(world)),
    placeLabels: 'UI test presentation only; not additional source content',
  },
  world,
  initialSnapshot,
  afterTravelSnapshot,
  placeLabels,
  travelIntent: travel.intent,
  hostEvidence: {
    committedRevision: committed.stateRevision,
    retryQuiet: retry.ok && retry.retry && retry.events.length === 0,
    staleCode: stale.code,
    rejectedLoadCode: invalidLoad.code,
    inspectionAndIntentCreationQuiet: true,
    exactSaveRestoration: true,
  },
};
await mkdir(dirname(resolve(values.output)), { recursive: true });
await writeFile(resolve(values.output), `${JSON.stringify(fixture, null, 2)}\n`);
console.log(JSON.stringify({
  producerCommit: pin, levels: world.levels.length,
  places: world.levels.reduce((sum, entry) => sum + entry.places.length, 0),
  routes: world.routes.length, checks: fixture.hostEvidence,
  fixtureSha256: sha256(`${JSON.stringify(fixture, null, 2)}\n`),
}));
