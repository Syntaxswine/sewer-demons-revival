import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { projectOvermap, createTravelIntent } from '../../packages/overmap-view/index.mjs';

const bytes = name => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const json = name => JSON.parse(bytes(name));
const world = json('c2-world.json');
const connectors = json('c2-connectors.json');
const bridge = json('c2-bridge.json');
const c1 = json('c1-producer.json');
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const places = world.levels.flatMap(level => level.places);

// UI contract exercise only: this does not evaluate gates or advance story discovery.
// The real two-place host snapshots are kept separately in c2-bridge.json.
function connectorSnapshot(route, status = 'open') {
  return {
    runId: 'ui-c2-connector-contract-only', worldId: world.worldId, stateRevision: 7,
    currentPlaceId: route.fromPlaceId,
    discoveredPlaceIds: [route.fromPlaceId, route.toPlaceId], visitedPlaceIds: [route.fromPlaceId],
    discoveredRouteIds: [route.routeId], routeStates: [{ routeId: route.routeId, status }],
  };
}

test('C2 fixtures preserve the exact accepted sewer-0 artifact and connector ledger bytes', () => {
  assert.equal(bridge.provenance.producerCommit, '03e2d5f7f0b26da610ee650ef69328b4a4aa59b7');
  assert.equal(bridge.provenance.producer, 'generateCampaign');
  assert.equal(world.seed, 'sewer-0');
  assert.equal(world.schemaVersion, 1);
  assert.equal(world.generationProfile, 'constrained-nine-overmaps-v1');
  assert.equal(world.levels.length, 9);
  assert.equal(places.length, 187);
  assert.equal(world.routes.length, 536);
  assert.equal(connectors.length, 28);
  assert.equal(hash(bytes('c2-world.json')), 'f194a4cd336407339d021b5fc1c1a6087096c9c6cfaf7a724cb9b0d280dfbdcc');
  assert.equal(hash(bytes('c2-connectors.json')), 'da819727ee8532b773d808bfed3d3e83891efe59d9bdcc19892ef1861a230d2b');
  assert.equal(hash(bytes('c2-bridge.json')), '516d1913aaa8618b819f83a615dd587b5cb2ccfaaf152f2f6f8e16d3ce060566');
  assert.equal(hash(bytes('c2-world.json')), bridge.provenance.worldFileSha256);
  assert.equal(hash(bytes('c2-connectors.json')), bridge.provenance.connectorsFileSha256);
  assert.equal(Object.keys(bridge.provenance.sourceHashes).length, 12);
  assert.notEqual(world.contentDigest, c1.world.contentDigest);
  assert.notEqual(world.worldId, c1.world.worldId);
  assert.ok(connectors.every(entry => entry.contentId === 'revival:optional-overmap-corridor-v1'
    && world.routes.some(route => route.routeId === entry.routeId)));
});

test('the actual generated-world host reveals its supported slice and accepts the UI intent', () => {
  const result = projectOvermap(world, bridge.initialSnapshot, { placeLabels: bridge.placeLabels });
  assert.equal(result.ok, true);
  assert.equal(result.view.currentPlaceId, 'place:Hellmouth');
  assert.deepEqual(result.view.levels.filter(level => level.known).map(level => level.levelId), ['L5']);
  assert.deepEqual(result.view.levels.flatMap(level => level.places).map(place => place.placeId),
    ['place:Hellmouth', 'place:TheArrivals']);
  assert.equal(result.view.routes.length, 1);
  assert.equal(result.view.routes[0].label, 'To Arrivals');
  for (const connector of connectors) assert.equal(JSON.stringify(result.view).includes(connector.routeId), false);
  const request = createTravelIntent(world, bridge.initialSnapshot, {
    acceptedView: result.view, placeLabels: bridge.placeLabels,
    commandId: 'ui-c2-arrivals', routeId: 'route:Hellmouth:exit:2',
  });
  assert.equal(request.ok, true);
  assert.deepEqual(request.intent, bridge.travelIntent);
  const advanced = projectOvermap(world, bridge.afterTravelSnapshot, {
    acceptedView: result.view, placeLabels: bridge.placeLabels,
  });
  assert.equal(advanced.ok, true);
  assert.equal(advanced.view.currentPlaceId, 'place:TheArrivals');
  assert.equal(advanced.view.stateRevision, 1);
});

test('explicit test discovery can project all nine generated layouts without inferring connector availability', () => {
  const snapshot = structuredClone(bridge.initialSnapshot);
  snapshot.discoveredPlaceIds = places.map(place => place.placeId);
  snapshot.discoveredRouteIds = world.routes.map(route => route.routeId);
  const before = structuredClone({ world, snapshot });
  const result = projectOvermap(world, snapshot);
  assert.equal(result.ok, true);
  assert.ok(result.view.levels.every(level => level.known));
  assert.equal(result.view.routes.length, 536);
  for (const sourceLevel of world.levels) {
    const shown = result.view.levels.find(level => level.levelId === sourceLevel.levelId);
    assert.equal(shown.title, sourceLevel.title);
    for (const place of sourceLevel.places) {
      assert.deepEqual(shown.places.find(candidate => candidate.placeId === place.placeId).layout, place.layout);
    }
  }
  for (const connector of connectors) {
    const shown = result.view.routes.find(route => route.routeId === connector.routeId);
    assert.equal(shown.status, 'unknown');
    assert.equal(shown.canRequestTravel, false);
  }
  assert.deepEqual({ world, snapshot }, before);
});

