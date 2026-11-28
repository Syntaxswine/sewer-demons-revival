// Separate, loopback-only QA packet. It executes the emitted public browser
// closure to generate real replay saves; none of this enters the Pages packet.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,rmSync} from 'node:fs';
import {resolve,join,dirname,sep,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {qaOutputPaths,readPacket} from './packets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const {site,out,marker}=qaOutputPaths(root,resolve(root,option('--site')||'dist/hellmouth-playtest'),resolve(root,option('--out')||'tmp/c5-qa'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),{audit,files:productionFiles}=readPacket(root,site,'sdr-phone-build');
assert.equal(audit.kind,'sdr-phone-build');assert.equal(audit.scope,'phone-playtest');
for(const value of Object.values(audit.imports))assert.ok(value.startsWith('./')&&productionFiles.has(value.slice(2)),'QA_IMPORT_OUTSIDE_PACKET');
qaOutputPaths(root,site,out); // Revalidate every output/marker ancestor before mutation.
if(existsSync(out))rmSync(out,{recursive:true,force:true});
mkdirSync(join(out,'starts'),{recursive:true});
writeFileSync(marker,JSON.stringify({kind:'sdr-phone-qa',status:'incomplete'}));
const siteURL=pathToFileURL(site+sep).href,aliases={...audit.imports};let fallbacks=0;
const hooks=registerHooks({resolve(specifier,context,next){
  const fromSite=context.parentURL?.startsWith(siteURL);
  if(fromSite&&specifier.startsWith('node:')){fallbacks++;throw Error('QA_BROWSER_NODE_FALLBACK');}
  if(Object.hasOwn(aliases,specifier))specifier=new URL(aliases[specifier],siteURL).href;
  const result=next(specifier,context);if(fromSite&&!result.url.startsWith(siteURL)){fallbacks++;throw Error('QA_BROWSER_SOURCE_FALLBACK');}return result;
}});
try {
  const {createHellmouthSlidingHost:create}=await import(new URL(aliases['sewer-demons-revival/hellmouth/nautilus'],siteURL));
  const {checkpointRecord}=await import(new URL('./game/apps/hellmouth-playtest/checkpoint.mjs',siteURL));
  const {CAMERA_PROFILE}=await import(new URL('./game/apps/hellmouth-playtest/camera-math.mjs',siteURL));
  const {createPhoneSession}=await import(new URL('./game/apps/hellmouth-playtest/session.mjs',siteURL));
  const {createPhoneInputState}=await import(new URL('./game/packages/phone-ui/input-state.mjs',siteURL));
  const recipePath='source/evidence/c4-final-commands.json',recipeBytes=readFileSync(join(root,recipePath)),recipe=JSON.parse(recipeBytes);
  const referencePath='source/evidence/c5-phone-producer.json',referenceBytes=readFileSync(join(root,referencePath)),reference=JSON.parse(referenceBytes).snapshots;
  const looks={initial:[0,0],'arrivals-first-entry':[Math.PI/2,-.1],'first-departure':[0,0],'rear-throat':[0,-.25],
    'primer-eligible':[Math.atan2(-.15,-.546),49*Math.PI/180],'primer-learned':[Math.atan2(-.15,-.546),49*Math.PI/180],
    'primer-moving-action':[Math.atan2(-.15,-.546),49*Math.PI/180],
    'top-landing':[0,-.5],'first-down-mid-route':[0,-.45],'first-down-arrived':[Math.PI/2,-.3],
    'return-down-mid-route':[Math.PI,-.45],'return-down-arrived':[Math.PI,-.4],
    'return-up-mid-route':[0,.1],'return-up-arrived':[-Math.PI/2,-.2],'first-up-mid-route':[Math.PI,.1],'first-up-arrived':[0,-.3],
    'returned-to-hub':[0,0],'restored-final':[0,0],'lower-safe-stop':[Math.PI,-.45],'lower-safe-stop-inward':[0,-.6]};
  const landingTargets={'top-landing':'first-down-arrived','first-down-mid-route':'first-down-arrived','return-down-mid-route':'return-down-arrived','return-up-mid-route':'return-up-arrived','first-up-mid-route':'first-up-arrived'};
  const starts=[],seen=new Set();let bottomSave,primerSave;
  const host=create({seed:recipe.seed,runId:recipe.runId,life:recipe.initialLife});
  function capture(id,actor,source,{label=id.replaceAll('-',' '),syntheticCheck=null}={}) {
    if(seen.has(id))return;seen.add(id);const nativeSave=actor.save(),snapshot=actor.snapshot();let [yaw,pitch]=looks[id],lookTarget=null;
    if(landingTargets[id]){const frame=reference.find(f=>f.id===landingTargets[id]),target=frame.snapshot.pose.position,p=snapshot.pose.position;lookTarget={producerFrame:frame.id,supportedPosition:target};yaw=Math.atan2(target.x-p.x,target.y-p.y);pitch=Math.atan2(target.h-p.h-CAMERA_PROFILE.eyeHeightM,Math.hypot(target.x-p.x,target.y-p.y));assert.ok(Math.abs(pitch)<=CAMERA_PROFILE.pitchLimitRad);}
    const restored=create({saved:nativeSave});assert.equal(restored.save(),nativeSave);assert.deepEqual(restored.snapshot(),snapshot);
    const record=checkpointRecord(nativeSave,{yaw,pitch},'2026-11-28T00:00:00.000Z');
    const file='starts/'+id+'.json',bytes=JSON.stringify(record)+'\n';writeFileSync(join(out,file),bytes);
    starts.push({id,label,path:file,bytes:Buffer.byteLength(bytes),sha256:sha(bytes),nativeSaveSHA256:sha(nativeSave),source,context:snapshot.context,stateRevision:snapshot.stateRevision,placeId:snapshot.currentPlaceId,pose:snapshot.pose,look:record.look,lookTarget,syntheticCheck});
    if(id==='return-down-arrived')bottomSave=nativeSave;
    if(id==='primer-eligible')primerSave=nativeSave;
  }
  function milestones(commandCount){for(const frame of reference)if(frame.snapshot.stateRevision===host.snapshot().stateRevision&&!seen.has(frame.id)){assert.deepEqual(host.snapshot(),frame.snapshot);capture(frame.id,host,{kind:'accepted-command-prefix',commandCount});}}
  milestones(0);
  for(const [i,step] of recipe.commands.entries()) {
    const before=host.snapshot(),original=step.command;
    if(original.kind==='interact'&&original.payload.actionId==='stairs:stair.first'&&!seen.has('top-landing'))capture('top-landing',host,{kind:'accepted-command-prefix',commandCount:i});
    const {runId,worldId,mapId,bindingDigest}=before.context,command={...original,runId,worldId,mapId,bindingDigest,stateRevision:before.stateRevision};
    const result=host.dispatch(command);assert.equal(result.ok,step.expected.ok);assert.equal(result.stateRevision,step.expected.stateRevision);assert.deepEqual(result.events.map(e=>e.kind||e.type),step.expected.eventKinds);milestones(i+1);
  }
  assert.ok(bottomSave);const lower=create({saved:bottomSave}),s=lower.snapshot(),{runId,worldId,mapId,bindingDigest}=s.context;
  const approach={commandId:'c5-qa:lower-stop-approach',runId,worldId,mapId,bindingDigest,stateRevision:s.stateRevision,kind:'walk',payload:{direction:{x:0,y:-1},seconds:(9.05-8.80001)/2.4}};
  assert.equal(lower.dispatch(approach).ok,true);capture('lower-safe-stop',lower,{kind:'accepted-prefix-plus-declared-walk',commandCount:s.stateRevision,extraCommands:[approach]});
  capture('lower-safe-stop-inward',lower,{kind:'accepted-prefix-plus-declared-walk',commandCount:s.stateRevision,extraCommands:[approach]});
  // A separate real branch leaves the canonical r70 standing/learning frame
  // untouched. Two actual SDK walks create space for the moving-tap driver.
  assert.ok(primerSave);const primer=create({saved:primerSave}),primerPrefix=starts.find(s=>s.id==='primer-eligible').source.commandCount,extraCommands=[];
  for(const [axis,delta] of [['x',-.065],['y',.045]]) {
    const before=primer.snapshot(),c=before.context,command={commandId:`c5-qa:primer-approach:${axis}`,runId:c.runId,worldId:c.worldId,mapId:c.mapId,bindingDigest:c.bindingDigest,stateRevision:before.stateRevision,
      kind:'walk',payload:{direction:{x:axis==='x'?Math.sign(delta):0,y:axis==='y'?Math.sign(delta):0},seconds:Math.abs(delta)/2.4}};
    assert.equal(primer.dispatch(command).ok,true);extraCommands.push(command);assert.equal(primer.snapshot().actions.find(a=>a.actionId==='Hellmouth:learn-inscription').status,'available');
  }
  const syntheticCheck={mode:'action',vector:{x:.25,y:.05},actionId:'Hellmouth:learn-inscription',verifiedMovementTicks:3,secondsPerTick:.1};
  capture('primer-moving-action',primer,{kind:'accepted-prefix-plus-declared-walks',commandCount:primerPrefix,extraCommands},
    {label:'primer moving action (two real approach walks; three-tick margin)',syntheticCheck});
  const movingStart=starts.find(s=>s.id==='primer-moving-action'),movingRecord=JSON.parse(readFileSync(join(out,movingStart.path)));
  const lifeOf=text=>JSON.parse(JSON.parse(text).storySave).state.life;
  let session,interaction;const ticks=[],input=createPhoneInputState({onMove:v=>session.move(v),onInteract:offer=>{interaction={offeredRevision:offer.view.stateRevision,result:session.interact(offer)};}});
  session=createPhoneSession({createHost:create,seed:'qa-moving-action-proof',runId:'qa-moving-action-proof',
    checkpoints:{read:async()=>movingRecord,write:async()=>{}},onChange:(view,state)=>{input.acceptView(view);input.setPaused(state.paused);}});
  let movingActionProbe;
  try {
    await session.ready;assert.equal((await session.loadCheckpoint()).ok,true);assert.equal(session.nativeSave(),movingRecord.nativeSave);
    const first=session.read(),lifeBefore=lifeOf(session.nativeSave()),event=id=>({pointerId:id,pointerType:'touch',button:0,clientX:1,clientY:1});
    assert.equal(input.pointerDown('move',{...event(1),clientX:syntheticCheck.vector.x*48,clientY:-syntheticCheck.vector.y*48},{x:0,y:0,radius:52}),true);
    const emittedVector=input.snapshot().vector;
    for(let tick=1;tick<=3;tick++) {
      assert.equal(session.step(.1)?.ok,true);const current=session.read();assert.equal(current.view.stateRevision,first.view.stateRevision+tick);
      assert.notDeepEqual(current.view.pose.position,tick===1?first.view.pose.position:ticks.at(-1).position);
      const action=current.view.actions.find(a=>a.actionId===syntheticCheck.actionId);assert.equal(action.status,'available');
      const saved=session.nativeSave(),restored=create({saved});assert.equal(restored.save(),saved);assert.equal(restored.snapshot().actions.find(a=>a.actionId===syntheticCheck.actionId).status,'available');
      assert.equal(lifeOf(session.nativeSave()).deepTurns,lifeBefore.deepTurns);
      ticks.push({tick,stateRevision:current.view.stateRevision,position:current.view.pose.position,actionStatus:action.status,commonDecoderOfferAvailable:true});
      if(tick===1)assert.equal(input.pointerDown('action',event(2),{key:syntheticCheck.actionId}),true);
    }
    const beforeActivation=session.nativeSave(),latest=session.read();
    assert.equal(session.interact({actionId:syntheticCheck.actionId,view:first.view}).code,'STALE_OFFER');assert.equal(session.nativeSave(),beforeActivation);
    assert.equal(input.pointerUp(event(2)),true);assert.equal(interaction.result.ok,true);assert.equal(interaction.offeredRevision,latest.view.stateRevision);
    assert.equal(session.read().view.stateRevision,latest.view.stateRevision+1);const lifeAfter=lifeOf(session.nativeSave());
    assert.equal(lifeBefore.magicKnown,false);assert.equal(lifeAfter.magicKnown,true);assert.equal(lifeAfter.mana-lifeBefore.mana,4);
    const accepted=session.nativeSave();assert.equal(input.pointerUp(event(2)),false);assert.equal(session.nativeSave(),accepted);
    assert.equal(input.pointerUp(event(1)),true);assert.equal(session.step(.1),null);assert.equal(session.nativeSave(),accepted);
    assert.equal(create({saved:accepted}).save(),accepted);
    movingActionProbe={fixture:movingStart.id,scope:'Headless actual emitted session/input model and installed public SDK; not a DOM or physical-touch result.',
      defaultVector:syntheticCheck.vector,emittedVector,secondsPerTick:.1,requiredTicks:2,spareTicks:1,ticks,staleOfferRefused:true,
      activation:{offeredRevision:interaction.offeredRevision,stateRevision:session.read().view.stateRevision,manaGranted:lifeAfter.mana-lifeBefore.mana,duplicateReleaseQuiet:true,releaseQuiet:true,commonDecoderRestoreExact:true}};
  } finally {input.dispose();session.dispose();}
  assert.equal(starts.length,20);assert.equal(fallbacks,0);
  const reverseStart=starts.find(s=>s.id==='return-up-mid-route'),reverse=create({saved:JSON.parse(readFileSync(join(out,reverseStart.path))).nativeSave}),beforeReverse=reverse.snapshot();
  const rc=beforeReverse.context,reverseCommand={commandId:'c5-qa:reverse-progress-probe',runId:rc.runId,worldId:rc.worldId,mapId:rc.mapId,bindingDigest:rc.bindingDigest,stateRevision:beforeReverse.stateRevision,kind:'advance-traversal',payload:{seconds:.1}};
  assert.equal(reverse.dispatch(reverseCommand).ok,true);const afterReverse=reverse.snapshot();assert.equal(afterReverse.pose.traversal.direction,-1);assert.ok(afterReverse.pose.traversal.distanceM>beforeReverse.pose.traversal.distanceM);
  const reverseProgressProbe={fixture:reverseStart.id,command:reverseCommand,before:beforeReverse.pose.traversal,after:afterReverse.pose.traversal,note:'The public active-path distance increases in both directions; direction remains relative to the authored route.'};
  const manifest={schemaVersion:1,kind:'sdr-phone-qa-starts',productionSourceCommit:audit.sourceCommit,productionSourceDirty:audit.sourceDirty,productionPacketSHA256:audit.siteSHA256,
    replay:{path:recipePath,sha256:sha(recipeBytes),seed:recipe.seed,runId:recipe.runId,initialLife:recipe.initialLife,commands:recipe.commands.length},
    producer:{path:referencePath,sha256:sha(referenceBytes)},reverseProgressProbe,movingActionProbe,labels:['Test-only complete saves from the accepted source-command replay, not new-game walking evidence.','Camera look is a presentation preset; native saves are not edited.','The lower stop adds the declared actual SDK walk after prefix124.','The moving-action primer start branches from prefix70 with two declared actual SDK walks; canonical primer starts remain unchanged.'],starts};
  writeFileSync(join(out,'starts.json'),JSON.stringify(manifest,null,2)+'\n');
  writeFileSync(join(out,'main.mjs'),readFileSync(join(root,'tools/browser/qa-main.mjs'),'utf8').replaceAll('\r\n','\n'));
  writeFileSync(join(out,'phone-browser-checks.mjs'),readFileSync(join(root,'tests/phone-ui/browser-live.mjs'),'utf8').replaceAll('\r\n','\n'));
  const imports=Object.fromEntries(Object.entries(audit.imports).map(([key,value])=>[key,'../'+value.replace(/^\.\//,'')]));
  const html=readFileSync(join(root,'tools/browser/qa.html'),'utf8').replace('QA_IMPORT_MAP',JSON.stringify({imports}));writeFileSync(join(out,'index.html'),html);
  const files=[];function inventory(folder){for(const entry of readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const file=join(folder,entry.name);assert.equal(entry.isSymbolicLink(),false);if(entry.isDirectory())inventory(file);else{const bytes=readFileSync(file);files.push({path:relative(out,file).split(sep).join('/'),bytes:bytes.length,sha256:sha(bytes)});}}}inventory(out);
  const report={schemaVersion:1,kind:'sdr-phone-qa',sourceCommit:audit.sourceCommit,sourceDirty:audit.sourceDirty,productionPacketSHA256:audit.siteSHA256,starts:starts.length,sourceFallbacks:fallbacks,files,packetSHA256:sha(JSON.stringify(files)),totalBytes:files.reduce((n,f)=>n+f.bytes,0)};
  writeFileSync(marker,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({kind:report.kind,starts:report.starts,productionPacketSHA256:report.productionPacketSHA256,qaPacketSHA256:report.packetSHA256,output:relative(root,out)},null,2));
} finally {hooks.deregister();}
