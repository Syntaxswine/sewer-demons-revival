// Follow-up evidence over ONLY the reviewed actual vault. Submitted negative
// poses are contact/decoder tests, never saved gameplay or authored neighbours.
import assert from 'node:assert/strict';
import {compileReviewedRoomNative,createRoomNativeProbe,encodeRoomNativeDefinition,decodeRoomNativeDefinition,validateRoomNativeDefinition} from 'sewer-demons-revival/room-library/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {openWorld,serializeWorld,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {createInteractionActor,createInteractionQueries,createInteractionState} from '@nautilus-engine/core/interactions';
import {contactShape,boundsContactShape,contactOverlap} from '@nautilus-engine/core/traversal';
const turn=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
const same=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h)<1e-7,JSON.stringify({a,b}));
const rejected=(fn,code)=>{let found;try{fn();}catch(e){found=e;}assert.ok(found,'Expected refusal');if(code)assert.equal(found.code,code);return found.code;};
export function runNativeContactEvidence(){
  const lanes=[],contacts=[],boundaries=[],negative=[],transforms=[];let steps=0;
  function walk(probe,actor,direction,seconds=.25){
    const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});steps++;
    assert.equal(canonicalRoomData(actor),before);if(!r.ok){assert.equal(r.motion,undefined);assert.deepEqual(r.events,[]);}else assert.equal(r.events.length,0);return r;
  }
  function walkTo(probe,actor,target){let n=0;while(Math.hypot(target.x-actor.position.x,target.y-actor.position.y)>1e-7){assert.ok(n++<100);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),r=walk(probe,actor,{x:dx/len,y:dy/len},Math.min(.25,len/2.4));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(Math.hypot(r.actor.position.x-actor.position.x,r.actor.position.y-actor.position.y)>1e-8);actor=r.actor;}same(actor.position,target);return actor;}
  for(const q of [0,1,2,3]){
    const d=compileReviewedRoomNative({quarterTurn:q,translation:{x:16,y:16,h:2}}),probe=createRoomNativeProbe(d);
    const at=p=>{const v=turn(p,q);return {x:16+v.x,y:16+v.y,h:2+(p.h||0)};};
    const reverse=id=>d.reverseIds.find(r=>r.nativeId===id),sdkBox=createInteractionQueries(d.world),sdkDisc=createInteractionQueries(d.world,{movementProfile:'disc-slide-v1'});
    assert.equal(d.floorMapping[0].localFloorId,'floor.dry-bay');assert.equal(d.providerEvidence.worldBytes,Buffer.byteLength(serializeWorld(d.world)));
    for(const p of d.ports){
      const approach=d.anchors.find(a=>a.anchorId===p.approachAnchorId),support=d.queryGeometry.supports.find(s=>s.id===p.supportId);
      const lane=createInteractionActor({id:p.nativeId+'.lane',position:approach.position,floorId:support.floorId,radiusM:p.clearWidthM/2,heightM:p.clearHeightM,speedMps:2.4});
      assert.equal(lane.radiusM,.5);assert.equal(lane.heightM,2.4);
      const landing=sdkBox.landing({actor:lane,landing:{position:lane.position,floorId:lane.floorId,surfaceId:p.supportId}});
      const pad=sdkBox.walk({state:d.interactions,actor:lane,from:lane.position,to:lane.position});
      const from=probe.actorAt('standing.centre').position,internal=sdkBox.walk({state:d.interactions,actor:lane,from,to:lane.position});
      assert.equal(landing.ok,true,JSON.stringify(landing));assert.equal(pad.ok,true,JSON.stringify(pad));assert.equal(internal.ok,true,JSON.stringify(internal));
      const onPlane=sdkBox.landing({actor:lane,landing:{position:p.position,floorId:lane.floorId,surfaceId:p.supportId}});assert.equal(onPlane.code,'NO_SUPPORT');
      lanes.push({quarterTurn:q,portId:p.portId,laneWidthM:p.clearWidthM,headroomM:p.clearHeightM,nativeFloorId:lane.floorId,localFloorId:reverse(lane.floorId).localId,approach:lane.position,plane:p.position,fullSquarePad:true,fullSquareInternalSweep:true,isolatedPlaneCode:onPlane.code,sourceEntryBound:false});
      // Arrive near the real body stop through an admitted non-unit SDK input.
      const start=probe.actorAt(p.approachAnchorId),a=walk(probe,start,{x:p.normal.x*(.29999/.6),y:p.normal.y*(.29999/.6)});assert.equal(a.ok,true,JSON.stringify(a));
      assert.equal(probe.stand(a.actor).ok,true);const nearEdge=a.actor;
      for(const magnitude of [.0001,1]){const r=walk(probe,nearEdge,{x:p.normal.x*magnitude,y:p.normal.y*magnitude});assert.equal(r.code,'ROOM_PORT_UNBOUND');boundaries.push({quarterTurn:q,portId:p.portId,from:nearEdge.position,directionMagnitude:magnitude,code:r.code});}
      const tangent={x:-p.normal.y*.1,y:p.normal.x*.1},t=walk(probe,nearEdge,tangent);assert.equal(t.ok,true,JSON.stringify(t));assert.equal(probe.stand(t.actor).ok,true);
    }
    const centre=probe.actorAt('standing.centre');
    const cases=[
      {kind:'sidewall-head-on',start:{x:1.5,y:0},direction:{x:1,y:0},stop:p=>p.x<1.75&&p.x>1.74},
      {kind:'closed-wall-corner',start:{x:1.5,y:2.5},direction:{x:1,y:1},stop:p=>p.x<1.75&&p.y<2.75&&p.x>1.74&&p.y>2.74},
      {kind:'thin-authored-doorway-strip',start:{x:1.1,y:2.5},direction:{x:0,y:1},stop:p=>p.y<2.75&&p.y>2.74}
    ];
    for(const c of cases){const from=walkTo(probe,c.anchor?probe.actorAt(c.anchor):centre,at(c.start)),r=walk(probe,from,turn(c.direction,q));assert.equal(r.ok,true,JSON.stringify(r));assert.ok(r.movement.contacts.length>0,c.kind);
      const local=turn({x:r.actor.position.x-16,y:r.actor.position.y-16},(4-q)%4);assert.ok(c.stop(local),JSON.stringify({kind:c.kind,local}));assert.equal(probe.stand(r.actor).ok,true);
      assert.ok(r.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));
      contacts.push({quarterTurn:q,kind:c.kind,from:from.position,to:r.actor.position,segments:r.motion.segments,contacts:r.movement.contacts.map(c=>({...c,source:reverse(c.id)}))});
      if(c.kind==='sidewall-head-on'){const tangent=walk(probe,r.actor,turn({x:0,y:1},q));assert.equal(tangent.ok,true);assert.ok(tangent.movement.distanceM>.59);same(tangent.actor.position,{x:r.actor.position.x+turn({x:0,y:.6},q).x,y:r.actor.position.y+turn({x:0,y:.6},q).y,h:2});}
    }
    // Actual roof contact, isolated from support. Raising the probe is NOT an
    // admitted floor pose or a jump: the adapter rejects that untrusted actor.
    const roof=d.queryGeometry.blockers.find(s=>reverse(s.id).localId==='blocker.roof.bay-1.segment-12');assert.ok(roof);
    const position={x:(roof.bounds.min.x+roof.bounds.max.x)/2,y:(roof.bounds.min.y+roof.bounds.max.y)/2,h:roof.bounds.min.h+.01-1.75};
    const floating={...centre,position};assert.ok(contactOverlap(contactShape({id:centre.id,points:[position],radiusM:.25,minH:position.h,maxH:position.h+1.75}),boundsContactShape(roof.id,roof.bounds)));
    assert.equal(sdkBox.sweep({state:d.interactions,actor:floating,from:position,to:position}).code,'BLOCKED');
    assert.equal(rejected(()=>probe.stand(floating)),'ROOM_NATIVE_FLOOR');
    const under={...centre,position:{...position,h:2}};assert.equal(probe.stand(under).ok,true);assert.equal(sdkDisc.walk({state:d.interactions,actor:under,from:under.position,to:under.position}).ok,true);
    contacts.push({quarterTurn:q,kind:'actual-roof-contact-only',source:reverse(roof.id),contactPosition:position,unsupportedHeightCode:'ROOM_NATIVE_FLOOR',standingFloorClear:true});
    const overlap={...centre,position:at({x:1.2,y:2.85})};assert.equal(sdkBox.sweep({state:d.interactions,actor:overlap,from:overlap.position,to:overlap.position}).code,'BLOCKED');
    assert.equal(probe.stand(overlap).code,'NO_SUPPORT');assert.equal(walk(probe,overlap,turn({x:0,y:-1},q)).code,'NO_SUPPORT');
    // A round-clear jamb corner still has an unsupported square foot corner.
    // Do not turn collision QoL into narrower support or a slide fallback.
    const corner={...centre,position:at({x:.6,y:2.84})},shape=contactShape({id:corner.id,points:[corner.position],radiusM:.25,minH:2,maxH:3.75});
    assert.ok(d.world.surfaces.every(s=>!contactOverlap(shape,boundsContactShape(s.id,s.bounds))));
    assert.equal(probe.stand(corner).code,'NO_SUPPORT');assert.equal(walk(probe,corner,turn({x:0,y:-1},q)).code,'NO_SUPPORT');
    contacts.push({quarterTurn:q,kind:'round-clear-square-foot-unsupported',position:corner.position,roundContactClear:true,code:'NO_SUPPORT'});
    const thin=contacts.find(c=>c.quarterTurn===q&&c.kind==='thin-authored-doorway-strip').contacts[0],surface=d.world.surfaces.find(s=>s.id===thin.id),axis=turn({x:0,y:1},q).x?'x':'y';
    assert.equal(surface.bounds.max[axis]-surface.bounds.min[axis],.25);
    const saved=encodeRoomNativeDefinition(d),restored=createRoomNativeProbe(decodeRoomNativeDefinition(saved));assert.equal(canonicalRoomData(restored.definition),canonicalRoomData(d));
    const wrong=compileReviewedRoomNative({quarterTurn:q,translation:{x:32,y:32,h:2}});assert.equal(rejected(()=>createRoomNativeProbe(wrong).stand(centre)),'ROOM_NATIVE_BODY');
    for(const actor of [{...centre,radiusM:.2},{...centre,speedMps:7.2},{...centre,traversal:{stairId:'invented',direction:1,distanceM:0,path:[]}}])rejected(()=>probe.stand(actor));
    transforms.push({quarterTurn:q,bindingId:d.bindingId,bodyRoundIdleValidated:true,exactNativeRestore:true,wrongContextRefused:true});
  }
  const d=compileReviewedRoomNative(),probe=createRoomNativeProbe(d),initial=probe.actorAt('standing.centre'),unchanged=canonicalRoomData(d);
  const edits=[['world-blocker',v=>v.world.surfaces.pop()],['query-blocker',v=>v.queryGeometry.blockers.pop()],['floor',v=>v.world.floors[0].elevationM+=.1],['source',v=>v.source.artistCommit='a'.repeat(40)],['limits',v=>v.providerEvidence.worldLimits.bytes*=2],['body',v=>v.body.radiusM=.2],['movement',v=>v.movement.sdkProfile='legacy-box-stop-v1'],['capabilities',v=>v.requirements[0].required.pop()],['reverse-id',v=>v.reverseIds[0].localId='forged'],['port-authority',v=>v.ports[0].sourceEntryBound=true]];
  for(const [kind,edit]of edits){const v=structuredClone(d);edit(v);const{bindingId,...body}=v;v.bindingId='room-native:'+digestRoomData(body);const code=rejected(()=>validateRoomNativeDefinition(v),'ROOM_NATIVE_IDENTITY');negative.push({kind:'resealed-'+kind,code});}
  for(const value of [{...d,unexpected:'x'.repeat(8_000_001)},JSON.stringify({...d,unexpected:'x'.repeat(8_000_001)})])negative.push({kind:typeof value==='string'?'oversize-json':'oversize-object',code:rejected(()=>decodeRoomNativeDefinition(value),'DATA_BUDGET')});
  for(const request of [{quarterTurn:4},{quarterTurn:null},{translation:{x:0,y:0,h:2}},{translation:{x:4093,y:16,h:2}},{translation:{x:16,y:16,h:2044}}])negative.push({kind:'invalid-or-provider-limit-transform',code:rejected(()=>compileReviewedRoomNative(request))});
  for(const seconds of [0,.250000001,1,NaN])negative.push({kind:'step-time',code:rejected(()=>probe.walk(initial,{direction:{x:1,y:0},seconds}))});
  assert.equal(canonicalRoomData(d),unchanged);
  const wrong=createInteractionState({worldId:'unrelated'});negative.push({kind:'wrong-static-binding',code:rejected(()=>createInteractionQueries(d.world).validateBindings(wrong),'WRONG_WORLD')});
  const huge=structuredClone(d.world),template=huge.surfaces.find(s=>s.role==='solid'&&String(s.bounds.min.x).length>5)||huge.surfaces.find(s=>s.role==='solid');
  huge.surfaces=Array.from({length:WORLD_CONTRACT.limits.surfaces},(_,i)=>({...template,id:'byte-budget-'+i}));
  const encodedBytes=Buffer.byteLength(JSON.stringify(huge));assert.ok(encodedBytes>WORLD_CONTRACT.limits.bytes,encodedBytes);
  negative.push({kind:'actual-sdk-encoded-byte-limit',encodedBytes,code:rejected(()=>openWorld(JSON.stringify(huge)),'BYTE_LIMIT')});
  // At the last valid translated metre extent the public provider still opens;
  // the immediately larger integral request above refused rather than clipping.
  const edge=compileReviewedRoomNative({translation:{x:4092.75,y:16,h:2043}});assert.equal(edge.world.bounds.widthM,4096);assert.equal(edge.world.bounds.heightM,2048);
  return {schemaVersion:1,profile:'room-native-contact-evidence-v1',scope:'reviewed-vault-local-sdk-and-untrusted-inputs-only',lanes,contacts,boundaries,negative,transforms,
    totals:{nativeWalkingInputs:steps,fullDeclaredLanes:lanes.length,actualWallAndRoofCases:contacts.filter(c=>c.kind!=='round-clear-square-foot-unsupported').length,
      roundClearSquareFootRefusals:contacts.filter(c=>c.kind==='round-clear-square-foot-unsupported').length,shortAndLargePortRefusals:boundaries.length,negativeCases:negative.length},
    guarantees:{actualReviewedQueryOnly:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,storyExecuted:false},
    limitations:['Roof overlap is a public geometric contact-only query at an unsupported height; native standing/walking refuses that height.','The thin selected doorway strip is0.25m in the movement direction; no sub-micrometre physics claim.','No self-mated copies, new neighbour, protected campaign placement, source trigger or service-v2 adoption.','The probe is stateless; this is not host persistence, complete gameplay or renderer conformance.']};
}
