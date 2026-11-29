/** Real accepted C6.1 producer data; its two rectangles remain TEST-ONLY. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRoomLibrary,validateRoomAssembly,assembleCampaignRooms} from 'sewer-demons-revival/room-library';
import {projectAssemblyReview,compareAssemblyReviews,renderAssemblyReport} from '../../packages/room-review/index.mjs';
import {loadFixedC6Fixture} from '../../tools/room-review/c6-fixture-input.mjs';
import {fixture} from './fixtures/protocol.mjs';
const {packet,producerReport}=loadFixedC6Fixture();
const context={world:packet.world,library:packet.library};
const variant={...context,assembly:assembleCampaignRooms({...context,seed:'variation-0'})};
const good=(p=packet,options)=>{const r=projectAssemblyReview(p,options);assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const view=good();
const codes=v=>v.diagnostics.map(d=>d.code);

test('unchanged fixed C6 triple passes its public validators and projects despite distinct world/assembly seeds',()=>{
  const before=JSON.stringify(packet);
  validateRoomLibrary(packet.library);validateRoomAssembly(packet.assembly,context);
  assert.equal(packet.world.seed,'c6-fixture-world');assert.equal(packet.assembly.seed,'c6-fixture-assembly');
  const v=good();assert.equal(v.identity.worldSeed,packet.world.seed);assert.equal(v.identity.assemblySeed,packet.assembly.seed);
  assert.equal(v.identity.worldId,packet.world.worldId);assert.equal(Object.hasOwn(v.identity,'seed'),false);
  assert.equal(JSON.stringify(packet),before);assert.equal(Object.isFrozen(packet.assembly),false);
});
test('complete C6 accounting retains all nine levels, references, dispositions, source exits, dynamic exits and diagnostics',()=>{
  assert.equal(view.totals.sourceReferences,187);assert.equal(view.totals.canonicalPlaces,187);
  assert.equal(view.totals.sourceDispositionsDeclared,245);assert.equal(view.sourceLedger.sourcePassageCount,245);
  assert.equal(view.totals.sourceExits,688);assert.equal(view.totals.dynamicExits,42);assert.equal(view.sourceLedger.sourceEffectCount,950);
  assert.equal(view.totals.sourcePassages,205);assert.equal(view.totals.campaignRoutes,544);assert.equal(view.routes.length,544);
  assert.equal(view.sourceLedger.artReferences.length,187);assert.equal(view.sourceLedger.sourceExits.length,688);
  assert.deepEqual(view.levels.map(l=>({levelId:l.levelId,sourcePlaces:l.canonicalPlaceCount,boundPlaces:l.boundPlaceCount,outgoing:l.outgoingRouteCounts})),producerReport.perLevel);
  assert.deepEqual(view.sourceLedger.protectedBundles,packet.library.sourceLedger.protectedBundles);
  assert.equal(view.sourceLedger.generationPolicyDigest,packet.library.sourceLedger.generationPolicyDigest);
  const supplied=view.diagnostics.filter(d=>d.origin==='producer');assert.equal(supplied.length,770);
  for(const d of packet.assembly.diagnostics)assert.ok(supplied.some(x=>x.code===d.code&&x.path===d.path&&x.message===d.message));
  assert.deepEqual([...new Set(view.diagnostics.filter(d=>d.origin==='projection').map(d=>d.code))].sort(),['place_unbound','route_unbound']);
});
test('actual co-location chains preserve narrative identities rather than assigning extra physical rooms',()=>{
  const mouth=view.places.find(p=>p.contentId==='TheVentMouth');
  assert.deepEqual(mouth.aliasChain,['TheVentMouth','TheNineVents','TheVentField']);assert.equal(mouth.instanceId,null);
  assert.equal(view.places.filter(p=>p.status==='bound').length,2);assert.equal(view.instances.length,2);
  assert.equal(view.evidence.design.kind,'test-only');assert.equal(view.evidence.producerGuarantees.nativeProviderProved,false);
  assert.equal(view.forms[0].archetypeId,'test-only.bay');assert.equal(view.forms[0].evidence.renderedMeshIdentity,'not-supplied-to-this-review');
});
test('both directed query paths retain exact point order, declared route kind and common floor',()=>{
  const bound=view.routes.filter(r=>r.status==='bound');assert.equal(bound.length,2);
  for(const route of bound){const input=packet.assembly.routeBindings.find(r=>r.routeId===route.routeId);
    assert.deepEqual(structuredClone(route.geometryPath),input.geometryPath);assert.equal(route.physicalFloorId,input.physicalFloorId);assert.equal(route.bindingKind,input.kind);
    assert.equal(route.geometryPath.length,5);assert.ok(Object.isFrozen(route.geometryPath));assert.notStrictEqual(route.geometryPath,input.geometryPath);
  }
  assert.deepEqual(bound[0].geometryPath,[...bound[1].geometryPath].reverse());
  for(const route of view.routes.filter(r=>r.status!=='bound')){assert.deepEqual(route.geometryPath,[]);assert.equal(route.physicalFloorId,null);}
});
test('query endpoints resolve the actual instance chunk and declared local/common floor mappings',()=>{
  for(const route of view.routes.filter(r=>r.status==='bound'))for(const side of ['from','to']){
    const endpoint=route.queryEndpoints[side],instance=packet.assembly.instances.find(i=>i.instanceId===route[`${side}InstanceId`]);
    const chunk=packet.assembly.chunks.find(c=>c.chunkId===instance.chunkId);
    assert.equal(endpoint.instanceId,instance.instanceId);assert.equal(endpoint.chunkId,instance.chunkId);
    assert.deepEqual(structuredClone(endpoint.floorBindings),instance.floorBindings.filter(f=>f.assemblyFloorId===route.physicalFloorId));
    assert.deepEqual(structuredClone(endpoint.chunkFloor),chunk.floors.find(f=>f.floorId===route.physicalFloorId));
    assert.equal(route.queryEndpoints.from.chunkId,route.queryEndpoints.to.chunkId);
  }
});
test('filtering retains relevant cross-level query endpoint context and complete global ledgers',()=>{
  for(const levelId of ['L2','L3']){const filtered=good(packet,{selectedLevelId:levelId});assert.equal(filtered.levels.length,9);assert.equal(filtered.sourceLedger.artReferences.length,187);
    for(const route of filtered.routes)for(const endpoint of Object.values(route.queryEndpoints))if(endpoint){assert.ok(filtered.instances.some(i=>i.instanceId===endpoint.instanceId));assert.ok(filtered.chunks.some(c=>c.chunkId===endpoint.chunkId));}
  }
  assert.equal(good(packet,{selectedLevelId:'L3'}).routes.filter(r=>r.geometryPath.length).length,2);
});
test('same retained world with a different actual assembly seed compares without rewriting either artifact',()=>{
  const before=JSON.stringify(packet);validateRoomAssembly(variant.assembly,context);
  assert.equal(variant.world.worldId,packet.world.worldId);assert.equal(variant.world.seed,packet.world.seed);assert.notEqual(variant.assembly.seed,packet.assembly.seed);
  assert.equal(variant.assembly.assemblyId,'assembly:c77af24259c59b4975517e5e8b7f81a76511f705abfdfa7c5ca001a6c2a2de8f');
  const compare=compareAssemblyReviews(packet,variant);assert.equal(compare.ok,true,JSON.stringify(compare.error));
  assert.equal(compare.view.left.identity.worldSeed,compare.view.right.identity.worldSeed);assert.notEqual(compare.view.left.identity.assemblySeed,compare.view.right.identity.assemblySeed);
  assert.deepEqual(compare.view.totals,{changes:10,sourceIdentityChanges:0});assert.equal(compare.view.changes.filter(c=>c.kind==='place').length,2);
  assert.equal(compare.view.changes.filter(c=>c.kind==='route').length,8);assert.equal(JSON.stringify(packet),before);
  assert.deepEqual(assembleCampaignRooms({...context,seed:'variation-0'}),variant.assembly);
  for(const i of variant.assembly.instances){const recorded=producerReport.variations[0].instances.find(x=>x.physicalLocationId===i.physicalLocationId);assert.deepEqual(i.position,recorded.position);assert.equal(i.quarterTurn,recorded.quarterTurn);}
});
test('true world refusal preserves the exact accepted review in both projection and comparison',()=>{
  const foreign=structuredClone(packet);foreign.assembly.worldId='world:foreign';
  const a=projectAssemblyReview(foreign,{acceptedView:view}),b=compareAssemblyReviews(packet,foreign,{acceptedView:view});
  for(const r of [a,b]){assert.equal(r.ok,false);assert.equal(r.error.code,'world_mismatch');assert.strictEqual(r.view,view);}
});
test('malformed query path/floor records refuse without replacing or mutating an accepted review',()=>{
  for(const edit of [r=>{r.geometryPath=null;},r=>{r.geometryPath=[{x:1,y:2}];},r=>{r.physicalFloorId=7;},r=>{r.kind='teleport';}]){
    const p=fixture();edit(p.assembly.routeBindings[0]);const before=JSON.stringify(p);
    const r=projectAssemblyReview(p,{acceptedView:view});assert.equal(r.ok,false);assert.strictEqual(r.view,view);assert.equal(JSON.stringify(p),before);
  }
});
test('missing/mismatched query references stay visible as diagnostics without certifying the path',()=>{
  // Deliberately altered review candidates, NOT C6-validator-accepted assemblies.
  const p=structuredClone(packet),route=p.assembly.routeBindings.find(r=>r.status==='bound');route.physicalFloorId='floor:missing';
  let v=good(p);assert.ok(codes(v).includes('query_floor_unresolved'));assert.equal(v.routes.find(r=>r.routeId===route.routeId).physicalFloorId,'floor:missing');
  p.assembly.instances[0].chunkId='chunk:missing';v=good(p);assert.ok(codes(v).includes('query_chunk_mismatch'));assert.ok(codes(v).includes('chunk_missing'));
  route.geometryPath=[];v=good(p);assert.ok(codes(v).includes('query_path_missing'));assert.ok(codes(v).includes('query_floor_without_path'));
});
test('path changes are explicit comparison data rather than source mutation or movement authority',()=>{
  const p=structuredClone(packet);p.assembly.routeBindings.find(r=>r.status==='bound').geometryPath[1].x+=.1;
  const r=compareAssemblyReviews(packet,p);assert.equal(r.ok,true);assert.equal(r.view.changes.length,1);assert.equal(r.view.totals.sourceIdentityChanges,0);
  assert.match(r.view.left.evidence.queryWitnessMeaning,/not SDK movement/);
});
test('repeated actual-fixture projection/comparison/export uses no clock or RNG and changes no inputs',()=>{
  const before=JSON.stringify(packet),oldRandom=Math.random,oldDate=globalThis.Date;
  try{Math.random=()=>{throw Error('RNG consumed');};globalThis.Date=class{constructor(){throw Error('Clock consumed');}static now(){throw Error('Clock consumed');}};
    const a=good(),b=good();assert.deepEqual(a,b);assert.equal(renderAssemblyReport(a),renderAssemblyReport(b));
    const first=compareAssemblyReviews(packet,variant),second=compareAssemblyReviews(packet,variant);assert.deepEqual(first,second);assert.equal(first.ok,true);
  }finally{Math.random=oldRandom;globalThis.Date=oldDate;}
  assert.equal(JSON.stringify(packet),before);
});
test('full offline text report includes both seeds and every retained source-exit/reference identity, without active content',()=>{
  const html=renderAssemblyReport(view);assert.ok(html.includes('World seed (retained campaign)'));assert.ok(html.includes('Assembly seed (physical layout)'));
  assert.ok(html.includes('c6-fixture-world'));assert.ok(html.includes('c6-fixture-assembly'));assert.ok(html.includes('Schema/ledger fixture only'));
  assert.ok(html.includes('Declared query witnesses'));assert.ok(html.includes('not movement traces'));assert.ok(html.includes('test-only.bay'));
  for(const ref of view.sourceLedger.artReferences)assert.ok(html.includes(ref.image.sha256));
  for(const record of view.sourceLedger.sourceExits)assert.ok(html.includes(record.exitId));
  for(const record of view.sourceLedger.dynamicExits)assert.ok(html.includes(record.exitId));
  assert.ok(!/<(?:script|img|iframe|form|button)\b/i.test(html));assert.ok(!/\s(?:src|href)\s*=/i.test(html));
});
test('new seed and query floor/endpoint text is escaped in offline export',()=>{
  const p=fixture(),attack='</td><img src="unsafe" onerror="bad">';p.assembly.seed=attack;
  Object.assign(p.assembly.routeBindings[0],{geometryPath:[{x:0,y:0,h:0}],physicalFloorId:attack,fromInstanceId:p.assembly.instances[0].instanceId});
  const html=renderAssemblyReport(good(p));assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes('World seed (retained campaign)'));
});
