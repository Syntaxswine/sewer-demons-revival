// Real accepted A2, installed public game/core entries only. Test inputs and
// checkpoints live outside the shipped runtime. No DOM, donor or sibling paths.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHellmouthSlidingHost as create,createHellmouthHost} from 'sewer-demons-revival/hellmouth/nautilus';
import {hellmouthDefinition as definition,toQueryPoint,toArtPoint} from 'sewer-demons-revival/hellmouth';
import {initialLife} from 'sewer-demons-revival/story';
import {createInteractionQueries} from '@nautilus-engine/core/interactions';
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const out=resolve(option('--out')||'.'),recipe=JSON.parse(readFileSync(option('--recipe')||'source/evidence/c4-final-commands.json','utf8'));
const reference=JSON.parse(readFileSync(option('--reference-snapshots')||'source/evidence/c4-final-snapshots.json','utf8')).snapshots;
mkdirSync(out,{recursive:true});
const results=[],snapshots=[],phoneSnapshots=[],captured=new Set();let serial=0;
function command(host,kind,payload) {const {context,stateRevision}=host.snapshot(),{runId,worldId,mapId,bindingDigest}=context;return {commandId:`c5:slide:${serial++}`,runId,worldId,mapId,bindingDigest,stateRevision,kind,payload};}
function act(host,kind,payload) {return host.dispatch(command(host,kind,payload));}
function quiet(host,request,code) {const before=host.save(),result=host.dispatch(request);assert.equal(result.code,code,JSON.stringify(result));assert.deepEqual(result.events,[]);assert.equal(host.save(),before);}
let host=create({seed:'c4-final-a2',runId:'c4-final-a2',life:initialLife({hp:2})}),arrivalsSave,bottomSave;
const restores=new Set(),commands=Array.isArray(recipe)?recipe:recipe.commands;
assert.ok(Array.isArray(commands)&&commands.length>100);
function capturePhoneFrames(){const snapshot=host.snapshot();for(const frame of reference)if(!captured.has(frame.id)&&frame.snapshot.stateRevision===snapshot.stateRevision){assert.deepEqual(snapshot.pose,frame.snapshot.pose);phoneSnapshots.push({id:frame.id,snapshot});captured.add(frame.id);}}
capturePhoneFrames();
for(const step of commands) {
  const s=host.snapshot(),original=step.command;
  const request={...original,runId:s.context.runId,worldId:s.context.worldId,mapId:s.context.mapId,bindingDigest:s.context.bindingDigest,stateRevision:s.stateRevision};
  const result=host.dispatch(request);assert.equal(result.ok,step.expected.ok,JSON.stringify({command:request,result}));
  assert.deepEqual(result.events.map(e=>e.kind||e.type),step.expected.eventKinds);
  if(result.ok)assert.equal(result.stateRevision,step.expected.stateRevision);
  const after=host.snapshot(),travel=after.pose.traversal;
  if(!arrivalsSave&&after.currentPlaceId==='place:TheArrivals')arrivalsSave=host.save();
  if(after.pose.floorId==='floor.hellmouth.stair-bottom'&&!travel)bottomSave=host.save();
  if(travel&&travel.distanceM>0) {
    const id=`${travel.routeId}:${travel.direction}`;
    if(!restores.has(id)) {const saved=host.save();host=create({saved});assert.equal(host.save(),saved);restores.add(id);snapshots.push({id,snapshot:host.snapshot()});}
  }
  capturePhoneFrames();
}
assert.equal(restores.size,4);assert.ok(arrivalsSave&&bottomSave);
assert.equal(captured.size,reference.length);
const life=host.inspect().story.state.life;assert.equal(life.deepTurns,65);assert.equal(life.hp,12);assert.equal(life.mana,4);
results.push({name:'complete actual A2 source/stair recipe with all four mid-route restores',ok:true,commands:commands.length,clock:65,restores:[...restores]});

