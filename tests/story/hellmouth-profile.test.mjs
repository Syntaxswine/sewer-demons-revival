import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCampaign, routeIdFor} from '../../packages/campaign/index.mjs';
import {createStoryHost, initialLife, HELLMOUTH_STORY_PROFILE} from '../../packages/story/index.mjs';
import {enterPlace} from '../../packages/story/first-slice.mjs';
import {originalOracle} from './oracle.mjs';
const world = generateCampaign({seed:'c4-story'});
function intent(host, id, exit) {
  const {runId, worldId, stateRevision, currentPlaceId} = host.snapshot();
  return {runId,worldId,stateRevision,fromPlaceId:currentPlaceId,commandId:id,kind:'travel',routeId:routeIdFor(exit)};
}
test('Throat is an explicit opt-in selected-fragment profile; C3 default refuses it', () => {
  const defaultHost = createStoryHost({world,runId:'old-profile'}), before=defaultHost.save();
  assert.deepEqual(defaultHost.dispatch(intent(defaultHost,'rear','Hellmouth:exit:0')), {ok:false,code:'ROUTE_UNAVAILABLE'});
  assert.equal(defaultHost.save(),before);
  assert.throws(()=>enterPlace(initialLife(),'TheThroat'),{code:'UNSUPPORTED_STORY_PLACE'});
  const host = createStoryHost({world,runId:'c4',storyProfile:HELLMOUTH_STORY_PROFILE});
  assert.equal(host.dispatch(intent(host,'rear','Hellmouth:exit:0')).ok,true);
  assert.equal(host.snapshot().currentPlaceId,'place:TheThroat');
  assert.equal(host.dispatch(intent(host,'front','TheThroat:exit:2')).ok,true);
  assert.equal(host.inspect().state.life.deepTurns,15);
  assert.throws(()=>createStoryHost({saved:host.save()}),{code:'SAVE_VERSION'});
  assert.equal(createStoryHost({saved:host.save(),storyProfile:HELLMOUTH_STORY_PROFILE}).save(),host.save());
});
test('actual source clock fragments match the three-place no-ambient sequence', () => {
  let life=initialLife({hp:3}); const oracle=originalOracle(life,927);
  for(const name of ['Hellmouth','TheThroat','Hellmouth','TheArrivals','Hellmouth','TheThroat']) {
    oracle.enter(name); life=enterPlace(life,name,HELLMOUTH_STORY_PROFILE).life;
    assert.deepEqual(life,oracle.life());
  }
  assert.equal(oracle.draws(),0);
  assert.equal(life.heardOfWord,true); assert.equal(life.deepTurns,50);
});
test('Throat entry does not execute the voice, swallow or unbuilt stairs effects', () => {
  const host=createStoryHost({world,runId:'bounded',storyProfile:HELLMOUTH_STORY_PROFILE});
  assert.equal(host.dispatch(intent(host,'rear','Hellmouth:exit:0')).ok,true);
  assert.equal(host.inspect().state.life.heardOfWord,false);
  for(const exit of ['TheThroat:exit:0','TheThroat:exit:1']) {
    const before=host.save(); assert.equal(host.dispatch(intent(host,exit,exit)).ok,false); assert.equal(host.save(),before);
  }
  const before=host.save(); for(let n=0;n<5;n++) host.snapshot();
  assert.equal(host.save(),before);
});
