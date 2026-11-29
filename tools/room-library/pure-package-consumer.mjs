// Executed only inside the disposable offline-installed GAME package consumer.
// This deliberately proves no SDK adoption; C6.3 is a separate later gate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRoomLibrary,validateRoomLibrary,decodeRoomAssembly,encodeRoomAssembly,sourceIndexId} from 'sewer-demons-revival/room-library';
import {validateSourceWorld} from 'sewer-demons-revival/campaign';
assert.throws(()=>import.meta.resolve('@nautilus-engine/core/world'),{code:'ERR_MODULE_NOT_FOUND'});
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const world=validateSourceWorld(JSON.parse(read('world.json'))),library=validateRoomLibrary(read('library.json'));
assert.equal(createRoomLibrary(library.design,Object.fromEntries(library.geometryFiles.map(f=>[f.path,f.utf8]))).libraryId,library.libraryId);
const save=read('assembly.json').trimEnd(),assembly=decodeRoomAssembly(save,{world,library});
assert.equal(encodeRoomAssembly(assembly,{world,library}),save);
assert.equal(assembly.scope,'test-only');assert.equal(assembly.placeBindings.length,187);assert.equal(assembly.routeBindings.filter(r=>r.status==='bound').length,2);
const report={schemaVersion:1,profile:'c6-pure-public-package-proof-v1',scope:'test-only',coreInstalled:false,
  imports:['sewer-demons-revival/room-library','sewer-demons-revival/campaign'],sourceIndexId,
  worldId:world.worldId,libraryId:library.libraryId,assemblyId:assembly.assemblyId,exactRestore:true,
  nativeProviderProved:false,renderedGeometryProved:false,authoredGameplayProved:false};
writeFileSync(new URL('proof.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
