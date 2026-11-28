/** Concrete accepted C6 authoring records, still no accepted A5/native assembly. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateRoomGeometry} from 'sewer-demons-revival/room-library';
import {projectAssemblyReview,compareAssemblyReviews,renderAssemblyReport} from '../../packages/room-review/index.mjs';
import {fixture,FIXTURE_NOTICE} from './fixtures/protocol.mjs';
const good=p=>{const r=projectAssemblyReview(p);assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const codes=v=>v.diagnostics.map(d=>d.code);

test('concrete fixture sidecar bytes/hash and geometry use only C6 public data validation',()=>{
  const p=fixture(),file=p.library.geometryFiles[0],decoded=JSON.parse(file.utf8);
  assert.equal(createHash('sha256').update(file.utf8,'utf8').digest('hex'),file.sha256);
  assert.deepEqual(validateRoomGeometry(decoded),decoded);assert.equal(file.sha256,p.library.design.archetypes[0].geometryRef.sha256);
  assert.ok(!Object.hasOwn(p.library,'archetypes'));assert.equal(p.library.profile,'validated-room-library-v1');
});
test('normalized source ledger is sufficient without a redundant selected-art input',()=>{
  const p=fixture();delete p.artSelection;const v=good(p);
  assert.equal(v.evidence.design.kind,'test-only');assert.equal(v.evidence.assemblyScope,'test-only');assert.equal(v.evidence.producerGuarantees.nativeProviderProved,false);
  assert.equal(v.sourceLedger.passageDispositions.length,7);assert.equal(v.sourceLedger.sourcePassageCount,7);assert.equal(v.sourceLedger.dynamicExits.length,1);
  assert.ok(renderAssemblyReport(v).includes(FIXTURE_NOTICE));
});
for(const [name,edit,code] of [
 ['changed assembly ledger',p=>{p.assembly.sourceLedger=structuredClone(p.assembly.sourceLedger);p.assembly.sourceLedger.sourceIndexId='different';},'source_ledger_mismatch'],
 ['changed query identity',p=>{p.library.geometryFiles[0].sha256='b'.repeat(64);},'geometry_identity_mismatch'],
 ['wrong normalized alias root',p=>{p.library.aliases[0].physicalLocationId='different';},'alias_resolution_mismatch'],
 ['contradictory selected image index',p=>{p.artSelection=structuredClone(p.artSelection);p.artSelection.selected[0].image.sha256='b'.repeat(64);},'art_mismatch'],
 ['contradictory art record hash',p=>{p.artSelection=structuredClone(p.artSelection);p.artSelection.selected[0].record.sha256='b'.repeat(64);},'art_mismatch'],
 ['malformed material-profile record',p=>{p.library.design.materialProfiles[0]=null;},'invalid_library'],
 ['non-array role IDs',p=>{p.library.design.materialProfiles[0].roles={role:'test-role'};},'invalid_artifact'],
])test(`${name} preserves the previous review`,()=>{const p=fixture(),previous=good(fixture());edit(p);const r=projectAssemblyReview(p,{acceptedView:previous});assert.equal(r.ok,false);assert.equal(r.error.code,code);assert.strictEqual(r.view,previous);});
test('source-specific ports and story anchors remain separate from generic form ports',()=>{
  const p=fixture(),v=good(p),desk=v.places.find(x=>x.contentId==='FixtureDesk'),hall=v.places.find(x=>x.contentId==='FixtureHall');
  assert.equal(desk.instanceId,hall.instanceId);assert.notEqual(desk.storyAnchorId,hall.storyAnchorId);
  assert.equal(v.contentBindings.find(x=>x.contentId==='FixtureHall').portBindings[0].sourceExitId,'fixture:exit-cross');
  Object.assign(p.assembly.routeBindings[0],{status:'bound',fromInstanceId:hall.instanceId,toInstanceId:'instance:FixtureRemote',fromPortId:'near',toPortId:'near'});
  p.library.design.contentBindings.find(x=>x.contentId==='FixtureHall').portBindings=[];
  assert.ok(codes(good(p)).includes('source_port_binding_missing'));
});
test('reserved zones remain empty; populated candidates produce diagnostics without items/effects',()=>{
  const p=fixture();p.library.design.archetypes[0].reservedZones=[{zoneId:'fixture-future',role:'item-reserved',bounds:{min:{x:0,y:0,h:0},max:{x:.2,y:.2,h:.2}},contents:[]}];
  assert.ok(!codes(good(p)).includes('reserved_zone_populated'));p.library.design.archetypes[0].reservedZones[0].contents.push('not-an-item-grant');
  assert.ok(codes(good(p)).includes('reserved_zone_populated'));assert.equal(p.library.sourceLedger.sourceEffects.length,0);
});
test('ordered/repeated source conditions and preceding effects are preserved and compared, never evaluated',()=>{
  const a=fixture(),b=fixture('fixture-seed-b'),route=b.assembly.routeBindings[0];route.conditions=['original guard','original guard'];route.precedingActionEffects=['cost one','cost one','message after'];
  const before=JSON.stringify(b),v=good(b),r=v.routes.find(x=>x.routeId===route.routeId);
  assert.deepEqual(r.conditions,route.conditions);assert.deepEqual(r.precedingActionEffects,route.precedingActionEffects);assert.equal(JSON.stringify(b),before);
  assert.equal(compareAssemblyReviews(a,b).view.totals.sourceIdentityChanges,1);
});
test('C6 diagnostic producer paths/singular references and explicit physical floors survive review/export',()=>{
  const p=fixture(),v=good(p),d=v.diagnostics.find(d=>d.origin==='producer');assert.equal(d.path,'assembly.routeBindings[0]');assert.equal(d.severity,'unspecified');assert.deepEqual(d.placeIds,['place:FixtureHall']);assert.deepEqual(d.routeIds,['route:cross']);
  const i=v.instances.find(i=>i.levelId==='L9');assert.equal(i.floorBindings[0].elevationM,0);assert.ok(v.chunks.some(c=>c.chunkId===i.chunkId));
  const html=renderAssemblyReport(v);assert.ok(html.includes('Explicit local-to-physical floor'));assert.ok(html.includes('passage dispositions'));assert.ok(html.includes('Outer mating plane'));
});
test('fixed TEST-ONLY C6 bay displays query-sidecar data without A5/rendered-asset acceptance',()=>{
  // Read the adopted immutable shared component, never a moving builder checkout.
  const example=JSON.parse(readFileSync(new URL('../../tools/room-library/examples/test-only-bay.json',import.meta.url),'utf8'));
  assert.equal(example.scope,'test-only');assert.equal(example.archetype.geometryRef.sha256,'6724f386661bdb089d4baf5e6579fbe28fcad3eeca322a1a227404a83ca50dc3');
  assert.equal(createHash('sha256').update(example.geometryUTF8,'utf8').digest('hex'),example.archetype.geometryRef.sha256);
  const geometry=validateRoomGeometry(JSON.parse(example.geometryUTF8)),p=fixture();
  p.library.design.archetypes.push(example.archetype);p.library.geometryFiles.push({path:example.archetype.geometryRef.path,sha256:example.archetype.geometryRef.sha256,utf8:example.geometryUTF8,geometry});
  const v=good(p),form=v.forms.find(f=>f.archetypeId==='test-only.bay'),near=form.ports.find(port=>port.portId==='near');assert.equal(form.geometryDetails.profile,'room-aabb-flat-v1');assert.equal(near.normal.y,-1);assert.equal(near.normal.h,undefined);
  assert.equal(near.position.y,0);assert.equal(form.anchors.find(a=>a.anchorId===near.approachAnchorId).position.y,.5);
  assert.equal(form.evidence.authoredMeasurement,'query-sidecar-provided');assert.equal(form.evidence.renderedMeshIdentity,'not-supplied-to-this-review');assert.ok(codes(v).includes('reference_missing'));
});

test('malformed consumed C6 containers refuse or diagnose without throwing or replacing a prior review',()=>{
  const paths=[['library','design','materialProfiles',0],['library','design','archetypes',0],['library','design','archetypes',0,'reservedZones'],['library','design','archetypes',0,'ports'],['library','design','archetypes',0,'anchors'],['library','design','contentBindings',0,'portBindings'],['library','geometryFiles',0],['library','geometryFiles',0,'geometry','supports'],['library','geometryFiles',0,'geometry','floors'],['library','sourceLedger','artReferences',0,'passageIds'],['library','sourceLedger','artReferences',0,'interpretationLimits'],['assembly','chunks',0],['assembly','chunks',0,'floors'],['assembly','instances',0,'floorBindings'],['assembly','routeBindings',0,'conditions'],['assembly','diagnostics',0]];
  const prior=good(fixture());
  for(const path of paths)for(const value of [null,{},[],0,'bad']){
    const p=fixture();let at=p;for(const key of path.slice(0,-1))at=at[key];at[path.at(-1)]=value;
    let result;assert.doesNotThrow(()=>{result=projectAssemblyReview(p,{acceptedView:prior});},JSON.stringify(path));
    if(!result.ok)assert.strictEqual(result.view,prior);
  }
});

test('missing typed guarantees/placements refuse; unresolved chunk/floor identities stay explicit',()=>{
  const prior=good(fixture());
  for(const edit of [p=>{delete p.assembly.guarantees;},p=>{delete p.assembly.instances[0].position.h;},p=>{delete p.assembly.instances[0].geometryRef;}]){const p=fixture();edit(p);const r=projectAssemblyReview(p,{acceptedView:prior});assert.equal(r.ok,false);assert.strictEqual(r.view,prior);}
  const p=fixture();p.assembly.instances[0].chunkId='missing';assert.ok(codes(good(p)).includes('chunk_missing'));
  p.assembly.instances[0].chunkId='chunk:L1';p.assembly.instances[0].floorBindings[0].localFloorId='missing';p.assembly.instances[0].floorBindings[0].assemblyFloorId='missing';const v=good(p);assert.ok(codes(v).includes('local_floor_missing'));assert.ok(codes(v).includes('assembly_floor_missing'));
});
