import test from 'node:test';
import assert from 'node:assert/strict';
import {projectAssemblyReview,compareAssemblyReviews,renderAssemblyReport} from '../../packages/room-review/index.mjs';
import {fixture,FIXTURE_NOTICE} from './fixtures/protocol.mjs';
const frozen = value => {if(value&&typeof value==='object'){for(const child of Object.values(value))frozen(child);Object.freeze(value);}return value;};
const deeplyFrozen = value => {if(value&&typeof value==='object'){assert.ok(Object.isFrozen(value));for(const child of Object.values(value))deeplyFrozen(child);}};
const codes = view => view.diagnostics.map(d=>d.code);
const good = packet => {const result=projectAssemblyReview(packet);assert.equal(result.ok,true,JSON.stringify(result.error));return result.view;};

test('labelled protocol fixture covers all nine identities without claiming production/native evidence',()=>{
  const view=good(fixture());assert.equal(view.scope,'development-room-assembly-review');assert.deepEqual(view.levels.map(l=>l.levelId),Array.from({length:9},(_,i)=>`L${i+1}`));
  assert.equal(view.totals.canonicalPlaces,6);assert.equal(view.totals.physicalInstances,3);assert.equal(view.materialProfiles.length,9);
  assert.equal(view.forms[0].evidence.demonstratedNative,'not-demonstrated-by-review');assert.ok(view.unresolved[0].reason.includes('FIXTURE'));
  assert.equal(view.levels.find(l=>l.levelId==='L8').canonicalPlaceCount,0);assert.ok(!Object.hasOwn(view,'intent'));
});
test('co-location retains passage identity and all transitive alias hops',()=>{
  const view=good(fixture()),lip=view.places.find(p=>p.contentId==='FixtureVentLip');
  assert.deepEqual(lip.aliasChain,['FixtureVentLip','FixtureVentRing','FixtureVentField']);assert.equal(lip.physicalLocationId,'FixtureVentField');
  const desk=view.places.find(p=>p.contentId==='FixtureDesk'),hall=view.places.find(p=>p.contentId==='FixtureHall');
  assert.equal(desk.instanceId,hall.instanceId);assert.notEqual(desk.contentId,hall.contentId);assert.deepEqual(desk.passageIds,['FixtureDesk','FixtureDeskAfter']);
});
test('success is detached/deeply frozen; neither input nor prior review is frozen or mutated',()=>{
  const packet=fixture(),before=JSON.stringify(packet),view=good(packet);assert.equal(JSON.stringify(packet),before);assert.equal(Object.isFrozen(packet),false);deeplyFrozen(view);
  packet.library.design.archetypes[0].ports[0].position.x=99;assert.equal(view.forms[0].ports[0].position.x,0);
  const prior=structuredClone(view),snapshot=JSON.stringify(prior);projectAssemblyReview(fixture(),{acceptedView:prior});assert.equal(Object.isFrozen(prior),false);assert.equal(JSON.stringify(prior),snapshot);
});
test('already frozen shared inputs are accepted quietly',()=>{assert.deepEqual(good(frozen(fixture())),good(fixture()));});
test('reordering independent collections and object fields gives equal projection and export',()=>{
  const packet=fixture(),original=good(packet);packet.world.levels.reverse();packet.world.routes.reverse();for(const l of packet.world.levels)l.places.reverse();
  for(const key of ['instances','placeBindings','routeBindings','diagnostics'])packet.assembly[key].reverse();
  for(const key of ['contentBindings','materialProfiles'])packet.library.design[key].reverse();packet.artSelection.selected.reverse();packet.library.design.archetypes[0].anchors.reverse();
  const review=good(packet);assert.deepEqual(review,original);assert.equal(renderAssemblyReport(review),renderAssemblyReport(original));
});
test('level filter keeps cross-level routes/endpoints and global counts; unrelated instances are omitted',()=>{
  const view=projectAssemblyReview(fixture(),{selectedLevelId:'L1'}).view;
  assert.equal(view.totals.canonicalPlaces,6);assert.deepEqual(view.places.map(p=>p.contentId),['FixtureDesk','FixtureHall','FixtureRemote']);
  assert.deepEqual(view.routes.map(r=>r.routeId),['route:cross','route:desk']);assert.equal(view.routes[0].toLevelId,'L2');assert.equal(view.instances.length,2);
  assert.equal(view.levels.length,9);assert.equal(view.totals.diagnostics,2);assert.equal(view.diagnostics.filter(d=>d.origin==='producer').length,1);
});
test('empty selected level remains explicit and has no fabricated place/route',()=>{
  const view=projectAssemblyReview(fixture(),{selectedLevelId:'L8'}).view;assert.deepEqual(view.places,[]);assert.deepEqual(view.routes,[]);assert.deepEqual(view.instances,[]);assert.equal(view.levels.length,9);
});

