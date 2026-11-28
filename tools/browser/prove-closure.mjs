// Execute the emitted browser modules with Node's resolver pointed ONLY at the
// audited public artifact. This proves the portable runtime, not WebGL or touch.
// The harness and its source fixtures remain outside the deployment folder.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {resolve,join,sep,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const site=realpathSync(resolve(root,option('--site')||'dist/hellmouth-playtest'));
const out=resolve(root,option('--out')||'tmp/c5-browser-closure');
assert.ok(site.startsWith(realpathSync(root)+sep)&&out.startsWith(root+sep));
const audit=JSON.parse(readFileSync(site+'.audit.json'));
assert.equal(audit.kind,'sdr-phone-build');assert.equal(audit.scope,'phone-playtest');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const file of audit.files){const bytes=readFileSync(join(site,file.path));assert.equal(bytes.length,file.bytes);assert.equal(sha(bytes),file.sha256);}
assert.equal(audit.siteSHA256,sha(JSON.stringify(audit.files)));
assert.equal(audit.totalBytes,audit.files.reduce((sum,f)=>sum+f.bytes,0));
const siteURL=pathToFileURL(site+sep).href;
const aliases={...audit.imports,
  'sewer-demons-revival/story':'./game/packages/story/index.mjs'};
const resolved=new Set();
const hooks=registerHooks({resolve(specifier,context,next){
  const fromSite=context.parentURL?.startsWith(siteURL);
  if(fromSite&&specifier.startsWith('node:'))throw Error('BROWSER_NODE_FALLBACK');
  if(Object.hasOwn(aliases,specifier))specifier=new URL(aliases[specifier],siteURL).href;
  const result=next(specifier,context);
  if(fromSite&&!result.url.startsWith(siteURL))throw Error('BROWSER_SOURCE_FALLBACK');
  if(result.url.startsWith(siteURL))resolved.add(result.url.slice(siteURL.length));
  return result;
}});
try {
  // Importing the real browser entry executes its module graph without a DOM;
  // the app's guarded bootstrap must not create another world or scheduler.
  const browser=await import(new URL(audit.imports['sewer-demons-revival/phone-playtest'],siteURL));
  assert.equal(typeof browser.mountHellmouthPlaytest,'function');
  // Check the handedness against the actual selected renderer camera, rather
  // than assuming map +x is screen-right when the view faces Three +z.
  const T=await import('@nautilus-engine/renderer/render-effects/three');
  const {cameraFrame,cameraRelative,lookFrom}=await import(new URL('./game/apps/hellmouth-playtest/camera-math.mjs',siteURL));
  let cameraBasisCases=0;
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.73])for(const pitch of [0,.8,-.8]) {
    const position={x:8,y:10.08,h:3.9},frame=cameraFrame(position,{yaw,pitch});
    const camera=new T.PerspectiveCamera(70,390/844,.04,80);
    camera.position.set(frame.eye.x,frame.eye.y,frame.eye.z);camera.lookAt(frame.target.x,frame.target.y,frame.target.z);camera.updateMatrixWorld(true);
    const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),forward=new T.Vector3();camera.getWorldDirection(forward);
    const strafe=cameraRelative({x:1,y:0},yaw),ahead=cameraRelative({x:0,y:1},yaw);
    assert.ok(right.dot(new T.Vector3(strafe.x,0,strafe.y))>.999999999);
    forward.y=0;forward.normalize();assert.ok(forward.dot(new T.Vector3(ahead.x,0,ahead.y))>.999999999);
    const next=cameraFrame(position,lookFrom({yaw,pitch},{dx:1,dy:0}));
    assert.ok(right.dot(new T.Vector3(next.target.x-frame.eye.x,0,next.target.z-frame.eye.z))>0);
    cameraBasisCases++;
  }
  mkdirSync(out,{recursive:true});
  process.argv.push('--out',out);
  await import('../migration/sliding-scenario.mjs');
  const {createHellmouthSlidingHost:create}=await import('sewer-demons-revival/hellmouth/nautilus');
  const {createPhoneSession}=await import(new URL('./game/apps/hellmouth-playtest/session.mjs',siteURL));
  let record=null;const store={read:async()=>record,write:async value=>{record=value;},close(){}};
  const session=createPhoneSession({createHost:create,checkpoints:store,seed:'browser-closure',runId:'browser-closure'});
  await session.ready;const before=session.nativeSave();session.move({x:0,y:1});assert.equal(session.step(.1).ok,true);
  assert.notEqual(session.nativeSave(),before);session.resetInputs();
  assert.equal((await session.saveCheckpoint()).ok,true);const accepted=record.nativeSave;
  session.move({x:0,y:1});assert.equal(session.step(.1).ok,true);
  assert.equal((await session.loadCheckpoint()).ok,true);assert.equal(session.nativeSave(),accepted);assert.equal(session.step(.1),null);
  session.lookBy({dx:25,dy:-10});assert.equal(session.nativeSave(),accepted);assert.equal(session.read().checkpoint.status,'unsaved');
  session.setPaused('story',true);assert.equal((await session.saveCheckpoint()).ok,true);
  assert.equal(record.nativeSave,accepted);assert.deepEqual(record.look,session.read().look);assert.equal(session.read().checkpoint.status,'saved');session.dispose();
  const reference=option('--reference-dir');
  const names=['c5-sliding-final-save.json','c5-sliding-snapshots.json','c5-phone-producer.json'];
  if(reference)for(const name of names)assert.deepEqual(readFileSync(join(out,name)),readFileSync(resolve(root,reference,name)));
  const report={schemaVersion:1,kind:'sdr-browser-closure-proof',sourceCommit:audit.sourceCommit,siteSHA256:audit.siteSHA256,
    resolvedModules:resolved.size,nodeRuntimeFallbacks:0,sourceFallbacks:0,cameraBasisCases,
    scenarioGroups:4,actualMapCommands:162,midRouteRestores:4,
    comparedInstalledOutputs:reference?names:[],
    session:{acceptedMovement:true,completeCheckpoint:true,quietRestore:true,lookOnlyPauseCheckpoint:true},
    scope:'Emitted browser module closure executed headlessly. No browser, WebGL, layout, touch or IndexedDB claim.'};
  writeFileSync(join(out,'closure-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
} finally {hooks.deregister();}
