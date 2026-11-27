// Copied into an otherwise empty offline npm consumer by prove-installed.mjs.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {relative,resolve,sep} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
const root = resolve('.'), imports = [];
registerHooks({resolve(specifier,context,next) {
  const result = next(specifier,context);
  if (result.url.startsWith('file:')) {
    const file = fileURLToPath(result.url);
    assert.ok(file.startsWith(root + sep), `Import escaped installed consumer: ${specifier}`);
    imports.push({specifier,from:context.parentURL?.startsWith('file:') ? relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/') : null,file:relative(root,file).replaceAll('\\','/')});
  }
  return result;
}});
assert.equal(typeof globalThis.window,'undefined'); assert.equal(typeof globalThis.document,'undefined');
const {generateCampaign} = await import('sewer-demons-revival/campaign');
const {initialLife} = await import('sewer-demons-revival/story');
const {createInstalledHeadlessHost,selectedEngine} = await import('sewer-demons-revival/campaign/nautilus');
const world = generateCampaign({seed:'installed-public-proof'});
let durable = null;
const host = createInstalledHeadlessHost({world,runId:'installed-run',life:initialLife({hp:3}),persist:packet => {durable = structuredClone(packet.next); return true;}});
const wrap = (kind,payload,id) => ({kind,payload,commandId:id,revision:host.inspect().revision,runId:host.snapshot().runId,worldId:host.snapshot().worldId});
const storyTravel = () => {const s = host.snapshot(); return {kind:'travel',commandId:'source-arrival',runId:s.runId,worldId:s.worldId,stateRevision:s.stateRevision,routeId:'route:Hellmouth:exit:2',fromPlaceId:s.currentPlaceId};};
const premature = host.dispatch(wrap('story',storyTravel(),'premature'));
assert.equal(premature.code,'PORT_NOT_REACHED');
const close = host.dispatch(wrap('interact',{targetId:'fixture-gate',kind:'close-door'},'close'));
assert.equal(close.ok,true,JSON.stringify(close));
const beforeWalk = host.inspect().scene.actor.position.x;
const blocked = host.dispatch(wrap('walk',{direction:{x:1,y:0},seconds:1},'blocked-walk'));
assert.equal(blocked.ok,false);
assert.equal(host.inspect().scene.actor.position.x,beforeWalk);
const open = host.dispatch(wrap('interact',{targetId:'fixture-gate',kind:'open-door'},'open'));
assert.equal(open.ok,true,JSON.stringify(open));
assert.equal(host.dispatch(wrap('walk',{direction:{x:1,y:0},seconds:1},'walk-through')).ok,true);
assert.ok(host.inspect().scene.actor.position.x >= 3.5);
const travel = wrap('story',storyTravel(),'arrive');
assert.equal(host.dispatch(travel).ok,true);
assert.equal(host.inspect().story.state.life.heardOfWord,true);
assert.equal(host.inspect().story.state.life.hp,12);
assert.equal(host.inspect().story.state.life.deepTurns,30);
assert.equal(host.dispatch(wrap('walk',{direction:{x:-1,y:0},seconds:1},'walk-back')).ok,true);
let snapshot = host.snapshot();
assert.equal(host.dispatch(wrap('story',{kind:'travel',commandId:'source-return',runId:snapshot.runId,worldId:snapshot.worldId,stateRevision:snapshot.stateRevision,fromPlaceId:snapshot.currentPlaceId,routeId:'route:TheArrivals:exit:0'},'return')).ok,true);
snapshot = host.snapshot();
const learning = wrap('story',{kind:'action',commandId:'source-learn',runId:snapshot.runId,worldId:snapshot.worldId,stateRevision:snapshot.stateRevision,fromPlaceId:snapshot.currentPlaceId,actionId:'Hellmouth:learn-inscription'},'learn');
const learned = host.dispatch(learning);
assert.equal(learned.ok,true);
assert.equal(learned.events[0].eventId,'installed-run:source-learn:0'); // Preserve C1's committed namespace.
assert.equal(host.inspect().story.state.life.mana,4);
assert.deepEqual(durable,JSON.parse(host.save()));
const checkpoint = host.save(), restored = createInstalledHeadlessHost({saved:checkpoint});
assert.ok(restored.save() === checkpoint,'Complete save bytes changed on reload'); assert.equal(restored.dispatch(travel).retry,true);
assert.equal(restored.dispatch(learning).retry,true);
const unchanged = restored.save(); assert.equal(restored.load('{bad').ok,false); assert.ok(restored.save() === unchanged,'Failed load changed state');
const beforeFail = host.save();
const declined = createInstalledHeadlessHost({saved:beforeFail,persist:() => false});
assert.equal(declined.dispatch({kind:'walk',commandId:'decline',revision:declined.inspect().revision,runId:declined.snapshot().runId,worldId:declined.snapshot().worldId,payload:{direction:{x:1,y:0},seconds:.1}}).ok,false);
assert.ok(declined.save() === beforeFail,'Declined compound commit changed state');
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
const coreManifest = JSON.parse(readFileSync('node_modules/@nautilus-engine/core/package.json','utf8'));
assert.equal(coreManifest.name,'@nautilus-engine/core');
const coreRoot = resolve('node_modules/@nautilus-engine/core');
const coreProvenance = JSON.parse(readFileSync(resolve(coreRoot,'package-provenance.json'),'utf8'));
assert.equal(coreProvenance.source.commit,selectedEngine.commit); assert.equal(coreProvenance.source.tree,selectedEngine.tree);
assert.equal(coreProvenance.source.dirty,false);
for (const record of coreProvenance.files) {
  const file = resolve(coreRoot,record.path); assert.ok(file.startsWith(coreRoot+sep));
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),record.sha256,record.path);
}
const engineImports = imports.filter(record => record.from?.startsWith('node_modules/sewer-demons-revival/') && record.specifier.startsWith('@nautilus-engine/'));
assert.deepEqual([...new Set(engineImports.map(record => record.specifier))].sort(),['@nautilus-engine/core/capabilities','@nautilus-engine/core/interactions','@nautilus-engine/core/world']);
assert.ok(imports.every(record => !record.file.includes('three.module') && !record.file.includes('three.core')));
const report = {schemaVersion:1,engine:selectedEngine,installedPackage:{name:coreManifest.name,version:coreManifest.version,exports:Object.keys(coreManifest.exports)},
  proof:{allNineLevels:world.levels.length,sourceStoryProfile:JSON.parse(host.inspect().storySave).storyProfile,closedGateRefuses:true,realPublicMovement:true,authoredHintRest:true,onceOnlyLearning:true,completeAtomicSave:true,quietReloadRetry:true,invalidLoadPreserves:true,declinedCompoundCommitPreserves:true,privateImportRefuses:true,allResolvedFilesInsideConsumer:true,installedFileHashesVerified:coreProvenance.files.length,dom:false,renderer:false},imports};
writeFileSync('proof-report.json',JSON.stringify(report,null,2)+'\n');
console.log('Installed public core: supported movement/action + generated campaign/story + complete save/retry proof passed.');
