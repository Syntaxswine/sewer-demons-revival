import test from 'node:test';
import assert from 'node:assert/strict';
import {roomCatalogueNativeSpec,getRoomCatalogueNativeIdentity,CATALOGUE_NATIVE_AVAILABILITY,CATALOGUE_NATIVE_EXAMPLE} from '../../packages/room-library/catalogue-native-spec.mjs';
import {getMeasuredRoomCatalogueInput} from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
const supplied={archetypeId:CATALOGUE_NATIVE_EXAMPLE,quarterTurn:1,translation:{x:16,y:16,h:2}},spec=roomCatalogueNativeSpec(supplied);
test('new native identity binds fixed complete v10 and the unchanged core without adopting thirteen other forms',()=>{
 const id=getRoomCatalogueNativeIdentity(),input=getMeasuredRoomCatalogueInput();assert.equal(id.forms.length,14);assert.equal(id.inputId,input.artifactId);assert.equal(id.libraryId,input.library.libraryId);assert.equal(id.catalogueContext.contextId,input.context.contextId);assert.equal(id.engineIdentity.archiveSHA256,'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');assert.equal(id.body.heightM,1.75);assert.equal(id.body.radiusM,.25);assert.ok(Object.isFrozen(id.forms));
 assert.equal(CATALOGUE_NATIVE_AVAILABILITY.filter(a=>a.enabled).length,1);for(const a of CATALOGUE_NATIVE_AVAILABILITY.filter(a=>!a.enabled))assert.throws(()=>roomCatalogueNativeSpec({archetypeId:a.archetypeId}),e=>e.code==='CATALOGUE_NATIVE_EVIDENCE_PENDING');
});
test('physical Gallery and separate AreaGrate source view retain one explicit local-to-native floor',()=>{
 assert.deepEqual(spec.localArtifact.sourceContext.contentBindings.map(b=>[b.contentId,b.storyAnchorId]),[['TheAreaGrate','story.area-grate'],['TheGalleryOfGrates','story.centre']]);assert.equal(spec.floorMapping.length,1);assert.deepEqual(spec.floorMapping.map(f=>[f.localSurfaceH,f.elevationM,f.nativeFloorIndex]),[[0,2,0]]);assert.equal(spec.world.floors.length,1);assert.deepEqual(spec.world.entities,[]);assert.deepEqual(spec.world.links,[]);
 assert.ok(spec.ports.every(p=>p.clearWidthM===1&&p.clearHeightM===1.9&&!p.sourceEntryBound&&!p.matched));assert.equal(spec.anchors.find(a=>a.anchorId==='landmark.overhead-grate').supportId,null);
});
test('proper transform, native IDs and every source/surface reverse mapping remain explicit',()=>{
 assert.deepEqual(spec.anchors.find(a=>a.anchorId==='approach.catch-return').position,{x:21.45,y:16,h:2});assert.equal(new Set(spec.reverseIds.map(r=>r.nativeId)).size,spec.reverseIds.length);assert.ok(spec.reverseIds.every(r=>r.nativeId.length<=96&&r.geometryRef.sha256===spec.source.geometryRef.sha256));
 for(const kind of ['source-element','support','blocker']){const original=kind==='source-element'?spec.localArtifact.queryFile.geometry.sourceElements:spec.localArtifact.queryFile.geometry[kind==='support'?'supports':'blockers'];assert.equal(spec.reverseIds.filter(r=>r.kind===kind).length,original.length);}
 assert.ok(spec.queryGeometry.supports.every(s=>spec.reverseIds.some(r=>r.nativeId===s.id&&r.kind==='support')&&s.sourceIds.every(id=>spec.reverseIds.some(r=>r.nativeId===id&&r.kind==='source-element'))));assert.equal(canonicalRoomData(roomCatalogueNativeSpec(supplied)),canonicalRoomData(spec));
});
test('native spec refuses unknown, improper or unsupported requests and identity-binds bounded work limits',()=>{
 for(const value of [{archetypeId:'unknown'},{quarterTurn:-1},{translation:{x:-32,y:16,h:2}},{scale:2},{queryLimits:1},{queryLimits:null},{queryLimits:{pathChecks:4097}},{queryLimits:{coverageWork:5_000_001}}])assert.throws(()=>roomCatalogueNativeSpec(value));
 const limited=roomCatalogueNativeSpec({...supplied,queryLimits:{pathChecks:1}});assert.notEqual(limited.contextId,spec.contextId);assert.equal(limited.limits.pathChecks,1);
});
test('selected local evidence is complete without embedding the full6.9MB input or granting source authority',()=>{
 assert.equal(spec.localArtifact.archetypeId,CATALOGUE_NATIVE_EXAMPLE);assert.equal(spec.localArtifact.artifactId,spec.source.localArtifactId);assert.equal(spec.localArtifact.sourceContextDigest,spec.source.sourceContextDigest);assert.ok(Buffer.byteLength(canonicalRoomData(spec))<1_000_000);assert.ok(!Object.hasOwn(spec,'input'));assert.ok(!Object.hasOwn(spec,'library'));assert.equal(spec.guarantees.sourcePermissionEvaluated,false);assert.equal(spec.guarantees.sourceEntryBound,false);assert.ok(spec.reservedZones.every(z=>z.contents.length===0));
});
