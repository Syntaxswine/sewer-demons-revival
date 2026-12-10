// Run in a disposable consumer with the selected @nautilus-engine/core installed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, sep } from 'node:path';
import {
  compileParts, discoverPartDefinitions, openPartDefinition, openPartsDocument, serializePartsDocument,
} from '@nautilus-engine/core/parts';
import { createInteractionActor, createInteractionQueries, walkActor } from '@nautilus-engine/core/interactions';

const [kitPath, output, ...manifestPaths] = process.argv.slice(2);
assert.ok(kitPath && output && manifestPaths.length, 'Supply kit root, report path, and manifest paths.');
const kit = realpathSync(kitPath);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const read = (filename) => JSON.parse(readFileSync(filename, 'utf8'));
const metadataDir = resolve(dirname(createRequire(import.meta.url).resolve('@nautilus-engine/core/parts')), '../..');
// Resolve the metadata from exactly the public package instance used above.
let core = metadataDir;
let provenance;
for (let i = 0; i < 5; i++) {
  try {
    provenance = read(resolve(core, 'package-provenance.json'));
    break;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    core = dirname(core);
  }
}
assert.ok(provenance);
assert.equal(provenance.source.commit, '5d19e6198b25e14ef98caf8dbad04ba739f96506');
assert.equal(provenance.source.dirty, false);
assert.equal(provenance.files.length, 463);
for (const file of provenance.files) {
  const bytes = readFileSync(resolve(core, file.path));
  assert.equal(bytes.length, file.bytes, file.path);
  assert.equal(hash(bytes), file.sha256, file.path);
}

function bounded(root, path) {
  assert.ok(path.split('/').every((item) => item && item !== '.' && item !== '..' && !/[:\\]/.test(item)));
  const resolved = realpathSync(resolve(root, path));
  assert.ok(resolved.startsWith(root + sep), path);
  return resolved;
}

function checked(ref) {
  const bytes = readFileSync(bounded(kit, ref.path));
  assert.equal(bytes.length, ref.bytes, ref.path);
  assert.equal(hash(bytes), ref.sha256, ref.path);
  return bytes;
}

function compile(document, definitions, bodyProfile) {
  const compiled = compileParts(document, { definitions, bodyProfile });
  assert.equal(compiled.ok, true, JSON.stringify(compiled.diagnostics));
  return compiled.scene;
}

function confirmAisle(scene, route, body) {
  const queries = createInteractionQueries(scene.world);
  queries.validateBindings(scene.interactions);
  const point = ([x, y, h]) => ({ x, y, h });
  const directions = [];
  for (const path of [route, route.toReversed()]) {
    const initial = point(path[0]);
    let actor = createInteractionActor({ id: 'room-review', floorId: scene.world.floors[0].id,
      position: initial, heightM: body.heightM, radiusM: body.radiusM, speedMps: 2.4 });
    let inputs = 0;
    for (const next of path.slice(1)) {
      const target = point(next);
      const start = actor.position;
      const axis = target.x === start.x ? 'y' : 'x';
      const other = axis === 'x' ? 'y' : 'x';
      assert.equal(target[other], start[other]);
      assert.equal(target.h, start.h);
      const direction = { x: 0, y: 0 };
      direction[axis] = Math.sign(target[axis] - start[axis]);
      const count = Math.ceil(Math.abs(target[axis] - start[axis]) / .6);
      const seconds = Math.abs(target[axis] - start[axis]) / actor.speedMps / count;
      for (let i = 0; i < count; i++) {
        const step = walkActor(scene.interactions, actor, { direction, seconds }, queries);
        assert.equal(step.ok, true, JSON.stringify(step));
        assert.deepEqual(step.events, []);
        assert.ok(step.actor.revision > actor.revision);
        actor = step.actor;
        inputs++;
      }
      // Compare the reported endpoint while retaining the actual SDK pose.
      assert.ok(Math.abs(actor.position[axis] - target[axis]) < 1e-12);
    }
    directions.push({ initial, final: actor.position, inputs });
  }
  return directions;
}

