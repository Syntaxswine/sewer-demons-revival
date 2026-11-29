import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {getReviewedRoomInput,createReviewedRoomInput,validateReviewedRoomInput,reviewedRoomSelection,createRoomLibrary,inspectRoomPaths,assembleCampaignRooms,createRoomAssemblyStore,canonicalRoomData,digestRoomData,RoomLibraryError} from 'sewer-demons-revival/room-library';
import {catalogue,generateCampaign} from '../../packages/campaign/index.mjs';
import {actualShellEvidence} from '../../tools/room-library/actual-shell.mjs';
const input=getReviewedRoomInput(),library=input.library,local=inspectRoomPaths(library,'dry-masonry-vaulted-bay'),world=generateCampaign({seed:'c6-a5-world'});
const files=()=>Object.fromEntries(input.originalFiles.map(f=>[f.source.path,f.utf8])),ref=role=>input.originalFiles.find(f=>f.role===role),copy=structuredClone;
const refuses=(fn,code)=>assert.throws(fn,e=>e instanceof RoomLibraryError&&(!code||e.code===code));

test('actual A5 design/query/selector and complete visual-manifest bytes match separate reviewed identities',()=>{
  assert.equal(input.scope,'reviewed-query-input-only');assert.equal(input.originalFiles.length,4);assert.equal(ref('design').source.sha256,'d601595c1edf96125363a682a97e940c652dca1df16ef103c8acbe5f84938c6f');
  assert.equal(ref('query').source.sha256,'221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215');assert.equal(ref('query').bytes,76117);
  assert.equal(ref('visual-manifest').source.sha256,'29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794');
  for(const f of input.originalFiles){assert.equal(Buffer.byteLength(f.utf8),f.bytes);assert.equal(createHash('sha256').update(f.utf8).digest('hex'),f.source.sha256);}
  assert.equal(input.selection.artistCommit,'1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b');assert.equal(input.selection.artistTree,'cfaad504f77136d2a34cf2c7eed43f9972e2f8ae');
  assert.equal(input.selection.selectionId,'room-reviewed-selection:9be500c26cdfac726d0c028424ff76879c6ad0409fa121ad57fcb287ad5b729c');
  const v=input.visualReferences[0];assert.equal(v.scope,'reference-only');assert.equal(v.visualFilesAdopted,false);assert.equal(v.manifest.files.length,17);
  assert.equal(v.manifest.queryGeometry.sha256,ref('query').source.sha256);assert.equal(v.manifest.selectedArt.contentId,'TheLimeVault');assert.equal(input.guarantees.nativeProviderProved,false);
});
test('only normalized authoring metadata is filled from the fixed selector; original null/hash and authored gate stay intact',()=>{
  const original=JSON.parse(ref('design').utf8);assert.equal(original.evidence.authoringCommit,null);
  const queryFiles=Object.fromEntries(input.originalFiles.filter(f=>f.role==='query').map(f=>[f.source.path,f.utf8]));
  refuses(()=>createRoomLibrary(original,queryFiles),'AUTHORING_COMMIT_REQUIRED');
  original.evidence.authoringCommit=input.selection.artistCommit;assert.equal(canonicalRoomData(original),canonicalRoomData(library.design));
  assert.equal(input.normalizations.length,1);assert.equal(input.normalizations[0].path,'/design/evidence/authoringCommit');assert.equal(input.normalizations[0].from,null);assert.equal(input.normalizations[0].to,input.selection.artistCommit);
  assert.equal(library.libraryId,'room-library:d6fafcb7a82423102545c7b360e3590e4ef2a96f446a135d347105f68500f1db');
});
test('all nine real material profiles, 187 source identities, 40 relations and exit/effect dispositions are preserved',()=>{
  const original=JSON.parse(ref('design').utf8);assert.deepEqual(library.design.relations,original.relations);assert.equal(library.design.relations.length,40);
  assert.equal(library.design.materialProfiles.length,9);assert.equal(library.design.contentBindings.length,187);assert.equal(library.sourceLedger.passageDispositions.length,245);
  assert.deepEqual(library.sourceLedger.sourceExits,catalogue.exits);assert.deepEqual(library.sourceLedger.sourceEffects,catalogue.effects);assert.equal(library.sourceLedger.dynamicExits.length,42);
  for(const id of ['TheChokedArch','TheDeadLetterDrain'])assert.equal(library.design.contentBindings.find(b=>b.contentId===id).status,'requires-special');
  assert.deepEqual(library.design.archetypes[0].referenceContentIds,['TheLimeVault']);assert.ok(library.design.archetypes[0].reservedZones.every(z=>z.contents.length===0));
});
test('pinned original files reject extra payload, changed hashes and conflicting non-null authoring rather than silently adopting it',()=>{
  for(const f of input.originalFiles){const x=files();x[f.source.path]=' '+x[f.source.path].slice(1);refuses(()=>createReviewedRoomInput(x),'A5_ORIGINAL_IDENTITY');}
  const extra=files();extra['private-or-unreviewed.json']='{}';refuses(()=>createReviewedRoomInput(extra),'A5_ORIGINAL_FILES');
  const conflict=JSON.parse(ref('design').utf8);conflict.evidence.authoringCommit='a'.repeat(40);const x=files();x[ref('design').source.path]=JSON.stringify(conflict);refuses(()=>createReviewedRoomInput(x));
});
test('byte inputs are detached/frozen and accessors are refused without execution',()=>{
  const x=Object.fromEntries(input.originalFiles.map(f=>[f.source.path,Buffer.from(f.utf8)])),accepted=createReviewedRoomInput(x);for(const bytes of Object.values(x))bytes.fill(0);assert.equal(accepted.inputId,input.inputId);
  assert.ok(Object.isFrozen(accepted.library.design.relations[0].contentIds));assert.ok(Object.isFrozen(reviewedRoomSelection.files));
  let reads=0;const getter=files();Object.defineProperty(getter,ref('query').source.path,{enumerable:true,get(){reads++;return ref('query').utf8;}});refuses(()=>createReviewedRoomInput(getter),'PLAIN_DATA_REQUIRED');assert.equal(reads,0);
});
test('full input restores exactly and refuses resealed authority/library/visual/normalization changes',()=>{
  assert.equal(canonicalRoomData(validateReviewedRoomInput(JSON.stringify(input))),canonicalRoomData(input));
  for(const change of [r=>r.selection.artistCommit='a'.repeat(40),r=>r.library.design.evidence.authoringCommit='b'.repeat(40),r=>r.visualReferences[0].visualFilesAdopted=true,r=>r.normalizations[0].to='c'.repeat(40),r=>r.library.geometryFiles[0].geometry.blockers.pop()]){
    const r=copy(input);change(r);const{inputId,...body}=r;r.inputId='room-input:'+digestRoomData(body);refuses(()=>validateReviewedRoomInput(r),'A5_INPUT_IDENTITY');
  }
  refuses(()=>validateReviewedRoomInput('x'.repeat(8_000_001)),'DATA_BUDGET');
});
test('actual empty shell has twelve directed local standing/story paths, not outboard landings or source triggers',()=>{
  assert.equal(local.frame,'archetype-local-x-y-horizontal-h-up-metres');assert.equal(local.paths.length,12);assert.ok(local.paths.every(p=>p.status==='checked'&&p.localFloorId==='floor.dry-bay'));
  const anchors=new Map(local.anchors.map(a=>[a.anchorId,a]));for(const p of local.paths){assert.deepEqual(p.points[0],anchors.get(p.fromAnchorId).position);assert.deepEqual(p.points.at(-1),anchors.get(p.toAnchorId).position);assert.ok(p.points.every(q=>q.h===0&&q.x===0&&Math.abs(q.y)<=3.45));}
  assert.ok(local.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound&&p.clearWidthM===1&&p.clearHeightM===2.4));
  assert.deepEqual(local.ports.find(p=>p.portId==='port.return').sourceExitIds,['TheLimeVault:exit:1']);assert.deepEqual(local.ports.find(p=>p.portId==='port.far').sourceExitIds,['TheLimeVault:exit:0']);
  assert.equal(local.guarantees.campaignPlacementProved,false);assert.equal(local.guarantees.nativeProviderProved,false);
});
test('derived actual-shell evidence rechecks all paths/full lanes under four proper rotations and explicit floor maps',()=>{
  const e=actualShellEvidence(library,'dry-masonry-vaulted-bay');assert.equal(e.placements.length,4);assert.equal(e.guarantees.sourceCounterpartsCreated,false);
  for(const [q,p]of e.placements.entries()){assert.equal(p.quarterTurn,q);assert.equal(p.determinant,1);assert.equal(p.paths.length,12);assert.equal(p.fullDeclaredPortLanesChecked,true);assert.equal(p.floorMapping[0].localFloorId,'floor.dry-bay');assert.equal(p.floorMapping[0].surfaceH,2);assert.ok(p.paths.every(r=>r.evidenceFloorId===p.floorMapping[0].evidenceFloorId&&r.points.every(x=>x.h===2)));}
  assert.ok(Object.isFrozen(e.placements[0].paths[0].points[0]));
});
test('eight deterministic actual-input candidates preserve protected relations with zero physical variation or bound routes',()=>{
  const results=[];for(let i=0;i<8;i++){
    const options={world,library,seed:'c6-a5-'+i},a=assembleCampaignRooms(options);results.push(a);
    assert.equal(a.instances.length,0);assert.equal(a.chunks.length,0);assert.equal(a.placeBindings.length,187);assert.equal(a.routeBindings.length,world.routes.length);
    assert.ok(a.routeBindings.every(r=>r.status!=='bound'&&r.geometryPath.length===0));assert.ok(a.placeBindings.find(p=>p.contentId==='TheLimeVault').diagnosticCodes.includes('DESIGN_UNRESOLVED_UNBOUND'));
    for(const id of ['l3.choke-control','l3.lime-doors'])assert.ok(a.diagnostics.some(d=>d.path==='/relations/'+id&&d.code==='RELATION_PHYSICAL_SCOPE_UNPROVED'));
  }
  assert.equal(new Set(results.map(r=>canonicalRoomData(r.instances))).size,1);assert.equal(new Set(results.map(r=>r.assemblyId)).size,8);
  assert.equal(canonicalRoomData(assembleCampaignRooms({world,library,seed:'c6-a5-0'})),canonicalRoomData(results[0]));
});
test('actual-input assembly save/load and declined/new invalid candidates preserve complete accepted state',()=>{
  const accepted=assembleCampaignRooms({world,library,seed:'c6-a5-0'}),store=createRoomAssemblyStore({world,library,assembly:accepted,persist:()=>false}),saved=store.save();
  assert.equal(store.generate({seed:'declined'}).code,'PERSISTENCE_REFUSED');assert.equal(store.generate({seed:'bad-budget',attemptLimit:0}).code,'GENERATION_BUDGET');assert.equal(store.load(saved.replace(accepted.libraryId,'room-library:wrong')).code,'ASSEMBLY_CONTEXT');assert.equal(store.save(),saved);
  const restored=createRoomAssemblyStore({world,library,assembly:JSON.parse(saved)});assert.equal(restored.save(),saved);
});
test('inspection is detached and quiet; actual query/source bytes are unchanged by validation/paths/candidates',()=>{
  const before=canonicalRoomData(input),mutable=copy(library),old=Math.random;Math.random=()=>{throw new Error('Global random must not run.');};
  try{const p=inspectRoomPaths(mutable,'dry-masonry-vaulted-bay');mutable.design.archetypes[0].anchors[0].position.x=1;assert.equal(p.anchors[0].position.x,0);inspectRoomPaths(library,'dry-masonry-vaulted-bay');}finally{Math.random=old;}
  assert.equal(canonicalRoomData(input),before);
});
