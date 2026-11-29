import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import * as api from 'sewer-demons-revival/room-library/catalogue/forms/nautilus';
import {createMeasuredRoomCatalogueLocal,getMeasuredRoomCatalogueInput} from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {createInteractionActor,createInteractionQueries} from '@nautilus-engine/core/interactions';
import {openWorld} from '@nautilus-engine/core/world';
import {auditFormSegment} from './catalogue-form-native-audit.mjs';
import {runCatalogueNoBumpRegression} from './catalogue-forms-no-bump.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
function refused(make,code){let error;try{make();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(code)assert.equal(error.code,code);return{code:error.code,path:error.path};}
export function runCatalogueFormsShared(out){
 const identity=api.getRoomCatalogueFormsNativeIdentity(),input=getMeasuredRoomCatalogueInput(),contexts=[],cases=[],diagnostics=[];
 for(const f of identity.forms){
  const d=JSON.parse(readFileSync(join(out,f.archetypeId,'definition.json'))),local=createMeasuredRoomCatalogueLocal(f.archetypeId);assert.deepEqual(d.localArtifact,local);assert.equal(d.source.sourceContextDigest,local.sourceContextDigest);assert.equal(d.source.sourcePassagesDigest,digestRoomData(d.sourcePassages));assert.equal(d.source.inputId,input.artifactId);assert.equal(d.source.sourceLedgerDigest,digestRoomData(input.library.sourceLedger));
  const roots=new Set(local.sourceContext.contentBindings.flatMap(b=>b.passageIds)),owners=new Set([...roots,...local.sourceContext.sourceExits.map(e=>e.passageId)]);assert.deepEqual(d.sourcePassages,input.library.sourceLedger.sourcePassages.filter(p=>owners.has(p.passageId)));
  for(const p of d.ports){const expected=local.local.ports.find(x=>x.portId===p.portId);assert.deepEqual(p.sourceExitIds,expected.sourceExitIds);assert.equal(p.matched,false);assert.equal(p.sourceEntryBound,false);}
  assert.equal(d.guarantees.sourceEntryBound,false);assert.ok(d.reservedZones.every(z=>z.contents.length===0));contexts.push({archetypeId:f.archetypeId,source:d.source,sourcePassages:d.sourcePassages,sourceContext:local.sourceContext,ports:d.ports.map(p=>({portId:p.portId,sourceExitIds:p.sourceExitIds,matched:false})),contextId:d.contextId,permissionStatus:'not-evaluated',sourceEvents:0});
 }
 const sump=contexts.find(c=>c.archetypeId==='dry-service-cell.sump-vaulted'),effects=sump.sourceContext.sourceEffects.filter(e=>e.passageId==='TheSluiceFork');assert.deepEqual(effects.map(e=>[e.effectId,e.source,e.conditions,e.trigger,e.line]),[['TheSluiceFork:effect:1','$coins to $coins - 12',['not ($sumpVaultLooted)','$coins gte 12'],'action',950],['TheSluiceFork:effect:3','"legL" "filth" 16',['not ($sumpVaultLooted)','not (setup.has("waders"))'],'action',959]]);
 const gallery=contexts.find(c=>c.archetypeId==='service-run.daylight-grate-gallery');assert.deepEqual(gallery.sourceContext.contentBindings.map(b=>b.contentId),['TheAreaGrate','TheGalleryOfGrates']);
 const counter=contexts.find(c=>c.archetypeId==='old-drain.counterweight-side');assert.deepEqual(counter.sourceContext.sourceExits.map(e=>[e.exitId,e.conditions]),[['TheChokedArch:exit:1',['not ($archCleared)']],['TheCounterweight:exit:0',[]]]);
 const laf=contexts.find(c=>c.archetypeId==='frontage.open-lost-found-counter');assert.deepEqual(laf.ports.map(p=>p.sourceExitIds),[['TheLostAndFound:exit:0','TheLostAndFound:exit:1']]);
 const aId='frontage.open-lost-found-counter',saved=readFileSync(join(out,aId,'checkpoint.json'),'utf8'),accepted=api.decodeRoomCatalogueFormNativeCheckpoint(saved),d=accepted.definition,store=api.createRoomCatalogueFormNativeStore({saved,contextId:d.contextId});
 for(const[name,edit]of[
  ['source context',v=>v.localArtifact.sourceContext.sourceEffects[0].conditions=[]],
  ['one source exit removed',v=>v.ports[0].sourceExitIds.pop()],
  ['foreign root port',v=>v.ports[0].sourceExitIds.push('TheQuietBooth:exit:0')],
  ['source body digest',v=>v.sourcePassages[0].source.bodyDigest='changed'],
  ['input descriptor',v=>v.catalogueIdentity.catalogueDescriptor.input.sha256='changed'],
  ['native floor',v=>v.floorMapping[0].nativeFloorIndex=6],
  ['reverse identity',v=>v.reverseIds[0].localId+='changed'],
  ['world geometry',v=>v.world.surfaces.pop()],
  ['encoded world',v=>v.encodedWorld+=' '],
  ['body',v=>v.body.heightM=1.9],
  ['policy',v=>v.movement.maxInputSeconds=.5],
  ['world limits',v=>v.providerEvidence.worldLimits.surfaces++],
  ['host work limits',v=>v.limits.pathChecks++],
  ['story authority',v=>v.guarantees.storyExecuted=true]
 ]){const v=structuredClone(d);edit(v);const{bindingId,...body}=v;v.bindingId='catalogue-form-native:'+digestRoomData(body);cases.push({kind:'resealed-'+name,...refused(()=>api.validateRoomCatalogueFormNativeDefinition(v),'CATALOGUE_FORMS_NATIVE_IDENTITY')});assert.equal(store.accept(v,accepted.actor).ok,false);assert.equal(store.save(),saved);}
 const other=readFileSync(join(out,'dry-service-cell.sump-vaulted/checkpoint.json'),'utf8'),before=store.save(),bad=store.load(other);assert.equal(bad.code,'CATALOGUE_FORMS_NATIVE_CONTEXT');assert.equal(store.save(),before);cases.push({kind:'pinned-store-other-form-refusal',code:bad.code});
 const general=api.createRoomCatalogueFormNativeStore({saved});assert.equal(general.load(other).ok,true);assert.equal(general.save(),other);cases.push({kind:'unpinned-store-valid-other-form-acceptance',accepted:true,scope:'Documented general acceptance, not a source/run handoff.'});
 const changed=structuredClone(accepted);changed.actor.position.h+=1;const result=store.load(canonicalRoomData(changed));assert.equal(result.ok,false);assert.equal(store.save(),saved);cases.push({kind:'changed-actor-load-preserves-record',code:result.code});
 for(const options of[{queryLimits:{pathChecks:1}},{queryLimits:{coverageWork:1}},{quarterTurn:-1},{scale:2},{translation:{x:8192,y:24,h:2}}])cases.push({kind:'input/work/provider-limit',options,...refused(()=>api.compileRoomCatalogueFormNative({archetypeId:aId,...options}))});
 const padded=' '.repeat(8_000_000-Buffer.byteLength(saved))+saved;assert.equal(api.createRoomCatalogueFormNativeStore({saved:padded}).save(),saved);assert.equal(store.load(padded).ok,true);cases.push({kind:'exact8MB-constructor-load',accepted:true,bytes:Buffer.byteLength(padded)});cases.push({kind:'8MB+1-constructor',...refused(()=>api.createRoomCatalogueFormNativeStore({saved:' '+padded}),'DATA_BUDGET')});assert.equal(store.load(' '+padded).code,'DATA_BUDGET');assert.equal(store.save(),saved);
 cases.push({kind:'over-depth-text',...refused(()=>api.createRoomCatalogueFormNativeStore({saved:'['.repeat(30)+'0'+']'.repeat(30)}),'DATA_BUDGET')});
 // Literal public tolerances in copied worlds are never accepted native definitions.
 const vault=JSON.parse(readFileSync(join(out,'dry-masonry-vaulted-bay/definition.json'))),g=structuredClone(vault.queryGeometry),world=structuredClone(vault.world),cx=vault.request.translation.x,cy=vault.request.translation.y,support=g.supports.find(s=>s.bounds.min.y>Math.min(...g.supports.map(s=>s.bounds.min.y))&&s.bounds.min.x<cx&&s.bounds.max.x>cx),old=support.bounds.min.y,point={x:cx,y:old,h:vault.floorMapping[0].elevationM},surface=world.surfaces.find(s=>s.id===support.id);assert.ok(surface);support.bounds.min.y+=1e-9;surface.bounds.min.y+=1e-9;
 const lane=createInteractionActor({id:'diagnostic-gap-lane',position:point,floorId:vault.floorMapping[0].nativeFloorId,radiusM:.5,heightM:2.4,speedMps:2.4}),gap=auditFormSegment(g,point,point,lane.floorId,.5,2.4);assert.equal(gap.covered,false);diagnostics.push({kind:'copied-world1nm-support-gap',actor:lane,exact:gap,literal:createInteractionQueries(openWorld(world)).landing({actor:lane,landing:{position:point,floorId:lane.floorId}}),admitted:false});
 const cg=structuredClone(vault.queryGeometry),cw=structuredClone(vault.world),cp=vault.anchors.find(a=>a.anchorId==='standing.centre').position,ceiling={id:'diagnostic.ceiling',bounds:{min:{x:cp.x-.5,y:cp.y-.5,h:cp.h+1.75-1e-9},max:{x:cp.x+.5,y:cp.y+.5,h:cp.h+2}}};cg.blockers.push(ceiling);cw.surfaces.push({...ceiling,floorId:lane.floorId,role:'solid',supports:false,supportFloorId:null});const human=createInteractionActor({id:'diagnostic-height',position:cp,floorId:lane.floorId,radiusM:.25,heightM:1.75,speedMps:2.4}),head=auditFormSegment(cg,cp,cp,human.floorId,.25,1.75);assert.ok(head.roundObstructionIds.length);diagnostics.push({kind:'copied-world1nm-headroom-deficit',actor:human,exact:head,literal:createInteractionQueries(openWorld(cw),{movementProfile:'disc-slide-v1'}).walk({state:vault.interactions,actor:human,from:cp,to:cp}),admitted:false});
 // Coordinate representation can refuse a mathematically translated closed edge.
 let frameRefusal;try{api.compileRoomCatalogueFormNative({archetypeId:'organic.grown-bone-surgery-cell',quarterTurn:0,translation:{x:16,y:16,h:2}});}catch(e){frameRefusal={code:e.code,path:e.path};}
 assert.deepEqual(frameRefusal,{code:'CATALOGUE_FORMS_NATIVE_LANE',path:'/ports/port.meat-row-return'});
 let defaultRefusal;try{api.compileRoomCatalogueFormNative({archetypeId:'organic.grown-bone-surgery-cell'});}catch(e){defaultRefusal={code:e.code,path:e.path};}assert.deepEqual(defaultRefusal,frameRefusal);
 diagnostics.push({kind:'literal-decimal-frame-support-representation',frame:{quarterTurn:0,translation:{x:16,y:16,h:2}},intendedDecimalCoordinates:{planeY:'15.76',laneCentreY:'16.26',recoveredFootY:'15.76'},mathematicalPlane:16-.24,laneCentre:(16-.24)+.5,recoveredFoot:((16-.24)+.5)-.5,representationGapM:((16-.24)+.5)-.5-(16-.24),result:frameRefusal,defaultFormCall:{options:{archetypeId:'organic.grown-bone-surgery-cell'},result:defaultRefusal},admitted:false,scope:'No epsilon/repair. Current witnessed frames use24/40/48/56m translations; this is a separate refused/default-frame observation.'});
 const noBump=runCatalogueNoBumpRegression(JSON.parse(readFileSync('no-bump.input.json')));
 return{schemaVersion:1,profile:'catalogue-forms-native-current-shared-v1',identity:identity.catalogueFormsNativeId,contexts,cases,diagnostics,noBump,acceptedCheckpoint:{bytes:Buffer.byteLength(saved),sha256:hash(saved)},sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,sourceEvents:0};
}
