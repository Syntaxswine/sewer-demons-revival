/** Actual fixed C6.5 input; no alternate world, SDK, renderer or visual resources. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {
 createReviewedRoomSetPacket,getReviewedRoomSetInput,getReviewedRoomSetExample,digestRoomData,
} from 'sewer-demons-revival/room-library';
import {loadFixedRoomSetPacket} from '../../tools/room-review/room-set-input.mjs';
import {projectRoomSetComparison} from '../../packages/room-review/room-set.mjs';
const fixed=loadFixedRoomSetPacket(),packet=fixed.packet;
const good=(p=packet,options)=>{const r=projectRoomSetComparison(p,options);assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const view=good(),form=id=>view.forms.find(f=>f.archetypeId===id),clone=()=>structuredClone(packet);
const sha=x=>createHash('sha256').update(x).digest('hex');
const freezeCheck=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(freezeCheck);}};
const mutablePrior=()=>structuredClone(view);
const refuse=(candidate,prior=mutablePrior(),options={})=>{
 const before=JSON.stringify(prior),r=projectRoomSetComparison(candidate,{acceptedView:prior,...options});
 assert.equal(r.ok,false);assert.equal(r.view,prior);assert.equal(JSON.stringify(prior),before);assert.equal(Object.isFrozen(prior),false);
 assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.error));assert.equal(typeof r.error.code,'string');assert.equal(typeof r.error.path,'string');return r;
};
const reseal=p=>{const {packetId,...body}=p;p.packetId='room-set-packet:'+digestRoomData(body);return p;};

test('fixed bytes and complete public producer reproduce the actual packet',()=>{
 assert.equal(fixed.text.length>1000000,true);assert.equal(Buffer.byteLength(fixed.text),2998588);
 assert.equal(sha(fixed.text),'7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8');
 const reproduced=createReviewedRoomSetPacket(getReviewedRoomSetInput());assert.deepEqual(reproduced,packet);
 assert.equal(view.identity.packetId,'room-set-packet:77272e1c426eca5b118ceee0bad395ddd248553267c0d7a265bbaaa79f4924e7');
 assert.equal(view.identity.libraryId,'room-library:97e2bc45973feec580fae06bfde1ba68d5515f52b16a8c132aa22b0e1881a295');
});

test('six real identities, individual source bindings and exact accounting remain explicit',()=>{
 assert.deepEqual(view.forms.map(f=>f.archetypeId),['dry-masonry-vaulted-bay','dry-service-cell.gauge-flat','dry-service-cell.sump-vaulted','old-drain.choked-approach','old-drain.counterweight-side','old-drain.dead-letter-terminal']);
 assert.deepEqual(view.forms.map(f=>f.contentBindings.map(b=>b.contentId)),[['TheLimeVault'],['TheGaugeHouse'],['TheSumpVault'],['TheChokedArch'],['TheCounterweight'],['TheDeadLetterDrain']]);
 assert.deepEqual(view.counts,{forms:6,localPaths:72,checkedLocalPaths:72,comparisonPlacements:24,comparisonPaths:288,declaredLaneChecks:40,supportPanels:43,blockers:884,ports:10,anchors:32,reservedZones:7,originalFiles:14,visualManifests:6});
 assert.deepEqual(view.forms.map(f=>f.local.paths.length),[12,6,6,30,6,12]);
});

test('finite support panels, blockers and source references retain exact measured data',()=>{
 for(const f of view.forms){const source=packet.input.library.geometryFiles.find(g=>g.path===f.geometryRef.path);assert.equal(f.geometryRef.sha256,source.sha256);
  assert.deepEqual(f.local.geometry.bounds,source.geometry.bounds);
  for(const key of ['floors','supports','blockers','sourceElements']){const id=key==='floors'?'floorId':key==='sourceElements'?'sourceId':'id';assert.deepEqual(f.local.geometry[key],[...source.geometry[key]].sort((a,b)=>a[id]<b[id]?-1:a[id]>b[id]?1:0));}
  assert.deepEqual(f.references.map(r=>r.contentId),f.referenceContentIds);
 }
 const drain=form('old-drain.dead-letter-terminal');assert.equal(drain.local.geometry.supports.length,1);
 assert.equal(drain.local.geometry.supports[0].bounds.max.x,1.5);assert.equal(drain.local.geometry.bounds.max.x,6);
 assert.ok(!view.forms.some(f=>Object.hasOwn(f,'filledFloor')));
});

test('full declared 2.0/2.4 metre lanes stay distinct from the 1.75 metre actor',()=>{
 assert.equal(view.bodyProfile.heightM,1.75);assert.equal(view.bodyProfile.radiusM,.25);
 assert.deepEqual(view.forms.map(f=>[...new Set(f.local.ports.map(p=>p.clearHeightM))]),[[2.4],[2],[2],[2.4],[2.4],[2.4]]);
 for(const f of view.forms)for(const p of f.comparison.placements)for(const lane of p.lanes){
  const local=f.local.ports.find(l=>l.portId===lane.portId);assert.equal(lane.clearHeightM,local.clearHeightM);assert.equal(lane.clearWidthM,1);
  assert.equal(lane.fullDeclaredLaneChecked,true);assert.equal(lane.sourceEntryBound,false);assert.ok(Math.abs(lane.ownSideEnvelope.max.h-lane.ownSideEnvelope.min.h-lane.clearHeightM)<1e-10);
 }
});

test('local floors and isolated comparison floor mappings retain distinct elevations and identities',()=>{
 const sump=form('dry-service-cell.sump-vaulted');assert.equal(sump.local.geometry.floors[0].surfaceH,.6);
 for(const f of view.forms){assert.equal(f.local.frame,'archetype-local-x-y-horizontal-h-up-metres');assert.equal(f.comparison.frame,'derived-query-evidence-x-y-horizontal-h-up-metres');
  assert.equal(f.comparison.scope,'independent-quarter-turn-comparisons');assert.deepEqual(f.comparison.placements.map(p=>p.quarterTurn),[0,1,2,3]);
  for(const p of f.comparison.placements){assert.equal(p.determinant,1);for(const floor of p.floorMapping){assert.notEqual(floor.localFloorId,floor.evidenceFloorId);assert.equal(floor.surfaceH,floor.localSurfaceH+p.translation.h);}
   for(const path of p.paths)assert.ok(p.floorMapping.some(m=>m.evidenceFloorId===path.evidenceFloorId));
  }
 }
 assert.ok(sump.comparison.placements.every(p=>p.floorMapping[0].localSurfaceH===.6&&p.floorMapping[0].surfaceH===2.6));
 assert.equal(view.campaign.instanceCount,0);assert.equal(view.campaign.sourceRouteBindingCount,0);
 assert.equal(Object.hasOwn(view,'worldId'),false);assert.equal(Object.hasOwn(view,'seed'),false);
});

test('all local and comparison path records preserve producer endpoint and point order',()=>{
 for(const f of view.forms){const e=packet.forms.find(e=>e.archetypeId===f.archetypeId);
  assert.deepEqual(f.local.paths.map(({recordNumber,...p})=>p),e.local.paths);assert.deepEqual(f.local.paths.map(p=>p.recordNumber),e.local.paths.map((_,i)=>i+1));
  for(const p of f.comparison.placements)assert.deepEqual(p.paths,e.placements.find(e=>e.quarterTurn===p.quarterTurn).paths);
 }
 const c=form('old-drain.counterweight-side'),story=c.local.anchors.find(a=>a.anchorId==='story.centre'),standing=c.local.anchors.find(a=>a.anchorId==='standing.centre');
 assert.deepEqual(story.position,standing.position);assert.notEqual(story.anchorId,standing.anchorId);
 assert.ok(c.local.paths.some(p=>p.fromAnchorId===story.anchorId&&p.toAnchorId===standing.anchorId));
});

test('outer planes/normals remain separate from inward approaches and source port associations',()=>{
 for(const f of view.forms)for(const p of f.local.ports){const a=f.local.anchors.find(a=>a.anchorId===p.approachAnchorId);assert.ok(a);assert.notDeepEqual(p.position,a.position);
  assert.equal(p.sourceEntryBound,false);const bindings=f.contentBindings.flatMap(b=>b.portBindings.filter(b=>b.portId===p.portId).map(b=>b.sourceExitId));assert.deepEqual([...p.sourceExitIds].sort(),bindings.sort());
 }
});

test('unsupported hatch/choke and Sump/Drain boundaries remain visible without invented ports or floors',()=>{
 const gauge=form('dry-service-cell.gauge-flat'),choked=form('old-drain.choked-approach'),sump=form('dry-service-cell.sump-vaulted'),drain=form('old-drain.dead-letter-terminal');
 assert.ok(gauge.local.anchors.some(a=>a.anchorId==='landmark.back-hatch'&&a.role==='landmark'));
 assert.ok(gauge.unresolved.some(u=>u.code==='UNSUPPORTED_STANDING_HATCH'));assert.equal(gauge.local.ports.length,1);
 assert.ok(choked.local.anchors.some(a=>a.anchorId==='landmark.low-squeeze'&&a.bodyReady===false));assert.ok(choked.unresolved.some(u=>u.code==='UNSUPPORTED_LOW_SOURCE_BOUNDARY'));
 assert.ok(sump.unresolved.some(u=>u.code==='UNBUILT_RAISED_DRY_APPROACH'));assert.equal(sump.local.geometry.floors.length,1);
 assert.ok(drain.unresolved.some(u=>u.code==='UNPLACED_CRAWL_INLET'));assert.ok(drain.unresolved.some(u=>u.code==='UNBUILT_CISTERN_ENDPOINT'));
 assert.ok(drain.local.anchors.some(a=>a.anchorId==='landmark.water-margin'&&a.bodyReady===false));assert.deepEqual(drain.local.ports.map(p=>p.portId),['port.cistern','port.lime-far']);
 assert.equal(drain.local.geometry.floors.length,1);
});

test('all reservations stay empty and reference-only visual manifests adopt no resource bytes',()=>{
 assert.ok(view.forms.every(f=>f.local.reservedZones.every(z=>z.contents.length===0)));
 assert.ok(view.forms.flatMap(f=>f.local.anchors).filter(a=>a.role==='item-reserved').every(a=>!Object.hasOwn(a,'itemId')));
 assert.equal(view.evidence.visualFilesAdopted,false);assert.equal(view.evidence.visualScope,'reference-only');
 assert.ok(view.evidence.originalFiles.every(f=>!Object.hasOwn(f,'utf8')));
 assert.deepEqual(view.resources.visualReferences,packet.input.visualReferences);
 assert.ok(view.resources.visualReferences.every(v=>v.scope==='reference-only'&&v.visualFilesAdopted===false));
 assert.equal(view.evidence.normalizations.length,1);assert.equal(view.evidence.normalizations[0].from,null);
 assert.equal(view.evidence.normalizedDesignAuthoringCommit,view.identity.artistCommit);
});

test('all nine levels and complete source/alias/protected-relation ledgers survive separately',()=>{
 assert.deepEqual(view.levels.map(l=>l.levelId),['L1','L2','L3','L4','L5','L6','L7','L8','L9']);
 assert.equal(view.levels.reduce((n,l)=>n+l.referenceContentIds.length,0),187);
 assert.equal(view.sourceCoverage.passageDispositions,245);assert.equal(view.resources.contentBindings.length,187);
 assert.equal(view.resources.aliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,15);
 assert.equal(view.resources.relations.length,42);assert.equal(view.resources.sourceLedger.sourceExits.length,688);
 assert.equal(view.resources.sourceLedger.sourceEffects.length,950);assert.equal(view.resources.sourceLedger.dynamicExits.length,42);
 assert.deepEqual(view.resources.sourceLedger,packet.input.library.sourceLedger);
 assert.deepEqual(view.sourceCoverage,packet.sourceCoverage);
 const exit=view.resources.aliases.find(a=>a.contentId==='ExitShaft');assert.deepEqual(exit.chain,['ExitShaft','Maintenance']);
 assert.notEqual(exit.contentId,exit.physicalLocationId);
 assert.equal(view.resources.unresolved.length,packet.input.library.design.unresolved.length);
});

test('all 688 retained routes remain unexecuted, including co-location and story identities',()=>{
 assert.equal(view.resources.sourceRoutes.length,688);assert.deepEqual(view.sourceRouteCounts,{'story-only':9,'co-located':54,unbound:625});
 assert.ok(view.resources.sourceRoutes.every(r=>r.sourceEntryBound===false));
 assert.ok(view.resources.sourceRoutes.filter(r=>r.status==='co-located').every(r=>r.diagnosticCodes.includes('COLOCATED_SOURCE_TRIGGER_UNBOUND')));
 assert.deepEqual(view.guarantees,packet.guarantees);for(const key of ['artistArrangementAdopted','campaignPlacementProved','sourceEntryBound','nativeProviderProved','renderedGeometryProved','authoredGameplayProved'])assert.equal(view.guarantees[key],false);
 assert.equal(Object.hasOwn(view,'travelIntent'),false);
});

test('identity collections use ordinal ordering while ordered source/action/path data is untouched',()=>{
 for(const [xs,key] of [[view.forms,'archetypeId'],[view.resources.aliases,'contentId'],[view.resources.contentBindings,'contentId'],[view.resources.relations,'relationId'],[view.resources.unresolved,'unresolvedId'],[view.resources.sourceRoutes,'sourceExitId']])assert.deepEqual(xs.map(x=>x[key]),xs.map(x=>x[key]).sort());
 for(const f of view.forms){for(const [xs,key] of [[f.local.anchors,'anchorId'],[f.local.ports,'portId'],[f.local.reservedZones,'zoneId']])assert.deepEqual(xs.map(x=>x[key]),xs.map(x=>x[key]).sort());}
 assert.deepEqual(view.resources.sourceLedger.sourceEffects,packet.input.library.sourceLedger.sourceEffects);
});

test('successful projection is detached and deeply frozen without modifying/freezing input or prior',()=>{
 const p=clone(),prior=mutablePrior(),before=JSON.stringify(p),old=JSON.stringify(prior),v=good(p,{acceptedView:prior});
 assert.equal(JSON.stringify(p),before);assert.equal(JSON.stringify(prior),old);assert.equal(Object.isFrozen(p),false);assert.equal(Object.isFrozen(prior),false);
 assert.notEqual(v,prior);assert.notEqual(v.resources.sourceLedger,p.input.library.sourceLedger);freezeCheck(v);
 p.forms[0].local.paths[0].points[0].x=999;prior.forms[0].local.paths[0].points[0].x=998;
 assert.notEqual(v.forms[0].local.paths[0].points[0].x,999);assert.notEqual(v.forms[0].local.paths[0].points[0].x,998);
});

test('quiet repeated projection uses neither clock nor RNG and object key ordering has no effect',()=>{
 const NativeDate=globalThis.Date,random=Math.random;
 const reverseKeys=x=>Array.isArray(x)?x.map(reverseKeys):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverseKeys(v)])):x;
 const reversed=reverseKeys(packet);
 try{globalThis.Date=new Proxy(NativeDate,{construct(){throw Error('clock consumed');},apply(){throw Error('clock consumed');},get(){throw Error('clock consumed');}});Math.random=()=>{throw Error('RNG consumed');};
  const a=good(packet),b=good(reversed,{acceptedView:a});assert.deepEqual(a,b);assert.notEqual(a,b);
 }finally{globalThis.Date=NativeDate;Math.random=random;}
});

for(const [name,change] of [
 ['changed local point',p=>{p.forms[0].local.paths[0].points[0].x+=.1;}],
 ['changed evidence floor',p=>{p.forms[2].placements[0].floorMapping[0].surfaceH=0;}],
 ['changed body',p=>{p.bodyProfile.heightM=1.6;}],
 ['fabricated campaign instance',p=>{p.campaignInstances.push({instanceId:'invented'});} ],
 ['bound source trigger',p=>{p.sourceRoutes[0].sourceEntryBound=true;}],
 ['claimed native proof',p=>{p.guarantees.nativeProviderProved=true;}],
])test(`resealed artifact refusal preserves mutable prior: ${name}`,()=>{const p=clone();change(p);const r=refuse(reseal(p));assert.equal(r.error.code,'ROOM_SET_PACKET_IDENTITY');});

for(const [name,change] of [
 ['original bytes',p=>{p.input.originalFiles[0].utf8+=' ';}],
 ['normalized geometry',p=>{p.input.library.geometryFiles[0].geometry.supports[0].bounds.min.x-=.01;}],
 ['visual manifest',p=>{p.input.visualReferences[0].manifest.extra='not selected';}],
 ['packet context',p=>{p.context.libraryId='room-library:foreign';}],
])test(`producer identity refusal preserves prior: ${name}`,()=>{const p=clone();change(p);assert.ok(refuse(p).error.diagnostics.length>0);});

for(const [name,value] of [['null',null],['array',[]],['empty',{}],['invalid JSON','{'],['foreign profile',{schemaVersion:1,profile:'other'}]])test(`invalid input refuses quietly: ${name}`,()=>{refuse(value);});

test('partial Counterweight example remains partial and cannot replace the complete review',()=>{
 const partial=getReviewedRoomSetExample();assert.equal(partial.guarantees.completeSetValidated,false);
 assert.equal(refuse(partial).error.code,'ROOM_SET_PACKET_PROFILE');
});

test('foreign explicit context refuses without changing the packet or accepted review',()=>{
 const before=JSON.stringify(packet),r=refuse(packet,mutablePrior(),{context:{selectionId:view.identity.selectionId,libraryId:'room-library:foreign'}});
 assert.equal(r.error.code,'ROOM_SET_CONTEXT');assert.equal(JSON.stringify(packet),before);
});

test('matching explicit public context and complete JSON text project the same view',()=>{
 assert.deepEqual(good(fixed.text,{context:{selectionId:view.identity.selectionId,libraryId:view.identity.libraryId}}),view);
});

test('input accessors, cycles, symbols and nonfinite numbers refuse without invoking accessors',()=>{
 let reads=0;const accessor={schemaVersion:1};Object.defineProperty(accessor,'profile',{enumerable:true,get(){reads++;throw Error('getter executed');}});
 assert.equal(refuse(accessor).error.code,'PLAIN_DATA_REQUIRED');assert.equal(reads,0);
 const cyclic={};cyclic.self=cyclic;assert.equal(refuse(cyclic).error.code,'CYCLIC_DATA');
 assert.equal(refuse({[Symbol('x')]:1}).error.code,'PLAIN_DATA_REQUIRED');assert.equal(refuse({x:NaN}).error.code,'INVALID_NUMBER');
});

test('malformed options are bounded refusals and retain a safely supplied prior',()=>{
 const prior=mutablePrior();assert.equal(projectRoomSetComparison(packet,null).error.code,'invalid_options');
 for(const options of [{acceptedView:prior,unknown:1},{acceptedView:prior,[Symbol('unknown')]:1}]){const r=projectRoomSetComparison(packet,options);assert.equal(r.ok,false);assert.equal(r.view,prior);assert.equal(r.error.code,'invalid_options');}
 let reads=0;const options={acceptedView:prior};Object.defineProperty(options,'context',{enumerable:true,get(){reads++;throw Error('getter executed');}});
 const r=projectRoomSetComparison(packet,options);assert.equal(r.ok,false);assert.equal(r.view,prior);assert.equal(reads,0);
 const accepted={};Object.defineProperty(accepted,'acceptedView',{enumerable:true,get(){reads++;throw Error('getter executed');}});
 assert.equal(projectRoomSetComparison(packet,accepted).ok,false);assert.equal(reads,0);
 assert.equal(projectRoomSetComparison(packet,{acceptedView:{}}).ok,false);
});

test('prior children are not traversed or frozen during malformed refresh refusal',()=>{
 const prior=mutablePrior();let reads=0;Object.defineProperty(prior.forms[0],'probe',{enumerable:true,get(){reads++;throw Error('prior traversed');}});
 const r=projectRoomSetComparison(null,{acceptedView:prior});assert.equal(r.ok,false);assert.equal(r.view,prior);assert.equal(reads,0);assert.equal(Object.isFrozen(prior.forms[0]),false);
});

test('direct model import is inert and exports no CLI, renderer or host capability',()=>{
 const moduleUrl=new URL('../../packages/room-review/room-set.mjs',import.meta.url).href;
 const child=spawnSync(process.execPath,['--input-type=module','-e',`const m=await import(${JSON.stringify(moduleUrl)});process.stdout.write(JSON.stringify(Object.keys(m)));`],{encoding:'utf8',timeout:15000});
 assert.equal(child.status,0,child.stderr);assert.equal(child.stderr,'');assert.equal(child.stdout,'["projectRoomSetComparison"]');
});

test('accepted fourteen-file vault/query-plan packet remains byte-identical',()=>{
 const base=new URL('../../docs/ui/room-review/',import.meta.url),bytes=readFileSync(new URL('query-plan/provenance.json',base));
 assert.equal(sha(bytes),'3d94bd5631b1f3bd3770e6254a4ba1013b8f3b66ee203da4b38329a2b1233751');
 const closure=JSON.parse(bytes).combinedClosure,files=[...closure.unchangedSourceFiles,...closure.derivedFiles];
 assert.equal(files.length+1,14);
 for(const f of files){const bytes=readFileSync(new URL(f.path,base));assert.equal(bytes.length,f.bytes,f.path);assert.equal(sha(bytes),f.sha256,f.path);}
});
