import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createL3RoomBundle,getL3RoomBundleContext,validateL3RoomBundle,encodeL3RoomBundle,decodeL3RoomBundle,createL3RoomBundleStore,inspectRoomBundleGeometry,queryRoomBundleSegment,ROOM_BUNDLE_QUERY_PROFILES,encodeL3BundleRecipe} from 'sewer-demons-revival/room-library/bundles';
import {digestRoomData} from 'sewer-demons-revival/room-library';
import {addBundleTestBlocker as extraBlocker} from '../../tools/room-library/bundle-test-fixtures.mjs';

const bundle=createL3RoomBundle(),saved=encodeL3RoomBundle(bundle),floor=bundle.candidate.geometry.floors[0].floorId;
const ordinary=ROOM_BUNDLE_QUERY_PROFILES[0].profileId,lane=ROOM_BUNDLE_QUERY_PROFILES[1].profileId;
const segment=(candidate,from,to,profileId=ordinary)=>queryRoomBundleSegment(candidate,{from,to,bundleFloorId:floor,profileId});
const reseal=b=>{const{bundleId,...body}=b;b.bundleId='room-bundle:'+digestRoomData(body);return b;};

test('actual four-form bundle proves every directed seam and story path for separate human and full lane profiles',()=>{
  assert.equal(bundle.candidate.geometry.supports.length,20);assert.equal(bundle.candidate.geometry.blockers.length,661);
  assert.equal(bundle.evidence.seams.length,12);assert.equal(bundle.evidence.paths.length,12);
  for(const m of bundle.recipe.mates)for(const p of ROOM_BUNDLE_QUERY_PROFILES){
    const seams=bundle.evidence.seams.filter(s=>s.mateId===m.mateId&&s.profileId===p.profileId),paths=bundle.evidence.paths.filter(s=>s.mateId===m.mateId&&s.profileId===p.profileId);
    assert.equal(seams.length,2);assert.equal(paths.length,2);assert.deepEqual(seams[0].points,[...seams[1].points].reverse());
    assert.ok(seams.every(s=>s.seamPad.clear&&s.segments.every(p=>p.clear)));assert.ok(paths.every(p=>p.segments.every(s=>s.clear)));
  }
  assert.ok(bundle.evidence.paths.some(p=>p.mateId==='lime-far-drain'&&p.profileId===lane&&p.points.length>5),'full lane retains independently checked doorway elbow');
  assert.ok(bundle.candidate.reverseIds.every(r=>bundle.recipe.instances.some(i=>i.instanceId===r.instanceId&&i.geometryRef.sha256===r.geometryRef.sha256)));
  assert.equal(bundle.guarantees.nativeProviderProved,false);assert.equal(bundle.guarantees.sourcePermissionEvaluated,false);
  assert.equal(bundle.recipe.guarantees.geometryProved,false,'frozen early recipe retains its original scope');
});

test('four proper whole-bundle turns prove continuous paths on one explicit positively translated floor',()=>{
  const ids=new Set();for(const quarterTurn of [0,1,2,3]){
    const b=createL3RoomBundle({quarterTurn,translation:{x:32,y:32,h:5}});ids.add(b.bundleId);
    assert.equal(b.candidate.geometry.floors[0].surfaceH,5);assert.equal(b.evidence.paths.length,12);
    for(const i of b.candidate.instances)assert.deepEqual(i.floorMap.map(m=>[m.localSurfaceH,m.bundleSurfaceH,m.bundleFloorId]),[[0,5,b.candidate.geometry.floors[0].floorId]]);
    for(const p of b.evidence.paths)assert.ok(p.points.every(p=>p.h===5));
  }assert.equal(ids.size,4);
});

