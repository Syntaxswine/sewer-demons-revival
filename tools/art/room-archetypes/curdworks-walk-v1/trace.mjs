// Run inside a disposable consumer with the reviewed Core archive installed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { compileParts, openPartDefinition, openPartsDocument } from '@nautilus-engine/core/parts';
import { createInteractionActor, createInteractionQueries, walkActor } from '@nautilus-engine/core/interactions';

const [root, output] = process.argv.slice(2);
assert.ok(root && output, 'Supply the room checkout and trace output.');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const entry = 'assets/room-archetypes/finished-rooms-v1/curdworks-finished-v1.manifest.json';
const manifest = read(resolve(root, entry));
assert.equal(manifest.coreCommit, '5d19e6198b25e14ef98caf8dbad04ba739f96506');
assert.equal(manifest.coreArchiveSha256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
let core = dirname(createRequire(import.meta.url).resolve('@nautilus-engine/core/parts'));
let provenance;
for (let i = 0; i < 5; i++, core = dirname(core)) {
  try { provenance = read(resolve(core, 'package-provenance.json')); break; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
assert.equal(provenance?.source.commit, manifest.coreCommit);
assert.equal(provenance.source.dirty, false);
assert.equal(provenance.files.length, 463);
for (const { path, bytes, sha256 } of provenance.files) {
  const contents = readFileSync(resolve(core, path));
  assert.equal(contents.length, bytes, path);
  assert.equal(hash(contents), sha256, path);
}
function checked(ref) {
  const bytes = readFileSync(resolve(root, ref.path));
  assert.equal(bytes.length, ref.bytes, ref.path);
  assert.equal(hash(bytes), ref.sha256, ref.path);
  return bytes;
}
const arrangement = manifest.arrangements.find(({ id }) => id === 'curdworks-finished-v1');
const definitions = manifest.components.map(({ definition }) => openPartDefinition(JSON.parse(checked(definition))));
const document = openPartsDocument(JSON.parse(checked(arrangement.document)));
const recipe = JSON.parse(checked(arrangement.recipe));
checked(arrangement.scene);
for (const resource of manifest.visualResources) checked(resource);
const { bodyProfile } = manifest;
const result = compileParts(document, { definitions, bodyProfile });
assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
const { scene } = result;
const queries = createInteractionQueries(scene.world);
queries.validateBindings(scene.interactions);
const [origin, target] = recipe.ordinaryAndLaneRoute.map(([x, y, h]) => ({ x, y, h }));
assert.equal(origin.x, target.x);
assert.equal(origin.h, target.h);
assert.ok(target.y > origin.y);
const fps = 24;
const intervals = 192;
const seconds = 1 / fps;
const lengthM = target.y - origin.y;
const speedMps = lengthM / (intervals * seconds);
const floorId = scene.world.floors[0].id;
const direction = { x: 0, y: 1 };
let actor = createInteractionActor({ id: 'robed-traveller', floorId, position: origin,
  heightM: bodyProfile.heightM, radiusM: bodyProfile.radiusM, speedMps });
const samples = [{ frame: 1, position: actor.position, revision: actor.revision }];
for (let i = 0; i < intervals; i++) {
  const step = walkActor(scene.interactions, actor, { direction, seconds }, queries);
  assert.equal(step.ok, true, JSON.stringify(step));
  assert.deepEqual(step.events, []);
  assert.equal(step.actor.revision, actor.revision + 1);
  assert.equal(step.actor.floorId, floorId);
  assert.equal(step.actor.position.x, origin.x);
  assert.equal(step.actor.position.h, origin.h);
  assert.ok(step.actor.position.y > actor.position.y);
  actor = step.actor;
  samples.push({ frame: i + 2, position: actor.position, revision: actor.revision });
}
assert.ok(Math.abs(actor.position.y - target.y) < 1e-12);
const trace = { schemaVersion: 1, sceneId: scene.id, document: arrangement.document, visual: arrangement.scene,
  coreCommit: manifest.coreCommit, coreArchiveSha256: manifest.coreArchiveSha256,
  verifiedCoreFiles: provenance.files.length, actorId: actor.id, floorId, bodyProfile,
  fps, lengthM, input: { direction, seconds, speedMps, intervals }, sourceEvents: [], samples };
writeFileSync(output, JSON.stringify(trace, null, 2) + '\n');
console.log(`${intervals} Nautilus steps over ${lengthM.toFixed(2)} m at ${speedMps.toFixed(3)} m/s.`);
