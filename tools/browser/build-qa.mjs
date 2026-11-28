// Separate, loopback-only QA packet. It executes the emitted public browser
// closure to generate real replay saves; none of this enters the Pages packet.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,join,dirname,sep,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const site=realpathSync(resolve(root,option('--site')||'dist/hellmouth-playtest')),out=resolve(root,option('--out')||'tmp/c5-qa'),marker=out+'.qa.json';
assert.ok(site.startsWith(realpathSync(root)+sep)&&out.startsWith(root+sep)&&['tmp','dist'].includes(relative(root,out).split(sep)[0])&&site!==out&&!site.startsWith(out+sep)&&!out.startsWith(site+sep));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),audit=JSON.parse(readFileSync(site+'.audit.json'));
assert.equal(audit.kind,'sdr-phone-build');assert.equal(audit.scope,'phone-playtest');
for(const file of audit.files){const bytes=readFileSync(join(site,file.path));assert.equal(bytes.length,file.bytes);assert.equal(sha(bytes),file.sha256);}
assert.equal(audit.siteSHA256,sha(JSON.stringify(audit.files)));
if(existsSync(out)) {assert.equal(JSON.parse(readFileSync(marker)).kind,'sdr-phone-qa');const target=realpathSync(out);assert.ok(target.startsWith(realpathSync(root)+sep)&&target!==site);rmSync(target,{recursive:true,force:true});}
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
  const recipePath='source/evidence/c4-final-commands.json',recipeBytes=readFileSync(join(root,recipePath)),recipe=JSON.parse(recipeBytes);
  const referencePath='source/evidence/c5-phone-producer.json',referenceBytes=readFileSync(join(root,referencePath)),reference=JSON.parse(referenceBytes).snapshots;
  const looks={initial:[0,0],'arrivals-first-entry':[Math.PI/2,-.1],'first-departure':[0,0],'rear-throat':[0,-.25],
    'primer-eligible':[Math.atan2(-.15,-.546),49*Math.PI/180],'primer-learned':[Math.atan2(-.15,-.546),49*Math.PI/180],
    'top-landing':[0,-.5],'first-down-mid-route':[0,-.45],'first-down-arrived':[Math.PI/2,-.3],
    'return-down-mid-route':[Math.PI,-.45],'return-down-arrived':[Math.PI,-.4],
    'return-up-mid-route':[0,.1],'return-up-arrived':[-Math.PI/2,-.2],'first-up-mid-route':[Math.PI,.1],'first-up-arrived':[0,-.3],
    'returned-to-hub':[0,0],'restored-final':[0,0],'lower-safe-stop':[Math.PI,-.45],'lower-safe-stop-inward':[0,-.6]};
  const landingTargets={'top-landing':'first-down-arrived','first-down-mid-route':'first-down-arrived','return-down-mid-route':'return-down-arrived','return-up-mid-route':'return-up-arrived','first-up-mid-route':'first-up-arrived'};
  const starts=[],seen=new Set();let bottomSave;
  const host=create({seed:recipe.seed,runId:recipe.runId,life:recipe.initialLife});
  function capture(id,actor,source) {
    if(seen.has(id))return;seen.add(id);const nativeSave=actor.save(),snapshot=actor.snapshot();let [yaw,pitch]=looks[id],lookTarget=null;
    if(landingTargets[id]){const frame=reference.find(f=>f.id===landingTargets[id]),target=frame.snapshot.pose.position,p=snapshot.pose.position;lookTarget={producerFrame:frame.id,supportedPosition:target};yaw=Math.atan2(target.x-p.x,target.y-p.y);pitch=Math.atan2(target.h-p.h-CAMERA_PROFILE.eyeHeightM,Math.hypot(target.x-p.x,target.y-p.y));assert.ok(Math.abs(pitch)<=CAMERA_PROFILE.pitchLimitRad);}
    const restored=create({saved:nativeSave});assert.equal(restored.save(),nativeSave);assert.deepEqual(restored.snapshot(),snapshot);
    const record=checkpointRecord(nativeSave,{yaw,pitch},'2026-11-28T00:00:00.000Z');
    const file='starts/'+id+'.json',bytes=JSON.stringify(record)+'\n';writeFileSync(join(out,file),bytes);
    starts.push({id,label:id.replaceAll('-',' '),path:file,bytes:Buffer.byteLength(bytes),sha256:sha(bytes),nativeSaveSHA256:sha(nativeSave),source,context:snapshot.context,stateRevision:snapshot.stateRevision,placeId:snapshot.currentPlaceId,pose:snapshot.pose,look:record.look,lookTarget});
    if(id==='return-down-arrived')bottomSave=nativeSave;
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
  assert.equal(starts.length,19);assert.equal(fallbacks,0);
  const reverseStart=starts.find(s=>s.id==='return-up-mid-route'),reverse=create({saved:JSON.parse(readFileSync(join(out,reverseStart.path))).nativeSave}),beforeReverse=reverse.snapshot();
  const rc=beforeReverse.context,reverseCommand={commandId:'c5-qa:reverse-progress-probe',runId:rc.runId,worldId:rc.worldId,mapId:rc.mapId,bindingDigest:rc.bindingDigest,stateRevision:beforeReverse.stateRevision,kind:'advance-traversal',payload:{seconds:.1}};
  assert.equal(reverse.dispatch(reverseCommand).ok,true);const afterReverse=reverse.snapshot();assert.equal(afterReverse.pose.traversal.direction,-1);assert.ok(afterReverse.pose.traversal.distanceM>beforeReverse.pose.traversal.distanceM);
  const reverseProgressProbe={fixture:reverseStart.id,command:reverseCommand,before:beforeReverse.pose.traversal,after:afterReverse.pose.traversal,note:'The public active-path distance increases in both directions; direction remains relative to the authored route.'};
  const manifest={schemaVersion:1,kind:'sdr-phone-qa-starts',productionSourceCommit:audit.sourceCommit,productionSourceDirty:audit.sourceDirty,productionPacketSHA256:audit.siteSHA256,
    replay:{path:recipePath,sha256:sha(recipeBytes),seed:recipe.seed,runId:recipe.runId,initialLife:recipe.initialLife,commands:recipe.commands.length},
    producer:{path:referencePath,sha256:sha(referenceBytes)},reverseProgressProbe,labels:['Test-only complete saves from the accepted source-command replay, not new-game walking evidence.','Camera look is a presentation preset; native saves are not edited.','The lower stop adds the declared actual SDK walk after prefix124.'],starts};
  writeFileSync(join(out,'starts.json'),JSON.stringify(manifest,null,2)+'\n');
  writeFileSync(join(out,'main.mjs'),readFileSync(join(root,'tools/browser/qa-main.mjs'),'utf8').replaceAll('\r\n','\n'));
  writeFileSync(join(out,'phone-browser-checks.mjs'),readFileSync(join(root,'tests/phone-ui/browser-live.mjs'),'utf8').replaceAll('\r\n','\n'));
  const imports=Object.fromEntries(Object.entries(audit.imports).map(([key,value])=>[key,'../'+value.replace(/^\.\//,'')]));
  const html=readFileSync(join(root,'tools/browser/qa.html'),'utf8').replace('QA_IMPORT_MAP',JSON.stringify({imports}));writeFileSync(join(out,'index.html'),html);
  const files=[];function inventory(folder){for(const entry of readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const file=join(folder,entry.name);assert.equal(entry.isSymbolicLink(),false);if(entry.isDirectory())inventory(file);else{const bytes=readFileSync(file);files.push({path:relative(out,file).split(sep).join('/'),bytes:bytes.length,sha256:sha(bytes)});}}}inventory(out);
  const report={schemaVersion:1,kind:'sdr-phone-qa',sourceCommit:audit.sourceCommit,sourceDirty:audit.sourceDirty,productionPacketSHA256:audit.siteSHA256,starts:starts.length,sourceFallbacks:fallbacks,files,packetSHA256:sha(JSON.stringify(files)),totalBytes:files.reduce((n,f)=>n+f.bytes,0)};
  writeFileSync(marker,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({kind:report.kind,starts:report.starts,productionPacketSHA256:report.productionPacketSHA256,qaPacketSHA256:report.packetSHA256,output:relative(root,out)},null,2));
} finally {hooks.deregister();}
