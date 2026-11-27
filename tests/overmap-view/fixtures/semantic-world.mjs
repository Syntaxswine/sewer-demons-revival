/** UI-owned semantic test data. Not source-backed or approved production maps. */
export function semanticFixture() {
  const levels = Array.from({ length: 9 }, (_, index) => ({
    levelId: `L${index + 1}`,
    title: `TEST ONLY level ${index + 1}`,
    band: index < 3 ? 'sewer' : index < 6 ? 'between' : 'hell',
    places: [{
      placeId: `test-place-${index + 1}`,
      contentId: `TEST-CONTENT-${index + 1}`,
      passageIds: [`TEST-PASSAGE-${index + 1}`],
      tags: ['semantic-fixture'],
      layout: { x: index * 7, y: -index * 3 },
    }],
  }));
  levels[4].places.push({
    placeId: 'test-side-room', contentId: 'TEST-SIDE-ROOM',
    passageIds: ['TEST-SIDE-PASSAGE'], tags: [], layout: { x: 31, y: -10 },
  });
  const world = {
    schemaVersion: 1,
    worldId: 'ui-semantic-world',
    seed: 'ui-fixture-only',
    generatorVersion: 'ui-semantic-fixture-v1',
    contentDigest: 'not-production-content',
    generationProfile: 'ui-semantic-test-only',
    levels,
    routes: [
      { routeId: 'test-outward', fromPlaceId: 'test-place-5', toPlaceId: 'test-place-4', kind: 'physical', gateId: null },
      { routeId: 'test-return', fromPlaceId: 'test-place-4', toPlaceId: 'test-place-5', kind: 'physical', gateId: null },
      { routeId: 'test-side', fromPlaceId: 'test-place-5', toPlaceId: 'test-side-room', kind: 'physical', gateId: 'test-authored-gate' },
      { routeId: 'test-transfer', fromPlaceId: 'test-place-5', toPlaceId: 'test-place-9', kind: 'story', gateId: null },
      { routeId: 'test-frontier', fromPlaceId: 'test-place-4', toPlaceId: 'test-place-3', kind: 'physical', gateId: null },
      { routeId: 'test-hidden', fromPlaceId: 'test-place-8', toPlaceId: 'test-place-7', kind: 'physical', gateId: null },
    ],
  };
  const snapshot = {
    runId: 'test-run', worldId: world.worldId, stateRevision: 4,
    currentPlaceId: 'test-place-5',
    discoveredPlaceIds: ['test-place-5', 'test-place-4', 'test-side-room', 'test-place-9'],
    visitedPlaceIds: ['test-place-5', 'test-place-4'],
    discoveredRouteIds: ['test-outward', 'test-return', 'test-side', 'test-transfer', 'test-frontier'],
    routeStates: [
      { routeId: 'test-outward', status: 'open' },
      { routeId: 'test-return', status: 'open' },
      { routeId: 'test-side', status: 'blocked', reason: 'The mud has jammed this door.' },
      { routeId: 'test-transfer', status: 'unknown', reason: 'You cannot tell where this leads.' },
      { routeId: 'test-frontier', status: 'open', reason: 'TEST HIDDEN FRONTIER REASON' },
      { routeId: 'test-hidden', status: 'blocked', reason: 'TEST HIDDEN ROUTE REASON' },
    ],
  };
  const placeLabels = {
    'test-place-5': 'Test threshold',
    'test-place-4': 'Test gallery',
    'test-side-room': 'Test side room',
    'test-place-9': 'Test distant landing',
    'test-place-3': 'TEST SECRET LABEL',
  };
  return { world, snapshot, placeLabels };
}
