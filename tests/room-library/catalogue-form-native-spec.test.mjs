import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getRoomCatalogueFormsNativeIdentity,roomCatalogueFormNativeSpec,CATALOGUE_FORMS_NATIVE_AVAILABILITY,CATALOGUE_FORMS_NATIVE_EXAMPLE,CATALOGUE_FORMS_NATIVE_COVERAGE,CATALOGUE_FORMS_NATIVE_STAGE} from '../../packages/room-library/catalogue-form-native-spec.mjs';
import {roomCatalogueNativeSpec,CATALOGUE_NATIVE_EXAMPLE} from '../../packages/room-library/catalogue-native-spec.mjs';
import {getMeasuredRoomCatalogueInput,createMeasuredRoomCatalogueDescriptor} from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {auditCatalogueFormTransform,auditFormSegment} from '../../tools/room-library/catalogue-form-native-audit.mjs';
const spec=roomCatalogueFormNativeSpec({quarterTurn:1,translation:{x:16,y:16,h:2}});
test('distinct general-form identity binds the complete fixed-v10 public descriptor, not future input',()=>{
 const identity=getRoomCatalogueFormsNativeIdentity(),input=getMeasuredRoomCatalogueInput();assert.equal(identity.forms.length,14);assert.equal(identity.inputId,input.artifactId);assert.equal(identity.libraryId,input.library.libraryId);assert.equal(identity.sourceLedgerDigest,digestRoomData(input.library.sourceLedger));assert.deepEqual(identity.catalogueDescriptor,createMeasuredRoomCatalogueDescriptor());assert.equal(spec.source.descriptorId,identity.catalogueDescriptor.artifactId);assert.ok(Object.isFrozen(identity.catalogueDescriptor.forms));assert.equal(spec.engineIdentity.archiveSHA256,'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
});
test('current fourteen-form availability is separate from historical FIRST and the unchanged Gallery entry',()=>{
 assert.equal(CATALOGUE_FORMS_NATIVE_AVAILABILITY.length,14);assert.ok(CATALOGUE_FORMS_NATIVE_AVAILABILITY.every(x=>x.enabled&&x.code==='INSTALLED_FORM_EVIDENCE'));
 assert.equal(CATALOGUE_FORMS_NATIVE_COVERAGE.properTransforms,56);assert.equal(CATALOGUE_FORMS_NATIVE_STAGE.otherForms,'pending-first-review');assert.equal(CATALOGUE_FORMS_NATIVE_STAGE.nativeMatrixComplete,false);
 const gallery=roomCatalogueNativeSpec();assert.equal(gallery.source.archetypeId,CATALOGUE_NATIVE_EXAMPLE);assert.notEqual(gallery.profile,spec.profile);assert.notEqual(gallery.contextId,spec.contextId);assert.throws(()=>roomCatalogueNativeSpec({archetypeId:CATALOGUE_FORMS_NATIVE_EXAMPLE}),e=>e.code==='CATALOGUE_NATIVE_EVIDENCE_PENDING');
});
test('Till and Wheel remain distinct directed source records at a single unbound LAF seam',()=>{
 assert.equal(spec.ports.length,1);assert.deepEqual(spec.ports[0].sourceExitIds,['TheLostAndFound:exit:0','TheLostAndFound:exit:1']);const context=spec.localArtifact.sourceContext;
 assert.deepEqual(context.sourceExits.filter(e=>e.fromContentId==='TheLostAndFound').map(e=>[e.exitId,e.toContentId]),[['TheLostAndFound:exit:0','TheTill'],['TheLostAndFound:exit:1','TheWheel']]);
 assert.equal(context.sourceExits.length,4);assert.deepEqual(context.sourceEffects.map(e=>[e.effectId,e.source,e.trigger,e.conditions]),[['TheLostAndFound:effect:0','$keeperTalked to true','action',['not $keeperTalked']]]);
 assert.equal(spec.source.sourcePassagesDigest,digestRoomData(spec.sourcePassages));assert.deepEqual(spec.sourcePassages.map(p=>p.passageId),['TheWheel','TheLostAndFound','TheTill']);assert.equal(spec.sourcePassages.find(p=>p.passageId==='TheLostAndFound').source.bodyDigest,'7ffae09bf14f22bc24e3b8e3b3ab16a75b7b9d86220b7a1847ae827636cbd78b');
 assert.equal(spec.ports[0].matched,false);assert.equal(spec.ports[0].sourcePermissionEvaluated,false);assert.equal(spec.ports[0].sourceEntryBound,false);assert.ok(!context.contentBindings.some(b=>b.contentId==='TheQuietStalls'));
});
test('new spec has complete proper metre transforms and reverse IDs, with2.4m lane and explicit local floor0',()=>{
 for(const quarterTurn of[0,1,2,3]){const d=roomCatalogueFormNativeSpec({quarterTurn});const checked=auditCatalogueFormTransform(d);assert.equal(checked.boxes,368);assert.equal(d.ports[0].clearWidthM,1);assert.equal(d.ports[0].clearHeightM,2.4);assert.deepEqual(d.floorMapping.map(m=>[m.localSurfaceH,m.nativeFloorIndex,m.elevationM]),[[0,0,2]]);assert.ok(d.reverseIds.every(r=>r.nativeId.length<=96&&r.nativeId.startsWith('rcfn.')));assert.equal(new Set(d.reverseIds.map(r=>r.nativeId)).size,d.reverseIds.length);}
 assert.equal(canonicalRoomData(roomCatalogueFormNativeSpec(spec.request)),canonicalRoomData(spec));assert.ok(Buffer.byteLength(canonicalRoomData(spec))<1_200_000);assert.equal(Object.hasOwn(spec,'input'),false);
});
test('finite customer support, solid counter and staff space have distinct strict query outcomes',()=>{
 const d=roomCatalogueFormNativeSpec(),floor=d.floorMapping[0].nativeFloorId,at=(x,y)=>({x:16+x,y:16+y,h:2}),g=d.queryGeometry;
 assert.equal(auditFormSegment(g,at(0,-.65),at(0,-.65),floor,.25,1.75).roundClear,true);
 const underCounter=auditFormSegment(g,at(0,-.28),at(0,-.28),floor,.25,1.75);assert.equal(underCounter.covered,true);assert.ok(underCounter.roundObstructionIds.length);
 assert.equal(auditFormSegment(g,at(0,.9),at(0,.9),floor,.25,1.75).covered,false);
 assert.equal(auditFormSegment(g,at(0,-.85),at(0,-.9),floor,.5,2.4).clear,true);
 assert.equal(auditFormSegment(g,at(-1.1,-.65),at(-1.1,-.65),floor,.25,1.75).covered,true);
 assert.equal(auditFormSegment(g,at(-1.100000001,-.65),at(-1.100000001,-.65),floor,.25,1.75).covered,false);
 assert.ok(d.reservedZones.every(z=>z.contents.length===0));assert.equal(d.anchors.find(a=>a.anchorId==='landmark.deferred-staff-space').supportId,null);
});
test('bounded definition options refuse improper transforms, extra inputs and inflated work',()=>{
 for(const value of[{archetypeId:'unknown'},{quarterTurn:4},{translation:{x:-2,y:16,h:2}},{scale:2},{queryLimits:null},{queryLimits:{pathChecks:4097}},{queryLimits:{coverageWork:5_000_001}}])assert.throws(()=>roomCatalogueFormNativeSpec(value));
 const limited=roomCatalogueFormNativeSpec({queryLimits:{pathChecks:1}});assert.notEqual(limited.contextId,roomCatalogueFormNativeSpec().contextId);
});
test('retained first actual SDK example has complete saves, real counter segments and unevaluated source data',()=>{
 const root=new URL('../../source/room-library/evidence/catalogue-forms-native-laf-first/',import.meta.url),read=name=>JSON.parse(readFileSync(new URL(name,root))),d=read('definition.json'),r=read('report.json'),mid=read('checkpoint.json'),contact=read('contact-checkpoint.json');
 assert.deepEqual(d.source,spec.source);assert.deepEqual(d.localArtifact,spec.localArtifact);assert.deepEqual(d.sourcePassages,spec.sourcePassages);assert.deepEqual(d.catalogueIdentity,spec.catalogueIdentity);assert.equal(d.providerEvidence.surfaces,368);assert.equal(d.providerEvidence.worldBytes,120902);assert.equal(r.nativeMatrixComplete,false);
 for(const c of[mid,contact]){canonicalRoomData(c);assert.deepEqual(c.definition,d);assert.equal(c.contextId,d.contextId);assert.equal(c.profile,'measured-catalogue-form-native-checkpoint-v1');assert.equal(c.actor.revision>0,true);assert.equal(c.sourceEntryBound,false);assert.equal(c.storyExecuted,false);}
 assert.deepEqual(mid.actor,r.middle);assert.deepEqual(contact.actor,r.contacts[0].actor);
 for(const t of r.traces){assert.deepEqual(t.result.events,[]);if(!t.result.ok){assert.equal(t.result.motion,undefined);continue;}assert.deepEqual(t.result.actor,t.literalPublicWalk.actor);assert.deepEqual(t.result.motion.segments,t.directPublicMove.publicSolver.absoluteSegments);assert.ok(t.independentSegments.every(q=>q.roundClear));}
 assert.equal(r.contacts.length,1);assert.equal(r.contacts[0].segments.length,2);assert.ok(r.contacts[0].contacts.every(c=>c.source.localId==='blocker.unique.counter-top'));assert.equal(r.lane.heightM,2.4);assert.equal(r.lane.measurements.length,2);assert.deepEqual(r.lane.measurements.at(-1).result.actor.position,r.lane.from);
 assert.deepEqual(r.totals,{enabledForms:1,deferredForms:13,properTransforms:1,bodyInputs:9,solverSegments:10,bentInputs:1,refusedBodyInputs:5,fullLanes:1,laneDirections:2,laneInputs:2,admittedCheckpointRestores:2,negativeCases:46,sourceEvents:0});
});