const invalids=[
 ['world identity mismatch',p=>{p.assembly.worldId='foreign';},'world_mismatch'],
 ['seed mismatch',p=>{p.assembly.seed='foreign';},'world_mismatch'],
 ['library mismatch',p=>{p.assembly.libraryId='foreign';},'library_mismatch'],
 ['source digest mismatch',p=>{p.library.design.catalogueDigest='design-file-self-hash';},'catalogue_mismatch'],
 ['art source digest mismatch',p=>{p.artSelection.catalogue.contentDigest='foreign';},'catalogue_mismatch'],
 ['art commit mismatch',p=>{p.library.design.artSelectionCommit='foreign';},'art_mismatch'],
 ['unknown assembly version',p=>{p.assembly.schemaVersion=2;},'invalid_assembly'],
 ['duplicate instance',p=>{p.assembly.instances.push(p.assembly.instances[0]);},'invalid_artifact'],
 ['duplicate canonical binding',p=>{p.library.design.contentBindings.push(p.library.design.contentBindings[0]);},'invalid_artifact'],
 ['missing narrative level',p=>{p.world.levels.pop();},'invalid_world'],
 ['malformed support collection',p=>{p.library.geometryFiles[0].geometry.supports={};},'invalid_artifact'],
 ['malformed support record',p=>{p.library.geometryFiles[0].geometry.supports=[null];},'invalid_artifact'],
 ['malformed measured reference',p=>{p.library.design.archetypes[0].geometryRef='not-a-reference';},'invalid_library'],
 ['missing material family',p=>{p.library.design.materialProfiles.pop();},'invalid_library'],
 ['malformed reference hash',p=>{p.artSelection.selected[0].image.sha256='bad';},'invalid_artifact'],
 ['cycle in aliases',p=>{p.library.design.contentBindings[3].physicalLocationId='FixtureVentLip';},'alias_cycle'],
 ['missing alias target',p=>{p.library.design.contentBindings[4].physicalLocationId='NoTarget';},'alias_target_missing'],
 ['malformed producer diagnostic',p=>{p.assembly.diagnostics[0].message={internal:'bad'};},'invalid_assembly'],
 ['bad diagnostic reference list',p=>{p.assembly.diagnostics[0].placeId=[];},'invalid_assembly'],
 ['nonfinite placement',p=>{p.assembly.instances[0].position.x=NaN;},'invalid_artifact'],
 ['cyclic JSON',p=>{p.cycle=p;},'invalid_artifact'],
];
for(const [name,edit,expected] of invalids)test(`${name} preserves previous accepted review and inputs`,()=>{
  const packet=fixture(),prior=structuredClone(good(fixture()));edit(packet);const result=projectAssemblyReview(packet,{acceptedView:prior});assert.equal(result.ok,false);assert.equal(result.error.code,expected);assert.strictEqual(result.view,prior);assert.equal(Object.isFrozen(prior),false);
});
for(const [name,packet] of [['absent',undefined],['null',null],['array',[]],['date',new Date(0)]])test(`${name} envelope refuses with null prior`,()=>{const result=projectAssemblyReview(packet);assert.equal(result.ok,false);assert.equal(result.view,null);});
test('unknown level and invalid prior envelope are refused',()=>{assert.equal(projectAssemblyReview(fixture(),{selectedLevelId:'L10'}).error.code,'invalid_options');assert.equal(projectAssemblyReview(fixture(),{acceptedView:{reviewVersion:9}}).error.code,'invalid_options');});
test('accessor input is refused without running it',()=>{const packet=fixture();let read=0;Object.defineProperty(packet,'trap',{enumerable:true,get(){read++;throw Error('should not execute');}});assert.equal(projectAssemblyReview(packet).error.code,'invalid_artifact');assert.equal(read,0);});
test('oversize collection and sparse array refuse before partial projection',()=>{const packet=fixture();packet.assembly.diagnostics=Array(20001).fill(null);assert.equal(projectAssemblyReview(packet).error.code,'invalid_artifact');packet.assembly.diagnostics=Array(1);assert.equal(projectAssemblyReview(packet).error.code,'invalid_artifact');});

