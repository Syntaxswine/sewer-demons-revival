import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generateCampaign,catalogue,connectorLedger} from '../../packages/campaign/index.mjs';
import {createRoomLibrary,assembleCampaignRooms,validateRoomAssembly,encodeRoomAssembly,decodeRoomAssembly,createRoomAssemblyStore,canonicalRoomData,digestRoomData,RoomLibraryError,ROOM_BODY_PROFILE} from 'sewer-demons-revival/room-library';
import {fixture} from './fixture.mjs';

const world=generateCampaign({seed:'c6-fixture-world'}),f=fixture(),library=createRoomLibrary(f.design,f.geometryFiles),inputs={world,library};
const assemble=(options={})=>assembleCampaignRooms({...inputs,seed:'c6-fixture-assembly',...options});
const accepted=assemble(),copy=structuredClone;
const refuses=(fn,code)=>assert.throws(fn,e=>e instanceof RoomLibraryError&&e.code===code);
const bayRoutes=a=>a.routeBindings.filter(r=>['route:TheLimeVault:exit:0','route:TheDeadLetterDrain:exit:1'].includes(r.routeId));
function changedLibrary(change){
  const x=fixture(),form=x.design.archetypes[0],g=JSON.parse(x.geometryFiles[form.geometryRef.path]);change(g,form,x.design);
  const utf8=JSON.stringify(g);x.geometryFiles[form.geometryRef.path]=utf8;form.geometryRef.sha256=createHash('sha256').update(utf8).digest('hex');return createRoomLibrary(x.design,x.geometryFiles);
}
function addBlocker(g,id,min,max){g.blockers.push({id,bounds:{min,max},sourceIds:['construction.west']});}
function fixtureRoots(form,design,roots,levelId){
  form.referenceContentIds=roots;form.levelIds=[levelId];const aliases=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId]));
  for(const b of design.contentBindings){
    if(b.status==='archetype'){b.status='requires-special';b.archetypeId=null;b.storyAnchorId=null;b.portBindings=[];}
    if(roots.includes(aliases.get(b.contentId))){b.status=b.contentId===aliases.get(b.contentId)?'archetype':'co-located';b.archetypeId=b.status==='archetype'?form.archetypeId:null;b.storyAnchorId='story.main';b.portBindings=[];}
  }
}

test('test-only assembly accounts for all nine levels without changing retained campaign/source ledgers',()=>{
  assert.equal(accepted.scope,'test-only');assert.equal(accepted.placeBindings.length,187);assert.equal(accepted.routeBindings.length,world.routes.length);
  assert.equal(new Set(accepted.placeBindings.map(p=>catalogue.places.find(s=>s.contentId===p.contentId).levelId)).size,9);
  assert.deepEqual(accepted.sourceLedger,library.sourceLedger);assert.deepEqual(accepted.sourceLedger.sourceExits,catalogue.exits);
  assert.equal(accepted.sourceLedger.passageDispositions.length,245);assert.equal(accepted.sourceLedger.dynamicExits.length,42);
  assert.deepEqual(accepted.guarantees,{sourceLedgerPreserved:true,nativeProviderProved:false,authoredGameplayProved:false});
  for(const route of world.routes){const binding=accepted.routeBindings.find(r=>r.routeId===route.routeId);for(const key of Object.keys(route))assert.deepEqual(binding[key],route[key]);}
  for(const c of connectorLedger(world)){const b=accepted.routeBindings.find(r=>r.routeId===c.routeId);assert.deepEqual(b.generatedProvenance,c);assert.equal(b.status,'unbound');}
});

test('one preauthored collar seam has reversible real paths, common physical floor and no envelope overlap',()=>{
  assert.equal(accepted.instances.length,2);assert.equal(accepted.chunks.length,1);
  const routes=bayRoutes(accepted);assert.equal(routes.length,2);assert.ok(routes.every(r=>r.status==='bound'));
  assert.deepEqual(routes[0].geometryPath,routes[1].geometryPath.toReversed());assert.equal(routes[0].physicalFloorId,routes[1].physicalFloorId);
  const [a,b]=accepted.instances,overlap=['x','y','h'].every(k=>Math.min(a.bounds.max[k],b.bounds.max[k])>Math.max(a.bounds.min[k],b.bounds.min[k]));assert.equal(overlap,false);
  assert.ok(a.floorBindings.every(x=>b.floorBindings.some(y=>y.assemblyFloorId===x.assemblyFloorId&&y.elevationM===x.elevationM)));
  assert.ok(routes[0].geometryPath.length>=5);assert.ok(routes[0].geometryPath.every(p=>p.h===a.floorBindings[0].elevationM));
  for(const route of routes){assert.equal(route.gateId,null);assert.deepEqual(route.conditions,[]);assert.deepEqual(route.precedingActionEffects,[]);assert.ok(route.geometryPath.every(Object.isFrozen));}
  for(const route of routes){const a=accepted.instances.find(i=>i.instanceId===route.fromInstanceId),b=accepted.instances.find(i=>i.instanceId===route.toInstanceId);assert.equal(a.chunkId,b.chunkId);assert.ok(accepted.chunks.find(c=>c.chunkId===a.chunkId).floors.some(f=>f.floorId===route.physicalFloorId));}
  assert.ok(accepted.routeBindings.filter(r=>r.status!=='bound').every(r=>r.geometryPath.length===0&&r.physicalFloorId===null));
  for(const c of accepted.chunks)for(const id of [c.chunkId,...c.instanceIds,...c.floors.map(x=>x.floorId)])assert.ok(id.length<=96);
});

