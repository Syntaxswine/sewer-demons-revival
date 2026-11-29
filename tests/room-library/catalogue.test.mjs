import test from 'node:test';
import assert from 'node:assert/strict';
import * as api from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {exactPlacementBoxQuery} from '../../tools/room-library/placement-matrix-geometry.mjs';
const input=api.getMeasuredRoomCatalogueInput(),descriptor=api.createMeasuredRoomCatalogueDescriptor(),gallery=api.createMeasuredRoomCatalogueLocal('service-run.daylight-grate-gallery'),save=api.encodeMeasuredRoomCatalogueArtifact(gallery);
test('complete fixed input preserves all source identities, raw-null bytes and reference-only manifests',()=>{
 assert.throws(()=>api.validateMeasuredRoomCatalogueInput({schemaVersion:1,profile:'measured-catalogue-input-v1'}),e=>e.code==='CATALOGUE_CONTEXT');
 assert.equal(input.originalFiles.length,30);assert.equal(input.visualReferences.length,14);assert.equal(input.library.libraryId,'room-library:2aed0d328d15473afb3ede404d5cb70c47cd1462375f06ff995b36db04271701');
 assert.equal(JSON.parse(input.originalFiles.find(f=>f.role==='design').utf8).evidence.authoringCommit,null);assert.equal(input.library.design.evidence.authoringCommit,input.selection.artistCommit);
 assert.deepEqual(descriptor.sourceCoverage,{artReferences:187,passageDispositions:245,sourceExits:688,sourceEffects:950,rootResolutionRecords:187,directAliases:15,physicalRoots:172,protectedRelations:42,levelIds:['L1','L2','L3','L4','L5','L6','L7','L8','L9']});
 assert.ok(input.visualReferences.every(v=>v.scope==='reference-only'&&!v.visualFilesAdopted));assert.ok(Object.isFrozen(input.library.geometryFiles[0].geometry.blockers));
});
test('fourteen independent measured forms retain actual lane heights and unbound full-lane Drain pairs',()=>{
 assert.equal(descriptor.forms.length,14);assert.equal(descriptor.forms.reduce((n,f)=>n+f.ordinaryPaths,0),202);assert.equal(descriptor.forms.reduce((n,f)=>n+f.fullLanePaths,0),196);assert.equal(descriptor.forms.reduce((n,f)=>n+f.ownSidePorts,0),22);
 for(const f of descriptor.forms){const local=api.createMeasuredRoomCatalogueLocal(f.archetypeId);assert.deepEqual(local.transforms.map(t=>t.quarterTurn),[0,1,2,3]);assert.ok(local.transforms.every(t=>t.determinant===1&&t.translation.h>0));assert.ok(local.local.ports.every(p=>!p.isolatedPlaneBodyReady));assert.ok(f.bytes<8_000_000);}
 assert.equal(gallery.local.laneProfile.heightM,1.9);assert.equal(api.createMeasuredRoomCatalogueLocal('dry-service-cell.sump-vaulted').local.laneProfile.heightM,2);assert.equal(api.createMeasuredRoomCatalogueLocal('old-drain.counterweight-side').local.laneProfile.heightM,2.4);
 assert.equal(api.createMeasuredRoomCatalogueLocal('old-drain.dead-letter-terminal').local.fullLanePaths.filter(p=>p.status==='unbound').length,6);
});
test('local source context follows physical roots and incoming action windows, not referenceContentIds only',()=>{
 const area=gallery.sourceContext.contentBindings.find(b=>b.contentId==='TheAreaGrate');assert.ok(area);assert.equal(area.storyAnchorId,'story.area-grate');assert.ok(gallery.sourceContext.aliases.find(a=>a.contentId==='TheAreaGrate').chain.includes('TheGalleryOfGrates'));
 const sump=api.createMeasuredRoomCatalogueLocal('dry-service-cell.sump-vaulted');for(const id of ['TheSluiceFork:effect:1','TheSluiceFork:effect:3'])assert.ok(sump.sourceContext.sourceEffects.some(e=>e.effectId===id));
 assert.equal(sump.queryFile.geometry.floors[0].surfaceH,.6);assert.equal(sump.transforms[0].floorMapping[0].querySurfaceH,2.6);
 const laf=api.createMeasuredRoomCatalogueLocal('frontage.open-lost-found-counter');assert.equal(laf.sourceContext.contentBindings[0].contentId,'TheLostAndFound');assert.ok(laf.local.ports[0].sourceExitIds.length>=2);assert.ok(laf.local.ports.every(p=>!p.sourceEntryBound));assert.equal(laf.guarantees.sourcePermissionEvaluated,false);
});
test('common input/local/descriptor decoder and memory store retain complete exact bounded artifacts',()=>{
 for(const value of [input,gallery,descriptor]){const text=api.encodeMeasuredRoomCatalogueArtifact(value),store=api.createMeasuredRoomCatalogueStore({saved:text});assert.equal(store.save(),text);assert.equal(api.encodeMeasuredRoomCatalogueArtifact(api.decodeMeasuredRoomCatalogueArtifact(text)),text);assert.equal(store.load(save).ok,true);assert.equal(store.save(),save);}
 const store=api.createMeasuredRoomCatalogueStore({saved:save});const changed=JSON.parse(save);changed.local.ports[0].clearHeightM=2;const{artifactId,...body}=changed;changed.artifactId='measured-catalogue-local:'+digestRoomData(body);assert.equal(store.accept(changed).code,'CATALOGUE_ARTIFACT_IDENTITY');assert.equal(store.save(),save);
 const wrong={...api.measuredRoomCatalogueContext,libraryId:'wrong'};assert.throws(()=>api.createMeasuredRoomCatalogueStore({saved:save,context:wrong}),e=>e.code==='CATALOGUE_CONTEXT');assert.throws(()=>api.createMeasuredRoomCatalogueStore({persist:()=>true}),e=>e.code==='RECORD_FIELDS');
});
test('path work and exact 8MB constructor/load boundaries refuse without replacing accepted bytes',()=>{
 const store=api.createMeasuredRoomCatalogueStore({saved:save}),pad=' '.repeat(8_000_000-Buffer.byteLength(save))+save;
 assert.equal(api.createMeasuredRoomCatalogueStore({saved:pad}).save(),save);assert.equal(store.load(pad).ok,true);assert.equal(store.load(' '+pad).code,'DATA_BUDGET');assert.throws(()=>api.createMeasuredRoomCatalogueStore({saved:' '+pad}),e=>e.code==='DATA_BUDGET');assert.equal(store.save(),save);
 assert.throws(()=>api.createMeasuredRoomCatalogueLocal(gallery.archetypeId,{pathCheckLimit:1}),e=>e.code==='PATH_WORK_BUDGET');assert.equal(store.save(),save);
 let invoked=false;const p={};Object.defineProperty(p,'saved',{enumerable:true,get(){invoked=true;throw Error();}});assert.throws(()=>api.createMeasuredRoomCatalogueStore(p),e=>e.code==='PLAIN_DATA_REQUIRED');assert.equal(invoked,false);
});
test('independent strict query distinguishes 1nm support gap, thin overlap and exact head contact',()=>{
 const bounds=(x0,x1,h0=0,h1=0)=>({min:{x:x0,y:-1,h:h0},max:{x:x1,y:1,h:h1}}),a={x:0,y:0,h:0},b={x:1,y:0,h:0},panel=(id,x0,x1)=>({id,floorId:'f',surfaceH:0,bounds:bounds(x0,x1),sourceIds:[]});
 const g={floors:[{floorId:'f',surfaceH:0}],supports:[panel('a',-.5,.5),panel('b',.5,1.5)],blockers:[]};
 assert.equal(exactPlacementBoxQuery(g,a,b,'f',.25,1.75).clear,true);g.supports[1].bounds.min.x+=1e-9;assert.equal(exactPlacementBoxQuery(g,a,b,'f',.25,1.75).clear,false);g.supports[1].bounds.min.x=.5;
 g.blockers=[{id:'roof',bounds:bounds(-.5,1.5,1.75,2)}];assert.equal(exactPlacementBoxQuery(g,a,b,'f',.25,1.75).clear,true);g.blockers[0].bounds.min.h-=1e-9;assert.equal(exactPlacementBoxQuery(g,a,b,'f',.25,1.75).clear,false);
});