const diagnosticCases=[
 ['missing source route binding',p=>p.assembly.routeBindings.shift(),'route_binding_missing'],
 ['missing place binding',p=>p.assembly.placeBindings.shift(),'place_binding_missing'],
 ['missing physical instance',p=>p.assembly.instances.shift(),'instance_missing'],
 ['unknown archetype',p=>{p.assembly.instances[0].archetypeId='missing';},'archetype_missing'],
 ['missing selected art',p=>{p.library.design.archetypes[0].referenceContentIds.push('missing');},'reference_missing'],
 ['missing measured reference',p=>{p.library.design.archetypes[0].geometryRef=null;},'measurement_missing'],
 ['missing inward approach anchor',p=>{p.library.design.archetypes[0].ports[0].approachAnchorId='missing';},'approach_anchor_missing'],
 ['missing local anchor',p=>{p.assembly.placeBindings[0].storyAnchorId='missing';},'anchor_missing'],
 ['split physical alias',p=>{p.assembly.placeBindings[1].instanceId='instance:FixtureRemote';},'co_location_split'],
 ['retained gate changed',p=>{p.assembly.routeBindings[0].gateId=null;},'gate_identity_mismatch'],
 ['retained passage changed',p=>{p.assembly.placeBindings[1].passageIds=['WrongPassage'];},'source_identity_mismatch'],
 ['reserved anchor populated',p=>{p.library.design.archetypes[0].anchors[1].itemId='not-yet';},'reserved_anchor_populated'],
 ['declared support unresolved',p=>{p.library.geometryFiles[0].geometry.supports=[];},'support_unresolved'],
 ['port reference missing',p=>{Object.assign(p.assembly.routeBindings[0],{fromInstanceId:'instance:FixtureHall',fromPortId:'missing'});},'port_missing'],
 ['changed route endpoint',p=>{p.assembly.routeBindings[0].fromPlaceId='place:FixtureDesk';},'route_endpoint_mismatch'],
 ['bound endpoint without a port',p=>{Object.assign(p.assembly.routeBindings[0],{status:'bound',fromInstanceId:'instance:FixtureHall'});},'route_port_unbound'],
 ['false route co-location',p=>{p.assembly.routeBindings[0].status='co-located';},'route_co_location_conflict'],
 ['missing source provenance',p=>{p.assembly.routeBindings[0].sourceExitId=null;},'route_provenance_missing'],
];
for(const [name,edit,expected] of diagnosticCases)test(`${name} stays visible as a diagnostic, not an invented connection`,()=>{const packet=fixture();edit(packet);const view=good(packet);assert.ok(codes(view).includes(expected),JSON.stringify(view.diagnostics));assert.ok(codes(view).includes('producer-fixture-only'));assert.equal(view.levels.length,9);});
test('extra route diagnostic is retained without silently dropping the unknown route row',()=>{const packet=fixture();packet.assembly.routeBindings.push({...packet.assembly.routeBindings[0],routeId:'unknown-route',status:'unbound',gateId:null});const view=good(packet);assert.ok(codes(view).includes('route_unknown'));assert.equal(view.routes.length,4);});

