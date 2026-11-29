import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomLibrary,validateRoomLibrary,resolvePhysicalLocations,roomSourceIndex,sourceIndexId,sourceLedger,RoomLibraryError,digestRoomData} from '../../packages/room-library/index.mjs';
import {catalogue,generationPolicy} from '../../packages/campaign/index.mjs';
import {fixture} from './fixture.mjs';
const f=fixture(),library=createRoomLibrary(f.design,f.geometryFiles),copy=v=>structuredClone(v);
const refuses=(fn,code)=>assert.throws(fn,e=>e instanceof RoomLibraryError&&e.code===code);
const alter=(change)=>{const x=fixture();change(x.design,x.geometryFiles);return ()=>createRoomLibrary(x.design,x.geometryFiles);};
test('complete test-only library retains selected-art hashes, every source disposition/exit/effect and all nine materials',()=>{
  assert.equal(library.design.evidence.kind,'test-only');assert.equal(library.design.contentBindings.length,187);assert.equal(library.design.materialProfiles.length,9);
  assert.equal(library.sourceLedger.artReferences.length,187);assert.equal(library.sourceLedger.passageDispositions.length,245);
  assert.deepEqual(library.sourceLedger.sourcePassages,catalogue.passages);assert.deepEqual(library.sourceLedger.sourceExits,catalogue.exits);assert.deepEqual(library.sourceLedger.sourceEffects,catalogue.effects);
  assert.equal(library.sourceLedger.dynamicExits.length,42);assert.deepEqual(library.sourceLedger.protectedBundles,generationPolicy.bundles);
  assert.deepEqual(library.sourceLedger.artReferences,roomSourceIndex.artReferences);
  assert.equal(sourceIndexId,'room-source:ebfc931807bacd8b433e2ea3c167c4d37740c65c896d5ed9ba862a6c80040b5c');
  assert.equal(roomSourceIndex.artSelectionTree,'64b06e9fc5cb722d56cb00f15b5fc0fe0cf038d0');
  assert.equal(/(?:[A-Za-z]:[\\/](?:Users|Program Files)[\\/]|data:image\/|base64,)/.test(JSON.stringify(roomSourceIndex)),false);
});
test('transitive source co-location resolves one root without collapsing its canonical passages',()=>{
  const alias=library.aliases.find(a=>a.contentId==='TheVentMouth');assert.deepEqual(alias.chain,['TheVentMouth','TheNineVents','TheVentField']);assert.equal(alias.physicalLocationId,'TheVentField');
  assert.equal(library.design.contentBindings.filter(b=>['TheVentMouth','TheNineVents','TheVentField'].includes(b.contentId)).length,3);
  assert.equal(library.aliases.find(a=>a.contentId==='TheIndenture').physicalLocationId,'TheArrivals');
});
test('co-location cycles/missing targets refuse before source binding acceptance',()=>{
  refuses(()=>resolvePhysicalLocations([{contentId:'a',physicalLocationId:'b'},{contentId:'b',physicalLocationId:'a'}]),'COLOCATION_CYCLE');
  refuses(()=>resolvePhysicalLocations([{contentId:'a',physicalLocationId:'missing'}]),'COLOCATION_TARGET');
  refuses(alter(d=>{d.contentBindings.find(b=>b.contentId==='TheVentField').physicalLocationId='TheVentMouth';}),'COLOCATION_CYCLE');
});
test('source and selected-art identities cannot be substituted by a design self-hash or different image set',()=>{
  refuses(alter(d=>{d.catalogueDigest=digestRoomData(d);}), 'SOURCE_CATALOGUE_IDENTITY');
  refuses(alter(d=>{d.artSelectionCommit='a'.repeat(40);}), 'ART_SELECTION_IDENTITY');
  refuses(alter(d=>{d.archetypes[0].referenceContentIds.push('TheCleanPoolWon');}), 'ART_CONTENT_REFERENCE');
  refuses(alter(d=>{d.contentBindings.find(b=>b.contentId==='TheVentMouth').physicalLocationId='TheVentField';}), 'COLOCATION_SOURCE_IDENTITY');
});
test('state variants, actions and endings never add rooms or lose their dispositions',()=>{
  assert.equal(library.sourceLedger.sourcePassages.filter(p=>p.classification==='state-variant').length,18);
  assert.equal(library.sourceLedger.sourcePassages.filter(p=>p.classification==='ending').length,18);
  assert.ok(library.design.contentBindings.find(b=>b.contentId==='TheCleanPool').passageIds.includes('TheCleanPoolWon'));
  refuses(alter(d=>{d.contentBindings.pop();}), 'CONTENT_BINDING_COVERAGE');
  refuses(alter(d=>{d.contentBindings.find(b=>b.contentId==='TheCleanPool').passageIds=['TheCleanPool'];}), 'PASSAGE_BINDING_IDENTITY');
});
test('ending/action targets remain distinct from unresolved dynamic exit semantics',()=>{
  const dynamic=new Set(library.sourceLedger.dynamicExits.map(e=>e.exitId));assert.equal(dynamic.size,42);
  const ending=catalogue.exits.find(e=>e.targetPassageId==='EndingTrapped');assert.ok(ending);assert.equal(dynamic.has(ending.exitId),false);
  assert.equal(library.sourceLedger.sourceExits.find(e=>e.exitId===ending.exitId).classification,'story-system');
  refuses(alter(d=>{d.contentBindings.find(b=>b.contentId==='TheLimeVault').portBindings.push({sourceExitId:ending.exitId,portId:'near'});}), 'SOURCE_EXIT_PORT_REFERENCE');
});
test('protected native Hellmouth does not become an ordinary reusable shell',()=>{
  refuses(alter(d=>{const b=d.contentBindings.find(b=>b.contentId==='Hellmouth');b.status='requires-special';}), 'PROTECTED_NATIVE_BINDING');
});
test('material-role coverage, proper turns and original source-to-port associations are explicit',()=>{
  refuses(alter(d=>{d.materialProfiles.pop();}), 'MATERIAL_PROFILE_COVERAGE');
  refuses(alter(d=>{d.archetypes[0].allowedQuarterTurns=[0,4];}), 'PROPER_QUARTER_TURNS');
  refuses(alter(d=>{d.archetypes[0].materialRoles.push('unsupported-role');}), 'MATERIAL_ROLE_REFERENCE');
  refuses(alter(d=>{d.contentBindings.find(b=>b.contentId==='TheLimeVault').portBindings[0].portId='missing';}), 'PORT_REFERENCE');
});
test('exact geometry bytes/paths are bound, unreferenced private payloads are refused',()=>{
  const x=fixture(),path=x.design.archetypes[0].geometryRef.path;x.geometryFiles[path]+=' ';refuses(()=>createRoomLibrary(x.design,x.geometryFiles),'GEOMETRY_IDENTITY');
  refuses(alter((d,files)=>{files['unused.json']=files[d.archetypes[0].geometryRef.path];}), 'UNREFERENCED_GEOMETRY');
});
test('declared port headroom is checked above the standing body as well as at its feet',()=>{
  refuses(alter(d=>{d.archetypes[0].ports[0].clearHeightM=2.4;}),'PORT_LANE_SUPPORT_OR_CLEARANCE');
});
test('library records are detached and immutable; byte-array callers cannot alter accepted geometry',()=>{
  const x=fixture(),path=x.design.archetypes[0].geometryRef.path,bytes=Buffer.from(x.geometryFiles[path]);x.geometryFiles[path]=bytes;
  const accepted=createRoomLibrary(x.design,x.geometryFiles);bytes.fill(0);x.design.contentBindings.length=0;
  assert.equal(accepted.design.contentBindings.length,187);assert.ok(Object.isFrozen(accepted.geometryFiles[0].geometry.supports[0].bounds));assert.equal(accepted.libraryId,library.libraryId);
});
test('complete serialized library restores exactly and refuses geometry/source/alias tamper even with a new outer hash',()=>{
  assert.deepEqual(validateRoomLibrary(JSON.stringify(library)),library);
  for(const change of [v=>{v.geometryFiles[0].geometry.supports[0].bounds.max.x=3;},v=>{v.sourceLedger.sourceEffects.pop();},v=>{v.aliases[0].chain=[];}]){
    const v=copy(library);change(v);const{libraryId,...body}=v;v.libraryId='room-library:'+digestRoomData(body);refuses(()=>validateRoomLibrary(v),'LIBRARY_IDENTITY');
  }
});
