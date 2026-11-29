import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedRoomSetSelection,getReviewedRoomSetExample,reviewedRoomSelection,getReviewedRoomInput,digestRoomData,canonicalRoomData} from 'sewer-demons-revival/room-library';
const pin=reviewedRoomSetSelection;
test('six-form opt-in selection pins fourteen separate original files and one permitted normalization',()=>{
  assert.equal(pin.profile,'room-reviewed-set-selection-v1');assert.equal(pin.files.length,14);
  assert.equal(pin.artistCommit,'039e34279b46198ccece42509cb9c270e1414afe');assert.equal(pin.expected.counts.measuredForms,6);assert.equal(pin.expected.counts.protectedRelations,42);
  assert.equal(pin.files.filter(f=>f.role==='query').length,6);assert.equal(pin.files.filter(f=>f.role==='visual-manifest').length,6);
  assert.deepEqual(pin.normalizations.map(n=>[n.path,n.from,n.to]),[['/design/evidence/authoringCommit',null,pin.artistCommit]]);
  const {selectionId,...body}=pin;assert.equal(selectionId,'room-reviewed-set-selection:'+digestRoomData(body));assert.ok(Object.isFrozen(pin.files[0].source));
});
test('actual Counterweight example retains local floor, supported inward approach and separate outer plane',()=>{
  const e=getReviewedRoomSetExample();assert.equal(e.scope,'actual-form-interface-only');assert.equal(e.selectionId,pin.selectionId);
  assert.equal(e.archetype.archetypeId,'old-drain.counterweight-side');assert.equal(e.geometryFile.sha256,'cce5cb6936dd1e0d18d75e83fafcd489e4f75eb01de735578d70ef9b77f3479f');
  assert.deepEqual(e.geometryFile.geometry.floors,[{floorId:'floor.counterweight-side',surfaceH:0}]);
  const port=e.archetype.ports[0],approach=e.archetype.anchors.find(a=>a.anchorId===port.approachAnchorId);
  assert.equal(port.position.x,1.75);assert.equal(approach.position.x,1.2);assert.equal(port.clearHeightM,2.4);assert.equal(port.clearWidthM,1);
  assert.equal(e.contentBinding.contentId,'TheCounterweight');assert.equal(e.guarantees.completeSetValidated,false);assert.equal(e.guarantees.sourceEntryBound,false);
  assert.ok(e.archetype.reservedZones.every(z=>z.contents.length===0));assert.ok(Object.isFrozen(e.geometryFile.geometry.blockers));
  assert.equal(canonicalRoomData(getReviewedRoomSetExample()),canonicalRoomData(e));
});
test('new opt-in interface does not replace the old single-vault input or native authority',()=>{
  assert.notEqual(pin.selectionId,reviewedRoomSelection.selectionId);assert.equal(reviewedRoomSelection.artistCommit,'1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b');
  assert.equal(getReviewedRoomInput().library.design.archetypes.length,1);
});
