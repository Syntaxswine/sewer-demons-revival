import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCampaign, routeIdFor} from '../../packages/campaign/index.mjs';
import {createStoryHost} from '../../packages/story/index.mjs';
const intent = (host, commandId, exitId) => {const snapshot = host.snapshot(); return {kind: 'travel', commandId, runId: snapshot.runId, worldId: snapshot.worldId, stateRevision: snapshot.stateRevision, fromPlaceId: snapshot.currentPlaceId, routeId: routeIdFor(exitId)};};
test('a complete generated world and first-slice state survive save/load without regeneration', () => {
  const world = generateCampaign({seed: 'retained-campaign'}), host = createStoryHost({world, runId: 'campaign-1'});
  const command = intent(host, 'enter-arrivals', 'Hellmouth:exit:2');
  assert.equal(host.dispatch(command).ok, true);
  const saved = host.save(), restored = createStoryHost({saved});
  assert.equal(restored.save(), saved);
  assert.deepEqual(restored.inspect().world, world);
  assert.equal(restored.dispatch(command).retry, true);
});
test('new game generation and its life/profile transition commit as one candidate', () => {
  const host = createStoryHost({world: generateCampaign({seed: 'original'}), runId: 'old'});
  host.dispatch(intent(host, 'arrivals', 'Hellmouth:exit:2'));
  const previous = host.save();
  assert.equal(host.newRun({seed: 'new', runId: 'new', attemptLimit: 0, profileMode: 'carry'}).ok, false);
  assert.equal(host.save(), previous);
  assert.equal(host.newRun({seed: 'new', runId: 'new', profileMode: 'carry'}).ok, true);
  assert.equal(host.snapshot().stateRevision, 0);
  assert.equal(host.inspect().state.life.heardOfWord, false);
  assert.ok(host.inspect().state.profile.discoveredPassageIds.includes('TheArrivals'));
  assert.equal(host.newRun({seed: 'fresh', runId: 'fresh', profileMode: 'fresh'}).ok, true);
  assert.deepEqual(host.inspect().state.profile.discoveredPassageIds, ['Hellmouth']);
});
test('failed durable new-run acceptance retains the old world, life and profile', () => {
  const host = createStoryHost({world: generateCampaign({seed: 'retained'}), runId: 'old', persist: () => false});
  const previous = host.save();
  assert.equal(host.newRun({seed: 'new', runId: 'new'}).ok, false);
  assert.equal(host.save(), previous);
});
