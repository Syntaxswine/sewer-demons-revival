import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { projectOvermap, createTravelIntent } from '../../packages/overmap-view/index.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/c1-producer.json', import.meta.url), 'utf8'));

test('the fixed C1 producer artifact retains all nine source-backed levels and its provenance', () => {
  assert.equal(fixture.fixtureVersion, 1);
  assert.equal(fixture.provenance.producerCommit, '0c483f395ad3a5fc87c20c8caafda393b22ea358');
  assert.equal(fixture.provenance.producer, 'createSourceWorld');
  assert.equal(fixture.world.levels.length, 9);
  assert.equal(fixture.world.levels.reduce((sum, level) => sum + level.places.length, 0), 187);
  assert.equal(fixture.world.routes.length, 508);
  assert.equal(fixture.world.generationProfile, 'source-topology-reference-v1');
  assert.equal(createHash('sha256').update(JSON.stringify(fixture.world)).digest('hex'),
    fixture.provenance.worldJSONSha256);
  assert.equal(Object.keys(fixture.provenance.sourceHashes).length, 6);
  for (const hash of Object.values(fixture.provenance.sourceHashes)) assert.match(hash, /^[a-f0-9]{64}$/);
});

test('the real initial host snapshot projects two known places and hides the other eight level titles', () => {
  const { world, initialSnapshot, placeLabels } = fixture;
  const before = structuredClone(fixture);
  const result = projectOvermap(world, initialSnapshot, { placeLabels });
  assert.equal(result.ok, true);
  assert.equal(result.view.currentLevelId, 'L5');
  const shown = result.view.levels.flatMap(level => level.places);
  assert.deepEqual(shown.map(place => place.placeId), ['place:Hellmouth', 'place:TheArrivals']);
  assert.equal(shown[0].current, true);
  assert.equal(shown[0].visited, true);
  assert.equal(shown[1].visited, false);
  assert.equal(shown[1].label, 'Arrivals');
  assert.equal(result.view.routes.length, 1);
  assert.equal(result.view.routes[0].routeId, 'route:Hellmouth:exit:2');
  assert.equal(result.view.routes[0].canRequestTravel, true);
  for (const hidden of world.levels.filter(level => level.levelId !== 'L5')) {
    assert.equal(JSON.stringify(result.view).includes(hidden.title), false);
    assert.equal(result.view.levels.find(level => level.levelId === hidden.levelId).known, false);
  }
  assert.deepEqual(fixture, before);
});

test('UI intent fields exactly match the intent accepted by the actual C1 story host', () => {
  const { world, initialSnapshot, placeLabels } = fixture;
  const acceptedView = projectOvermap(world, initialSnapshot, { placeLabels }).view;
  const result = createTravelIntent(world, initialSnapshot, {
    acceptedView, placeLabels, commandId: 'ui-visit-arrivals', routeId: 'route:Hellmouth:exit:2',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.intent, fixture.travelIntent);
  assert.deepEqual(fixture.hostEvidence, {
    committedRevision: 1, retryQuiet: true, staleCode: 'STALE_COMMAND',
    rejectedLoadCode: 'INVALID_JSON', inspectionAndIntentCreationQuiet: true, exactSaveRestoration: true,
  });
});

test('the real committed snapshot advances location once and rejects the older initial snapshot', () => {
  const { world, initialSnapshot, afterTravelSnapshot, placeLabels } = fixture;
  const initial = projectOvermap(world, initialSnapshot, { placeLabels });
  const after = projectOvermap(world, afterTravelSnapshot, { placeLabels, acceptedView: initial.view });
  assert.equal(after.ok, true);
  assert.equal(after.view.currentPlaceId, 'place:TheArrivals');
  assert.equal(after.view.stateRevision, 1);
  assert.ok(after.view.levels.flatMap(level => level.places).every(place => place.visited));
  const stale = projectOvermap(world, initialSnapshot, { acceptedView: after.view });
  assert.equal(stale.error.code, 'stale_snapshot');
  assert.strictEqual(stale.view, after.view);
  assert.equal(initial.view.currentPlaceId, 'place:Hellmouth');
});

test('real host blocked feedback and quiet restored inspection survive presentation unchanged', () => {
  const { world, afterTravelSnapshot, placeLabels } = fixture;
  const result = projectOvermap(world, afterTravelSnapshot, { placeLabels });
  const blocked = result.view.routes.find(route => route.status === 'blocked');
  assert.ok(blocked);
  assert.equal(blocked.reason, 'Choose the first departure.');
  const refused = createTravelIntent(world, afterTravelSnapshot, {
    acceptedView: result.view, routeId: blocked.routeId, commandId: 'ui-blocked-selection',
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.error.code, 'route_blocked');
  assert.strictEqual(refused.view, result.view);
  assert.deepEqual(projectOvermap(world, structuredClone(afterTravelSnapshot), {
    placeLabels, acceptedView: result.view,
  }), result);
});