test('seed comparison reports placement variation and stable source identities without generating',()=>{
  const a=fixture(),b=fixture('fixture-seed-b'),before=JSON.stringify([a,b]);const result=compareAssemblyReviews(a,b);assert.equal(result.ok,true);assert.equal(result.view.totals.changes,6);assert.equal(result.view.totals.sourceIdentityChanges,0);assert.equal(JSON.stringify([a,b]),before);deeplyFrozen(result.view);
  assert.deepEqual(compareAssemblyReviews(a,a).view.changes,[]);assert.equal(compareAssemblyReviews(a,b,{selectedLevelId:'L1'}).view.changes.length,2);
});
test('comparison refuses incompatible identities and conflicting library body without replacing a prior review',()=>{
  const a=fixture(),b=fixture('fixture-seed-b'),prior=good(a);b.assembly.assemblerVersion='different';assert.strictEqual(compareAssemblyReviews(a,b,{acceptedView:prior}).view,prior);
  assert.equal(compareAssemblyReviews(a,b).error.code,'incompatible_comparison');b.assembly.assemblerVersion=a.assembly.assemblerVersion;b.library.design.archetypes[0].revision=2;assert.equal(compareAssemblyReviews(a,b).error.code,'library_identity_conflict');
});
test('comparison flags changed retained source passages rather than calling it seed variation',()=>{const a=fixture(),b=fixture('fixture-seed-b');b.world.levels[0].places[0].passageIds=['ChangedSource'];const result=compareAssemblyReviews(a,b);assert.equal(result.ok,true);assert.equal(result.view.totals.sourceIdentityChanges,1);});
test('inspection, comparison and export consume no RNG, clock, storage or host effects',()=>{
  const packet=fixture(),other=fixture('fixture-seed-b'),original=JSON.stringify(packet),oldRandom=Math.random,oldDate=globalThis.Date;
  try {Math.random=()=>{throw Error('RNG consumed');};globalThis.Date=class {constructor(){throw Error('Clock consumed');}static now(){throw Error('Clock consumed');}};
    const a=projectAssemblyReview(packet),b=projectAssemblyReview(packet);assert.deepEqual(a,b);assert.equal(compareAssemblyReviews(packet,other).ok,true);assert.equal(renderAssemblyReport(a.view),renderAssemblyReport(b.view));
  }finally {Math.random=oldRandom;globalThis.Date=oldDate;}
  assert.equal(JSON.stringify(packet),original);
});
test('static report escapes hostile source/diagnostic/reference strings and has no external resource or action',()=>{
  const packet=fixture(),attack='</style><script>alert("unsafe")</script><img src="https://bad.invalid/x" onerror="oops">';
  packet.world.levels[0].title=attack;packet.assembly.diagnostics[0].message=attack;packet.artSelection.selected[0].image.path=attack;packet.library.design.relations[0].reason=attack;
  const report=renderAssemblyReport(good(packet));assert.ok(report.startsWith('<!doctype html>'));assert.ok(report.endsWith('</html>\n'));assert.ok(report.includes('&lt;script&gt;'));assert.ok(!report.includes('<script'));assert.ok(!report.includes('<img'));assert.ok(!report.includes('<form'));assert.ok(!report.includes('<button'));assert.ok(!report.includes('src="https://'));assert.ok(report.includes('default-src'));
  assert.ok(report.includes('FixtureDeskAfter'));assert.ok(report.includes('not-demonstrated-by-review'));assert.ok(report.includes(FIXTURE_NOTICE));
});
test('comparison export is standalone and malformed review scope is rejected',()=>{const result=compareAssemblyReviews(fixture(),fixture('fixture-seed-b'));assert.ok(renderAssemblyReport(result.view).includes('Seed comparison'));assert.throws(()=>renderAssemblyReport({reviewVersion:1,scope:'player-overmap'}),TypeError);});

test('an invented prior marker is not an accepted review envelope',()=>{assert.equal(projectAssemblyReview(fixture(),{acceptedView:{reviewVersion:1,scope:'development-room-assembly-review'}}).error.code,'invalid_options');});

test('mating plane and inward anchor remain separate declared review data, never a walkable-exit claim',()=>{const view=good(fixture()),port=view.forms[0].ports[0],anchor=view.forms[0].anchors.find(a=>a.anchorId===port.approachAnchorId);assert.equal(port.position.y,-1);assert.equal(anchor.position.y,-.5);assert.equal(view.routes[0].status,'unbound');const html=renderAssemblyReport(view);assert.ok(html.includes('Outer mating plane'));assert.ok(html.includes('Inward approach anchor'));});

test('seed comparison marks changed authored endpoints and removed authored connections as source drift',()=>{
  const a=fixture(),b=fixture('fixture-seed-b');b.world.routes[0].fromPlaceId='place:FixtureDesk';
  assert.equal(compareAssemblyReviews(a,b).view.totals.sourceIdentityChanges,1);
  b.world.routes.shift();b.assembly.routeBindings.shift();
  assert.equal(compareAssemblyReviews(a,b).view.changes.find(c=>c.id==='route:cross').sourceIdentityChanged,true);
});
test('an added generated connector is a reported variation, not an invented authored exit',()=>{
  const a=fixture(),b=fixture('fixture-seed-b');b.world.routes.push({routeId:'fixture:generated',fromPlaceId:'place:FixtureHall',toPlaceId:'place:FixtureRemote',kind:'physical',gateId:null});
  b.assembly.routeBindings.push({...b.assembly.routeBindings[0],routeId:'fixture:generated',status:'unbound',gateId:null,sourceExitId:null,generatedProvenance:{profile:'fixture-only',connectorId:'fixture:new'}});
  const change=compareAssemblyReviews(a,b).view.changes.find(c=>c.id==='fixture:generated');assert.equal(change.sourceIdentityChanged,false);assert.equal(change.after.status,'unbound');
});
