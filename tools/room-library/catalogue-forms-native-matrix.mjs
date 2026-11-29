// One finite form chunk. Every world is independent; source permission is never evaluated.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as api from 'sewer-demons-revival/room-library/catalogue/forms/nautilus';
import {createInteractionActor} from '@nautilus-engine/core/interactions';
import {serializeWorld} from '@nautilus-engine/core/world';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {formPoint,formDirection,auditCatalogueFormTransform,auditFormSegment} from './catalogue-form-native-audit.mjs';
import {createCatalogueMotionEvidence,motionDistance} from './catalogue-forms-motion.mjs';
export const CATALOGUE_MATRIX_FRAMES=Object.freeze([0,1,2,3].map(q=>({quarterTurn:q,translation:{x:[24,40,48,56][q],y:[24,40,48,56][q],h:2+q}})));
const hash=s=>createHash('sha256').update(s).digest('hex');
const contactPlans={
 'dry-masonry-vaulted-bay':[{kind:'sidewall-slide',start:{x:1.6,y:0},vector:{x:1,y:1}}],
 'dry-service-cell.gauge-flat':[{kind:'sidewall-slide',start:{x:1.1,y:0},vector:{x:1,y:1}},{kind:'unsupported-back-hatch',start:{x:0,y:1.2},vector:{x:0,y:1}}],
 'dry-service-cell.sump-vaulted':[{kind:'sidewall-slide',start:{x:1.1,y:0},vector:{x:1,y:1}}],
 'old-drain.choked-approach':[{kind:'sidewall-slide',start:{x:1.9,y:1.1},vector:{x:1,y:.4}},{kind:'unsupported-low-choke',start:{x:0,y:1.45},vector:{x:0,y:1}}],
 'old-drain.counterweight-side':[{kind:'sidewall-slide',start:{x:.8,y:.4},vector:{x:1,y:1}}],
 'old-drain.dead-letter-terminal':[{kind:'jamb-contact',start:{x:.55,y:.7},vector:{x:-1,y:0},seconds:.1}],
 'service-run.abandoned-barrel':[{kind:'sidewall-slide',start:{x:.9,y:0},vector:{x:1,y:1}}],
 'service-run.daylight-grate-gallery':[{kind:'sidewall-slide',anchor:'story.area-grate',start:{x:.9,y:5.4},vector:{x:Math.SQRT1_2,y:-Math.SQRT1_2}}],
 'frontage.closed-quiet-awning':[{kind:'closed-face-slide',start:{x:0,y:-.65},vector:{x:Math.SQRT1_2,y:Math.SQRT1_2}}],
 'frontage.open-lost-found-counter':[{kind:'counter-slide',start:{x:0,y:-.65},vector:{x:Math.SQRT1_2,y:Math.SQRT1_2}}],
 'organic.grown-bone-surgery-cell':[{kind:'sidewall-slide',startAnchorId:'standing.right',vector:{x:1,y:1}}],
 'organic.inert-unfinished-cell':[{kind:'blind-valve-contact',start:{x:-1.1,y:1.8},vector:{x:-1,y:.2}}],
 'industrial.dry-cooling-store':[{kind:'sidewall-slide',start:{x:2,y:3},vector:{x:1,y:1}}],
 'industrial.grey-cold-store':[{kind:'cold-frame-contact',startAnchorId:'standing.right',vector:{x:1,y:1},maxSteps:6}]
};
export function runCatalogueFormMatrix(archetypeId,write){
 const artifacts=[],turns=[];let originalContext,originalSaved,originalActor;function emit(path,value){const text=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';canonicalRoomData(text);assert.ok(Buffer.byteLength(text)<=8_000_000);write(path,text);const f={path,bytes:Buffer.byteLength(text),sha256:hash(text)};artifacts.push(f);return f;}
 for(const frame of CATALOGUE_MATRIX_FRAMES){
  const q=frame.quarterTurn,d=api.compileRoomCatalogueFormNative({archetypeId,...frame}),probe=api.createRoomCatalogueFormNativeProbe(d,d.contextId),ev=createCatalogueMotionEvidence(d,probe),floor=d.floorMapping[0],local=p=>formPoint({h:floor.localSurfaceH,...p},frame),direction=v=>formDirection(v,q),anchors=d.anchors.filter(a=>['standing','story'].includes(a.role)),anchor=id=>d.anchors.find(a=>a.anchorId===id),reverse=id=>d.reverseIds.find(r=>r.nativeId===id),ordinary=[],fullLane=[],pads=[],contacts=[],boundaries=[],restores=[],negative=[];
  assert.ok(d.capabilityReports.every(r=>r.ok));assert.equal(d.world.floors.length,1);assert.equal(d.world.entities.length,0);assert.equal(d.world.links.length,0);assert.equal(floor.nativeFloorIndex,0);assert.equal(floor.elevationM,frame.translation.h+(archetypeId==='dry-service-cell.sump-vaulted'?.6:0));assert.equal(d.providerEvidence.worldBytes,Buffer.byteLength(serializeWorld(d.world)));
  const definition=api.encodeRoomCatalogueFormNativeDefinition(d),definitionRef={bytes:Buffer.byteLength(definition),sha256:hash(definition),retained:q===0,...(q===0?emit(archetypeId+'/definition.json',definition):{})},transformAudit=auditCatalogueFormTransform(d);
  let restoredOne=false;
  for(const path of d.localArtifact.local.ordinaryPaths){
   assert.equal(path.status,'checked');let active=probe,a=probe.actorAt(path.fromAnchorId);const initial=a,begin=ev.traces.length;
   for(const p of path.points.slice(1))a=ev.to(active,a,local(p),!restoredOne?actor=>{
    const saved=api.encodeRoomCatalogueFormNativeCheckpoint(api.createRoomCatalogueFormNativeCheckpoint(d,actor,d.contextId)),v=api.decodeRoomCatalogueFormNativeCheckpoint(saved,d.contextId),store=api.createRoomCatalogueFormNativeStore({saved,contextId:d.contextId});assert.equal(store.save(),saved);assert.equal(store.load(saved).ok,true);assert.equal(api.encodeRoomCatalogueFormNativeCheckpoint(v),saved);assert.deepEqual(v.actor,actor);assert.equal(api.encodeRoomCatalogueFormNativeDefinition(v.definition),definition);
    if(q===0){originalContext=d.contextId;originalSaved=saved;originalActor=actor;}else{let e;try{api.decodeRoomCatalogueFormNativeCheckpoint(originalSaved,d.contextId);}catch(error){e=error;}assert.equal(e?.code,'CATALOGUE_FORMS_NATIVE_CONTEXT');negative.push({kind:'other-transform-checkpoint-context',code:e.code,originalContext,currentContext:d.contextId});let a;try{probe.stand(originalActor);}catch(error){a=error;}assert.equal(a?.code,'CATALOGUE_FORMS_NATIVE_BODY');}
    const metadata={bytes:Buffer.byteLength(saved),sha256:hash(saved),retained:q===0,...(q===0?emit(archetypeId+'/checkpoint.json',saved):{}),fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,actor,traceAfter:ev.traces.length,completeDefinitionAndActorRestored:true};restores.push(metadata);restoredOne=true;active=api.createRoomCatalogueFormNativeProbe(v.definition,d.contextId);return{actor:v.actor,probe:active};
   }:undefined);
   assert.ok(motionDistance(a.position,anchor(path.toAnchorId).position)<=1e-12);ordinary.push({fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,initial,final:a,traceRange:[begin,ev.traces.length],stationary:begin===ev.traces.length});
  }
  assert.equal(restores.length,1);assert.ok(ev.traces.length>restores[0].traceAfter,'Restored probe must continue actual walking');
  const laneHeight=d.localArtifact.local.laneProfile.heightM;
  for(const path of d.localArtifact.local.fullLanePaths){
   if(path.status!=='checked'){fullLane.push({...path,nativeStatus:'unbound',reason:'Original conservative pure lane witness is unbound; no native straight-line repair.'});continue;}
   let actor=createInteractionActor({id:'measure.full-path',position:anchor(path.fromAnchorId).position,floorId:floor.nativeFloorId,radiusM:.5,heightM:laneHeight,speedMps:2.4}),initial=actor,begin=ev.laneTraces.length;
   assert.equal(ev.box.landing({actor,landing:{position:actor.position,floorId:actor.floorId}}).ok,true);
   for(const p of path.points.slice(1))actor=ev.laneTo(actor,local(p));fullLane.push({fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,nativeStatus:'proved',heightM:laneHeight,initial,final:actor,traceRange:[begin,ev.laneTraces.length],stationary:begin===ev.laneTraces.length});
  }
  for(const lane of d.providerEvidence.declaredLanes){
   let actor=createInteractionActor({id:'measure.port-lane',position:lane.from,floorId:lane.nativeFloorId,radiusM:.5,heightM:lane.heightM,speedMps:2.4});const begin=ev.laneTraces.length,pad=ev.box.landing({actor,landing:{position:actor.position,floorId:actor.floorId}}),exact=auditFormSegment(d.queryGeometry,actor.position,actor.position,actor.floorId,.5,lane.heightM);assert.equal(pad.ok,true);assert.equal(exact.clear,true);actor=ev.laneTo(actor,lane.to);actor=ev.laneTo(actor,lane.from);pads.push({...lane,pad,exact,final:actor,traceRange:[begin,ev.laneTraces.length]});
  }
  const startAnchor=anchors.find(a=>a.anchorId==='standing.centre')??anchors.find(a=>a.anchorId==='story.centre')??anchors[0];
  for(const plan of contactPlans[archetypeId]){
   let start=ev.to(probe,probe.actorAt(plan.anchor??startAnchor.anchorId),plan.startAnchorId?anchor(plan.startAnchorId).position:local(plan.start)),r;for(let attempt=0;attempt<(plan.maxSteps??1);attempt++){r=ev.step(probe,start,{direction:direction(plan.vector),seconds:plan.seconds??.25});assert.equal(r.ok,true,JSON.stringify({archetypeId,plan,r}));if(r.movement.contacts.length)break;assert.ok(motionDistance(start.position,r.actor.position)>0);start=r.actor;}assert.ok(r.movement.contacts.length>0,JSON.stringify({archetypeId,plan,r}));assert.ok(r.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));
   if(plan.kind.includes('slide'))assert.ok((r.motion?.segments.length??0)>=2,JSON.stringify({archetypeId,plan,r}));
   const target=ev.traces.at(-1).directPublicMove.to,measurement=createInteractionActor({id:d.actorId,position:target,floorId:floor.nativeFloorId,radiusM:.25,heightM:1.75,speedMps:2.4}),standing=probe.stand(measurement);assert.equal(standing.ok,false,JSON.stringify({plan,target,standing}));
   contacts.push({kind:plan.kind,start,actor:r.actor,segments:r.motion?.segments??[],startAnchorId:plan.startAnchorId??null,contacts:r.movement.contacts.map(c=>({...c,source:reverse(c.id)})),requestedDestination:{actor:measurement,standing,admitted:false},scope:'Actual supported prefix and contact-stopped/slide acceptance, not a source capability.'});
  }
  for(const p of d.ports){
   const start=probe.actorAt(p.approachAnchorId),edge={x:p.position.x-p.normal.x*.25,y:p.position.y-p.normal.y*.25,h:p.position.h},actor=ev.to(probe,start,edge);assert.equal(probe.stand(actor).ok,true);
   for(const magnitude of[1e-7,.01,1]){const options={direction:{x:p.normal.x*magnitude,y:p.normal.y*magnitude},seconds:magnitude===.01?.001:.25},r=ev.step(probe,actor,options);assert.equal(r.ok,false,JSON.stringify({archetypeId,p,r}));assert.equal(r.code,'CATALOGUE_FORM_PORT_UNBOUND');boundaries.push({kind:'whole-step-unmatched-opening',portId:p.portId,sourceExitIds:p.sourceExitIds,actor,options,code:r.code});}
   const inward=ev.step(probe,actor,{direction:{x:-p.normal.x*.01,y:-p.normal.y*.01},seconds:.001});assert.equal(inward.ok,true);
  }
  for(const a of d.anchors.filter(a=>!['standing','story'].includes(a.role))){let error;try{probe.actorAt(a.anchorId);}catch(e){error=e;}assert.equal(error?.code,'CATALOGUE_FORMS_NATIVE_ANCHOR');negative.push({kind:'nonroute-anchor',anchorId:a.anchorId,code:error.code});}
  addFormBoundaries({archetypeId,d,probe,ev,local,direction,startAnchor,contacts,boundaries,negative});
  const totals={ordinaryPaths:ordinary.length,stationaryViews:ordinary.filter(p=>p.stationary).length,checkedFullLanePaths:fullLane.filter(p=>p.nativeStatus==='proved').length,unboundFullLanePaths:fullLane.filter(p=>p.nativeStatus==='unbound').length,ownSideLanes:pads.length,ownSideLaneDirections:2*pads.length,bodyInputs:ev.traces.filter(t=>t.result.ok).length,refusedBodyInputs:ev.traces.filter(t=>!t.result.ok).length,solverSegments:ev.traces.reduce((n,t)=>n+(t.result.motion?.segments.length??0),0),bentInputs:ev.traces.filter(t=>(t.result.motion?.segments.length??0)>1).length,laneInputs:ev.laneTraces.length,completeRestores:restores.length,sourceEvents:0};
  const report={schemaVersion:1,profile:'catalogue-forms-native-current-turn-v1',archetypeId,frame,source:d.source,contextId:d.contextId,bindingId:d.bindingId,definition:definitionRef,transformAudit,floorMapping:d.floorMapping,world:{bytes:d.providerEvidence.worldBytes,sha256:d.providerEvidence.worldSHA256,surfaces:d.world.surfaces.length,bounds:d.world.bounds,limits:d.providerEvidence.worldLimits},ordinaryPaths:ordinary,fullLanePaths:fullLane,ownSideLanes:pads,contacts,boundaries,negative,restores,traces:ev.traces,laneTraces:ev.laneTraces,totals,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
  turns.push({...emit(archetypeId+'/turn-'+q+'.json',report),contextId:d.contextId,bindingId:d.bindingId,totals});
 }
 const totals=Object.fromEntries(Object.keys(turns[0].totals).map(k=>[k,turns.reduce((n,t)=>n+t.totals[k],0)]));
 return{archetypeId,turns,artifacts,totals};
}
function addFormBoundaries({archetypeId,d,probe,ev,local,direction,startAnchor,contacts,boundaries,negative}){
 const floor=d.floorMapping[0].nativeFloorId,at=(x,y)=>local({x,y}),standMeasurement=(kind,p)=>{
  const actor=createInteractionActor({id:d.actorId,position:p,floorId:floor,radiusM:.25,heightM:1.75,speedMps:2.4}),exact=probe.stand(actor);assert.equal(exact.ok,false);let error;try{api.createRoomCatalogueFormNativeCheckpoint(d,actor);}catch(e){error=e;}assert.equal(error?.code,'CATALOGUE_FORMS_NATIVE_CHECKPOINT_ACTOR');negative.push({kind,actor,exact,checkpointCode:error.code,literalPublicSdk:ev.raw.walk({state:d.interactions,actor,from:p,to:p}),admitted:false});
 };
 if(archetypeId==='old-drain.choked-approach'){
  standMeasurement('low-crown-never-standing',at(0,2.1));assert.ok(!d.ports.some(p=>/low|squeeze/i.test(p.portId)));negative.push({kind:'both-source-choke-branches-geometry-unchanged',exits:d.localArtifact.sourceContext.sourceExits.filter(e=>e.fromContentId==='TheChokedArch'),physicalLowCapability:false,permissionStatus:'not-evaluated'});
 }
 if(archetypeId==='dry-service-cell.gauge-flat')assert.ok(!d.ports.some(p=>/hatch/i.test(p.portId)));
 if(archetypeId==='old-drain.dead-letter-terminal'){
  const from=at(5.5,0),to=at(6.1,0),actor=createInteractionActor({id:d.actorId,position:from,floorId:floor,radiusM:.25,heightM:1.75,speedMps:2.4}),literal=ev.box.sweep({state:d.interactions,actor,from,to});assert.equal(literal.code,'BLOCKED');assert.equal(probe.stand(actor).code,'NO_SUPPORT');contacts.push({kind:'terminal-beyond-wet-space-contact-only',actor,to,literalPublicSdk:literal,admitted:false});
  const a=ev.to(probe,probe.actorAt(startAnchor.anchorId),at(1.25,0));for(const magnitude of[1e-7,.01,1]){const r=ev.step(probe,a,{direction:direction({x:magnitude,y:0}),seconds:.25});assert.equal(r.code,'NO_SUPPORT');boundaries.push({kind:'finite-dry-water-edge',actor:a,magnitude,code:r.code});}
 }
 if(archetypeId==='service-run.daylight-grate-gallery'){const a=probe.actorAt('story.area-grate'),r=ev.step(probe,a,{direction:direction({x:0,y:1}),seconds:.25});assert.equal(r.code,'NO_SUPPORT');boundaries.push({kind:'unbuilt-grate-continuation',actor:a,code:r.code});}
 if(archetypeId==='frontage.open-lost-found-counter'){standMeasurement('staff-has-no-floor',at(0,.9));standMeasurement('counter-overhang-blocks-supported-footprint',at(0,-.28));}
 if(archetypeId.startsWith('frontage.')){
  const width=archetypeId==='frontage.closed-quiet-awning'?1.8:1.35,edge=ev.to(probe,probe.actorAt(startAnchor.anchorId),at(-width+.25,-.65));for(const magnitude of[1e-7,.01,1]){const r=ev.step(probe,edge,{direction:direction({x:-magnitude,y:0}),seconds:.25});assert.equal(r.code,'NO_SUPPORT');boundaries.push({kind:'finite-open-side-no-exterior',actor:edge,magnitude,code:r.code});}
 }
}
