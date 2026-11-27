// Runs unchanged in the repo or copied into an empty installed consumer.
// Runtime imports use only public package entries, including the actual A2 map.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHellmouthHost} from 'sewer-demons-revival/hellmouth/nautilus';
import {hellmouthDefinition as definition,hellmouthSelection as selection,toQueryPoint,toArtPoint} from 'sewer-demons-revival/hellmouth';
import {initialLife} from 'sewer-demons-revival/story';
import {createInteractionQueries,createInteractionActor} from '@nautilus-engine/core/interactions';
const outIndex=process.argv.indexOf('--out'),out=resolve(outIndex<0?'.':process.argv[outIndex+1]);mkdirSync(out,{recursive:true});
const results=[],snapshots=[],commands=[];let serial=0,firstEntryBefore,firstEntryCommand;
const full=definition.scope==='flat-and-authored-stairs',seed=full?'c4-final-a2':'c4-flat-a2';
const make=(options={})=>createHellmouthHost({seed,runId:seed,...options});
let firstStairSave,bottomSave;
function intent(host,kind,payload,id=`c4-flat:${serial++}`) {
  const {context,stateRevision}=host.snapshot(),{runId,worldId,mapId,bindingDigest}=context;
  return {commandId:id,runId,worldId,mapId,bindingDigest,stateRevision,kind,payload};
}
function act(host,kind,payload,{record=false,id}={}) {
  const command=intent(host,kind,payload,id),before=host.save(),result=host.dispatch(command);
  if(record) {
    if(result.events.some(event=>event.kind==='room-entered'&&event.passageId==='TheArrivals')&&!firstEntryBefore) {firstEntryBefore=before;firstEntryCommand=command;}
    commands.push({command,expected:{ok:result.ok,stateRevision:result.stateRevision,eventKinds:result.events.map(e=>e.kind||e.type)}});
  }
  return {command,result};
}
function go(host,x,y,record=false) {
  const target=toQueryPoint({x,y,h:-.1});
  for(let n=0;n<256;n++) {
    const p=host.snapshot().pose.position,dx=target.x-p.x,dy=target.y-p.y,length=Math.hypot(dx,dy);
    if(length<1e-7)return;
    const {result}=act(host,'walk',{direction:{x:dx/length*.9999999999,y:dy/length*.9999999999},seconds:Math.min(.25,length/2.4)},{record});
    assert.equal(result.ok,true,JSON.stringify({at:toArtPoint(p),target:{x,y},result}));
  }
  assert.fail('Bounded scenario movement did not finish');
}
function checkpoint(host,id) {snapshots.push({id,snapshot:host.snapshot()});}
function quietRefusal(host,command,code) {const before=host.save(),result=host.dispatch(command);assert.equal(result.ok,false);if(code)assert.equal(result.code,code);assert.deepEqual(result.events,[]);assert.equal(host.save(),before);return result.code;}
function scenario(name,run) {const evidence=run();results.push({name,ok:true,...evidence});}
let host=make({life:initialLife({hp:2})});checkpoint(host,'initial');
scenario('actual jaw to Arrivals commits one original injured entry/rest with native feet',()=>{
  go(host,0,4.8,true);go(host,5.1,4.8,true);checkpoint(host,'arrivals-first-entry');
  assert.equal(host.snapshot().currentPlaceId,'place:TheArrivals');const state=host.inspect().story.state;
  assert.equal(state.life.deepTurns,30);assert.equal(state.life.hp,12);assert.equal(state.life.heardOfWord,true);
  assert.equal(state.receipts.length,1);assert.ok(firstEntryBefore&&firstEntryCommand);
  const save=host.save(),restored=createHellmouthHost({saved:save});assert.equal(restored.save(),save);
  for(let n=0;n<5;n++){restored.inspect();restored.snapshot();}assert.equal(restored.save(),save);
  assert.equal(restored.dispatch(commands.at(-1).command).retry,true);assert.equal(restored.save(),save);
  return {clock:state.life.deepTurns,events:commands.flatMap(c=>c.expected.eventKinds),saveBytes:Buffer.byteLength(save)};
});
const arrivalsSave=host.save();
scenario('exact portal endpoint ownership survives reload, lingering and continued walking',()=>{
  let gate=make({runId:'c4-portal-tie',life:initialLife({hp:2})});go(gate,0,4.8);go(gate,3.75,4.8);
  assert.equal(gate.snapshot().currentPlaceId,'place:TheArrivals');assert.equal(gate.inspect().story.state.life.deepTurns,30);
  const saved=gate.save();gate=createHellmouthHost({saved});for(let n=0;n<5;n++)gate.snapshot();assert.equal(gate.save(),saved);
  go(gate,3.8,4.8);assert.equal(gate.inspect().story.state.life.deepTurns,30);
  go(gate,3.7,4.8);assert.equal(gate.inspect().story.state.life.deepTurns,35);
  return {forwardEntries:1,reverseEntries:1,reloadQuiet:true};
});
scenario('restore and crossing use the same portal tie tolerance',()=>{
  const saved=JSON.parse(firstEntryBefore);saved.scene.actor.position=toQueryPoint({x:3.75+5e-8,y:4.8,h:-.1});
  const gate=createHellmouthHost({saved:JSON.stringify(saved)});
  const result=gate.dispatch(intent(gate,'walk',{direction:{x:1,y:0},seconds:.02/2.4}));assert.equal(result.ok,true,JSON.stringify(result));assert.equal(gate.snapshot().currentPlaceId,'place:TheArrivals');
  return {toleranceM:1e-7};
});
scenario('first departure, rear round trip and later departure use original source IDs',()=>{
  go(host,0,4.8,true);checkpoint(host,'first-departure');assert.equal(host.inspect().story.state.life.sneakedOut,true);
  assert.equal(host.inspect().story.state.receipts.at(-1).command.routeId,'route:TheArrivals:exit:0');
  go(host,0,9.1,true);checkpoint(host,'rear-throat');assert.equal(host.snapshot().currentPlaceId,'place:TheThroat');
  if(!full)for(const id of ['stairs:stair.first','stairs:stair.return'])quietRefusal(host,intent(host,'interact',{actionId:id}),'STAIRS_UNAVAILABLE');
  for(const id of ['TheThroat:listen','TheThroat:exit:1','TheThroat:exit:0'])quietRefusal(host,intent(host,'interact',{actionId:id}),'UNSUPPORTED_STORY_EFFECT');
  assert.ok(host.snapshot().actions.filter(a=>a.actionId.startsWith('stairs:')).every(a=>a.status===(full?'blocked':'unsupported')));
  go(host,0,4.8,true);go(host,5.1,4.8,true);go(host,0,4.8,true);
  const state=host.inspect().story.state;assert.equal(state.receipts.at(-1).command.routeId,'route:TheArrivals:exit:2');assert.equal(state.life.deepTurns,55);
  return {sourceExits:state.receipts.map(r=>r.command.routeId),clock:55,enabledStairs:definition.stairRoutes.length};
});
scenario('actual inward primer approach rechecks eligibility and grants mana once',()=>{
  go(host,0,1.8,true);go(host,-3.15,1.8,true);go(host,-3.15,1.15,true);checkpoint(host,'primer-eligible');
  assert.equal(host.snapshot().actions.find(a=>a.actionId==='Hellmouth:learn-inscription').status,'available');
  const learned=act(host,'interact',{actionId:'Hellmouth:learn-inscription'},{record:true});assert.equal(learned.result.events[0].manaGranted,4);
  const save=host.save();assert.equal(host.dispatch(learned.command).retry,true);assert.equal(host.save(),save);
  const again=act(host,'interact',{actionId:'Hellmouth:learn-inscription'},{record:true});assert.deepEqual(again.result.events,[]);
  assert.equal(host.inspect().story.state.life.mana,4);assert.equal(host.inspect().story.state.life.deepTurns,55);
  checkpoint(host,'primer-learned');return {localFeet:toArtPoint(host.snapshot().pose.position),upperBodyOriginOffsetH:1.45,reachM:1.05,clock:55,mana:4};
});
scenario('same physical primer point without source eligibility refuses without effects',()=>{
  const unread=make({runId:'c4-unread'});go(unread,0,1.8);go(unread,-3.15,1.8);go(unread,-3.15,1.15);
  quietRefusal(unread,intent(unread,'interact',{actionId:'Hellmouth:learn-inscription'}),'INSCRIPTION_UNREADABLE');
  return {clock:unread.inspect().story.state.life.deepTurns};
});
scenario('all three persistence failures roll back a real art-map passage crossing',()=>{
  for(const policy of ['decline','throw','promise']) {
    const candidate=createHellmouthHost({saved:firstEntryBefore,persist:()=>{if(policy==='throw')throw Error('probe');return policy==='promise'?Promise.resolve(true):false;}});
    quietRefusal(candidate,firstEntryCommand);assert.equal(candidate.snapshot().currentPlaceId,'place:Hellmouth');
  }
  return {policies:['decline','throw','promise']};
});
scenario('original source-entry failure rolls back the same real physical move',()=>{
  const checkpoint=JSON.parse(firstEntryBefore),story=JSON.parse(checkpoint.storySave);story.state.life.deepTurns=999995;story.state.life.sealed=true;
  checkpoint.storySave=JSON.stringify(story);const candidate=createHellmouthHost({saved:JSON.stringify(checkpoint)});
  quietRefusal(candidate,firstEntryCommand,'LIFE_NUMBER');return {refusal:'LIFE_NUMBER'};
});
scenario('old-run/world/map/binding commands refuse before a reused receipt',()=>{
  const a=make({runId:'context-a',seed:'context-a'}),b=make({runId:'context-b',seed:'context-b'});
  const old=intent(a,'walk',{direction:{x:0,y:1},seconds:.25},'same-id');
  assert.equal(a.dispatch(old).ok,true);assert.equal(b.dispatch(intent(b,'walk',{direction:{x:0,y:1},seconds:.25},'same-id')).ok,true);
  assert.equal(a.load(b.save()).ok,true);quietRefusal(a,old,'COMMAND_CONTEXT');
  for(const change of [{mapId:'old-map'},{bindingDigest:'old-binding'},{worldId:'old-world'}])quietRefusal(a,{...intent(a,'walk',{direction:{x:0,y:1},seconds:.25}),...change},'COMMAND_CONTEXT');
  return {foreignDimensions:4};
});
scenario('static geometry, region, body and stair injection refuse before persistence',()=>{
  let writes=0;const candidate=createHellmouthHost({saved:arrivalsSave,persist:()=>{writes++;return true;}}),before=candidate.save();
  for(const tamper of [s=>s.scene.world.surfaces.pop(),s=>s.definition.sourceMeshRefs.pop(),s=>{s.definition.rootTransform.translation.x++;},s=>{s.scene.actor.heightM=2.8;},s=>{s.scene.actor.id='other';},s=>{s.scene.actor.position=toQueryPoint({x:0,y:4.8,h:-.1});},s=>{s.scene.interactions.doors=[{id:'injected'}];}]) {
    const value=JSON.parse(before);tamper(value);const text=JSON.stringify(value);assert.equal(candidate.load(text).ok,false);assert.throws(()=>createHellmouthHost({saved:text}));assert.equal(candidate.save(),before);
  }
  assert.equal(writes,0);return {tamperCases:7,persistenceWrites:writes};
});
scenario('constructor and load share byte limits and refuse C3 prototype shapes',()=>{
  const value=JSON.parse(host.save());value.receipts.push({payload:'x'.repeat(8_100_000)});const text=JSON.stringify(value),before=host.save();
  assert.throws(()=>createHellmouthHost({saved:text}),{code:'SAVE_BUDGET'});assert.equal(host.load(text).code,'SAVE_BUDGET');assert.equal(host.save(),before);
  const c3=JSON.stringify({kind:'revival-installed-headless-save',version:2});assert.throws(()=>createHellmouthHost({saved:c3}),{code:'SAVE_VERSION'});assert.equal(host.load(c3).code,'SAVE_VERSION');return {oversizedBytes:Buffer.byteLength(text)};
});
scenario('real holding-pen bars and counter block reachable standing-body walks',()=>{
  const pen=createHellmouthHost({saved:arrivalsSave});go(pen,5.1,6.2);go(pen,6,6.2);
  quietRefusal(pen,intent(pen,'walk',{direction:{x:0,y:1},seconds:.25}),'BLOCKED');
  const counter=createHellmouthHost({saved:arrivalsSave});go(counter,6.8,4.8);
  quietRefusal(counter,intent(counter,'walk',{direction:{x:1,y:0},seconds:.25}),'BLOCKED');
  return {sourceMeshes:['holding-pen-bar-6.00','counter-ledge']};
});
scenario('real bench blocks the reachable approach and grants no proximity healing',()=>{
  const bench=createHellmouthHost({saved:arrivalsSave});go(bench,5.1,8.1);const clock=bench.inspect().story.state.life.deepTurns;
  quietRefusal(bench,intent(bench,'walk',{direction:{x:0,y:1},seconds:.25}),'BLOCKED');assert.equal(bench.inspect().story.state.life.deepTurns,clock);return {sourceMesh:'worn-bench-seat-0',extraClock:0};
});
scenario('closed-world support refuses a centre-supported footprint over the unbound channel',()=>{
  const edge=make();go(edge,0,1.8);quietRefusal(edge,intent(edge,'walk',{direction:{x:0,y:-1},seconds:.2/2.4}),'NO_SUPPORT');return {attemptedLocalCentre:{x:0,y:1.6,h:-.1},footprintMinY:1.35,supportMinY:1.52};
});
scenario('public SDK sweep sees real far wall and overhead lintel; host preserves conformance body',()=>{
  const state=host.inspect().scene.interactions,queries=createInteractionQueries(definition.world);
  const actor=position=>createInteractionActor({id:'probe',position:toQueryPoint(position),floorId:'floor.hellmouth.flat',heightM:1.75,radiusM:.25,speedMps:2.4});
  const near=actor({x:9.4,y:6.2,h:-.1});assert.equal(queries.sweep({state,actor:near,from:near.position,to:toQueryPoint({x:9.8,y:6.2,h:-.1})}).code,'BLOCKED');
  const normal=actor({x:3,y:4.8,h:-.1}),tall={...normal,heightM:2.8};
  assert.equal(queries.sweep({state,actor:normal,from:normal.position,to:normal.position}).ok,true);
  assert.equal(queries.sweep({state,actor:tall,from:tall.position,to:tall.position}).code,'BLOCKED');return {sourceMeshes:['waiting-room-far-wall','arrival-collar-lintel'],tallProbeHeightM:2.8};
});
if(full) {
  const flight=(current,routeId,direction,id)=>{
    const clock=current.inspect().story.state.life.deepTurns;
    const start=act(current,'interact',{actionId:`stairs:${routeId}`},{record:true});assert.equal(start.result.ok,true,JSON.stringify(start.result));assert.equal(start.result.events[0].type,'stairs-started');
    assert.equal(current.snapshot().pose.traversal.direction,direction);
    for(let i=0;i<2;i++)assert.equal(act(current,'advance-traversal',{seconds:.25},{record:true}).result.ok,true);
    checkpoint(current,`${id}-mid-route`);const saved=current.save();if(!firstStairSave)firstStairSave=saved;
    current=createHellmouthHost({saved});assert.ok(current.save()===saved,'Mid-stair restore changed complete state');
    assert.equal(current.dispatch(commands.at(-1).command).retry,true);assert.ok(current.save()===saved,'Mid-stair retry changed state');
    quietRefusal(current,intent(current,'walk',{direction:{x:0,y:1},seconds:.25}),'IN_TRANSIT');
    for(let steps=0;current.snapshot().pose.motion==='traversing';steps++) {assert.ok(steps<64,'Traversal step bound');const r=act(current,'advance-traversal',{seconds:.25},{record:true}).result;assert.equal(r.ok,true,JSON.stringify(r));}
    assert.equal(current.inspect().story.state.life.deepTurns,clock);checkpoint(current,`${id}-arrived`);return current;
  };
  scenario('actual installed first and return flights descend with mid-route restore',()=>{
    go(host,-3.15,1.8,true);go(host,0,1.8,true);go(host,0,9.1,true);go(host,-1.325,9.1,true);go(host,-1.325,9.05,true);
    assert.equal(host.inspect().story.state.life.deepTurns,60);
    host=flight(host,'stair.first',1,'first-down');go(host,1.325,13.6,true);host=flight(host,'stair.return',1,'return-down');bottomSave=host.save();
    assert.equal(host.snapshot().pose.floorId,'floor.hellmouth.stair-bottom');return {clock:60,bodyHeightM:1.75,laneWidthM:1,endpointQueries:'SDK validateBindings intact'};
  });
  scenario('real y8.80 capability stop respects tiny, unit, tangent and short vectors',()=>{
    const bottom=()=>createHellmouthHost({saved:bottomSave});
    const short=bottom();go(short,1.325,8.85);assert.equal(act(short,'walk',{direction:{x:0,y:-.05},seconds:.25}).result.ok,true);
    assert.ok(Math.abs(toArtPoint(short.snapshot().pose.position).y-8.82)<1e-7);
    quietRefusal(short,intent(short,'walk',{direction:{x:0,y:-.05},seconds:.25}),'MAP_DESTINATION_UNSUPPORTED');
    for(const [y,seconds] of [[8.85,.25],[8.8005,.001]]) {const probe=bottom();go(probe,1.325,y);quietRefusal(probe,intent(probe,'walk',{direction:{x:0,y:-1},seconds}),'MAP_DESTINATION_UNSUPPORTED');}
    const tangent=bottom();go(tangent,1.325,8.85);assert.equal(act(tangent,'walk',{direction:{x:.05,y:0},seconds:.25}).result.ok,true);
    assert.equal(act(tangent,'walk',{direction:{x:0,y:1},seconds:.001}).result.ok,true);
    const invalid=JSON.parse(bottomSave);invalid.scene.actor.position=toQueryPoint({x:1.325,y:8.79,h:-2.7});const text=JSON.stringify(invalid),probe=bottom(),before=probe.save();
    assert.throws(()=>createHellmouthHost({saved:text}),{code:'UNSUPPORTED_DESTINATION_POSE'});assert.equal(probe.load(text).code,'UNSUPPORTED_DESTINATION_POSE');assert.ok(probe.save()===before);
    return {sourceDestinationY:8.5,safeCentreY:8.8,marginM:.03,actualSDKDisplacement:true,noAddedWall:true};
  });
  scenario('both real flights ascend after middle-landing walking with mid-route restore',()=>{
    host=flight(host,'stair.return',-1,'return-up');go(host,-1.325,13.6,true);host=flight(host,'stair.first',-1,'first-up');
    assert.equal(host.snapshot().pose.floorId,'floor.hellmouth.flat');assert.equal(host.inspect().story.state.life.deepTurns,60);
    go(host,0,9.05,true);go(host,0,4.8,true);assert.equal(host.inspect().story.state.life.deepTurns,65);checkpoint(host,'returned-to-hub');return {fourFlightRestores:true,stairClockCost:0,finalClock:65};
  });
  scenario('in-flight path, progress, body, route and story/pose tampering refuse atomically',()=>{
    const probe=createHellmouthHost({saved:firstStairSave}),before=probe.save();
    for(const tamper of [s=>{s.scene.actor.traversal.path[2].x+=.1;},s=>{s.scene.actor.traversal.distanceM+=.1;},s=>{s.scene.actor.heightM=1.6;},s=>{s.scene.interactions.stairs[0].widthM=.9;},s=>{const story=JSON.parse(s.storySave);story.state.currentPlaceId='place:Hellmouth';s.storySave=JSON.stringify(story);}]) {
      const value=JSON.parse(before);tamper(value);const text=JSON.stringify(value);assert.equal(probe.load(text).ok,false);assert.throws(()=>createHellmouthHost({saved:text}));assert.ok(probe.save()===before,'Invalid route load changed accepted progress');
    }
    return {tamperCases:5};
  });
  scenario('native event identity is run-bound and within-run start retries stay quiet',()=>{
    const events=[];
    for(const runId of ['native-event-a','native-event-b']) {
      const probe=make({runId});go(probe,0,9.1);go(probe,-1.325,9.1);go(probe,-1.325,9.05);
      const cmd=intent(probe,'interact',{actionId:'stairs:stair.first'},'same-stair-id'),result=probe.dispatch(cmd);assert.equal(result.ok,true,JSON.stringify(result));events.push(result.events[0].eventId);
      const before=probe.save();assert.equal(probe.dispatch(cmd).retry,true);assert.ok(probe.save()===before);
    }
    assert.notEqual(events[0],events[1]);return {eventIds:events};
  });
  scenario('accepted earlier flat-map save explicitly refuses without replacing the final run',()=>{
    const index=process.argv.indexOf('--previous-flat-save');assert.ok(index>=0,'Full proof requires the earlier accepted flat-save fixture');
    const previous=readFileSync(process.argv[index+1],'utf8'),before=host.save();
    assert.throws(()=>createHellmouthHost({saved:previous}),{code:'SAVE_VERSION'});assert.equal(host.load(previous).code,'SAVE_VERSION');assert.ok(host.save()===before);return {refusal:'SAVE_VERSION',oldMapPreservedAsFixture:true};
  });
}
scenario('complete generated campaign/native/story save restores and inspection stays quiet',()=>{
  const saved=host.save(),restored=createHellmouthHost({saved});checkpoint(restored,'restored-final');assert.equal(restored.save(),saved);
  assert.equal(restored.inspect().story.world.levels.length,9);assert.deepEqual(restored.snapshot(),host.snapshot());assert.equal(restored.inspect().story.state.rng.story,1947);
  for(let n=0;n<5;n++){restored.inspect();restored.snapshot();}assert.equal(restored.save(),saved);
  return {worldId:host.snapshot().context.worldId,saveBytes:Buffer.byteLength(saved),commandCount:commands.length};
});
scenario('literal native-command replay reproduces the complete final save bytes',()=>{
  const replay=make({life:initialLife({hp:2})});
  for(const {command,expected} of commands) {
    const result=replay.dispatch(command);assert.equal(result.ok,expected.ok,JSON.stringify(result));assert.equal(result.stateRevision,expected.stateRevision);assert.deepEqual(result.events.map(e=>e.kind||e.type),expected.eventKinds);
  }
  assert.ok(replay.save()===host.save(),'Literal command replay changed the final save');return {commands:commands.length,completeSaveBytesEqual:true};
});
writeFileSync(join(out,'hellmouth-snapshots.json'),JSON.stringify({schemaVersion:1,scope:definition.scope,artCommit:selection.productionGeometry.commit,rootTransform:definition.rootTransform,snapshots},null,2)+'\n');
writeFileSync(join(out,'hellmouth-scenario-save.json'),host.save()+'\n');
if(firstStairSave)writeFileSync(join(out,'hellmouth-stair-save.json'),firstStairSave+'\n');
writeFileSync(join(out,'hellmouth-commands.json'),JSON.stringify({schemaVersion:1,seed,runId:seed,initialLife:initialLife({hp:2}),commands},null,2)+'\n');
const report={schemaVersion:1,ok:true,profile:full?'c4-actual-a2-stairs-public-package':'c4-actual-a2-flat-public-package',scope:definition.scope,context:host.snapshot().context,art:selection.productionGeometry,passed:results.length,results,
  limitations:[...(full?[]:['Early accepted A2 flat map only; both stair routes remain explicitly unavailable.']), 'Conservative declared AABB support/collision and authored-route stairs, no mesh physics or implicit stepping/falling/fluids.', 'Selected original fragments without ambient encounters; no combat/resource/complete-clock proof.', 'No renderer or visual/input playability claim.']};
writeFileSync(join(out,'hellmouth-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(`Actual A2 ${full?'stair':'flat'} host: ${results.length}/${results.length} headless scenarios passed; ${commands.length} replayable native commands.`);