test('deterministic replay and meaningful placement/quarter-turn variation use only measured geometry',()=>{
  assert.equal(canonicalRoomData(assemble()),canonicalRoomData(accepted));
  const layouts=new Set();for(let i=0;i<8;i++){
    const a=assemble({seed:'variation-'+i});layouts.add(canonicalRoomData(a.instances.map(r=>({p:r.position,q:r.quarterTurn}))));
    assert.equal(bayRoutes(a).filter(r=>r.status==='bound').length,2);
    for(const instance of a.instances){assert.ok([0,1,2,3].includes(instance.quarterTurn));const size=[instance.bounds.max.x-instance.bounds.min.x,instance.bounds.max.y-instance.bounds.min.y].sort();assert.deepEqual(size,[4,6]);}
  }
  assert.ok(layouts.size>=6);
});

test('locally clear pads with a full-width internal barrier never certify a route',()=>{
  const blocked=changedLibrary(g=>addBlocker(g,'internal-barrier',{x:0,y:4,h:0},{x:4,y:4.02,h:2.2}));
  const a=assemble({library:blocked});assert.equal(a.instances.length,2);assert.ok(bayRoutes(a).every(r=>r.status==='unbound'&&r.diagnosticCodes.includes('INTERNAL_PATH_UNBOUND')));
  assert.ok(bayRoutes(a).every(r=>r.geometryPath.length===0&&r.physicalFloorId===null));
});

test('thin internal overhead and a support gap refuse through paths although all authored pads still stand',()=>{
  for(const l of [
    changedLibrary(g=>addBlocker(g,'low-beam',{x:1.9,y:4,h:1.749},{x:2.1,y:4.001,h:1.76})),
    changedLibrary(g=>{const panel=g.supports.find(s=>s.bounds.min.y===2);panel.bounds.max.y=3.8;const upper=g.supports.find(s=>s.bounds.min.y===4);upper.bounds.min.y=4.1;})
  ]){const a=assemble({library:l});assert.ok(bayRoutes(a).every(r=>r.status==='unbound'));}
});
test('positive-volume sub-micrometre obstructions and support gaps are not rounded away',()=>{
  for(const l of [changedLibrary(g=>addBlocker(g,'very-thin',{x:0,y:4,h:0},{x:4,y:4+1e-10,h:2.2})),
    changedLibrary(g=>{g.supports.find(s=>s.id==='support.bay.1').bounds.max.y=4-1e-10;})])assert.ok(bayRoutes(assemble({library:l})).every(r=>r.status==='unbound'));
});

test('declared standing waypoints prove a bend rather than a chord through a blocker',()=>{
  const bent=changedLibrary((g,form)=>{
    addBlocker(g,'offset-barrier',{x:1.5,y:4,h:0},{x:2.5,y:4.1,h:2.2});
    form.anchors.push({anchorId:'bend.lower',role:'standing',position:{x:1,y:3,h:0},supportId:'support.bay.1'},
      {anchorId:'bend.upper',role:'standing',position:{x:1,y:5,h:0},supportId:'support.bay.2'});
  });
  const a=assemble({library:bent});assert.ok(bayRoutes(a).every(r=>r.status==='bound'));
  assert.ok(bayRoutes(a)[0].geometryPath.length>bayRoutes(accepted)[0].geometryPath.length);
});

test('incompatible declared query lanes remain unbound without narrowing geometry or body',()=>{
  const mismatch=changedLibrary((g,form)=>{form.ports.find(p=>p.portId==='far').clearWidthM=.8;});
  const a=assemble({library:mismatch});assert.ok(bayRoutes(a).every(r=>r.status==='unbound'&&r.diagnosticCodes.includes('PORT_LANE_MISMATCH')));
  assert.equal(ROOM_BODY_PROFILE.heightM,1.75);assert.equal(ROOM_BODY_PROFILE.radiusM,.25);
});

