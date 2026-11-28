/** Real fixed producer snapshot evidence; no SDK install, DOM or new world. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasActivePathProgress, runPhoneBrowserChecks } from './browser-live.mjs';

const bridge = JSON.parse(readFileSync(new URL('../location-view/fixtures/c4-final-bridge.json', import.meta.url), 'utf8'));
assert.equal(bridge.provenance.producerCommit, 'f6a8ba3e45bea501c08f5a91b9caa68c4770b93d');
assert.equal(bridge.provenance.coreArchiveSHA256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
const pairs = bridge.replay.cases.flatMap((entry, index, cases) => {
  const before = entry.snapshot.pose.traversal, after = cases[index + 1]?.snapshot.pose.traversal;
  return entry.command.kind === 'advance-traversal' && before && after
    && before.routeId === after.routeId && before.direction === after.direction
    ? [{ before, after }] : [];
});
assert.equal(pairs.length, 36);

for (const routeId of ['stair.first', 'stair.return']) for (const direction of [1, -1]) {
  test(`fixed SDK producer ${routeId} direction ${direction}: distance increases along the selected path`, () => {
    const selected = pairs.filter(pair => pair.before.routeId === routeId && pair.before.direction === direction);
    assert.equal(selected.length, 9);
    assert.equal(selected[0].before.distanceM, 0);
    assert.ok(selected.some(pair => pair.before.distanceM === 1.2));
    for (const { before, after } of selected) {
      const original = JSON.stringify([before, after]);
      assert.ok(hasActivePathProgress(Object.freeze(before), Object.freeze(after)));
      assert.equal(JSON.stringify([before, after]), original);
    }
  });
}

test('both signs refuse stalled/decreasing progress, switched routes/directions and missing traversal', () => {
  for (const direction of [1, -1]) {
    const { before, after } = pairs.find(pair => pair.before.direction === direction && pair.before.distanceM === 1.2);
    assert.equal(hasActivePathProgress(before, before), false, 'stalled progress');
    assert.equal(hasActivePathProgress(after, before), false, 'decreasing progress');
    assert.equal(hasActivePathProgress(before, { ...after, routeId: 'different-route' }), false);
    assert.equal(hasActivePathProgress(before, { ...after, direction: -direction }), false);
    assert.equal(hasActivePathProgress(before, null), false);
  }
});

test('progress predicate refuses malformed numbers/identities without an inert import starting browser work', async () => {
  const before = { routeId: 'stair.return', direction: -1, distanceM: 1.2 };
  for (const distanceM of [NaN, Infinity, -Infinity, -1, '1.8', undefined]) {
    assert.equal(hasActivePathProgress(before, { ...before, distanceM }), false);
  }
  for (const direction of [0, 2, '-1', undefined]) {
    assert.equal(hasActivePathProgress({ ...before, direction }, { ...before, direction, distanceM: 1.8 }), false);
  }
  assert.equal(hasActivePathProgress({ ...before, routeId: '' }, { routeId: '', direction: -1, distanceM: 1.8 }), false);
  assert.equal(hasActivePathProgress(null, before), false);
  assert.equal(typeof runPhoneBrowserChecks, 'function');
  await assert.rejects(runPhoneBrowserChecks(), TypeError);
});
