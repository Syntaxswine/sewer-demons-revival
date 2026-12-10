// Run in a disposable directory with the verified Nautilus Core archive installed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { compileParts, openPartDefinition, openPartsDocument, serializePartsDocument } from '@nautilus-engine/core/parts';
import { advanceTraversal, applyInteraction, createInteractionActor, createInteractionQueries, openInteractionActor,
  openInteractionState, previewInteraction, serializeInteractionActor, serializeInteractionState, walkActor } from '@nautilus-engine/core/interactions';

const [root, output] = process.argv.slice(2);
const read = path => JSON.parse(readFileSync(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
let core = dirname(createRequire(import.meta.url).resolve('@nautilus-engine/core/parts'));
let provenance;
for (let i = 0; i < 6 && !provenance; i++) {
  try { provenance = read(resolve(core,'package-provenance.json')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; core = dirname(core); }
}
const manifest = read(resolve(root,'assets/room-archetypes/curdworks-larder-v1/joined.manifest.json'));
assert.equal(provenance.source.commit, manifest.coreCommit);
assert.equal(provenance.files.length, 463);
function verifyRef(base, ref) {
  assert.ok(ref.path.split('/').every(part => part && part !== '..' && part !== '.' && !/[:\\]/.test(part)));
  const bytes = readFileSync(resolve(base,ref.path));
  assert.equal(bytes.length, ref.bytes, ref.path);
  assert.equal(hash(bytes), ref.sha256, ref.path);
  return bytes;
}
for (const ref of provenance.files) verifyRef(core, ref);
for (const ref of manifest.visualResources) verifyRef(root,ref);
const checked = ref => JSON.parse(verifyRef(root,ref));
const [entry] = manifest.arrangements;
const document = openPartsDocument(checked(entry.document));
const recipe = checked(entry.recipe);
const source = checked(manifest.sourceData);
assert.equal(source.effectsEvaluated,false);
const defs = [...manifest.components.map(c => c.definition),manifest.doorDefinition].map(ref => openPartDefinition(checked(ref)));
const bodyProfile = { radiusM:.45,heightM:1.8 };
function compile(d) {
  const result = compileParts(d,{definitions:defs,bodyProfile});
  assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
  return result.scene;
}
const scene = compile(document);
const saved = serializePartsDocument(document);
assert.equal(serializePartsDocument(openPartsDocument(saved)),saved);
assert.equal(compile(openPartsDocument(saved)).id,scene.id);
const edited = JSON.parse(saved);
const tile = edited.instances.find(i => i.id === 'larder-tile-0-0');
tile.transform.quarterTurns = 1;
tile.transform.x += 1;
edited.revision++;
const editedSaved=serializePartsDocument(edited);
assert.notEqual(editedSaved,saved);
const reopened=openPartsDocument(editedSaved);
assert.deepEqual(reopened.instances.find(i=>i.id===tile.id).transform,tile.transform);
const editedScene=compile(reopened);
assert.equal(editedScene.id,scene.id);
assert.deepEqual(editedScene.definitionLocks,scene.definitionLocks);

const [door] = scene.interactions.doors, [grade] = scene.interactions.stairs;
const pallet = scene.sourceMap.filter(origin => origin.instanceId === 'larder-pallet' && origin.role === 'solid');
assert.equal(pallet.length,1);
const queries = createInteractionQueries(scene.world,{movementProfile:'disc-slide-v1'});
queries.validateBindings(scene.interactions);
let state = scene.interactions;
let actor = createInteractionActor({id:'joined-room-review',floorId:grade.from.floorId,
  position:recipe.poses.curdworksDoorPad,...bodyProfile,speedMps:2.4});
function commit(r) {
  assert.equal(r.ok,true,JSON.stringify(r));
  actor=r.actor;
  state=r.state;
  return r;
}
function toggle(targetId) {
  const p=previewInteraction(state,actor,{targetId},queries);
  assert.equal(p.ok,true,JSON.stringify(p));
  return commit(applyInteraction(state,actor,p.command,queries));
}
function straight(y) {
  const distance=y-actor.position.y;
  const pieces=Math.ceil(Math.abs(distance)/.3);
  for (let i=0;i<pieces;i++) commit(walkActor(state,actor,{direction:{x:0,y:Math.sign(distance)},
    seconds:Math.abs(distance)/pieces/actor.speedMps},queries));
  assert.ok(Math.abs(actor.position.y-y)<1e-7);
}
const approachClosed=commit(walkActor(state,actor,{direction:{x:0,y:-1},seconds:.22},queries));
assert.ok(approachClosed.movement.contacts.some(c => c.id===door.id));
assert.ok(actor.position.y>door.position.y);
toggle(door.id);
straight(grade.from.position.y);

function travel(destination) {
  const event=toggle(grade.id);
  assert.equal(event.events[0].type,'stairs-started');
  let mid;
  let count=0;
  while (actor.traversal && ++count<60) {
    commit(advanceTraversal(state,actor,{seconds:.06},queries));
    if (!mid && actor.position.h>0 && actor.position.h<.48) {
      mid=actor.position;
      const actorText=serializeInteractionActor(actor), stateText=serializeInteractionState(state);
      actor=openInteractionActor(actorText);
      state=openInteractionState(stateText);
      assert.equal(serializeInteractionActor(actor),actorText);
      assert.equal(serializeInteractionState(state),stateText);
    }
  }
  assert.ok(mid);
  assert.equal(actor.traversal,null);
  assert.deepEqual(actor.position,destination.position);
  assert.equal(actor.floorId,destination.floorId);
  return {mid,final:actor.position,inputs:count};
}
const flatRefusal=walkActor(state,actor,{direction:{x:0,y:-1},seconds:.22},queries);
assert.equal(flatRefusal.code,'NO_SUPPORT');
const down=travel(grade.to);
straight(1.45);
const aisle=actor;
const heap=commit(walkActor(state,actor,{direction:{x:1,y:0},seconds:.22},queries));
assert.ok(heap.movement.contacts.some(c => c.id===pallet[0].id));
assert.ok(actor.position.x<7.23);
commit(walkActor(state,actor,{direction:{x:-1,y:0},seconds:(actor.position.x-aisle.position.x)/actor.speedMps},queries));
straight(grade.to.position.y);
const up=travel(grade.from);
toggle(door.id);
const outside=commit(walkActor(state,actor,{direction:{x:0,y:1},seconds:.22},queries));
assert.ok(outside.movement.contacts.some(c => c.id===door.id));
assert.ok(actor.position.y<door.position.y);
toggle(door.id);
straight(recipe.poses.curdworksDoorPad.y);
writeFileSync(output,JSON.stringify({scene:scene.id,editedScene:editedScene.id,installedCorePayloads:provenance.files.length,
  instances:document.instances.length,surfaces:scene.world.surfaces.length,down,up,palletSolid:pallet[0].id,
  openDoorBothDirections:true,closedDoorContacts:true,flatGradeRefusal:flatRefusal.code},null,2)+'\n');
console.log('Installed Toolbox compile, edit, reopen and both reached grade restores passed.');
