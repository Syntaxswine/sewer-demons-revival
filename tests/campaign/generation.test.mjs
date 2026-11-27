import test from 'node:test';
import assert from 'node:assert/strict';
import {createSourceWorld, generateCampaign, validateSourceWorld, sealWorld, analyzeCampaign, catalogue, connectorLedger} from '../../packages/campaign/index.mjs';
import {copy, digest} from '../../packages/campaign/data.mjs';
import {gateFreeComponents, connectorCandidates, layoutLevel} from '../../packages/campaign/generation.mjs';
import {compilePredicate, evaluatePredicate} from '../../packages/campaign/predicates.mjs';
const seeds = ['sewer-0','sewer-1','sewer-2','sewer-3','sewer-4','sewer-5','sewer-6','sewer-7','sewer-8','sewer-9','sewer-10','sewer-11'];
const samples = seeds.map(seed => generateCampaign({seed}));
test('all nine fresh overmaps replay exactly from explicit seed/profile/content identities', () => {
  for (let i = 0; i < seeds.length; i++) {
    assert.equal(digest(samples[i]), digest(generateCampaign({seed: seeds[i]})));
    assert.equal(samples[i].levels.length, 9);
    assert.doesNotThrow(() => validateSourceWorld(samples[i]));
    assert.equal(samples[i].levels.flatMap(level => level.places).length, catalogue.places.length);
  }
  assert.notEqual(generateCampaign().seed, generateCampaign().seed);
});
test('every level has non-rigid placement variation, including the constrained four-place Hellmouth bundle', () => {
  for (let i = 0; i < 9; i++) {
    const fingerprints = samples.map(world => {
      const places = world.levels[i].places;
      return digest(places.flatMap((a, index) => places.slice(index + 1).map(b => (a.layout.x - b.layout.x) ** 2 + (a.layout.y - b.layout.y) ** 2)));
    });
    assert.ok(new Set(fingerprints).size >= 3, `No meaningful layout variation in L${i+1}`);
  }
  for (const world of samples) {
    const rooms = new Map(world.levels[4].places.map(place => [place.contentId, place.layout]));
    assert.equal(rooms.get('TheThroat').x, rooms.get('Hellmouth').x);
    assert.ok(rooms.get('TheThroat').y > rooms.get('Hellmouth').y);
    assert.equal(rooms.get('TheIndenture').x, rooms.get('TheArrivals').x);
    assert.ok(!world.routes.some(route => route.routeId.startsWith('connector:L5:')));
  }
});
test('eligible connector topology varies without adding rooms or changing protected source links/gates', () => {
  const source = createSourceWorld(), {componentOf} = gateFreeComponents(source), levelFor = new Map(source.levels.flatMap(level => level.places.map(place => [place.placeId, level.levelId])));
  for (const world of samples) {
    assert.deepEqual(world.routes.slice(0, source.routes.length), source.routes);
    const additional = world.routes.slice(source.routes.length);
    assert.ok(additional.length > 0);
    for (const route of additional) {
      assert.equal(componentOf.get(route.fromPlaceId), componentOf.get(route.toPlaceId));
      assert.equal(levelFor.get(route.fromPlaceId), levelFor.get(route.toPlaceId));
      assert.equal(route.gateId, null);
    }
    assert.equal(connectorLedger(world).length, additional.length);
  }
  for (const level of source.levels.filter(level => level.levelId !== 'L5')) {
    const signatures = samples.map(world => digest(world.routes.filter(route => route.routeId.startsWith(`connector:${level.levelId}:`))));
    assert.ok(new Set(signatures).size > 1, `No eligible route variation on ${level.levelId}`);
  }
});
test('a connector across a protected dependency region is rejected even if the graph is connected', () => {
  const source = createSourceWorld(), world = copy(samples[0]);
  world.routes.push({routeId: 'connector:L2:TheFatberg:TheCatchbasin', fromPlaceId: 'place:TheFatberg', toPlaceId: 'place:TheCatchbasin', kind: 'physical', gateId: null});
  world.worldId = sealWorld({...world}).worldId;
  assert.throws(() => validateSourceWorld(world), {code: 'UNSAFE_CONNECTOR'});
  assert.ok(connectorCandidates(source).every(pair => !pair.a.includes('TheIndenture')));
});
test('protection includes original conditional/cross-level and story-transfer identities', () => {
  const world = copy(samples[0]);
  const gate = world.routes.find(route => route.gateId); gate.gateId = null;
  world.worldId = sealWorld(world).worldId;
  assert.throws(() => validateSourceWorld(world), {code: 'PROTECTED_SOURCE_ROUTES'});
});
test('placement/search exhaustion is bounded and diagnostics are reproducible', () => {
  assert.throws(() => generateCampaign({seed: 'bad', attemptLimit: 0}), {code: 'GENERATION_BUDGET'});
  const level = createSourceWorld().levels[0];
  assert.throws(() => layoutLevel(level, 'impossible', {bounds: 0, attemptLimit: 2}), {code: 'PLACEMENT_EXHAUSTED'});
  assert.throws(() => analyzeCampaign(samples[0], {stepLimit: 1}), {code: 'FEASIBILITY_EXHAUSTED'});
});
test('saved drawing layouts cannot silently break a protected local bundle', () => {
  const world = copy(samples[0]);
  world.levels[4].places.find(place => place.contentId === 'TheIndenture').layout.y += 1;
  world.worldId = sealWorld(world).worldId;
  assert.throws(() => validateSourceWorld(world), {code: 'PROTECTED_HELLMOUTH_LAYOUT'});
});
test('feasibility evidence separates dependency preservation and clock lower bounds from actual viability', () => {
  for (const world of samples) {
    const report = analyzeCampaign(world);
    assert.deepEqual(report.structural.unreachablePlaceIds, []);
    assert.ok(report.authoredDependencies.providerChecks.every(check => check.reachableBeforeOwnGateCrossing));
    assert.equal(report.clock.sealLimit, 440);
    assert.ok(report.clock.movementClockLowerBound > 0 && report.clock.movementClockLowerBound < 440);
    assert.ok(report.authoredDependencies.gates.some(gate => gate.initialStatus === 'blocked'));
    assert.ok(report.authoredDependencies.gates.some(gate => gate.initialStatus === 'unknown'));
    for (const key of ['resourceViability','combatViability','fullClockViability','physicalNavigation','completeAuthoredGateExecution']) assert.equal(report.guarantees[key], false);
  }
});
test('typed predicate grammar neither evaluates unknown source nor invents an unlocked gate', () => {
  const context = {flags: {sealed: false, foundRealExit: true}, items: [], marks: [], sigils: []};
  const predicate = compilePredicate('not $sealed and $foundRealExit and setup.has("rope")');
  assert.deepEqual(evaluatePredicate(predicate, context), {known: true, value: false});
  context.items.push('rope'); assert.deepEqual(evaluatePredicate(predicate, context), {known: true, value: true});
  assert.deepEqual(evaluatePredicate(compilePredicate('setup.unknownHook()'), context), {known: false});
  assert.equal(compilePredicate('globalThis.process.exit()').op, 'call');
  assert.deepEqual(evaluatePredicate(compilePredicate('globalThis.process.exit()'), context), {known: false});
  assert.equal(compilePredicate('(() => 1)()').op, 'unsupported');
});