const reports = [];
for (const manifestPath of manifestPaths) {
  const manifest = read(bounded(kit, manifestPath));
  assert.equal(manifest.coreCommit, provenance.source.commit);
  assert.equal(manifest.coreArchiveSha256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
  checked(manifest.sourceData);
  const files = new Map(manifest.visualResources.map((ref) => [ref.path, checked(ref)]));
  const visuals = new Map();
  const definitions = manifest.components.map((component) => {
    const def = openPartDefinition(JSON.parse(checked(component.definition)));
    assert.equal(def.id, component.id);
    assert.equal(def.contentVersion, component.contentVersion);
    visuals.set(def.id, new Set(component.visualVariants.map(({ id, visual }) => {
      assert.ok(files.has(visual.path), visual.path);
      assert.equal(hash(files.get(visual.path)), visual.sha256);
      return id;
    })));
    return def;
  });
  discoverPartDefinitions(definitions);
  for (const entry of manifest.arrangements) {
    const recipe = JSON.parse(checked(entry.recipe));
    const document = openPartsDocument(JSON.parse(checked(entry.document)));
    assert.deepEqual(document.instances, recipe.instances);
    assert.equal(document.world.floors.length, 1);
    assert.equal(document.world.floors[0].elevationM, 0);
    assert.equal(document.connections.length, 0);
    assert.equal(recipe.id, entry.id);
    const scene = compile(document, definitions, manifest.bodyProfile);
    const saved = serializePartsDocument(document);
    assert.equal(serializePartsDocument(openPartsDocument(saved)), saved);
    assert.equal(compile(openPartsDocument(saved), definitions, manifest.bodyProfile).id, scene.id);
    const visual = JSON.parse(checked(entry.scene));
    const byId = new Map(visual.scenes[visual.scene].nodes.map((index) => [visual.nodes[index].name, visual.nodes[index]]));
    assert.equal(byId.size, document.instances.length);
    for (const instance of document.instances) {
      const selection = recipe.visualSelections[instance.id];
      assert.ok(visuals.get(instance.definition.id)?.has(selection));
      const mesh = byId.get(instance.id);
      assert.deepEqual(mesh.extras.definition, instance.definition);
      assert.equal(mesh.extras.visualVariant, selection);
      const { x, y, h, quarterTurns } = instance.transform;
      assert.ok([0, 1, 2, 3].includes(quarterTurns));
      const cosine = [1, 0, -1, 0][quarterTurns];
      const sine = [0, 1, 0, -1][quarterTurns];
      assert.deepEqual(mesh.matrix, [cosine, 0, sine, 0, 0, 1, 0, 0, -sine || 0, 0, cosine, 0,
        x, h + (instance.parameters.mountH ?? 0), y, 1]);
    }
    const edited = JSON.parse(saved);
    const tile = edited.instances.find(({ definition }) => definition.id === 'lime-kit:floor');
    assert.ok(tile);
    tile.transform.quarterTurns = (tile.transform.quarterTurns + 1) % 4;
    edited.revision++;
    const editedDocument = openPartsDocument(edited);
    const editedSaved = serializePartsDocument(editedDocument);
    const reopened = openPartsDocument(editedSaved);
    assert.equal(serializePartsDocument(reopened), editedSaved);
    const editedScene = compile(reopened, definitions, manifest.bodyProfile);
    assert.deepEqual(editedScene.definitionLocks, scene.definitionLocks);
    assert.equal(reopened.instances.find((instance) => instance.id === tile.id).transform.quarterTurns, tile.transform.quarterTurns);
    reports.push({
      room: entry.id, instances: document.instances.length, definitions: definitions.length,
      sceneId: scene.id, editedSceneId: editedScene.id,
      floors: document.world.floors, surfaces: scene.world.surfaces.length,
      definitionLocks: scene.definitionLocks, documentBytes: Buffer.byteLength(saved),
      visualResources: files.size, editedTile: tile.id,
      aisleWalks: confirmAisle(scene, recipe.ordinaryAndLaneRoute, manifest.bodyProfile), sourceEvents: [],
    });
  }
}
writeFileSync(output, JSON.stringify({ coreCommit: provenance.source.commit, installedCorePayloads: provenance.files.length,
  actualPublicCompileEditSaveReopen: true, rooms: reports }, null, 2) + '\n');
console.log(JSON.stringify(reports.map(({ room, instances, surfaces }) => ({ room, instances, surfaces }))));