test('all 28 generated directions use discovered endpoint labels and preserve host-supplied availability', () => {
  for (const connector of connectors) {
    const route = world.routes.find(candidate => candidate.routeId === connector.routeId);
    const placeLabels = { [route.fromPlaceId]: 'Known origin', [route.toPlaceId]: 'Known destination' };
    for (const status of ['open', 'blocked', 'unknown']) {
      const snapshot = connectorSnapshot(route, status);
      snapshot.routeStates[0].reason = status === 'open' ? undefined : 'Host-supplied safe feedback';
      const result = projectOvermap(world, snapshot, { placeLabels });
      assert.equal(result.ok, true);
      assert.equal(result.view.routes.length, 1);
      assert.equal(result.view.routes[0].label, 'To Known destination');
      assert.equal(result.view.routes[0].canRequestTravel, status === 'open');
      const request = createTravelIntent(world, snapshot, {
        acceptedView: result.view, placeLabels, routeId: route.routeId, commandId: 'contract-only-selection',
      });
      assert.equal(request.ok, status === 'open');
      if (request.ok) {
        assert.deepEqual(request.intent, {
          kind: 'travel', commandId: 'contract-only-selection', runId: snapshot.runId,
          worldId: world.worldId, stateRevision: 7, routeId: route.routeId, fromPlaceId: route.fromPlaceId,
        });
      } else {
        assert.equal(request.error.message, 'Host-supplied safe feedback');
        assert.strictEqual(request.view, result.view);
      }
    }
  }
});

test('discovering a generated exit alone cannot reveal its hidden endpoint or feedback', () => {
  for (const connector of connectors) {
    const route = world.routes.find(candidate => candidate.routeId === connector.routeId);
    const snapshot = connectorSnapshot(route);
    snapshot.discoveredPlaceIds = [route.fromPlaceId];
    snapshot.routeStates[0].reason = 'SECRET CONNECTOR FEEDBACK';
    const placeLabels = { [route.fromPlaceId]: 'Known origin', [route.toPlaceId]: 'SECRET ENDPOINT LABEL' };
    const result = projectOvermap(world, snapshot, { placeLabels });
    assert.equal(result.ok, true);
    assert.deepEqual(result.view.routes, []);
    assert.equal(result.view.levels.flatMap(level => level.places).length, 1);
    assert.equal(result.view.levels.flatMap(level => level.routeIds).length, 0);
    const visible = JSON.stringify(result.view);
    for (const hidden of [route.toPlaceId, route.routeId, 'SECRET CONNECTOR FEEDBACK', 'SECRET ENDPOINT LABEL']) {
      assert.equal(visible.includes(hidden), false, hidden);
    }
    assert.equal(createTravelIntent(world, snapshot, {
      routeId: route.routeId, commandId: 'contract-only-hidden-selection',
    }).error.code, 'route_unavailable');
  }
});

test('updated C2 identities reject C1 snapshots and preserve an accepted C1 view', () => {
  const prior = projectOvermap(c1.world, c1.initialSnapshot, { placeLabels: c1.placeLabels }).view;
  const before = structuredClone(prior);
  const wrongWorld = projectOvermap(world, c1.initialSnapshot, { acceptedView: prior });
  assert.equal(wrongWorld.error.code, 'world_mismatch');
  assert.strictEqual(wrongWorld.view, prior);
  const wrongContext = projectOvermap(world, bridge.initialSnapshot, { acceptedView: prior });
  assert.equal(wrongContext.error.code, 'context_mismatch');
  assert.strictEqual(wrongContext.view, prior);
  assert.deepEqual(prior, before);
  assert.equal(projectOvermap(world, bridge.initialSnapshot, { acceptedView: null }).ok, true);
});

test('endpoint label changes are quiet at an equal revision and never use a connector source-choice label', () => {
  const route = world.routes.find(candidate => candidate.routeId === connectors[0].routeId);
  const snapshot = connectorSnapshot(route);
  const original = projectOvermap(world, snapshot);
  const translated = projectOvermap(world, snapshot, {
    acceptedView: original.view, placeLabels: { [route.toPlaceId]: 'A known landing' },
  });
  assert.equal(translated.ok, true);
  assert.equal(translated.view.routes[0].label, 'To A known landing');
  assert.equal(original.view.routes[0].label, 'To Unvisited place');
  assert.equal(translated.view.stateRevision, original.view.stateRevision);
  assert.equal(translated.view.routes[0].label.includes(route.routeId), false);
});

test('live C2 bridge receipts record quiet saves/retries and explicit failed/new-run adoption boundaries', () => {
  assert.deepEqual(bridge.hostEvidence, {
    committedRevision: 1, inspectionAndIntentQuiet: true, retryQuiet: true,
    staleCode: 'STALE_COMMAND', invalidLoadCode: 'INVALID_JSON',
    exactWorldAndStateRestoration: true, failedNewRunCode: 'GENERATION_BUDGET',
    failedNewRunPreservesSave: true, explicitNewRunContextAdoption: true, oldRunIntentCode: 'COMMAND_WORLD',
  });
  const accepted = projectOvermap(world, bridge.afterTravelSnapshot);
  const stale = projectOvermap(world, bridge.initialSnapshot, { acceptedView: accepted.view });
  assert.equal(stale.error.code, 'stale_snapshot');
  assert.strictEqual(stale.view, accepted.view);
});