test('no quarter-turn mirror or automatic cap removal makes incompatible forms mate',()=>{
  const incompatible=changedLibrary((g,form)=>{form.allowedQuarterTurns=[0];const p=form.ports.find(p=>p.portId==='near');p.normal={x:0,y:1};p.position.y=6;p.approachAnchorId='approach.far';p.supportId='support.bay.2';});
  const a=assemble({library:incompatible});assert.ok(bayRoutes(a).every(r=>r.status==='unbound'));assert.equal(a.chunks.length,2);
});

test('a non-standing story marker cannot acquire a bound physical place or route',()=>{
  const l=changedLibrary((g,form)=>{const story=form.anchors.find(a=>a.anchorId==='story.main');story.role='story';story.position={x:2,y:3,h:3};story.supportId=null;});
  const a=assemble({library:l});assert.ok(a.placeBindings.filter(p=>['TheLimeVault','TheDeadLetterDrain'].includes(p.contentId)).every(p=>p.status==='unbound'&&p.diagnosticCodes.includes('STORY_ANCHOR_UNREACHABLE')));
  assert.ok(bayRoutes(a).every(r=>r.status==='unbound'));
});

test('protected native, source minimum bundles and unresolved spatial relations cannot be flattened into shells',()=>{
  for(const id of ['Hellmouth','TheThroat','TheArrivals','TheIndenture'])assert.equal(accepted.placeBindings.find(p=>p.contentId===id).instanceId,null);
  const l=changedLibrary((g,form,d)=>d.relations.push({relationId:'test-only.preserve-return',kind:'return-side',contentIds:['TheLimeVault','TheDeadLetterDrain'],passageIds:['TheLimeVault','TheDeadLetterDrain'],evidence:'Test-only unsupported measured return-side bundle.'}));
  const a=assemble({library:l});assert.equal(a.instances.length,0);assert.ok(bayRoutes(a).every(r=>r.status==='unbound'));assert.ok(a.diagnostics.some(d=>d.code==='RELATION_PHYSICAL_SCOPE_UNPROVED'));
});
test('explicit unresolved source ports do not become bound because their generic geometry mates',()=>{
  const l=changedLibrary((g,form,d)=>d.unresolved.push({unresolvedId:'test-only.unbuilt-exit',contentIds:[],sourceExitIds:['TheLimeVault:exit:0'],code:'NOT_ADOPTED',reason:'Test-only unbuilt source trigger.'}));
  const a=assemble({library:l});assert.ok(bayRoutes(a).every(r=>r.status==='unbound'));assert.ok(bayRoutes(a).some(r=>r.diagnosticCodes.includes('DESIGN_UNRESOLVED_UNBOUND')));
});
test('minimum retained source bundle is held unbound even when every member has an otherwise usable fixture shell',()=>{
  const l=changedLibrary((g,form,d)=>fixtureRoots(form,d,['Maintenance','Outfall'],'L1'));
  const a=assemble({library:l});assert.equal(a.instances.length,0);
  for(const c of ['Maintenance','Outfall','ExitShaft'])assert.ok(a.placeBindings.find(p=>p.contentId===c).diagnosticCodes.includes('PROTECTED_BUNDLE_UNBOUND'));
});
test('co-located source identities share one instance but retain their own passages and unbound triggers',()=>{
  const l=changedLibrary((g,form,d)=>fixtureRoots(form,d,['TheHooks'],'L8')),a=assemble({library:l});
  assert.equal(a.instances.length,1);const hooks=a.placeBindings.find(p=>p.contentId==='TheHooks'),ward=a.placeBindings.find(p=>p.contentId==='TheWard');
  assert.equal(hooks.status,'bound');assert.equal(ward.status,'bound');assert.equal(ward.physicalLocationId,'TheHooks');assert.equal(hooks.instanceId,ward.instanceId);assert.notDeepEqual(hooks.passageIds,ward.passageIds);
  assert.ok(a.routeBindings.every(r=>r.status!=='bound'));assert.ok(a.routeBindings.filter(r=>r.status==='co-located').every(r=>r.geometryPath.length===0&&r.diagnosticCodes.includes('SOURCE_TRIGGER_UNBOUND')));
});

