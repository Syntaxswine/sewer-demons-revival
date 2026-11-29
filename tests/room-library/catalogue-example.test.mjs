import test from 'node:test';
import assert from 'node:assert/strict';
import {measuredRoomCatalogueSelection as pin,getMeasuredRoomCatalogueExample} from 'sewer-demons-revival/room-library/catalogue';
import {getReviewedRoomSetInput,digestRoomData,canonicalRoomData} from 'sewer-demons-revival/room-library';
test('fourteen-form selector binds independent original refs and one normalization',()=>{
  const {selectionId,...body}=pin;assert.equal(selectionId,'measured-catalogue-selection:'+digestRoomData(body));
  assert.equal(pin.files.length,30);assert.equal(pin.files.filter(f=>f.role==='query').length,14);assert.equal(pin.files.filter(f=>f.role==='visual-manifest').length,14);
  assert.equal(pin.artistCommit,'e8274b265adff7d8bf51fe72ac6738220ca10283');assert.equal(pin.expected.libraryBytes,4279878);
  assert.deepEqual(pin.normalizations.map(n=>[n.path,n.from,n.to]),[['/design/evidence/authoringCommit',null,pin.artistCommit]]);assert.ok(Object.isFrozen(pin.files[0].source));
});
test('actual low Gallery retains 1.90m lanes, local floor, separate outer planes and unsupported overhead landmark',()=>{
  const e=getMeasuredRoomCatalogueExample(),a=e.archetype;assert.equal(a.archetypeId,pin.example.archetypeId);assert.equal(a.ports.length,2);
  assert.ok(a.ports.every(p=>p.clearWidthM===1&&p.clearHeightM===1.9&&p.kind==='walk'));
  assert.ok(a.ports.every(p=>{const b=a.anchors.find(a=>a.anchorId===p.approachAnchorId);return b&&b.position!==p.position&&b.supportId===p.supportId;}));
  assert.equal(a.anchors.find(a=>a.anchorId==='landmark.overhead-grate').supportId,null);
  assert.equal(e.contentBindings[0].contentId,'TheGalleryOfGrates');assert.equal(e.guarantees.completeCatalogueValidated,false);
  assert.ok(Object.isFrozen(e.geometryFile.geometry.blockers));assert.equal(canonicalRoomData(getMeasuredRoomCatalogueExample()),canonicalRoomData(e));
  assert.equal(getReviewedRoomSetInput().library.design.archetypes.length,6);
});