test('directed original gates, aliases, state/effect records and unsupported destinations remain data only',()=>{
  assert.equal(bundle.sourceAssociations.length,15);assert.equal(bundle.sourceAssociations.filter(a=>a.geometryStatus==='proved').length,6);
  const at=id=>bundle.sourceAssociations.find(a=>a.sourceExitId===id);
  assert.deepEqual(at('TheChokedArch:exit:1').originalExit.conditions,['not ($archCleared)']);assert.deepEqual(at('TheCounterweight:exit:0').originalExit.conditions,[]);
  assert.equal(at('TheLimeVault:exit:1').mateId,'hub-lime-return');assert.equal(at('TheLimeVault:exit:0').mateId,'lime-far-drain');
  assert.deepEqual(at('TheChokedArch:exit:2').originalExit.precedingActionEffects,['"head" "filth" 12']);
  assert.equal(bundle.recipe.sourceLedger.sourceEffects.length,950);assert.equal(bundle.recipe.protectedRelations.length,42);
  assert.equal(bundle.recipe.physicalAliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,15);
  assert.ok(bundle.sourceAssociations.every(a=>a.permissionStatus==='not-evaluated'&&!a.sourceEntryBound&&!a.effectsExecuted));
  for(const a of bundle.sourceAssociations.filter(a=>a.mateId))assert.equal(a.geometryWitnessIds.length,2);
  assert.deepEqual(bundle.sourceRouteBindings,[]);assert.deepEqual(bundle.campaignInstances,[]);
});

test('finite dry support, low choke, terminal and both unmatched planes refuse without an invented counterpart',()=>{
  const cap=id=>bundle.unavailableCapabilities.find(c=>c.capabilityId===id);
  assert.ok(cap('low-choke-standing').query.diagnosticCodes.includes('OBSTRUCTED'));assert.equal(cap('low-choke-standing').sourceExitIds.length,3);
  assert.ok(cap('drain-water').query.diagnosticCodes.includes('NO_SUPPORT'));assert.ok(cap('drain-terminal').query.diagnosticCodes.includes('OBSTRUCTED'));
  assert.deepEqual(cap('crawl-arrival').sourceExitIds,['TheCrawl:exit:0','TheCrawlCleared:exit:0']);
  assert.equal(bundle.evidence.unmatchedPorts.length,2);assert.ok(bundle.evidence.unmatchedPorts.every(p=>!p.query.clear&&p.query.diagnosticCodes.includes('NO_SUPPORT')));
  for(const p of bundle.evidence.unmatchedPorts){const i=bundle.candidate.instances.find(i=>i.instanceId===p.instanceId),port=i.ports.find(port=>port.portId===p.portId);assert.ok(segment(bundle.candidate,port.position,port.position).diagnosticCodes.includes('NO_SUPPORT'));}
});

test('one nanometre support gap refuses despite unchanged opposing planes and clear inward pads',()=>{
  const c=structuredClone(bundle.candidate),s=c.geometry.supports.find(s=>s.id==='choked-arch-approach-v1.support.collar.counterweight');s.bounds.min.x+=1e-9;
  const mate=bundle.recipe.mates[0];assert.ok(segment(c,mate.a.approachPosition,mate.a.approachPosition).clear);assert.ok(segment(c,mate.b.approachPosition,mate.b.approachPosition).clear);
  assert.ok(segment(c,mate.a.position,mate.a.position).diagnosticCodes.includes('NO_SUPPORT'));
  assert.throws(()=>inspectRoomBundleGeometry(c),e=>e.code==='BUNDLE_SEAM_UNAVAILABLE');
});

test('thin seam blocker and one nanometre full-lane headroom deficit cannot pass as human clearance',()=>{
  const m=bundle.recipe.mates[0],p=m.a.position;
  const low=extraBlocker(structuredClone(bundle.candidate),m.a.instanceId,{min:{x:p.x-1e-9,y:p.y-.5,h:p.h},max:{x:p.x+1e-9,y:p.y+.5,h:p.h+2.5}});
  assert.ok(segment(low,p,p).diagnosticCodes.includes('OBSTRUCTED'));assert.throws(()=>inspectRoomBundleGeometry(low),e=>e.code==='BUNDLE_SEAM_UNAVAILABLE');
  const overhead=extraBlocker(structuredClone(bundle.candidate),m.a.instanceId,{min:{x:p.x-.02,y:p.y-.5,h:p.h+2.4-1e-9},max:{x:p.x+.02,y:p.y+.5,h:p.h+2.5}});
  assert.equal(segment(overhead,p,p,ordinary).clear,true);assert.ok(segment(overhead,p,p,lane).diagnosticCodes.includes('OBSTRUCTED'));
  assert.throws(()=>inspectRoomBundleGeometry(overhead),e=>e.code==='BUNDLE_SEAM_UNAVAILABLE');
});

