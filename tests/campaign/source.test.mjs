import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {catalogue, createSourceWorld, validateWorld} from '../../packages/campaign/index.mjs';
import {copy, digest} from '../../packages/campaign/data.mjs';
test('preserved Git blobs and source inventory reproduce exactly', () => {execFileSync(process.execPath, ['tools/migration/inventory.mjs','--check']);});
test('all nine source layers classify places, variants, effects and unresolved dynamic exits', () => {
  assert.equal(catalogue.levels.length, 9); assert.equal(catalogue.passages.length, 245);
  for (const level of catalogue.levels) assert.ok(catalogue.places.some(place => place.levelId === level.levelId));
  assert.ok(catalogue.passages.some(p => p.passageId === 'GritChamberCleared' && p.classification === 'state-variant'));
  assert.ok(!catalogue.places.some(place => place.contentId === 'Combat'));
  assert.ok(!catalogue.places.some(place => place.contentId === 'TheCleanPoolWon'));
  assert.ok(catalogue.places.find(place => place.contentId === 'TheCleanPool').passageIds.includes('TheCleanPoolWon'));
  assert.ok(catalogue.effects.some(effect => effect.passageId === 'TheCleanPoolWon' && effect.source.includes('$cleanPool')));
  assert.ok(catalogue.places.some(place => place.contentId === 'TheIndenture'));
  assert.ok(catalogue.exits.some(exit => exit.passageId === 'TheIndenture' && exit.classification === 'cross-level-story-transfer'));
  assert.ok(catalogue.exits.some(exit => exit.passageId === 'Hellmouth' && exit.targetPassageId === 'Confluence' && exit.classification === 'cross-level-shortcut'));
  assert.ok(catalogue.unresolved.some(exit => exit.expression === '$gapDest'));
});
test('concrete world producer matches the UI contract and stable source identities', () => {
  const world = createSourceWorld({seed: 'first'}); assert.deepEqual(validateWorld(world), world);
  assert.equal(digest(world), digest(createSourceWorld({seed: 'first'})));
  assert.equal(world.levels.reduce((n, level) => n + level.places.length, 0), catalogue.places.length);
  assert.ok(!world.routes.some(route => route.fromPlaceId === 'place:TheCleanPoolWon' || route.toPlaceId === 'place:TheCleanPoolWon'));
  assert.equal(world.levels.find(level => level.levelId === 'L5').places.length, 4);
  assert.ok(world.routes.every(route => route.kind === 'story' || route.kind === 'physical'));
  assert.ok(Object.isFrozen(world));
});
for (const mutate of [w => {w.levels[1].levelId = 'L1';}, w => {w.routes[0].toPlaceId = 'missing';}, w => {w.routes[0].gateId = 0;}, w => {w.levels[0].places[0].layout.x = Infinity;}, w => {w.extra = true;}]) test('invalid world fails before UI/host adoption', () => {
  const world = copy(createSourceWorld()); mutate(world); assert.throws(() => validateWorld(world));
});
