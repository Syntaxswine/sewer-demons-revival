// Optional real public-package headless capacity run, with no helper/server.
// The long run executes every command. Later oversized-journal inputs are
// explicitly decoder/budget fixtures, not claimed historical movement replays.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHellmouthSlidingHost as create,createHellmouthHost as legacy} from 'sewer-demons-revival/hellmouth/nautilus';
import {toQueryPoint} from 'sewer-demons-revival/hellmouth';
import {initialLife} from 'sewer-demons-revival/story';
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const out=resolve(option('--out')||'tmp/c5-capacity'),limit=12288;mkdirSync(out,{recursive:true});
const options={seed:'c5-capacity',runId:'12345678-1234-4321-8123-123456789012',life:initialLife({hp:2})};
let serial=0;const makeCommand=(host,payload={direction:{x:0,y:1},seconds:.1},id=`p:12345678:${(serial++).toString(36)}`)=>{
  assert.ok(id.length<=192);const {context,stateRevision}=host.snapshot(),{runId,worldId,mapId,bindingDigest}=context;
  return {commandId:id,runId,worldId,mapId,bindingDigest,stateRevision,kind:'walk',payload};
};
const host=create(options);
function go(x,y) {for(let n=0;n<100;n++){const p=host.snapshot().pose.position,target=toQueryPoint({x,y,h:-.1}),dx=target.x-p.x,dy=target.y-p.y,length=Math.hypot(dx,dy);if(length<1e-7)return;assert.equal(host.dispatch(makeCommand(host,{direction:{x:dx/length*.9999999999,y:dy/length*.9999999999},seconds:Math.min(.25,length/2.4)})).ok,true);}assert.fail('Capacity approach bound');}
go(0,4.8);go(5.1,4.8);
const setup=JSON.parse(host.save());setup.scene.actor.position=toQueryPoint({x:5,y:8,h:-.1});assert.equal(host.load(JSON.stringify(setup)).ok,true);
const initialClock=host.inspect().story.state.life.deepTurns,start=performance.now();let oldest;
while(host.snapshot().stateRevision<limit) {
  const request=makeCommand(host);assert.ok(request.commandId.length<=24);oldest??=request;
  const result=host.dispatch(request);assert.equal(result.ok,true,JSON.stringify(result));
  if(result.stateRevision%2048===0)console.log(JSON.stringify({capacityProgress:result.stateRevision,elapsedSeconds:Math.round((performance.now()-start)/1000),saveBytes:Buffer.byteLength(host.save())}));
}
const liveSave=host.save(),liveBytes=Buffer.byteLength(liveSave);assert.ok(liveBytes<8_000_000);assert.equal(host.inspect().story.state.life.deepTurns,initialClock);
assert.equal(host.dispatch(makeCommand(host)).code,'RECEIPT_BUDGET');assert.equal(host.save(),liveSave);
for(const h of [host,create({saved:liveSave})]) {assert.equal(h.dispatch(oldest).retry,true);assert.equal(h.save(),liveSave);assert.deepEqual(h.dispatch(oldest).events,[]);}

const old=legacy(options),oldBase=JSON.parse(old.save()),oldContext=old.snapshot().context;
oldBase.receipts=Array.from({length:4096},(_,n)=>{const command={commandId:`old:${n}`,runId:oldContext.runId,worldId:oldContext.worldId,mapId:oldContext.mapId,bindingDigest:oldContext.bindingDigest,stateRevision:n,kind:'walk',payload:{direction:{x:0,y:1},seconds:.1}};return {commandId:command.commandId,command,revision:n+1};});oldBase.stateRevision=4096;
assert.equal(old.load(JSON.stringify(oldBase)).ok,true);const oldAccepted=old.save();assert.equal(old.dispatch(makeCommand(old)).code,'RECEIPT_BUDGET');assert.equal(old.save(),oldAccepted);

const budgetHost=create(options),base=JSON.parse(budgetHost.save()),context=budgetHost.snapshot().context;
const longId=n=>'L'.repeat(178)+n.toString(36).padStart(14,'0');
const journal=Array.from({length:limit},(_,n)=>{const command={commandId:longId(n),runId:context.runId,worldId:context.worldId,mapId:context.mapId,bindingDigest:context.bindingDigest,stateRevision:n,kind:'walk',payload:{direction:{x:0,y:1},seconds:.1}};return {commandId:command.commandId,command,revision:n+1};});
const fixture=n=>JSON.stringify({...base,stateRevision:n,receipts:journal.slice(0,n)});
let low=0,high=limit;
while(low<high){const mid=Math.ceil((low+high)/2);if(Buffer.byteLength(fixture(mid))<=8_000_000)low=mid;else high=mid-1;}
assert.ok(low<limit);assert.equal(budgetHost.load(fixture(low)).ok,true);const bounded=budgetHost.save();
assert.equal(budgetHost.dispatch(makeCommand(budgetHost,undefined,longId(low))).code,'SAVE_BUDGET');assert.equal(budgetHost.save(),bounded);
const prior=JSON.parse(liveSave);prior.bindingDigest='b8245a8e2c44ae3ce0f894849c538a0a16234ae18c7fca7cfd16fe55245b0d35';assert.equal(host.load(JSON.stringify(prior)).code,'SAVE_VERSION');assert.equal(host.save(),liveSave);
const report={schemaVersion:1,profile:'hellmouth-authored-disc-slide-route-v1',bindingDigest:context.bindingDigest,live:{acceptedReceipts:limit,saveBytes:liveBytes,requestedStepSeconds:.1,continuousInputCapacitySeconds:limit*.1,sourceClockBefore:initialClock,sourceClockAfter:initialClock,oldestRetryQuietBeforeAndAfterRestore:true,elapsedDesktopSeconds:(performance.now()-start)/1000},decoderFixtures:{legacyC4Still4096:true,longCommandIds:{length:192,acceptedReceipts:low,saveBytes:Buffer.byteLength(bounded),nextRefusal:'SAVE_BUDGET',unchanged:true},priorF865BindingRefused:true},limits:['Full command receipts retained; no pruning or hidden reset.','8MB byte guard can refuse before the receipt count for longer client IDs.','The long capacity run holds against the actual authored bench after a labeled valid-pose setup. It is not a phone FPS benchmark.']};
writeFileSync(join(out,'capacity-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