test('whole-room barrier refuses route evidence even with every standing and mating pad still clear',()=>{
  const c=extraBlocker(structuredClone(bundle.candidate),'dry-masonry-vaulted-bay-v1',{min:{x:23.5,y:13.75,h:2},max:{x:23.500000001,y:18.25,h:4.5}});
  for(const i of c.instances)for(const a of i.anchors.filter(a=>a.role==='standing'||a.anchorId===i.storyAnchorId))assert.ok(segment(c,a.position,a.position).clear,a.anchorId);
  for(const m of bundle.recipe.mates)for(const p of [m.a.position,m.a.approachPosition,m.b.approachPosition])assert.ok(segment(c,p,p,lane).clear);
  assert.throws(()=>inspectRoomBundleGeometry(c),e=>e.code==='BUNDLE_INTERNAL_PATH_UNAVAILABLE');
});

test('mating/floor/reservation constraints and deterministic work/extent budgets refuse independently of self hashes',()=>{
  for(const edit of [c=>c.mates[0].b.portId=c.mates[1].b.portId,c=>c.instances[0].ports[0].normal.x=1,c=>c.instances[0].ports[0].position.x+=1e-9,c=>c.instances[0].ports[0].clearHeightM=2,c=>c.instances[0].floorMap[0].bundleSurfaceH+=1,c=>c.instances[1].reservedZones[0].contents.push('machine')]){
    const c=structuredClone(bundle.candidate);edit(c);assert.throws(()=>inspectRoomBundleGeometry(c));
  }
  assert.throws(()=>inspectRoomBundleGeometry(bundle.candidate,{pathChecks:1}),e=>e.code==='BUNDLE_PATH_BUDGET');
  assert.throws(()=>inspectRoomBundleGeometry(bundle.candidate,{pathSegments:1}),e=>e.code==='BUNDLE_SEGMENT_BUDGET');
  assert.throws(()=>inspectRoomBundleGeometry(bundle.candidate,{coverageWork:1}),e=>e.code==='BUNDLE_COVERAGE_BUDGET');
  assert.throws(()=>createL3RoomBundle({translation:{x:200,y:16,h:2}}),e=>e.code==='BUNDLE_EXTENT');
  assert.throws(()=>createL3RoomBundle({queryLimits:{pathChecks:bundle.evidence.work.pathChecks}}),e=>e.code==='BUNDLE_TOTAL_WORK_BUDGET');
});

test('complete common decoder pins context and rejects resealed source, geometry, witness, mapping and authority changes',()=>{
  assert.equal(encodeL3RoomBundle(decodeL3RoomBundle(saved,bundle.context.contextId)),saved);
  assert.ok(Object.isFrozen(bundle.candidate.geometry.supports[0].bounds.min));assert.ok(Object.isFrozen(bundle.sourceAssociations[0].originalExit.conditions));
  for(const edit of [b=>b.candidate.geometry.blockers.pop(),b=>b.recipe.sourceLedger.sourceEffects.pop(),b=>b.sourceAssociations[0].originalExit.conditions.push('new'),b=>b.candidate.instances[0].floorMap[0].localFloorId='other',b=>b.evidence.paths[0].points[0].x+=.1,b=>b.guarantees.sourcePermissionEvaluated=true,b=>b.context.queryPolicy.support='epsilon',b=>b.context.limits.bytes*=2,b=>b.candidate.instances[1].reservedZones[0].contents.push('machine')]){
    const b=structuredClone(bundle);edit(b);assert.throws(()=>validateL3RoomBundle(reseal(b)));assert.equal(encodeL3RoomBundle(bundle),saved);
  }
  assert.throws(()=>decodeL3RoomBundle(saved,getL3RoomBundleContext({quarterTurn:1}).contextId),e=>e.code==='BUNDLE_CONTEXT');
  const detached=structuredClone(bundle);assert.equal(validateL3RoomBundle(detached).bundleId,bundle.bundleId);detached.candidate.geometry.supports.length=0;assert.equal(bundle.candidate.geometry.supports.length,20);
});

