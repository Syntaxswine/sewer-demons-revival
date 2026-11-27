// Installed-public-package regression suite for the architect's three C3 findings.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {generateCampaign} from 'sewer-demons-revival/campaign';
import {createInstalledHeadlessHost,INSTALLED_PROFILE} from 'sewer-demons-revival/campaign/nautilus';
import {createInteractionState} from '@nautilus-engine/core/interactions';
const results=[];
function check(name,run){try{run();results.push({name,passed:true});}catch(error){results.push({name,passed:false,code:error.code||null,message:error.message.slice(0,600)});}}
const make=(id,seed=id,persist)=>createInstalledHeadlessHost({world:generateCampaign({seed}),runId:id,persist});
function wrap(host,kind,payload,commandId){const snapshot=host.snapshot();return {kind,payload,commandId,revision:host.inspect().revision,...(INSTALLED_PROFILE.endsWith('-v2')?{runId:snapshot.runId,worldId:snapshot.worldId}:{})};}
const walk=(host,id='walk')=>wrap(host,'walk',{direction:{x:0,y:1},seconds:.1},id);
const close=(host,id='close')=>wrap(host,'interact',{targetId:'fixture-gate',kind:'close-door'},id);

for(const [name,runA,seedA,runB,seedB] of [
  ['run and world','run-a','seed-a','run-b','seed-b'],
  ['run independently','run-a','same-world','run-b','same-world'],
  ['world independently','same-run','seed-a','same-run','seed-b']
])check(`old physical input rejects after loading a different ${name}`,()=>{
  let writes=0;const a=make(runA,seedA,()=>{writes++;return true;}),b=make(runB,seedB);
  const late=walk(a),lateDoor=close(a);
  assert.equal(a.load(b.save()).ok,true);const accepted=a.save(),beforeWrites=writes;
  assert.equal(a.dispatch(late).ok,false);assert.equal(a.dispatch(lateDoor).ok,false);
  assert.ok(a.save()===accepted,'Old-context input changed the accepted run');assert.equal(writes,beforeWrites);
});
check('physical event identity differs across runs and across generated worlds',()=>{
  const a=make('event-a','same-world'),b=make('event-b','same-world'),c=make('event-a','different-world');
  const events=[a,b,c].map(host=>host.dispatch(close(host,'same-command-id')));
  assert.ok(events.every(result=>result.ok&&result.events.length>0));
  assert.equal(new Set(events.map(result=>result.events[0].eventId)).size,3);
});
check('legitimate within-context retries remain quiet after reload',()=>{
  const host=make('retry-run'),command=close(host),first=host.dispatch(command);assert.equal(first.ok,true);
  const restored=createInstalledHeadlessHost({saved:host.save()}),before=restored.save(),retry=restored.dispatch(command);
  assert.equal(retry.ok,true);assert.equal(retry.retry,true);assert.deepEqual(retry.events,[]);assert.ok(restored.save()===before);
});
function rejectedScene(name,change){check(name,()=>{
  let writes=0;const host=make('geometry-run','geometry-seed',()=>{writes++;return true;});
  assert.equal(host.dispatch(close(host)).ok,true);const accepted=host.save(),data=JSON.parse(accepted),beforeWrites=writes;change(data);
  const text=JSON.stringify(data);assert.equal(host.load(text).ok,false);assert.equal(writes,beforeWrites);assert.ok(host.save()===accepted);
  assert.throws(()=>createInstalledHeadlessHost({saved:text}));
  const blocked=host.dispatch(wrap(host,'walk',{direction:{x:1,y:0},seconds:1},'still-closed'));
  assert.equal(blocked.ok,false);assert.ok(host.save()===accepted);
});}
rejectedScene('missing required fixture door refuses before persistence',data=>{data.scene.interactions=createInteractionState({worldId:data.scene.world.id,doors:[]});});
rejectedScene('changed required fixture door geometry refuses before persistence',data=>{data.scene.interactions.doors[0].closedBounds.max.x=3.05;});
rejectedScene('renamed required fixture door refuses before persistence',data=>{data.scene.interactions.doors[0].id='another-gate';});
rejectedScene('additional valid engine interaction refuses for this fixed scene profile',data=>{
  const extra=structuredClone(data.scene.interactions.doors[0]);extra.id='extra-gate';data.scene.interactions.doors.push(extra);
});
rejectedScene('changed required actor identity refuses before persistence',data=>{data.scene.actor.id='another-player';});
rejectedScene('changed required actor body refuses before persistence',data=>{data.scene.actor.radiusM=.1;});
check('supported door state and actor pose still round-trip',()=>{
  const host=make('dynamic-run');assert.equal(host.dispatch(close(host)).ok,true);
  let save=host.save();let loaded=createInstalledHeadlessHost({saved:save});assert.ok(loaded.save()===save);
  assert.equal(loaded.dispatch(wrap(loaded,'interact',{targetId:'fixture-gate',kind:'open-door'},'open')).ok,true);
  assert.equal(loaded.dispatch(walk(loaded)).ok,true);save=loaded.save();
  assert.ok(createInstalledHeadlessHost({saved:save}).save()===save);
});
check('receipt context must match its retained story run and world',()=>{
  const host=make('receipt-run');assert.equal(host.dispatch(close(host)).ok,true);const accepted=host.save(),data=JSON.parse(accepted);
  data.receipts[0].command.runId='other-run';data.receipts[0].command.worldId=generateCampaign({seed:'other-world'}).worldId;
  assert.equal(host.load(JSON.stringify(data)).ok,false);assert.ok(host.save()===accepted);
});
check('prototype v1 saves and context-free command shapes refuse explicitly',()=>{
  const host=make('legacy-run'),data=JSON.parse(host.save());data.version=1;data.profile='revival-installed-semantic-fixture-v1';
  assert.throws(()=>createInstalledHeadlessHost({saved:JSON.stringify(data)}),{code:'INSTALLED_SAVE_VERSION'});
  const before=host.save();assert.equal(host.load(JSON.stringify(data)).code,'INSTALLED_SAVE_VERSION');
  const old=walk(host);delete old.runId;delete old.worldId;assert.equal(host.dispatch(old).ok,false);assert.ok(host.save()===before);
});
check('constructor and load share the exact UTF-8 save budget boundary',()=>{
  let writes=0;const host=make('budget-run','budget-seed',()=>{writes++;return true;}),small=host.save();
  const exact=small+' '.repeat(8_000_000-Buffer.byteLength(small)),large=exact+' ';
  assert.equal(Buffer.byteLength(exact),8_000_000);assert.equal(Buffer.byteLength(large),8_000_001);
  const constructed=createInstalledHeadlessHost({saved:exact});assert.ok(constructed.save()===small);
  assert.equal(host.load(exact).ok,true);const accepted=host.save(),beforeWrites=writes;
  assert.throws(()=>createInstalledHeadlessHost({saved:large}),{code:'SAVE_BUDGET'});
  assert.equal(host.load(large).code,'SAVE_BUDGET');assert.ok(host.save()===accepted);assert.equal(writes,beforeWrites);
});
check('the review-sized receipt payload rejects equally at both restore entry points',()=>{
  const host=make('large-receipt');assert.equal(host.dispatch(close(host)).ok,true);const accepted=host.save(),data=JSON.parse(accepted);
  data.receipts[0].command.payload.note='x'.repeat(8_000_001);const large=JSON.stringify(data);
  assert.ok(Buffer.byteLength(large)>8_000_000);
  assert.throws(()=>createInstalledHeadlessHost({saved:large}),{code:'SAVE_BUDGET'});
  assert.equal(host.load(large).code,'SAVE_BUDGET');assert.ok(host.save()===accepted);
});
const report={schemaVersion:1,profile:INSTALLED_PROFILE,passed:results.filter(result=>result.passed).length,total:results.length,results};
writeFileSync('regression-report.json',JSON.stringify(report,null,2)+'\n');
console.log(`Installed C3 regressions: ${report.passed}/${report.total} passed.`);
for(const result of results.filter(result=>!result.passed))console.log(`${result.name}: ${result.message}`);
if(report.passed!==report.total)process.exitCode=1;
