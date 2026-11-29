// Actual installed Gallery-only evidence; never changes the accepted provider.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as api from 'sewer-demons-revival/room-library/catalogue/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {createMeasuredRoomCatalogueLocal} from 'sewer-demons-revival/room-library/catalogue';
import {compileWorld,openWorld} from '@nautilus-engine/core/world';
import {createInteractionActor,createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {contactShape,boundsContactShape,moveWithContacts} from '@nautilus-engine/core/traversal';
import {GALLERY_MATRIX_FRAMES,rotateGallery,galleryPoint,auditGalleryTransform,auditGallerySegment} from './gallery-matrix-geometry.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex'),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b)=>assert.ok(distance(a,b)<=1e-12&&a.h===b.h,JSON.stringify({a,b}));
function refused(make,code){let error;try{make();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(code)assert.equal(error.code,code);return{code:error.code,path:error.path};}
export function runGalleryNativeMatrix(write){
 assert.equal(typeof write,'function');const artifacts=[],reports=[],local=createMeasuredRoomCatalogueLocal(api.CATALOGUE_NATIVE_EXAMPLE);
 function emit(path,value){const text=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';assert.ok(Buffer.byteLength(text)<=8_000_000,'Each streamed artifact must fit8MB: '+path);canonicalRoomData(text);write(path,text);const ref={path,bytes:Buffer.byteLength(text),sha256:hash(text)};artifacts.push(ref);return ref;}
 const restorePaths=new Set(['approach.catch-return>story.centre','story.centre>approach.catch-return','approach.street-stair>story.area-grate','story.area-grate>approach.street-stair']);
 for(const frame of GALLERY_MATRIX_FRAMES){
  const q=frame.quarterTurn,d=api.compileRoomCatalogueNative(frame),probe=api.createRoomCatalogueNativeProbe(d,d.contextId),base=createInteractionQueries(d.world,{movementProfile:'disc-slide-v1'}),box=createInteractionQueries(d.world),index=compileWorld(d.world);
  base.validateBindings(d.interactions);box.validateBindings(d.interactions);
  const transformAudit=auditGalleryTransform(local,d),definition=emit('turn-'+q+'/definition.json',api.encodeRoomCatalogueNativeDefinition(d)),traces=[],paths=[],lanes=[],contacts=[],boundaries=[],saves=[];
  const position=p=>galleryPoint({h:0,...p},frame),direction=v=>rotateGallery(v,q),anchor=id=>d.anchors.find(a=>a.anchorId===id),reverse=id=>d.reverseIds.find(r=>r.nativeId===id);
  function step(active,actor,options){
   const original=canonicalRoomData(actor);let direct=null;const raw=walkActor(d.interactions,actor,options,{...base,move:value=>{const result=base.move(value);direct={from:value.from,to:value.to,result};return result;}}),r=active.walk(actor,options);
   assert.equal(canonicalRoomData(actor),original);assert.deepEqual(raw.events,[]);assert.deepEqual(r.events,[]);
   if(r.ok){
    assert.equal(raw.ok,true,JSON.stringify({r,raw}));assert.deepEqual(r.actor,raw.actor);assert.deepEqual(r.movement,raw.movement);assert.ok(direct&&r.motion);assert.ok(Object.isFrozen(r.motion.segments));assert.equal(active.stand(r.actor).ok,true);
    const {from,to}=direct,delta={x:to.x-from.x,y:to.y-from.y},reach=distance(from,to),shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM}),bounds={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}},obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds)),solver=moveWithContacts(shape,delta,obstacles);
    const ss=solver.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));assert.deepEqual(r.motion.segments,ss);assert.deepEqual(r.movement.contacts,solver.contacts);direct.publicSolver={...solver,absoluteSegments:ss};
    assert.deepEqual(ss[0].from,actor.position);assert.deepEqual(ss.at(-1).to,r.actor.position);for(let i=1;i<ss.length;i++)assert.deepEqual(ss[i-1].to,ss[i].from);
    const audits=ss.map(s=>auditGallerySegment(d.queryGeometry,s.from,s.to,actor.floorId,.25,1.75));assert.ok(audits.every(a=>a.roundClear));
    traces.push({actor,options,result:r,literalPublicWalk:{actor:raw.actor,movement:raw.movement},directPublicMove:direct,independentSegments:audits});
   }else{assert.equal(r.motion,undefined);traces.push({actor,options,result:r,literalPublicWalk:raw,directPublicMove:direct,scope:'Refused literal SDK result is measurement only, never admitted.'});}
   return r;
  }
  function to(active,actor,target,onStep){let count=0;while(distance(actor.position,target)>1e-12){assert.ok(++count<=128,'Bounded target stepping');const dx=target.x-actor.position.x,dy=target.y-actor.position.y,n=Math.hypot(dx,dy),r=step(active,actor,{direction:{x:dx/n,y:dy/n},seconds:Math.min(.25,n/2.4)});assert.equal(r.ok,true,JSON.stringify({actor,target,r}));assert.ok(distance(actor.position,r.actor.position)>1e-12,'No stalled path');actor=r.actor;if(onStep){const restored=onStep(actor);actor=restored.actor;active=restored.active;onStep=null;}}near(actor.position,target);return actor;}
  // Every checked directed source-anchor path, including the two stationary centre views.
  for(const path of local.local.ordinaryPaths){
   const start=probe.actorAt(path.fromAnchorId),firstTrace=traces.length,key=path.fromAnchorId+'>'+path.toAnchorId;let active=probe,a=start,restored=false;
   for(const p of path.points.slice(1))a=to(active,a,position(p),restorePaths.has(key)&&!restored?actor=>{
    const text=api.encodeRoomCatalogueNativeCheckpoint(api.createRoomCatalogueNativeCheckpoint(d,actor,d.contextId)),ref=emit('turn-'+q+'/checkpoint-'+saves.length+'.json',text),v=api.decodeRoomCatalogueNativeCheckpoint(text,d.contextId),store=api.createRoomCatalogueNativeStore({saved:text,contextId:d.contextId});
    assert.equal(store.save(),text);assert.deepEqual(v.actor,actor);assert.equal(api.encodeRoomCatalogueNativeDefinition(v.definition),api.encodeRoomCatalogueNativeDefinition(d));assert.equal(api.encodeRoomCatalogueNativeCheckpoint(v),text);assert.equal(store.load(text).ok,true);
    saves.push({...ref,anchorPath:key,actor,traceAfter:traces.length,completeDefinitionAndActorRestored:true});active=api.createRoomCatalogueNativeProbe(v.definition,d.contextId);restored=true;return{actor:v.actor,active};
   }:undefined);
   assert.equal(active.stand(a).ok,true);near(a.position,anchor(path.toAnchorId).position);paths.push({fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,start,final:a,stationary:traces.length===firstTrace,traceRange:[firstTrace,traces.length],restored});
  }
  assert.equal(paths.length,20);assert.equal(saves.length,4);assert.equal(paths.filter(p=>p.stationary).length,2);
  // These are separate box-profile lane measurements, not admitted human checkpoints.
  for(const lane of d.providerEvidence.declaredLanes){
   let a=createInteractionActor({id:'gallery-matrix-lane-'+lane.portId,position:lane.from,floorId:lane.nativeFloorId,radiusM:.5,heightM:1.9,speedMps:2.4});const measurements=[];
   const pad=box.landing({actor:a,landing:{position:a.position,floorId:a.floorId}}),padExact=auditGallerySegment(d.queryGeometry,a.position,a.position,a.floorId,.5,1.9);assert.equal(pad.ok,true);assert.equal(padExact.clear,true);
   for(const target of[lane.to,lane.from]){
    const from=a;let n=0;while(distance(a.position,target)>1e-12){assert.ok(++n<32);const dx=target.x-a.position.x,dy=target.y-a.position.y,len=Math.hypot(dx,dy),options={direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4)},r=walkActor(d.interactions,a,options,box);assert.equal(r.ok,true);assert.deepEqual(r.events,[]);const exact=auditGallerySegment(d.queryGeometry,a.position,r.actor.position,a.floorId,.5,1.9);assert.equal(exact.clear,true);measurements.push({actor:a,options,result:r,exact});a=r.actor;}near(a.position,target);assert.notDeepEqual(from.position,target);
   }
   lanes.push({...lane,pad,padExact,measurements,scope:'Actual1m-square/1.90m box lane, both directions; not an admitted human actor.'});
  }
  // Genuine prefixes to three distinct supported side/jamb/corner contacts.
  for(const plan of[{kind:'right-side-wall',at:{x:.9,y:5.4},vector:{x:Math.SQRT1_2,y:-Math.SQRT1_2}},{kind:'left-side-wall',at:{x:-.9,y:5.4},vector:{x:-Math.SQRT1_2,y:-Math.SQRT1_2}},{kind:'street-jamb-round-corner',at:{x:.9,y:.6},vector:{x:Math.SQRT1_2,y:Math.SQRT1_2}}]){
   const start=to(probe,probe.actorAt('standing.centre'),position(plan.at)),r=step(probe,start,{direction:direction(plan.vector),seconds:.25});assert.equal(r.ok,true,JSON.stringify({plan,r}));assert.ok(r.motion.segments.length>=2,plan.kind);assert.ok(r.movement.contacts.length>0);assert.ok(r.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));
   contacts.push({kind:plan.kind,start,final:r.actor,segments:r.motion.segments,contacts:r.movement.contacts.map(c=>({...c,source:reverse(c.id)})),scope:'Human body reached by public walk prefixes and admitted after contact.'});
  }
  // Static increased-height roof measurements at a real walked supported position.
  const roofFeet=to(probe,probe.actorAt('story.area-grate'),position({x:0,y:5.7})),roofBoxes=d.queryGeometry.blockers.filter(b=>b.bounds.min.h>roofFeet.position.h+1.75&&auditGallerySegment({...d.queryGeometry,blockers:[b]},roofFeet.position,roofFeet.position,roofFeet.floorId,.25,3).roundObstructionIds.length),roof=roofBoxes.sort((a,b)=>a.bounds.min.h-b.bounds.min.h)[0];assert.ok(roof);
  const clearance=roof.bounds.min.h-roofFeet.position.h;
  for(const extra of[0,1e-9,.02]){const measured=createInteractionActor({id:roofFeet.id,position:roofFeet.position,floorId:roofFeet.floorId,radiusM:.25,heightM:clearance+extra,speedMps:2.4}),raw=base.walk({state:d.interactions,actor:measured,from:measured.position,to:measured.position}),exact=auditGallerySegment(d.queryGeometry,measured.position,measured.position,measured.floorId,.25,measured.heightM);assert.equal(exact.covered,true);if(extra>0)assert.ok(exact.roundObstructionIds.length);contacts.push({kind:'low-roof-height-measurement',walkedHuman:roofFeet,measurementActor:measured,clearanceM:clearance,extraHeightM:extra,literalPublicSdk:raw,exact,hostBodyRefusal:refused(()=>probe.stand(measured),'CATALOGUE_NATIVE_BODY'),scope:'Supported feet, modified-height contact-only measurement. Not an admitted human actor or checkpoint.'});}
  // Exact square safe edges followed by tiny nonunit and large raw-direction requests.
  for(const p of d.ports){
   const start=probe.actorAt(p.approachAnchorId),edge=to(probe,start,{x:p.position.x-p.normal.x*.25,y:p.position.y-p.normal.y*.25,h:p.position.h}),edgeStand=probe.stand(edge);assert.equal(edgeStand.ok,true);
   const edgeSave=api.encodeRoomCatalogueNativeCheckpoint(api.createRoomCatalogueNativeCheckpoint(d,edge));assert.equal(api.encodeRoomCatalogueNativeCheckpoint(api.decodeRoomCatalogueNativeCheckpoint(edgeSave)),edgeSave);const edgeCheckpoint=emit('turn-'+q+'/edge-'+p.portId+'.json',edgeSave);
   const cases=[{kind:'whole-step-from-approach',actor:start,options:{direction:p.normal,seconds:.25}},{kind:'tiny-nonunit-from-exact-edge',actor:edge,options:{direction:{x:p.normal.x*.01,y:p.normal.y*.01},seconds:.001}},{kind:'maximum-valid-step-from-exact-edge',actor:edge,options:{direction:p.normal,seconds:.25}}];
   for(const c of cases){const r=step(probe,c.actor,c.options);assert.equal(r.ok,false);assert.equal(r.code,'CATALOGUE_PORT_UNBOUND');boundaries.push({portId:p.portId,...c,code:r.code,edgeStand,edgeCheckpoint,exactEdge:edge.position,sourceExitIds:p.sourceExitIds,scope:'Whole requested displacement refused before sliding; raw results are separately retained in traces.'});}
   const inward=step(probe,edge,{direction:{x:-p.normal.x*.01,y:-p.normal.y*.01},seconds:.001});assert.equal(inward.ok,true);
  }
  const area=probe.actorAt('story.area-grate'),continuation=step(probe,area,{direction:direction({x:0,y:1}),seconds:.25});assert.equal(continuation.ok,false);assert.equal(continuation.code,'NO_SUPPORT');boundaries.push({kind:'unbuilt-continuation',actor:area,code:continuation.code});
  for(const id of['landmark.overhead-grate','landmark.unbuilt-continuation'])boundaries.push({kind:'nonroute-landmark',anchorId:id,...refused(()=>probe.actorAt(id),'CATALOGUE_NATIVE_ANCHOR')});
  const totals={ordinaryPaths:20,walkedPaths:18,stationaryViews:2,pathCheckpoints:saves.length,exactEdgeCheckpoints:2,completeCheckpoints:saves.length+2,checkpointRestores:saves.length+2,lanes:2,laneDirections:4,laneInputs:lanes.reduce((n,l)=>n+l.measurements.length,0),bodyInputs:traces.filter(t=>t.result.ok).length,refusedBodyInputs:traces.filter(t=>!t.result.ok).length,solverSegments:traces.filter(t=>t.result.ok).reduce((n,t)=>n+t.result.motion.segments.length,0),bentInputs:traces.filter(t=>t.result.ok&&t.result.motion.segments.length>1).length,contactCases:contacts.length,sourceEvents:0};
  const report={schemaVersion:1,profile:'gallery-native-current-matrix-turn-v1',frame,contextId:d.contextId,bindingId:d.bindingId,source:d.source,definition,transformAudit,floorMapping:d.floorMapping,encodedWorld:{bytes:d.providerEvidence.worldBytes,sha256:d.providerEvidence.worldSHA256,surfaces:d.world.surfaces.length,limits:d.providerEvidence.worldLimits},paths,lanes,contacts,boundaries,checkpoints:saves,traces,totals,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
  reports.push({...emit('turn-'+q+'/report.json',report),contextId:d.contextId,bindingId:d.bindingId,totals});
 }
 const shared=runSharedRefusals(api.compileRoomCatalogueNative(GALLERY_MATRIX_FRAMES[0])),sharedRef=emit('shared-refusals.json',shared);
 const totals=Object.fromEntries(Object.keys(reports[0].totals).map(k=>[k,reports.reduce((n,r)=>n+r.totals[k],0)]));
 const result={schemaVersion:1,profile:'gallery-native-current-matrix-v1',scope:'Fixed-v10 Gallery-only four-turn installed evidence; unchanged FIRST policy/availability and artifacts.',frames:GALLERY_MATRIX_FRAMES,reports,shared:sharedRef,artifacts:[...artifacts],totals:{...totals,properTransforms:4,enabledForms:1,deferredForms:13,sharedRefusals:shared.cases.length},coverage:{galleryMatrixComplete:true,fourteenFormNativeComplete:false},historicalStage:api.CATALOGUE_NATIVE_STAGE,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,campaignPlacementProved:false,renderedGeometryProved:false,limitations:['All thirteen other forms remain pending in this unchanged entry.','Ordinary disc-body motion and1m-square/1.90m lane measurements are separate.','Roof height and altered-world probes are diagnostics only; no unsupported or altered actor/world becomes a checkpoint.','Literal public SDK tolerances are retained separately from exact host support and whole-step unmatched-port refusals.','No source/gate/effect/clock/item/escape/campaign or rendering authority; admitted poses do not authenticate movement history.']};
 emit('matrix.json',result);return result;
}
function runSharedRefusals(d){
 const cases=[],probe=api.createRoomCatalogueNativeProbe(d),actor=probe.actorAt('standing.centre'),checkpoint=api.createRoomCatalogueNativeCheckpoint(d,actor),text=api.encodeRoomCatalogueNativeCheckpoint(checkpoint),store=api.createRoomCatalogueNativeStore({saved:text,contextId:d.contextId});
 for(const x of api.CATALOGUE_NATIVE_AVAILABILITY.filter(x=>!x.enabled))cases.push({kind:'pending-form',archetypeId:x.archetypeId,...refused(()=>api.compileRoomCatalogueNative({archetypeId:x.archetypeId}),'CATALOGUE_NATIVE_EVIDENCE_PENDING')});
 for(const[kind,edit]of[['source-view',v=>v.localArtifact.sourceContext.contentBindings.pop()],['reverse-id',v=>v.reverseIds[0].localId+='invented'],['local-floor',v=>v.floorMapping[0].localSurfaceH=1],['world-support',v=>v.world.surfaces.shift()],['body',v=>v.body.heightM=1.9],['movement',v=>v.movement.maxInputSeconds=.5],['work-budget',v=>v.limits.pathChecks++]]){
  const v=structuredClone(d);edit(v);const{bindingId,...body}=v;v.bindingId='catalogue-native:'+digestRoomData(body);cases.push({kind:'resealed-'+kind,...refused(()=>api.validateRoomCatalogueNativeDefinition(v),'CATALOGUE_NATIVE_IDENTITY')});
 }
 cases.push({kind:'external-context',...refused(()=>api.decodeRoomCatalogueNativeCheckpoint(text,'wrong-context'),'CATALOGUE_NATIVE_CONTEXT')});
 for(const limits of[{pathChecks:1},{coverageWork:1}])cases.push({kind:'guard-work-limit',...refused(()=>api.compileRoomCatalogueNative({...d.request,queryLimits:limits}),'CATALOGUE_NATIVE_WORK')});
 const malformed=structuredClone(checkpoint);malformed.actor.position.h+=1;const attempts=[canonicalRoomData(malformed),'not-json',' '.repeat(8_000_000-Buffer.byteLength(text)+1)+text];
 for(const candidate of attempts){const result=store.load(candidate);assert.equal(result.ok,false);assert.equal(store.save(),text);cases.push({kind:'failed-load-retains-complete-record',code:result.code,bytes:Buffer.byteLength(candidate)});}
 const padded=' '.repeat(8_000_000-Buffer.byteLength(text))+text;assert.equal(api.createRoomCatalogueNativeStore({saved:padded}).save(),text);assert.equal(store.load(padded).ok,true);cases.push({kind:'exact-8MB-constructor-load',bytes:Buffer.byteLength(padded),accepted:true});
 cases.push({kind:'constructor-8MB+1',...refused(()=>api.createRoomCatalogueNativeStore({saved:' '+padded}),'DATA_BUDGET')});
 for(const seconds of[0,.250000001])cases.push({kind:'step-budget',...refused(()=>probe.walk(actor,{direction:{x:1,y:0},seconds}),'CATALOGUE_NATIVE_STEP')});
 // A nanometre gap and headroom deficit in copied worlds are literal diagnostic probes.
 const diagnostic=[],g=structuredClone(d.queryGeometry),support=g.supports.find(s=>d.reverseIds.find(r=>r.nativeId===s.id)?.localId==='support.floor.middle-pair'),point={x:16,y:14,h:2},world=structuredClone(d.world),surface=world.surfaces.find(s=>s.id===support.id);assert.ok(surface);support.bounds.min.y+=1e-9;surface.bounds.min.y+=1e-9;
 const lane=createInteractionActor({id:'diagnostic-lane',position:point,floorId:actor.floorId,radiusM:.5,heightM:1.9,speedMps:2.4}),exact=auditGallerySegment(g,point,point,lane.floorId,.5,1.9);assert.equal(exact.covered,false);
 diagnostic.push({kind:'copied-world-nanometre-support-gap',gapM:1e-9,actor:lane,exact,literalPublicSdk:createInteractionQueries(openWorld(world)).landing({actor:lane,landing:{position:point,floorId:lane.floorId}}),admitted:false});
 const cg=structuredClone(d.queryGeometry),cw=structuredClone(d.world),ceiling=cg.blockers.find(b=>b.bounds.min.h>3.75&&b.bounds.min.x<=16&&b.bounds.max.x>=16&&b.bounds.min.y<=16&&b.bounds.max.y>=16);assert.ok(ceiling);const cs=cw.surfaces.find(s=>s.id===ceiling.id);ceiling.bounds.min.h=3.75-1e-9;cs.bounds.min.h=3.75-1e-9;const deficit=auditGallerySegment(cg,actor.position,actor.position,actor.floorId,.25,1.75);assert.ok(deficit.roundObstructionIds.length);
 diagnostic.push({kind:'copied-world-nanometre-headroom-deficit',deficitM:1e-9,actor,exact:deficit,literalPublicSdk:createInteractionQueries(openWorld(cw),{movementProfile:'disc-slide-v1'}).walk({state:d.interactions,actor,from:actor.position,to:actor.position}),admitted:false});
 return{profile:'gallery-native-shared-refusals-v1',contextId:d.contextId,acceptedCheckpoint:{bytes:Buffer.byteLength(text),sha256:hash(text)},cases,diagnostic,sourceEvents:0,scope:'Refusals retain the accepted record; copied-world diagnostics never become admitted definitions/checkpoints.'};
}
