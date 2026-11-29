// Installed SDK Sump pilot. Measurements/negative poses are labelled queries,
// never story movement, new support, a room arrangement or edited saved poses.
import assert from 'node:assert/strict';
import {compileReviewedRoomFormNative,createRoomFormNativeProbe,validateRoomFormNativeDefinition,encodeRoomFormNativeDefinition,decodeRoomFormNativeDefinition,ROOM_FORM_NATIVE_PILOT} from 'sewer-demons-revival/room-library/forms/nautilus';
import {compileReviewedRoomNative,decodeRoomNativeDefinition} from 'sewer-demons-revival/room-library/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {createInteractionActor,createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {openWorld,serializeWorld,WORLD_CONTRACT} from '@nautilus-engine/core/world';
const turn=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h),near=(a,b)=>assert.ok(distance(a,b)<1e-7,JSON.stringify({a,b}));
function rejects(fn,expected){let error;try{fn();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(expected)assert.equal(error.code,expected);return error.code;}
export function runFormNativePilot(){
  const definitions=[],paths=[],lanes=[],contacts=[],boundaries=[],negative=[],traces=[],restores=[];let commands=0,laneCommands=0;
  function walk(probe,actor,direction,seconds=.25){
    const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});commands++;assert.equal(canonicalRoomData(actor),before);assert.deepEqual(r.events,[]);
    if(r.ok){assert.ok(Object.isFrozen(r.motion.segments));assert.equal(r.motion.bindingId,probe.definition.bindingId);assert.equal(r.motion.actorRevision,r.actor.revision);
      const parts=r.motion.segments;if(parts.length){near(parts[0].from,actor.position);near(parts.at(-1).to,r.actor.position);}for(let i=1;i<parts.length;i++)near(parts[i-1].to,parts[i].from);
    }else assert.equal(r.motion,undefined);
    traces.push({contextId:probe.definition.contextId,from:actor,result:r});return r;
  }
  function walkTo(probe,start,target){let actor=start,n=0;while(distance(actor.position,target)>1e-7){assert.ok(n++<100);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),r=walk(probe,actor,{x:dx/len,y:dy/len},Math.min(.25,len/2.4));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(distance(actor.position,r.actor.position)>1e-8);actor=r.actor;}near(actor.position,target);return actor;}
  for(const quarterTurn of [0,1,2,3]){
    const d=compileReviewedRoomFormNative({archetypeId:ROOM_FORM_NATIVE_PILOT,quarterTurn,translation:{x:16,y:16,h:2}}),probe=createRoomFormNativeProbe(d,d.contextId),sdkBox=createInteractionQueries(d.world);
    const at=p=>{const r=turn(p,quarterTurn);return {x:16+r.x,y:16+r.y,h:2.6};},floor=d.floorMapping[0],reverse=id=>d.reverseIds.find(r=>r.nativeId===id);
    assert.equal(floor.localSurfaceH,.6);assert.equal(floor.elevationM,2.6);assert.equal(floor.index,0);assert.equal(d.world.floors.length,1);assert.equal(d.world.surfaces.length,175);
    assert.equal(d.providerEvidence.worldBytes,Buffer.byteLength(serializeWorld(d.world)));assert.equal(d.providerEvidence.standingAnchorsValidated,3);
    assert.equal(d.providerEvidence.declaredLanes[0].heightM,2);assert.deepEqual(d.ports[0].sourceExitIds,['TheSumpVault:exit:0']);assert.ok(d.capabilityReports.every(r=>r.ok));
    const save=encodeRoomFormNativeDefinition(d,d.contextId),restored=createRoomFormNativeProbe(decodeRoomFormNativeDefinition(save,d.contextId),d.contextId);
    assert.equal(encodeRoomFormNativeDefinition(restored.definition),save);definitions.push(d);
    const nodes=d.anchors.filter(a=>['standing','story'].includes(a.role));
    for(const from of nodes)for(const target of nodes)if(from!==target){const start=probe.actorAt(from.anchorId),final=walkTo(probe,start,target.position);assert.equal(probe.stand(final).ok,true);assert.equal(restored.stand(JSON.parse(JSON.stringify(final))).ok,true);
      paths.push({quarterTurn,fromAnchorId:from.anchorId,toAnchorId:target.anchorId,stationary:distance(start.position,target.position)===0,from:start,final,restoredActorUnchanged:true});}
    const p=d.ports[0],a=d.anchors.find(a=>a.anchorId===p.approachAnchorId),safeEdge={x:p.position.x-p.normal.x*.5,y:p.position.y-p.normal.y*.5,h:p.position.h};
    let lane=createInteractionActor({id:p.nativeId+'.lane',position:probe.actorAt('standing.centre').position,floorId:floor.nativeFloorId,radiusM:.5,heightM:2,speedMps:2.4});
    const laneTrace=[];function laneTo(target){let n=0;while(distance(lane.position,target)>1e-7){assert.ok(n++<40);const dx=target.x-lane.position.x,dy=target.y-lane.position.y,len=Math.hypot(dx,dy),r=walkActor(d.interactions,lane,{direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4)},sdkBox);assert.equal(r.ok,true,JSON.stringify(r));assert.ok(distance(lane.position,r.actor.position)>1e-8);laneTrace.push({from:lane,result:r});lane=r.actor;laneCommands++;}near(lane.position,target);}
    laneTo(a.position);laneTo(safeEdge);assert.equal(sdkBox.landing({actor:lane,landing:{position:lane.position,floorId:lane.floorId}}).ok,true);laneTo(a.position);laneTo(probe.actorAt('standing.centre').position);
    assert.equal(sdkBox.landing({actor:lane,landing:{position:p.position,floorId:lane.floorId}}).code,'NO_SUPPORT');rejects(()=>probe.stand(lane),'ROOM_FORM_BODY');
    const tooTall=createInteractionActor({id:p.nativeId+'.too-tall',position:a.position,floorId:floor.nativeFloorId,radiusM:.5,heightM:2.4,speedMps:2.4});
    const overhead=sdkBox.sweep({state:d.interactions,actor:tooTall,from:a.position,to:safeEdge});assert.equal(overhead.ok,false);assert.equal(overhead.code,'BLOCKED');
    lanes.push({quarterTurn,body:{widthM:1,heightM:2},localFloorId:floor.localFloorId,nativeFloorId:floor.nativeFloorId,localHeight:.6,nativeHeight:2.6,approach:a.position,safeEdge,plane:p.position,trace:laneTrace,isolatedPlane:'NO_SUPPORT',height2_4Contact:overhead,sourceEntryBound:false});
    // Walk to a supported near-edge actor; restore its complete definition and
    // actual admitted actor before testing short/large outward refusal.
    const edge=walk(probe,probe.actorAt(p.approachAnchorId),{x:p.normal.x*(.29999/.6),y:p.normal.y*(.29999/.6)});assert.equal(edge.ok,true,JSON.stringify(edge));
    const retained=JSON.parse(JSON.stringify(edge.actor));assert.equal(restored.stand(retained).ok,true);restores.push({quarterTurn,contextId:d.contextId,actor:retained,definitionBindingId:d.bindingId,exactCompleteDefinition:true});
    for(const magnitude of [.0001,1]){const r=walk(restored,retained,{x:p.normal.x*magnitude,y:p.normal.y*magnitude});assert.equal(r.code,'ROOM_PORT_UNBOUND');boundaries.push({quarterTurn,magnitude,actor:retained,code:r.code});}
    const tangent=walk(probe,retained,{x:-p.normal.y*.1,y:p.normal.x*.1});assert.equal(tangent.ok,true,JSON.stringify(tangent));assert.equal(probe.stand(tangent.actor).ok,true);
    const inward=walk(restored,retained,{x:-p.normal.x*.1,y:-p.normal.y*.1});assert.equal(inward.ok,true,JSON.stringify(inward));
    const centre=probe.actorAt('standing.centre');assert.equal(probe.stand({...centre,position:p.position}).code,'NO_SUPPORT');
    rejects(()=>probe.stand({...centre,position:{...centre.position,h:2}}),'ROOM_FORM_FLOOR');
    for(const c of [{kind:'sidewall-slide',start:{x:1.1,y:0},direction:{x:1,y:1}},{kind:'closed-wall-corner',start:{x:1.1,y:1.1},direction:{x:1,y:1}},{kind:'thin-front-wall',start:{x:1,y:-1},direction:{x:0,y:-1}}]){
      const start=walkTo(probe,centre,at(c.start)),r=walk(probe,start,turn(c.direction,quarterTurn));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(r.movement.contacts.length>0,c.kind);assert.equal(probe.stand(r.actor).ok,true);
      assert.ok(r.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));if(c.kind==='sidewall-slide')assert.ok(r.motion.segments.length>=2,'Retain actual bent segments');
      contacts.push({quarterTurn,kind:c.kind,actorFrom:start,actorTo:r.actor,segments:r.motion.segments,contacts:r.movement.contacts.map(c=>({...c,source:reverse(c.id)}))});
    }
    const roof=d.queryGeometry.blockers.find(s=>reverse(s.id).localId==='blocker.roof.bay-1.segment-000');assert.ok(roof);
    const position={x:(roof.bounds.min.x+roof.bounds.max.x)/2,y:(roof.bounds.min.y+roof.bounds.max.y)/2,h:roof.bounds.min.h-1.75+.01},floating={...centre,position};
    assert.equal(sdkBox.sweep({state:d.interactions,actor:floating,from:position,to:position}).code,'BLOCKED');rejects(()=>probe.stand(floating),'ROOM_FORM_FLOOR');
    contacts.push({quarterTurn,kind:'roof-contact-only-unsupported-height',position,source:reverse(roof.id),sdk:'BLOCKED',probe:'ROOM_FORM_FLOOR'});
    const shifted=compileReviewedRoomFormNative({archetypeId:ROOM_FORM_NATIVE_PILOT,quarterTurn,translation:{x:32,y:32,h:5}});
    assert.equal(shifted.floorMapping[0].elevationM,5.6);rejects(()=>createRoomFormNativeProbe(shifted).stand(centre),'ROOM_FORM_BODY');rejects(()=>decodeRoomFormNativeDefinition(save,shifted.contextId),'ROOM_FORM_CONTEXT');
  }
  const d=definitions[0],saved=encodeRoomFormNativeDefinition(d),before=canonicalRoomData(d),probe=createRoomFormNativeProbe(d),actor=probe.actorAt('standing.centre');
  for(const [kind,edit]of [['world',x=>x.world.surfaces.pop()],['query',x=>x.queryGeometry.blockers.pop()],['floor',x=>x.floorMapping[0].localSurfaceH=0],['source',x=>x.source.inputId='wrong'],['form',x=>x.sourceForm.ports[0].clearHeightM=1.75],['body',x=>x.body.radiusM=.2],['movement',x=>x.movement.sdkProfile='legacy-box-stop-v1'],['reverse-id',x=>x.reverseIds[0].localId='other'],['port-source',x=>x.ports[0].sourceExitIds.push('TheGaugeHouse:exit:1')],['claim',x=>x.guarantees.sourceEntryBound=true],['limits',x=>x.providerEvidence.worldLimits.bytes*=2]]){
    const x=structuredClone(d);edit(x);const{bindingId,...body}=x;x.bindingId='room-form-native:'+digestRoomData(body);negative.push({kind:'resealed-'+kind,code:rejects(()=>validateRoomFormNativeDefinition(x),'ROOM_FORM_IDENTITY')});assert.equal(encodeRoomFormNativeDefinition(d),saved);
  }
  for(const value of [0,.250000001,NaN])negative.push({kind:'time',code:rejects(()=>probe.walk(actor,{direction:{x:1,y:0},seconds:value}),Number.isFinite(value)?'ROOM_FORM_STEP':'INVALID_NUMBER')});
  for(const patch of [{radiusM:.2},{heightM:1.7},{speedMps:4.8}])negative.push({kind:'changed-standing-body',code:rejects(()=>probe.stand({...actor,...patch}),'ROOM_FORM_BODY')});
  for(const transform of [{x:0,y:0,h:2},{x:4094,y:16,h:2},{x:16,y:16,h:2044}])negative.push({kind:'transform-or-sdk-limit',code:rejects(()=>compileReviewedRoomFormNative({archetypeId:ROOM_FORM_NATIVE_PILOT,translation:transform}))});
  const large=' '.repeat(8_000_001);negative.push({kind:'oversized-decoder',code:rejects(()=>decodeRoomFormNativeDefinition(large),'DATA_BUDGET')});negative.push({kind:'oversized-constructor',code:rejects(()=>createRoomFormNativeProbe(large),'DATA_BUDGET')});
  const old=compileReviewedRoomNative();negative.push({kind:'legacy-shape-new-decoder',code:rejects(()=>decodeRoomFormNativeDefinition(JSON.stringify(old)),'ROOM_FORM_NATIVE_PROFILE')});negative.push({kind:'new-shape-legacy-decoder',code:rejects(()=>decodeRoomNativeDefinition(saved),'ROOM_NATIVE_PROFILE')});
  const huge=structuredClone(d.world),surface=huge.surfaces.find(s=>s.role==='solid'&&String(s.bounds.min.x).length>5)||huge.surfaces.find(s=>s.role==='solid');huge.surfaces=Array.from({length:WORLD_CONTRACT.limits.surfaces},(_,i)=>({...surface,id:'form-budget-'+i}));const encodedBytes=Buffer.byteLength(JSON.stringify(huge));assert.ok(encodedBytes>WORLD_CONTRACT.limits.bytes);negative.push({kind:'actual-sdk-byte-limit',encodedBytes,code:rejects(()=>openWorld(JSON.stringify(huge)),'BYTE_LIMIT')});
  const providerEdge=compileReviewedRoomFormNative({archetypeId:ROOM_FORM_NATIVE_PILOT,translation:{x:4093.3,y:16,h:2043}});assert.equal(providerEdge.world.bounds.widthM,4096);assert.equal(providerEdge.world.bounds.heightM,2048);
  assert.equal(canonicalRoomData(d),before);
  const checkpoints={schemaVersion:1,profile:'sump-native-pilot-checkpoints-v1',scope:'actual-selected-form-query-only',definitions,paths,lanes,restores,traces};
  const report={schemaVersion:1,profile:'sump-native-pilot-evidence-v1',scope:'sump-local-installed-query-only',body:d.body,movement:d.movement,source:d.source,contacts,boundaries,negative,
    providerEdge:{request:providerEdge.request,contextId:providerEdge.contextId,bounds:providerEdge.world.bounds,floorMapping:providerEdge.floorMapping,worldBytes:providerEdge.providerEvidence.worldBytes},
    totals:{properTurns:4,completeDefinitions:definitions.length,localPathViews:paths.length,stationaryPathViews:paths.filter(p=>p.stationary).length,walkedPathViews:paths.filter(p=>!p.stationary).length,fullDeclaredLanes:lanes.length,bodyInputs:commands,laneInputs:laneCommands,actualSolverSegments:traces.filter(t=>t.result.ok).reduce((n,t)=>n+t.result.motion.segments.length,0),contactCases:contacts.length,outerRefusals:boundaries.length,restoredActors:restores.length,negativeCases:negative.length},
    guarantees:d.guarantees,limitations:['Actual Sump query only. Five other forms remain refused pending pilot review.','Stateless query probe, not persistence/host transactions, campaign placement or source execution.','Full1m by2m box lanes are separate measurement actors, not the standing human profile.','Roof overlap is a contact-only negative at unsupported height; no jump/flood/water/exterior support is supplied.','No Artist arrangement, mated copy, visual-resource adoption, new mesh/item/renderer or Pages change.']};
  return {checkpoints,report};
}