test('store shares bounded constructor/load and preserves exact accepted bytes across invalid/declined/reentrant candidates',()=>{
  let writes=0;const store=createL3RoomBundleStore({saved,persist:()=>{writes++;return false;}}),before=store.snapshot();
  assert.equal(store.load(saved).code,'PERSISTENCE_REFUSED');assert.equal(writes,1);assert.equal(store.snapshot(),before);assert.equal(store.save(),saved);
  assert.equal(store.generate({queryLimits:{pathChecks:1}}).ok,false);assert.equal(writes,1);assert.equal(store.snapshot(),before);
  const tooLarge=saved+' '.repeat(8_000_001-Buffer.byteLength(saved));assert.throws(()=>createL3RoomBundleStore({saved:tooLarge}),e=>e.code==='DATA_BUDGET');assert.equal(store.load(tooLarge).code,'DATA_BUDGET');assert.equal(store.save(),saved);
  assert.equal(createL3RoomBundleStore({saved:tooLarge.slice(0,-1)}).save(),saved,'exact8MB complete input remains admitted');
  assert.throws(()=>createL3RoomBundleStore({saved,persist:null}),e=>e.code==='BUNDLE_STORE_BINDING');assert.throws(()=>createL3RoomBundleStore({saved,contextId:null}),e=>e.code==='BUNDLE_STORE_BINDING');
  let nested;const reentrant=createL3RoomBundleStore({saved,persist:()=>{nested=reentrant.load(saved);return true;}});assert.equal(reentrant.load(saved).ok,true);assert.equal(nested.code,'REENTRANT_BUNDLE');
  let reads=0;assert.throws(()=>createL3RoomBundle({get translation(){reads++;return null;}}));assert.equal(reads,0);
});

test('rejected asynchronous persistence is refused and observed in an isolated strict child without replacing accepted bytes',()=>{
  const source=`import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createL3RoomBundleStore}from'sewer-demons-revival/room-library/bundles';const saved=readFileSync(0,'utf8');for(const persist of [async()=>true,async()=>{throw Error('test-only write failure')}]){const store=createL3RoomBundleStore({saved,persist});assert.equal(store.load(saved).code,'PERSISTENCE_REFUSED');assert.equal(store.save(),saved);}await new Promise(r=>setTimeout(r,0));console.log(JSON.stringify({continued:true,acceptedSaveUnchanged:true}));`;
  const out=execFileSync(process.execPath,['--unhandled-rejections=strict','--input-type=module','-e',source],{input:saved,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:100000});assert.deepEqual(JSON.parse(out),{continued:true,acceptedSaveUnchanged:true});
});

test('documented trusted-host limit: a throwing Promise constructor prevents observation after unchanged-save refusal',()=>{
  const source=`import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createL3RoomBundleStore}from'sewer-demons-revival/room-library/bundles';const saved=readFileSync(0,'utf8');const store=createL3RoomBundleStore({saved,persist:()=>{const promise=Promise.reject(Error('test-only-exotic-host-rejection'));Object.defineProperty(promise,'constructor',{get(){throw Error('test-only-throwing-constructor');}});return promise;}});const result=store.load(saved);assert.equal(result.code,'PERSISTENCE_FAILED');assert.equal(store.save(),saved);console.log(JSON.stringify({point:'after-refusal',code:result.code,acceptedSaveUnchanged:true}));await new Promise(r=>setTimeout(r,0));console.log('UNEXPECTED_CONTINUATION');`;
  // A bounded disposable child records an unsupported host case. No global
  // handler or Promise mutation is introduced to hide the original rejection.
  const child=spawnSync(process.execPath,['--unhandled-rejections=strict','--input-type=module','-e',source],{input:saved,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:100000});
  assert.ifError(child.error);assert.equal(child.status,1);assert.equal(child.signal,null);
  assert.deepEqual(JSON.parse(child.stdout.trim()),{point:'after-refusal',code:'PERSISTENCE_FAILED',acceptedSaveUnchanged:true});
  assert.match(child.stderr,/test-only-exotic-host-rejection/);assert.doesNotMatch(child.stdout,/UNEXPECTED_CONTINUATION/);
});

test('early fixed recipe remains exactly reproducible inside the complete artifact',()=>{
  assert.equal(Buffer.byteLength(encodeL3BundleRecipe(bundle.recipe)),1153234);
  assert.equal(digestRoomData(bundle.recipe),'eb22240e5e08ab09b0cf21b4b6b54b0916637d7d40da922cae60657f56b7f5cd');
});