test('gates, story transfers and original conditional effects remain explicit and unexecuted',()=>{
  for(const r of accepted.routeBindings){const exit=catalogue.exits.find(e=>e.exitId===r.sourceExitId);if(exit){assert.deepEqual(r.conditions,exit.conditions);assert.deepEqual(r.precedingActionEffects,exit.precedingActionEffects);}
    if(r.gateId!==null||r.kind==='story'||r.conditions.length||r.precedingActionEffects.length)assert.notEqual(r.status,'bound');
  }
  const before=canonicalRoomData({world,library});const original=Math.random;Math.random=()=>{throw new Error('global RNG must stay quiet');};
  try{assemble();const store=createRoomAssemblyStore({...inputs,assembly:accepted});store.snapshot();store.save();}finally{Math.random=original;}
  assert.equal(canonicalRoomData({world,library}),before);
});

test('complete artifact save restores exact placements/source/path witnesses and refuses tamper even when resealed',()=>{
  const saved=encodeRoomAssembly(accepted,inputs);assert.equal(encodeRoomAssembly(decodeRoomAssembly(saved,inputs),inputs),saved);
  for(const change of [a=>a.instances[0].position.x++,a=>a.routeBindings.find(r=>r.status==='bound').geometryPath[1].x++,a=>a.sourceLedger.sourceEffects.pop(),a=>a.placeBindings[0].passageIds.pop(),a=>a.guarantees.nativeProviderProved=true]){
    const a=copy(accepted);change(a);const{assemblyId,...body}=a;a.assemblyId='assembly:'+digestRoomData(body);refuses(()=>validateRoomAssembly(a,inputs),'ASSEMBLY_IDENTITY');
  }
  refuses(()=>decodeRoomAssembly(saved,{...inputs,world:generateCampaign({seed:'other-world'})}),'ASSEMBLY_CONTEXT');
  refuses(()=>decodeRoomAssembly(saved,{...inputs,library:changedLibrary((g,form)=>form.limits.push('Different query library identity.'))}),'ASSEMBLY_CONTEXT');
  const old=copy(accepted);old.assemblerVersion='room-assembly-unsupported';refuses(()=>validateRoomAssembly(old,inputs),'ASSEMBLY_VERSION');
});

test('bounded generation and load refusals preserve the complete prior accepted artifact and persist no partial candidate',()=>{
  let calls=0;const store=createRoomAssemblyStore({...inputs,assembly:accepted,persist:()=>{calls++;return true;}}),saved=store.save(),prior=store.snapshot();
  assert.equal(store.generate({seed:'does-not-fit',extentM:4,attemptLimit:1}).code,'ASSEMBLY_SEARCH_EXHAUSTED');
  assert.equal(store.generate({seed:'bad-budget',attemptLimit:33}).code,'GENERATION_BUDGET');
  assert.equal(store.generate({seed:'wrong-input',world}).code,'RECORD_FIELDS');
  assert.equal(store.load(saved.replace(accepted.libraryId,'room-library:wrong')).ok,false);
  assert.equal(store.load('x'.repeat(8_000_001)).code,'DATA_BUDGET');assert.equal(store.save(),saved);assert.equal(store.snapshot(),prior);assert.equal(calls,0);
});

test('persistence false/throw/async and reentrant calls do not partially swap accepted assembly',()=>{
  for(const persist of [()=>false,()=>{throw new Error('test refusal');},()=>{throw null;},()=>Promise.resolve(true)]){
    const store=createRoomAssemblyStore({...inputs,assembly:accepted,persist}),before=store.save();assert.equal(store.generate({seed:'next'}).ok,false);assert.equal(store.save(),before);
  }
  let nested,store;store=createRoomAssemblyStore({...inputs,persist:()=>{nested=store.generate({seed:'reentrant'});return true;}});
  const result=store.generate({seed:'outer'});assert.equal(result.ok,true);assert.equal(nested.code,'REENTRANT_ASSEMBLY');assert.equal(store.snapshot().seed,'outer');
});

test('constructor/load share bounded decoder, unsupported shapes fail and caller mutation cannot change state',()=>{
  const a=copy(accepted),store=createRoomAssemblyStore({...inputs,assembly:a});a.instances[0].position.x++;
  assert.deepEqual(store.snapshot(),accepted);assert.ok(Object.isFrozen(store.snapshot().routeBindings));
  for(const bad of [false,{schemaVersion:1,profile:'room-assembly-v0'},'x'.repeat(8_000_001)])assert.throws(()=>createRoomAssemblyStore({...inputs,assembly:bad}),RoomLibraryError);
  refuses(()=>validateRoomAssembly(null,inputs),'ASSEMBLY_PROFILE');
  let reads=0;const context={get world(){reads++;return world;},library};refuses(()=>validateRoomAssembly(accepted,context),'PLAIN_DATA_REQUIRED');refuses(()=>createRoomAssemblyStore(context),'PLAIN_DATA_REQUIRED');assert.equal(reads,0);
});
