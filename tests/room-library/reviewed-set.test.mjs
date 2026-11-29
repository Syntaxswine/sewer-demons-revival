import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {getReviewedRoomSetInput,createReviewedRoomSetInput,validateReviewedRoomSetInput,createReviewedRoomSetPacket,validateReviewedRoomSetPacket,encodeReviewedRoomSetPacket,decodeReviewedRoomSetPacket,createReviewedRoomSetStore,canonicalRoomData,digestRoomData,RoomLibraryError,sourceLedger,createRoomLibrary} from 'sewer-demons-revival/room-library';
import {supportedBody,validateArchetypeGeometry,validateRoomGeometry,rotatePoint} from '../../packages/room-library/geometry.mjs';
const input=getReviewedRoomSetInput(),library=input.library,packet=createReviewedRoomSetPacket(input),saved=encodeReviewedRoomSetPacket(packet);
const clone=structuredClone,files=()=>Object.fromEntries(input.originalFiles.map(f=>[f.source.path,f.utf8]));
const refuses=(fn,code)=>assert.throws(fn,e=>e instanceof RoomLibraryError&&(!code||e.code===code));
const reseal=(x,prefix,key)=>{const {[key]:unused,...body}=x;return {...body,[key]:prefix+digestRoomData(body)};};

test('six actual original query/manifest bodies and raw null design normalize only one field at fixed039',()=>{
  assert.equal(input.originalFiles.length,14);for(const f of input.originalFiles){assert.equal(Buffer.byteLength(f.utf8),f.bytes);assert.equal(createHash('sha256').update(f.utf8).digest('hex'),f.source.sha256);}
  const original=JSON.parse(input.originalFiles.find(f=>f.role==='design').utf8);assert.equal(original.evidence.authoringCommit,null);
  refuses(()=>createRoomLibrary(original,Object.fromEntries(library.geometryFiles.map(f=>[f.path,f.utf8]))),'AUTHORING_COMMIT_REQUIRED');
  original.evidence.authoringCommit=input.selection.artistCommit;assert.equal(canonicalRoomData(original),canonicalRoomData(library.design));
  assert.equal(digestRoomData(original),input.selection.expected.designDigest);assert.equal(library.libraryId,'room-library:97e2bc45973feec580fae06bfde1ba68d5515f52b16a8c132aa22b0e1881a295');
  assert.equal(input.visualReferences.length,6);assert.ok(input.visualReferences.every(v=>v.scope==='reference-only'&&!v.visualFilesAdopted));
});
test('all nine levels,187 art identities,245 dispositions,688 exits,950 effects,15 aliases and42 relations remain exact',()=>{
  assert.deepEqual(library.sourceLedger,sourceLedger);assert.equal(packet.sourceCoverage.levelIds.length,9);assert.equal(packet.sourceCoverage.directAliases,15);
  assert.equal(packet.sourceCoverage.artReferences,187);assert.equal(packet.sourceCoverage.passageDispositions,245);assert.equal(packet.sourceCoverage.sourceExits,688);assert.equal(packet.sourceCoverage.sourceEffects,950);assert.equal(packet.sourceCoverage.protectedRelations,42);
  const raw=JSON.parse(input.originalFiles.find(f=>f.role==='design').utf8);assert.deepEqual(library.design.relations,raw.relations);assert.deepEqual(library.design.unresolved,raw.unresolved);
  assert.equal(library.aliases.find(a=>a.contentId==='TheVentMouth').physicalLocationId,'TheVentField');
});
test('all72 local paths and288 rotated witnesses preserve endpoints, local/evidence floor identities and proper normals',()=>{
  assert.deepEqual(packet.forms.map(f=>f.local.paths.length),[12,6,6,30,6,12]);assert.equal(packet.work.pathChecks,508);
  for(const f of packet.forms){
    const form=library.design.archetypes.find(a=>a.archetypeId===f.archetypeId),nodes=new Map(f.local.anchors.map(a=>[a.anchorId,a]));assert.ok(f.local.paths.every(p=>p.status==='checked'));
    for(const p of f.local.paths){assert.deepEqual(p.points[0],nodes.get(p.fromAnchorId).position);assert.deepEqual(p.points.at(-1),nodes.get(p.toAnchorId).position);}
    assert.equal(f.placements.length,4);for(const p of f.placements){assert.equal(p.determinant,1);assert.equal(p.paths.length,f.local.paths.length);
      for(const path of p.paths){const floor=p.floorMapping.find(x=>x.evidenceFloorId===path.evidenceFloorId);assert.ok(floor);assert.ok(path.points.every(x=>x.h===floor.surfaceH));}
      for(const lane of p.lanes){const original=form.ports.find(q=>q.portId===lane.portId),normal=rotatePoint({...original.normal,h:0},p.quarterTurn);assert.deepEqual(lane.normal,{x:normal.x,y:normal.y});assert.equal(lane.fullDeclaredLaneChecked,true);}
    }
  }
});
test('service2.0m and L3/vault2.4m lane heights differ from the actor; Sump preserves+.6m without flood support',()=>{
  for(const f of packet.forms)for(const p of f.placements)for(const lane of p.lanes){assert.equal(lane.clearWidthM,1);assert.equal(lane.clearHeightM,f.archetypeId.startsWith('dry-service')?2:2.4);assert.equal(lane.ownSideEnvelope.max.h,lane.ownSideEnvelope.min.h+lane.clearHeightM);}
  const sump=packet.forms.find(f=>f.archetypeId==='dry-service-cell.sump-vaulted');assert.equal(sump.local.paths[0].points[0].h,.6);
  for(const p of sump.placements){assert.equal(p.floorMapping[0].localSurfaceH,.6);assert.equal(p.floorMapping[0].surfaceH,2.6);}
  assert.ok(sump.local.ports.every(p=>!p.isolatedPlaneBodyReady));assert.equal(library.geometryFiles.find(f=>f.path.includes('sump-vault')).geometry.floors.length,1);
});
test('gauge hatch and low choke stay landmarks; Drain water/Crawl inlet/external destinations stay unsupported',()=>{
  const gauge=library.design.archetypes.find(a=>a.archetypeId==='dry-service-cell.gauge-flat'),choke=library.design.archetypes.find(a=>a.archetypeId==='old-drain.choked-approach');
  assert.equal(gauge.ports.length,1);assert.ok(gauge.anchors.some(a=>a.anchorId==='landmark.back-hatch'&&a.role==='landmark'));assert.equal(choke.ports.length,3);assert.ok(choke.anchors.some(a=>a.anchorId==='landmark.low-squeeze'&&a.role==='landmark'));
  for(const [id,code]of [['TheGaugeHouse:exit:0','UNSUPPORTED_STANDING_HATCH'],['TheChokedArch:exit:0','UNSUPPORTED_LOW_SOURCE_BOUNDARY'],['TheChokedArch:exit:2','UNSUPPORTED_LOW_SOURCE_BOUNDARY'],['TheCrawl:exit:0','UNPLACED_CRAWL_INLET'],['TheDeadLetterDrain:exit:0','UNBUILT_CISTERN_ENDPOINT'],['TheSumpVault:exit:0','UNBUILT_RAISED_DRY_APPROACH']])assert.ok(packet.sourceRoutes.find(e=>e.sourceExitId===id).diagnosticCodes.includes(code));
  const drain=library.geometryFiles.find(f=>f.path.includes('dead-letter')).geometry;assert.equal(supportedBody(drain,{x:2,y:0,h:0},drain.supports[0].id),false);
  assert.equal(packet.sourceRoutes.length,688);assert.ok(packet.sourceRoutes.every(r=>r.status!=='bound'&&!r.sourceEntryBound));assert.deepEqual(packet.campaignInstances,[]);assert.deepEqual(packet.sourceRouteBindings,[]);
});
test('a body-clear ceiling deficit still fails the full declared lane height in both service and L3 geometries',()=>{
  for(const id of ['dry-service-cell.gauge-flat','old-drain.counterweight-side']){
    const form=library.design.archetypes.find(a=>a.archetypeId===id),original=library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry,g=clone(original),port=form.ports[0],a=form.anchors.find(a=>a.anchorId===port.approachAnchorId);
    g.sourceElements.push({sourceId:'test-only.lane-ceiling',kind:'construction'});g.blockers.push({id:'test-only.lane-ceiling',sourceIds:['test-only.lane-ceiling'],bounds:{min:{x:a.position.x-.4,y:a.position.y-.4,h:a.position.h+port.clearHeightM-.01},max:{x:a.position.x+.4,y:a.position.y+.4,h:a.position.h+port.clearHeightM+.01}}});
    const checked=validateRoomGeometry(g);assert.equal(supportedBody(checked,a.position,a.supportId),true);refuses(()=>validateArchetypeGeometry(form,checked),'PORT_LANE_SUPPORT_OR_CLEARANCE');
  }
});
test('input refuses changed bytes, extra payload, conflicting authoring and accessor execution; accepted data detaches',()=>{
  for(const f of input.originalFiles){const x=files();x[f.source.path]+=' ';refuses(()=>createReviewedRoomSetInput(x),'ROOM_SET_ORIGINAL_BYTES');}
  const x=files(),f=input.originalFiles[0];x[f.source.path]=(f.utf8[0]===' '?'x':' ')+f.utf8.slice(1);refuses(()=>createReviewedRoomSetInput(x),'ROOM_SET_ORIGINAL_IDENTITY');
  const extra=files();extra['unexpected.json']='{}';refuses(()=>createReviewedRoomSetInput(extra),'ROOM_SET_ORIGINAL_FILES');
  let reads=0;const getter=files();Object.defineProperty(getter,f.source.path,{enumerable:true,get(){reads++;return f.utf8;}});refuses(()=>createReviewedRoomSetInput(getter),'PLAIN_DATA_REQUIRED');assert.equal(reads,0);
  const byteFiles=Object.fromEntries(input.originalFiles.map(f=>[f.source.path,Buffer.from(f.utf8)])),accepted=createReviewedRoomSetInput(byteFiles);for(const b of Object.values(byteFiles))b.fill(0);assert.equal(accepted.inputId,input.inputId);
  const bad=clone(input);bad.library.design.evidence.authoringCommit='a'.repeat(40);refuses(()=>validateReviewedRoomSetInput(reseal(bad,'room-set-input:','inputId')),'ROOM_SET_INPUT_IDENTITY');
});
test('complete packet shares bounded decode/constructor/load; exact restore does not seed-regenerate a campaign',()=>{
  const restored=decodeReviewedRoomSetPacket(saved);assert.equal(encodeReviewedRoomSetPacket(restored),saved);
  const store=createReviewedRoomSetStore({saved});assert.equal(store.save(),saved);assert.equal(store.load(saved).ok,true);assert.equal(store.save(),saved);assert.ok(Object.isFrozen(store.snapshot().forms[0].placements[0].paths[0].points));
  const large=' '.repeat(8_000_001);refuses(()=>decodeReviewedRoomSetPacket(large),'DATA_BUDGET');refuses(()=>createReviewedRoomSetStore({saved:large}),'DATA_BUDGET');assert.equal(store.load(large).code,'DATA_BUDGET');assert.equal(store.save(),saved);
});
test('resealed context/geometry/paths/visual/source/limit tampering refuses; failed load preserves accepted bytes',()=>{
  const store=createReviewedRoomSetStore({saved});
  for(const change of [x=>x.context.selectionId='room-reviewed-set-selection:wrong',x=>x.input.library.geometryFiles[0].geometry.blockers.pop(),x=>x.forms[0].placements[0].paths[0].points[0].x++,x=>x.input.visualReferences[0].visualFilesAdopted=true,x=>x.input.library.sourceLedger.sourceExits[0].conditions.push('test-only.changed-condition'),x=>x.sourceRoutes[0].sourceEntryBound=true,x=>x.limits.bytes--]){
    const x=clone(packet);change(x);const altered=reseal(x,'room-set-packet:','packetId');if(canonicalRoomData(altered)===saved)continue;
    const text=canonicalRoomData(altered);refuses(()=>decodeReviewedRoomSetPacket(text));refuses(()=>createReviewedRoomSetStore({saved:text}));assert.equal(store.load(text).ok,false);assert.equal(store.save(),saved);
  }
  refuses(()=>validateReviewedRoomSetPacket(packet,{...packet.context,libraryId:'wrong'}),'ROOM_SET_CONTEXT');
});
test('bounded path work is part of identity, accepts508 exactly and refuses507/invalid without replacing accepted packet',()=>{
  const exact=createReviewedRoomSetPacket(input,{pathCheckLimit:508});assert.equal(exact.work.pathChecks,508);assert.notEqual(exact.packetId,packet.packetId);assert.equal(validateReviewedRoomSetPacket(exact).packetId,exact.packetId);
  const store=createReviewedRoomSetStore({saved});for(const pathCheckLimit of [507,1,0,-1,8193,1.5,null]){assert.equal(store.generate({pathCheckLimit}).code,'PATH_WORK_BUDGET');assert.equal(store.save(),saved);}
});
test('literal durable refusal/throw/Promise and nested request preserve accepted candidate and complete persisted save',()=>{
  for(const persist of [()=>false,()=>{throw Error('test-only');},()=>Promise.resolve(true)]){
    const store=createReviewedRoomSetStore({saved,persist});assert.equal(store.load(saved).ok,false);assert.equal(store.save(),saved);assert.equal(store.generate({pathCheckLimit:1}).code,'PATH_WORK_BUDGET');assert.equal(store.save(),saved);
  }
  let nested,stored,store;store=createReviewedRoomSetStore({saved,persist:text=>{stored=text;nested=store.load(text);return true;}});
  assert.equal(store.load(saved).ok,true);assert.equal(nested.code,'REENTRANT_ROOM_SET');assert.equal(stored,saved);assert.equal(store.save(),saved);
});
