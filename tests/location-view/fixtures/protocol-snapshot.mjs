/**
 * UI protocol test inputs only. No accepted map, engine, movement or story proof.
 * The descriptions/labels are test presentation, not recovered source prose.
 */
export function locationFixture() {
  return {
    schemaVersion: 1,
    context: {
      runId: 'ui-protocol-run', worldId: 'world:protocol-only', mapId: 'map:protocol-only',
      bindingDigest: 'binding:protocol-only', bodyProfileId: 'human-standing-175-v1',
    },
    stateRevision: 8, storyRevision: 3, currentPlaceId: 'place:Hellmouth',
    pose: {
      position: { x: 0.5, y: 1.25, h: 0 }, floorId: 'test-floor',
      motion: 'idle', traversal: null,
    },
    story: {
      passageId: 'Hellmouth', title: 'Test threshold',
      description: 'UI test description. This is not accepted source prose or physical-map evidence.',
    },
    actions: [
      { actionId: 'test:primer', label: 'Inspect test inscription', status: 'available', reason: null },
      { actionId: 'test:reach', label: 'Read test marker', status: 'blocked', reason: 'Move closer to read this.' },
      { actionId: 'test:destination', label: 'Enter test destination', status: 'unsupported', reason: 'This destination is not available yet.' },
    ],
  };
}
export function traversalFixture() {
  const snapshot = locationFixture();
  snapshot.stateRevision++;
  snapshot.pose.position.h = -0.25;
  snapshot.pose.motion = 'traversing';
  snapshot.pose.traversal = { routeId: 'test:stairs', direction: 1, distanceM: 1.25, totalLengthM: 4.5 };
  snapshot.actions[0] = { ...snapshot.actions[0], status: 'blocked', reason: 'Finish the stairs first.' };
  return snapshot;
}
