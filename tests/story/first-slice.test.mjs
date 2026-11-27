import test from 'node:test';
import assert from 'node:assert/strict';
import {createSourceWorld, routeIdFor} from '../../packages/campaign/index.mjs';
import {createStoryHost, initialLife} from '../../packages/story/index.mjs';
import {enterPlace, learnInscription, canReadInscription} from '../../packages/story/first-slice.mjs';
import {originalOracle} from './oracle.mjs';
const world = createSourceWorld({seed: 'c1-proof'});
const command = (host, id, fields) => ({commandId: id, runId: host.snapshot().runId, worldId: world.worldId, stateRevision: host.snapshot().stateRevision, fromPlaceId: host.snapshot().currentPlaceId, ...fields});
const travel = (host, id, exit) => host.dispatch(command(host, id, {kind: 'travel', routeId: routeIdFor(exit)}));
function prepare(life = initialLife(), options = {}) {return createStoryHost({world, runId: 'test-run', life, ...options});}

for (const [name, overrides] of [['fresh', {}], ['injured', {hp: 3}], ['near-seal', {hp: 1, deepTurns: 418}], ['known-spent-mana', {magicKnown: true, magicSource: 'wall', mana: 1, maxmana: 4}]]) {
  test(`selected original clock/Arrivals fragment parity (no ambient encounters): ${name}`, () => {
    const life = initialLife(overrides), oracle = originalOracle(life, 73);
    let actual = life;
    for (const place of ['Hellmouth', 'TheArrivals', 'Hellmouth', 'TheArrivals']) {
      oracle.enter(place); actual = enterPlace(actual, place).life;
      assert.deepEqual(actual, oracle.life());
    }
    assert.equal(oracle.draws(), 0);
  });
}
for (const [wis, hint] of [[7,false],[11,false],[12,false],[7,true]]) {
  test(`actual inscription eligibility and once-only grant: wis ${wis}, hint ${hint}`, () => {
    const life = initialLife({scores: {...initialLife().scores, wis}, heardOfWord: hint}), oracle = originalOracle(life);
    assert.equal(canReadInscription(life), oracle.canRead());
    if (!oracle.canRead()) {assert.throws(() => learnInscription(life), {code: 'INSCRIPTION_UNREADABLE'}); return;}
    oracle.learn(); let actual = learnInscription(life).life;
    assert.deepEqual(actual, oracle.life());
    actual.mana = 1; oracle.life();
    const againOracle = originalOracle(actual); againOracle.learn();
    assert.deepEqual(learnInscription(actual).life, againOracle.life());
    assert.equal(againOracle.draws(), 0);
  });
}
test('Hellmouth -> Arrivals -> first departure -> inscription -> save/reload is a real scripted path', () => {
  const host = prepare(initialLife({hp: 2}));
  assert.equal(host.previewInscription().available, false);
  assert.equal(travel(host, 'arrive', 'Hellmouth:exit:2').ok, true);
  assert.equal(host.inspect().state.life.deepTurns, 30); // 5 + 5 + 20 authored rest.
  assert.equal(host.inspect().state.life.hp, 12);
  assert.equal(host.inspect().state.life.heardOfWord, true);
  assert.equal(travel(host, 'leave', 'TheArrivals:exit:0').ok, true);
  assert.equal(host.inspect().state.life.sneakedOut, true);
  const action = command(host, 'learn', {kind: 'action', actionId: 'Hellmouth:learn-inscription'});
  assert.equal(host.dispatch(action).events[0].manaGranted, 4);
  const save = host.save(), loaded = createStoryHost({saved: save});
  assert.equal(loaded.save(), save);
  assert.deepEqual(loaded.dispatch(action).events, []);
  assert.equal(loaded.dispatch(action).retry, true);
  const before = loaded.save(); for (let i = 0; i < 20; i++) {loaded.inspect(); loaded.snapshot(); loaded.previewInscription();}
  assert.equal(loaded.save(), before);
  assert.equal(travel(loaded, 'return', 'Hellmouth:exit:2').ok, true);
  assert.equal(loaded.inspect().state.life.deepTurns, 40); // Healthy re-entry pays no rest.
  assert.equal(travel(loaded, 'back', 'TheArrivals:exit:2').ok, true);
});
test('the first learning gate is recomputed from current authoritative state', () => {
  const host = prepare(), before = host.save();
  assert.deepEqual(host.dispatch(command(host, 'forged', {kind: 'action', actionId: 'Hellmouth:learn-inscription'})), {ok: false, code: 'INSCRIPTION_UNREADABLE'});
  assert.equal(host.save(), before);
});
test('fresh command IDs cannot repeat the mana grant', () => {
  const host = prepare(initialLife({magicKnown: true, magicSource: 'wall', heardOfWord: true, maxmana: 4, mana: 1}));
  const result = host.dispatch(command(host, 'again', {kind: 'action', actionId: 'Hellmouth:learn-inscription'}));
  assert.equal(result.ok, true); assert.deepEqual(result.events, []); assert.equal(host.inspect().state.life.mana, 1);
});
test('duplicate, stale, ID-collision and unavailable routes cannot spend time twice', () => {
  const host = prepare(), first = command(host, 'visit', {kind: 'travel', routeId: routeIdFor('Hellmouth:exit:2')});
  assert.equal(host.dispatch(first).ok, true); const before = host.save();
  assert.equal(host.dispatch(first).retry, true);
  assert.equal(host.dispatch({...first, commandId: 'stale'}).code, 'STALE_COMMAND');
  assert.equal(host.dispatch({...first, routeId: 'changed'}).code, 'COMMAND_ID_COLLISION');
  assert.equal(travel(host, 'unsupported', 'TheArrivals:exit:1').code, 'ROUTE_UNAVAILABLE');
  assert.equal(host.save(), before);
});
for (const mode of ['decline','throw','promise']) test(`failed persistence is atomic: ${mode}`, () => {
  const host = prepare(initialLife({hp: 1}), {persist: () => {if (mode === 'throw') throw Error('Disk failed'); return mode === 'promise' ? Promise.resolve(true) : false;}});
  const before = host.save(); assert.equal(travel(host, 'attempt', 'Hellmouth:exit:2').ok, false); assert.equal(host.save(), before);
});
test('persistence callbacks cannot reenter a commit or mutate its candidate', () => {
  let host, nested;
  host = prepare(initialLife(), {persist: packet => {nested = travel(host, 'nested', 'Hellmouth:exit:2'); packet.save = '{}'; return true;}});
  assert.equal(travel(host, 'outer', 'Hellmouth:exit:2').ok, true);
  assert.equal(nested.code, 'REENTRANT_COMMIT'); assert.equal(host.snapshot().stateRevision, 1);
});
for (const mutate of [s => {s.schemaVersion = 2;}, s => {s.world.levels.pop();}, s => {s.state.life.mana = 999;}, s => {s.state.currentPlaceId = 'place:missing';}, s => {s.state.life.deepTurns = -1;}, s => {s.state.rng.extra = 1;}, s => {s.state.extra = true;}]) test('invalid load preserves accepted run and durable profile', () => {
  const host = prepare(); const before = host.save(), data = JSON.parse(before); mutate(data);
  assert.equal(host.load(JSON.stringify(data)).ok, false); assert.equal(host.save(), before);
});
test('source behavior outside the supported first slice refuses explicitly', () => {
  assert.throws(() => initialLife({workCursed: true}), {code: 'UNSUPPORTED_FIRST_SLICE_STATE'});
});
