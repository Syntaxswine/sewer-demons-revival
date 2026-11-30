// Retained installed-SDK results; this ordinary test suite itself stays SDK-free.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
import {createRoomBindingTemplateEvidence,createRoomBindingSourceView} from 'sewer-demons-revival/room-library/bindings/catalogue';
import {ROOM_BINDING_NATIVE_STAGE,ROOM_BINDING_NATIVE_AVAILABILITY} from '../../packages/room-library/bindings-native-spec.mjs';
import {spawnSync} from 'node:child_process';import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const base=new URL('../../source/room-library/evidence/bindings-native-matrix/',import.meta.url),read=p=>readFileSync(new URL(p,base)),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const index=json('index.json');
test('a large unequal reference fails compactly and leaves the child event loop usable',()=>{
 mkdirSync('tmp',{recursive:true});const dir=mkdtempSync(resolve('tmp/binding-matrix-bytes-')),module=pathToFileURL(resolve('tools/room-library/bindings-matrix-bytes.mjs')).href,script=`import assert from 'node:assert/strict';import {assertBindingMatrixBytes} from ${JSON.stringify(module)};const expected=Buffer.alloc(2_100_000),actual=Buffer.from(expected);actual[1]=1;let error;try{assertBindingMatrixBytes(actual,expected,'test-only-world.json');}catch(e){error=e;}assert.ok(error);assert.ok(error.message.length<300);assert.equal(expected[1],0);assertBindingMatrixBytes(expected,Buffer.from(expected),'equal-control');await new Promise(r=>setTimeout(r,0));console.log('continued-after-compact-refusal');`;
 writeFileSync(resolve(dir,'probe.mjs'),script);const started=new Date().toISOString(),r=spawnSync(process.execPath,[resolve(dir,'probe.mjs')],{encoding:'utf8',windowsHide:true,timeout:5000,maxBuffer:32768});writeFileSync(resolve(dir,'lifecycle.json'),JSON.stringify({owner:'Coder C6.19',purpose:'Finite large-byte diagnostic regression',pid:r.pid,executable:process.execPath,source:'probe.mjs',started,ended:new Date().toISOString(),deadlineSeconds:5,status:r.status,signal:r.signal??null,ports:[],retainedHelpers:0},null,2)+'\n');assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/continued-after-compact-refusal/);
});
test('complete two-root packet has exact mandatory files and bounded separate artifacts',()=>{
 const files=(url,p='')=>readdirSync(url,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(new URL(e.name+'/',url),p+e.name+'/'):[p+e.name]);
 assert.deepEqual(files(base).sort(),['index.json',...index.artifacts.map(f=>f.path)].sort());assert.equal(index.cases.length,8);assert.equal(index.totals.ordinaryDirectedPaths,160);assert.equal(index.totals.stationaryViews,40);assert.equal(index.totals.laneDirections,32);assert.equal(index.totals.completeRestores,16);
 for(const f of index.artifacts){const b=read(f.path);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);assert.ok(b.length<=8_000_000);}
 assert.equal(index.sourcePermissionEvaluated,false);assert.equal(index.sourceEntryBound,false);assert.deepEqual(index.sourceEvents,[]);
});
test('all original directed paths and stationary source views retain their distinct scopes',()=>{
 const template=createRoomBindingTemplateEvidence('industrial.dry-cooling-store'),identities=[];
 for(const c of index.cases){const r=json(c.caseId+'/case.json'),d=json(c.caseId+'/definition.json'),source=createRoomBindingSourceView(c.contentId);assert.deepEqual(r.ordinaryPaths.map(p=>p.originalPath),template.publicReport.paths);assert.deepEqual(d.sourceView,source);assert.deepEqual(d.templateEvidence,template);assert.deepEqual(r.source.ownedEffects,source.sourceContext.ownedEffects);assert.deepEqual(r.source.coreFindBehavior,source.authoringSourceRecord.coreFindBehavior);
  assert.equal(r.stationaryViews.length,5);assert.ok(r.stationaryViews.every(a=>a.stationary&&!a.walked));assert.ok(r.ordinaryPaths.every(p=>p.walked&&!p.stationary&&p.traceRange[1]>p.traceRange[0]));assert.equal(d.floorMapping[0].localSurfaceH,0);assert.equal(d.floorMapping[0].elevationM,c.frame.translation.h);assert.equal(d.floorMapping[0].nativeFloorIndex,0);assert.ok(d.reverseIds.every(v=>v.contentId===c.contentId&&v.nativeId.length<=96));
  for(const port of d.ports){const scoped=source.scopedPortAssociations.filter(p=>p.portId===port.portId).map(p=>p.sourceExitId);assert.deepEqual(port.sourceExitIds,scoped);assert.equal(port.matched,false);}
  identities.push({world:d.world.id,actor:d.actorId,floor:d.floorMapping[0].nativeFloorId,context:d.contextId});
 }
 for(const key of ['world','actor','floor','context'])assert.equal(new Set(identities.map(i=>i[key])).size,8);
});
test('real committed piecewise motion, quiet candidates, full-box lanes and whole-step refusals stay distinct',()=>{
 for(const c of index.cases){const r=json(c.caseId+'/case.json');for(const t of r.traces){if(!t.result.ok){assert.equal(t.result.code,'ROOM_BINDING_PORT_UNBOUND');assert.equal(t.result.motion,undefined);continue;}assert.deepEqual(t.result.actor,t.literalPublicWalk.actor);assert.deepEqual(t.result.movement,t.literalPublicWalk.movement);if(t.result.motion){const segments=t.result.motion.segments;assert.deepEqual(segments[0].from,t.actor.position);assert.deepEqual(segments.at(-1).to,t.result.actor.position);assert.equal(t.result.motion.actorRevision,t.result.actor.revision);for(let i=1;i<segments.length;i++)assert.deepEqual(segments[i-1].to,segments[i].from);assert.ok(t.independent.every(a=>a.roundClear));}else{assert.deepEqual(t.result.actor.position,t.actor.position);assert.equal(t.result.actor.revision,t.actor.revision);}}
  assert.ok(r.traces.some(t=>t.result.motion?.segments.length>1));assert.equal(r.fullOwnSideLanes.length,2);for(const lane of r.fullOwnSideLanes){assert.equal(lane.widthM,1);assert.equal(lane.heightM,2.4);assert.equal(lane.directions,2);}assert.ok(r.laneTraces.every(t=>t.actor.radiusM===.5&&t.actor.heightM===2.4&&t.exact.clear));
  assert.equal(r.restores.length,2);for(const restore of r.restores){const v=JSON.parse(read(restore.reference.path));assert.deepEqual(v.actor,restore.actor);assert.equal(v.definition.contextId,c.contextId);assert.equal(restore.completeDefinitionAndActor,true);}assert.equal(r.totals.nonzeroCandidateNoBump,r.rawNonzeroQuiet.length);
 }
});
test('historical first files and pending-root availability remain fixed',()=>{
 const first=new URL('../../source/room-library/evidence/bindings-native-first/',import.meta.url);assert.equal(index.first.files.length,10);for(const f of index.first.files){const b=readFileSync(new URL(f.path,first));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}assert.equal(ROOM_BINDING_NATIVE_AVAILABILITY.filter(v=>!v.enabled).length,15);assert.deepEqual(ROOM_BINDING_NATIVE_AVAILABILITY.filter(v=>v.enabled).map(v=>v.contentId),['TheCooling','TheTallowStore']);assert.equal(ROOM_BINDING_NATIVE_STAGE.allTransformsProved,false);assert.equal(ROOM_BINDING_NATIVE_STAGE.allPathsProved,false);
 const controls=json('controls.json');assert.ok(controls.cases.filter(c=>c.priorPreserved).length>=30);assert.equal(controls.cases.find(c=>c.kind==='opaque-and-genuine-errors').arbitraryReads,0);assert.deepEqual(controls.sourceEvents,[]);
});