// Place a valid saved actor beside the actual authored bench to compare both
// movement policies against an identical accepted pose. This is test setup,
// not a runtime teleport API or a claim that an input walk reached that pose.
const bench=JSON.parse(arrivalsSave);bench.scene.actor.position=toQueryPoint({x:5,y:8,h:-.1});
const sliding=create({saved:JSON.stringify(bench)}),s=sliding.inspect().scene;
const sdk=createInteractionQueries(definition.world,{movementProfile:'disc-slide-v1'}).move({state:s.interactions,actor:s.actor,from:s.actor.position,to:{x:s.actor.position.x-.48,y:s.actor.position.y+.36,h:s.actor.position.h}});
assert.equal(sdk.ok,true);assert.ok(sdk.contacts.some(c=>c.id==='blocker.worn-bench-seat-0'));
assert.equal(act(sliding,'walk',{direction:{x:-.8,y:.6},seconds:.25}).ok,true);assert.deepEqual(sliding.snapshot().pose.position,sdk.position);
const savedBench=sliding.save();assert.equal(create({saved:savedBench}).save(),savedBench);
results.push({name:'actual bench glancing slide exactly matches public SDK contact/endpoint',ok:true,distanceM:sdk.distanceM,position:toArtPoint(sdk.position),contacts:sdk.contacts});
snapshots.push({id:'actual-bench-slide',snapshot:sliding.snapshot()});

const lower=create({saved:bottomSave});
assert.equal(act(lower,'walk',{direction:{x:0,y:-1},seconds:(9.05-8.80001)/2.4}).ok,true);
const nearStop=lower.save();
for(const [y,seconds] of [[-.001,.01],[-.1,.25],[-1,.25],[-1,.00001]]) {
  const h=create({saved:nearStop});quiet(h,command(h,'walk',{direction:{x:0,y},seconds}),'MAP_DESTINATION_UNSUPPORTED');
}
quiet(lower,command(lower,'walk',{direction:{x:0,y:-1},seconds:.00001/2.4}),'MAP_DESTINATION_UNSUPPORTED');
results.push({name:'actual lower safe stop refuses tiny, short-vector, large and exact-edge outward contact before missing support',ok:true,cases:5});
snapshots.push({id:'lower-safe-stop',snapshot:lower.snapshot()});

const defaultHost=createHellmouthHost({seed:'c5-profile',runId:'c5-profile'}),slideHost=create({seed:'c5-profile',runId:'c5-profile'});
for(const [h,other] of [[defaultHost,slideHost],[slideHost,defaultHost]]) {const saved=h.save();assert.equal(h.load(other.save()).code,'SAVE_VERSION');assert.equal(h.save(),saved);quiet(h,command(other,'walk',{direction:{x:1,y:0},seconds:.05}),'COMMAND_CONTEXT');}
results.push({name:'legacy and sliding profile saves/commands cannot cross binding identity',ok:true});
writeFileSync(join(out,'c5-sliding-snapshots.json'),JSON.stringify(snapshots,null,2)+'\n');
writeFileSync(join(out,'c5-sliding-final-save.json'),host.save()+'\n');
writeFileSync(join(out,'c5-phone-producer.json'),JSON.stringify({schemaVersion:1,profile:'hellmouth-authored-disc-slide-route-v1',bindingDigest:host.snapshot().context.bindingDigest,corePin:'5d19e6198b25e14ef98caf8dbad04ba739f96506',snapshots:phoneSnapshots},null,2)+'\n');
writeFileSync(join(out,'c5-sliding-report.json'),JSON.stringify({schemaVersion:1,profile:'hellmouth-authored-disc-slide-route-v1',corePin:'5d19e6198b25e14ef98caf8dbad04ba739f96506',geometry:definition.source,results},null,2)+'\n');
console.log(`Actual A2 sliding: ${results.length} scenario groups; ${commands.length} replayed commands; ${restores.size} mid-route restores.`);
