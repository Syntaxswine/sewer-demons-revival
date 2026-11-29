// Executed only inside the disposable offline-installed GAME package consumer.
// This deliberately proves no SDK adoption; C6.3 is a separate later gate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRoomLibrary,validateRoomLibrary,decodeRoomAssembly,encodeRoomAssembly,sourceIndexId,getReviewedRoomInput,validateReviewedRoomInput,inspectRoomPaths,canonicalRoomData,reviewedRoomSetSelection,getReviewedRoomSetExample} from 'sewer-demons-revival/room-library';
import {validateSourceWorld} from 'sewer-demons-revival/campaign';
import {getRoomNativeSetIdentity,ROOM_SET_NATIVE_AVAILABILITY} from 'sewer-demons-revival/room-library/set';
assert.throws(()=>import.meta.resolve('@nautilus-engine/core/world'),{code:'ERR_MODULE_NOT_FOUND'});
assert.equal(getRoomNativeSetIdentity().forms.length,6);
assert.equal(ROOM_SET_NATIVE_AVAILABILITY.filter(f=>f.enabled).length,1);
assert.equal(reviewedRoomSetSelection.files.length,14);
assert.equal(getReviewedRoomSetExample().archetype.archetypeId,'old-drain.counterweight-side');
const reviewed=process.argv.includes('--reviewed');
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const world=validateSourceWorld(JSON.parse(read('world.json'))),library=validateRoomLibrary(read('library.json'));
assert.equal(createRoomLibrary(library.design,Object.fromEntries(library.geometryFiles.map(f=>[f.path,f.utf8]))).libraryId,library.libraryId);
const save=read('assembly.json').trimEnd(),assembly=decodeRoomAssembly(save,{world,library});
assert.equal(encodeRoomAssembly(assembly,{world,library}),save);
assert.equal(assembly.scope,reviewed?'authored-candidate':'test-only');assert.equal(assembly.placeBindings.length,187);assert.equal(assembly.routeBindings.filter(r=>r.status==='bound').length,reviewed?0:2);
let reviewedInput;
if(reviewed){
  const input=validateReviewedRoomInput(read('input.json')),fromPackage=getReviewedRoomInput(),local=inspectRoomPaths(library,'dry-masonry-vaulted-bay'),reference=JSON.parse(read('local-shell.json'));
  assert.equal(input.inputId,fromPackage.inputId);assert.equal(input.library.libraryId,library.libraryId);assert.equal(canonicalRoomData(local),canonicalRoomData(reference.local));
  assert.equal(local.paths.filter(p=>p.status==='checked').length,12);assert.equal(assembly.instances.length,0);assert.equal(input.library.design.relations.length,40);
  reviewedInput={inputId:input.inputId,artistCommit:input.selection.artistCommit,originalFiles:input.originalFiles.map(f=>({path:f.source.path,sha256:f.source.sha256})),localEvidenceId:local.evidenceId,checkedLocalPaths:12,campaignInstances:0,boundSourceRoutes:0,visualFilesAdopted:false};
}
const report={schemaVersion:1,profile:'c6-pure-public-package-proof-v1',scope:reviewed?'reviewed-authoring-query-only':'test-only',coreInstalled:false,
  imports:['sewer-demons-revival/room-library','sewer-demons-revival/campaign','sewer-demons-revival/room-library/set'],sourceIndexId,
  nativeSetIdentity:{setId:getRoomNativeSetIdentity().setId,forms:6,enabledExamples:1,completeSetNativeEvidence:false},
  worldId:world.worldId,libraryId:library.libraryId,assemblyId:assembly.assemblyId,exactRestore:true,
  nativeProviderProved:false,renderedGeometryProved:false,authoredGameplayProved:false,...(reviewed?{reviewedInput}:{})};
writeFileSync(new URL('proof.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