test('named contact prefixes end at their final actor and exclude the restored continuation',()=>{
 function check(report,contact){
  const [begin,end]=contact.traceRange;
  assert.ok(Number.isInteger(begin)&&Number.isInteger(end)&&begin>=0&&end>begin&&end<=report.traces.length);
  const admitted=report.traces.slice(begin,end).filter(t=>t.result.ok);
  assert.ok(admitted.length>0);
  assert.deepEqual(contact.initial,report.traces[begin].actor);
  assert.deepEqual(contact.final,admitted.at(-1).result.actor);
 }
 const reports=index.cases.map(c=>json(c.caseId+'/case.json')),violations=[];let checked=0;
 for(const report of reports)for(const contact of report.contacts){checked++;try{check(report,contact);}catch(e){if(e.code!=='ERR_ASSERTION')throw e;violations.push({caseId:report.id,kind:contact.kind,traceRange:contact.traceRange,reportedRevision:contact.final.revision,lastRevision:report.traces[contact.traceRange[1]-1].result.actor?.revision});}}
 assert.equal(checked,24);assert.deepEqual(violations,[]);
 for(const report of reports){
  const contact=report.contacts.find(c=>c.kind==='sidewall-slide'),restore=report.restores.find(r=>r.kind==='contact'),next=report.traces[contact.traceRange[1]];
  assert.deepEqual(contact.final,restore.actor);
  assert.deepEqual(next.actor,restore.actor);assert.deepEqual(next.result.actor,restore.continuedActor);
  assert.notDeepEqual(restore.actor,restore.continuedActor);
  const oldRangeControl={...contact,traceRange:[contact.traceRange[0],contact.traceRange[1]+1]};
  assert.throws(()=>check(report,oldRangeControl),{code:'ERR_ASSERTION'});
 }
});
