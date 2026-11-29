// Complete FIXED-v3 per-form installed query evidence. No assembly/story host.
import assert from 'node:assert/strict';
import {compileReviewedRoomSetNative,createRoomSetNativeProbe,validateRoomSetNativeDefinition,encodeRoomSetNativeDefinition,decodeRoomSetNativeDefinition,ROOM_SET_NATIVE_FORM_IDS,ROOM_SET_NATIVE_AVAILABILITY} from 'sewer-demons-revival/room-library/set/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {createInteractionActor,createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {openWorld,serializeWorld,WORLD_CONTRACT} from '@nautilus-engine/core/world';
const turn=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h),near=(a,b)=>assert.ok(dist(a,b)<1e-7,JSON.stringify({a,b}));
function rejects(fn,code){let error;try{fn();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(code)assert.equal(error.code,code);return error.code;}
const contactPlans={
  'dry-masonry-vaulted-bay':[{kind:'sidewall-slide',start:{x:1.6,y:0},direction:{x:1,y:1}},{kind:'thin-end-wall',start:{x:1.2,y:-2.5},direction:{x:0,y:-1}}],
  'dry-service-cell.gauge-flat':[{kind:'sidewall-slide',start:{x:1.1,y:0},direction:{x:1,y:1}},{kind:'closed-corner',start:{x:1.1,y:1.6},direction:{x:1,y:1}},{kind:'unsupported-back-hatch-blocker',start:{x:0,y:1.2},direction:{x:0,y:1}}],
  'dry-service-cell.sump-vaulted':[{kind:'sidewall-slide',start:{x:1.1,y:0},direction:{x:1,y:1}},{kind:'closed-corner',start:{x:1.1,y:1.1},direction:{x:1,y:1}},{kind:'thin-front-wall',start:{x:1,y:-1},direction:{x:0,y:-1}}],
  'old-drain.choked-approach':[{kind:'sidewall-slide',start:{x:1.9,y:1.1},direction:{x:1,y:.4}},{kind:'unsupported-low-choke',start:{x:0,y:1.45},direction:{x:0,y:1}}],
  'old-drain.counterweight-side':[{kind:'sidewall-slide',start:{x:.8,y:.4},direction:{x:1,y:1}}],
  'old-drain.dead-letter-terminal':[{kind:'jamb-slide',start:{x:.55,y:.7},direction:{x:-1,y:0},seconds:.1}]
};

export function runSetNativeFull({onForm}){
  assert.equal(typeof onForm,'function','Write bounded per-form artifacts separately.');
  assert.ok(ROOM_SET_NATIVE_AVAILABILITY.every(f=>f.enabled&&f.code==='INSTALLED_PER_FORM'));
  const forms=[],sharedNegative=[];let sharedDefinition;
  for(const archetypeId of ROOM_SET_NATIVE_FORM_IDS){
    const definitions=[],paths=[],lanes=[],contacts=[],boundaries=[],restores=[],traces=[],negative=[];let bodyInputs=0,laneInputs=0;
    function walk(probe,actor,direction,seconds=.25){
      const before=canonicalRoomData(actor),r=probe.walk(actor,{direction,seconds});bodyInputs++;
      assert.equal(canonicalRoomData(actor),before);assert.deepEqual(r.events,[]);
      if(r.ok){
        assert.ok(Object.isFrozen(r.motion.segments));assert.equal(r.motion.bindingId,probe.definition.bindingId);assert.equal(r.motion.actorRevision,r.actor.revision);
        const ss=r.motion.segments;if(ss.length){near(ss[0].from,actor.position);near(ss.at(-1).to,r.actor.position);}
        for(let j=1;j<ss.length;j++)near(ss[j-1].to,ss[j].from);
        assert.equal(probe.stand(r.actor).ok,true);
      }else assert.equal(r.motion,undefined);
      traces.push({contextId:probe.definition.contextId,from:actor,result:r});return r;
    }
    function to(probe,start,target){let actor=start,n=0;while(dist(actor.position,target)>1e-7){
      assert.ok(n++<80,JSON.stringify({archetypeId,start,target}));const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy);
      const r=walk(probe,actor,{x:dx/len,y:dy/len},Math.min(.25,len/2.4));assert.equal(r.ok,true,JSON.stringify({archetypeId,target,r}));assert.ok(dist(actor.position,r.actor.position)>1e-8);actor=r.actor;
    }near(actor.position,target);return actor;}
    for(const quarterTurn of [0,1,2,3]){
      console.error('Checking fixed v3 native form',archetypeId,'turn',quarterTurn);
      const translation={x:16,y:16,h:2},d=compileReviewedRoomSetNative({archetypeId,quarterTurn,translation}),probe=createRoomSetNativeProbe(d,d.contextId),sdkBox=createInteractionQueries(d.world),floor=d.floorMapping[0];
      const at=p=>{const xy=turn(p,quarterTurn);return {x:translation.x+xy.x,y:translation.y+xy.y,h:floor.elevationM};},reverse=id=>d.reverseIds.find(r=>r.nativeId===id);
      assert.equal(floor.localSurfaceH,archetypeId==='dry-service-cell.sump-vaulted'?.6:0);assert.equal(floor.elevationM,2+floor.localSurfaceH);assert.equal(floor.index,0);
      assert.equal(d.providerEvidence.worldBytes,Buffer.byteLength(serializeWorld(d.world)));assert.ok(d.capabilityReports.every(r=>r.ok));assert.ok(d.reverseIds.every(r=>r.nativeId.length<=96&&r.archetypeId===archetypeId));
      const saved=encodeRoomSetNativeDefinition(d,d.contextId),restored=createRoomSetNativeProbe(decodeRoomSetNativeDefinition(saved,d.contextId),d.contextId);assert.equal(encodeRoomSetNativeDefinition(restored.definition),saved);definitions.push(d);
      const nodes=d.anchors.filter(a=>['standing','story'].includes(a.role));
      for(const a of nodes)for(const b of nodes)if(a!==b){const start=probe.actorAt(a.anchorId),final=to(probe,start,b.position);assert.equal(restored.stand(JSON.parse(JSON.stringify(final))).ok,true);paths.push({quarterTurn,fromAnchorId:a.anchorId,toAnchorId:b.anchorId,stationary:dist(start.position,b.position)===0,from:start,final});}
      for(const port of d.ports){
        const approach=d.anchors.find(a=>a.anchorId===port.approachAnchorId),safeEdge={x:port.position.x-port.normal.x*.5,y:port.position.y-port.normal.y*.5,h:port.position.h};
        let lane=createInteractionActor({id:port.nativeId+'.lane',position:probe.actorAt('standing.centre').position,floorId:floor.nativeFloorId,radiusM:.5,heightM:port.clearHeightM,speedMps:2.4});
        const trace=[];
        function laneTo(target){let n=0;while(dist(lane.position,target)>1e-7){assert.ok(n++<80);const dx=target.x-lane.position.x,dy=target.y-lane.position.y,len=Math.hypot(dx,dy),r=walkActor(d.interactions,lane,{direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4)},sdkBox);assert.equal(r.ok,true,JSON.stringify({archetypeId,port:port.portId,target,r}));assert.ok(dist(lane.position,r.actor.position)>1e-8);trace.push({from:lane,result:r});lane=r.actor;laneInputs++;}near(lane.position,target);}
        laneTo(approach.position);laneTo(safeEdge);assert.equal(sdkBox.landing({actor:lane,landing:{position:lane.position,floorId:lane.floorId}}).ok,true);laneTo(approach.position);laneTo(probe.actorAt('standing.centre').position);
        assert.equal(sdkBox.landing({actor:lane,landing:{position:port.position,floorId:lane.floorId}}).code,'NO_SUPPORT');rejects(()=>probe.stand(lane),'ROOM_SET_NATIVE_BODY');
        const tooTall=createInteractionActor({id:port.nativeId+'.too-tall',position:approach.position,floorId:floor.nativeFloorId,radiusM:.5,heightM:port.clearHeightM+.4,speedMps:2.4});
        const overhead=sdkBox.sweep({state:d.interactions,actor:tooTall,from:approach.position,to:safeEdge});assert.equal(overhead.code,'BLOCKED');
        lanes.push({quarterTurn,portId:port.portId,sourceExitIds:port.sourceExitIds,body:{widthM:1,heightM:port.clearHeightM},approach:approach.position,safeEdge,plane:port.position,trace,isolatedPlane:'NO_SUPPORT',tooTallContact:overhead});
        // Real admitted walk to within10 micrometres of the .25m safe centre.
        const edge=walk(probe,probe.actorAt(port.approachAnchorId),{x:port.normal.x*(.29999/.6),y:port.normal.y*(.29999/.6)});assert.equal(edge.ok,true,JSON.stringify({archetypeId,port:port.portId,edge}));
        const actor=JSON.parse(JSON.stringify(edge.actor));assert.equal(restored.stand(actor).ok,true);restores.push({quarterTurn,portId:port.portId,contextId:d.contextId,bindingId:d.bindingId,actor,completeDefinitionRestored:true});
        const overrun={...actor,position:{x:port.position.x-port.normal.x*(.25-1e-9),y:port.position.y-port.normal.y*(.25-1e-9),h:port.position.h}};
        const exact=restored.stand(overrun),rawLanding=sdkBox.landing({actor:overrun,landing:{position:overrun.position,floorId:overrun.floorId}});
        assert.equal(exact.code,'NO_SUPPORT');boundaries.push({quarterTurn,portId:port.portId,kind:'one-nanometre-foot-overrun-standing-measurement-only',measurement:overrun,rawLanding,exact});
        for(const magnitude of [.0001,1]){const r=walk(restored,actor,{x:port.normal.x*magnitude,y:port.normal.y*magnitude});assert.equal(r.code,'ROOM_PORT_UNBOUND');boundaries.push({quarterTurn,portId:port.portId,magnitude,from:actor,result:r});}
        for(const direction of [{x:-port.normal.y*.01,y:port.normal.x*.01},{x:-port.normal.x*.1,y:-port.normal.y*.1}])assert.equal(walk(restored,actor,direction).ok,true);
      }
      const centre=probe.actorAt('standing.centre');
      for(const plan of contactPlans[archetypeId]){
        const start=to(probe,centre,at(plan.start)),r=walk(probe,start,turn(plan.direction,quarterTurn),plan.seconds??.25);
        assert.equal(r.ok,true,JSON.stringify({archetypeId,plan,r}));assert.ok(r.movement.contacts.length>0,JSON.stringify({archetypeId,plan,r}));assert.ok(r.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));
        if(plan.kind.includes('slide'))assert.ok(r.motion.segments.length>=2,'Real bent segments '+archetypeId);
        if(plan.kind==='unsupported-back-hatch-blocker'||plan.kind==='unsupported-low-choke')assert.ok(dist(start.position,r.actor.position)<.59,'Standing body cannot pass the small opening.');
        contacts.push({quarterTurn,kind:plan.kind,from:start,to:r.actor,segments:r.motion.segments,contacts:r.movement.contacts.map(c=>({...c,source:reverse(c.id)}))});
      }
      // Labelled contact-only overhead measurements, not admitted actors/paths.
      const roof=d.queryGeometry.blockers.find(b=>reverse(b.id).localId.includes('roof')&&b.bounds.min.h>floor.elevationM+1.75)??d.queryGeometry.blockers.find(b=>b.bounds.min.h>floor.elevationM+1.75);
      assert.ok(roof);const position={x:(roof.bounds.min.x+roof.bounds.max.x)/2,y:(roof.bounds.min.y+roof.bounds.max.y)/2,h:roof.bounds.min.h-1.75+.01};
      const measurement={...centre,position},raw=sdkBox.sweep({state:d.interactions,actor:measurement,from:position,to:position});assert.equal(raw.code,'BLOCKED');rejects(()=>probe.stand(measurement),'ROOM_SET_NATIVE_FLOOR');
      contacts.push({quarterTurn,kind:'unsupported-height-overhead-measurement-only',position,source:reverse(roof.id),raw,probeCode:'ROOM_SET_NATIVE_FLOOR'});
      if(archetypeId==='old-drain.dead-letter-terminal'){
        assert.equal(d.ports.length,2);assert.ok(!d.ports.some(p=>/crawl|water|terminal/i.test(p.portId)));
        for(const [kind,start,direction]of [['finite-water-margin',{x:1.24999,y:.5},{x:.0001,y:0}],['finite-north-margin',{x:.9,y:.74999},{x:0,y:.0001}]]){
          const admitted=to(probe,centre,at(start)),r=walk(probe,admitted,turn(direction,quarterTurn));assert.equal(r.code,'NO_SUPPORT');boundaries.push({quarterTurn,kind,from:admitted,result:r});
        }
        const from=at({x:5.5,y:0}),end=at({x:6.1,y:0}),actor={...centre,position:from};
        const terminal=sdkBox.sweep({state:d.interactions,actor,from,to:end});assert.equal(terminal.code,'BLOCKED');assert.equal(probe.stand(actor).code,'NO_SUPPORT');
        contacts.push({quarterTurn,kind:'closed-terminal-contact-only-no-dry-path',from,to:end,raw:terminal,probeCode:'NO_SUPPORT'});
      }
      const shifted=compileReviewedRoomSetNative({archetypeId,quarterTurn,translation:{x:32,y:32,h:5}});assert.equal(shifted.floorMapping[0].elevationM,5+floor.localSurfaceH);
      negative.push({quarterTurn,kind:'changed-positive-transform-context',code:rejects(()=>decodeRoomSetNativeDefinition(saved,shifted.contextId),'ROOM_SET_NATIVE_CONTEXT')});
      rejects(()=>createRoomSetNativeProbe(shifted).stand(centre),'ROOM_SET_NATIVE_BODY');
    }
    const d=definitions[0],saved=encodeRoomSetNativeDefinition(d),probe=createRoomSetNativeProbe(d),actor=probe.actorAt('standing.centre');
    for(const [kind,edit]of [['source',x=>x.source.queryBytes++],['floor',x=>x.floorMapping[0].elevationM+=.01],['world',x=>x.world.surfaces.pop()]]){
      const x=structuredClone(d);edit(x);const {bindingId,...body}=x;x.bindingId='room-set-native:'+digestRoomData(body);negative.push({kind:'resealed-'+kind,code:rejects(()=>validateRoomSetNativeDefinition(x),'ROOM_SET_NATIVE_IDENTITY')});assert.equal(encodeRoomSetNativeDefinition(d),saved);assert.equal(probe.stand(actor).ok,true);
    }
    negative.push({kind:'negative-coordinate-transform',code:rejects(()=>compileReviewedRoomSetNative({archetypeId,translation:{x:-1,y:-1,h:2}}),'ROOM_SET_NATIVE_TRANSFORM')});
    negative.push({kind:'actual-sdk-extent-limit',code:rejects(()=>compileReviewedRoomSetNative({archetypeId,translation:{x:4096,y:16,h:2}}))});
    const checkpoints={schemaVersion:1,profile:'native-set-per-form-checkpoints-v1',scope:'fixed-v3-local-installed-queries-only',archetypeId,definitions,paths,lanes,restores,traces};
    canonicalRoomData(checkpoints);
    const report={schemaVersion:1,profile:'native-set-per-form-evidence-v1',scope:'fixed-v3-local-installed-queries-only',archetypeId,setId:d.setIdentity.setId,source:d.source,sourceContext:d.sourceContext,body:d.body,movement:d.movement,
      contacts,boundaries,negative,encodedWorlds:definitions.map(x=>({quarterTurn:x.request.quarterTurn,contextId:x.contextId,bindingId:x.bindingId,encodedBytes:x.providerEvidence.worldBytes,surfaces:x.world.surfaces.length,floors:x.floorMapping,limits:x.providerEvidence.worldLimits})),
      totals:{properTurns:4,completeDefinitions:4,pathViews:paths.length,stationaryViews:paths.filter(p=>p.stationary).length,walkedViews:paths.filter(p=>!p.stationary).length,fullDeclaredLanes:lanes.length,bodyInputs,laneInputs,actualSolverSegments:traces.filter(t=>t.result.ok).reduce((n,t)=>n+t.result.motion.segments.length,0),bentSlides:contacts.filter(c=>c.kind.includes('slide')).length,contactCases:contacts.length,unmatchedPortRefusals:boundaries.filter(b=>b.portId&&!b.kind).length,exactFootOverrunRefusals:boundaries.filter(b=>b.kind==='one-nanometre-foot-overrun-standing-measurement-only').length,otherBoundaryRefusals:boundaries.filter(b=>!b.portId).length,restoredActors:restores.length,negativeCases:negative.length},
      sharedGuardEvidence:'native-set-full-shared-v1',guarantees:d.guarantees,limitations:['Actual independent form queries only; no physical assembly, campaign placement or source entry.','Box full-lane actors and unsupported contact-only measurements are explicitly separate from the standing human.','All source gates, aliases, dynamic states, reservations and unknown destinations remain data; nothing is executed.']};
    canonicalRoomData(report);onForm({checkpoints,report},forms.length);forms.push({archetypeId,totals:report.totals});
    if(archetypeId==='old-drain.counterweight-side')sharedDefinition=definitions[0];
  }
  // Identical common runtime guards are exercised once, explicitly shared by all6.
  const d=sharedDefinition,saved=encodeRoomSetNativeDefinition(d),probe=createRoomSetNativeProbe(d),actor=probe.actorAt('standing.centre');
  for(const [kind,edit]of [['set',x=>x.setIdentity.forms.pop()],['body',x=>x.body.radiusM=.2],['movement',x=>x.movement.support='centre-only'],['limits',x=>x.providerEvidence.worldLimits.bytes*=2],['reverse-id',x=>x.reverseIds[0].localId='other'],['source-port',x=>x.ports[0].sourceExitIds.push('TheGaugeHouse:exit:1')],['claim',x=>x.guarantees.sourceEntryBound=true]]){
    const x=structuredClone(d);edit(x);const{bindingId,...body}=x;x.bindingId='room-set-native:'+digestRoomData(body);sharedNegative.push({kind:'resealed-'+kind,code:rejects(()=>validateRoomSetNativeDefinition(x),'ROOM_SET_NATIVE_IDENTITY')});assert.equal(encodeRoomSetNativeDefinition(d),saved);
  }
  for(const seconds of [0,.250000001,NaN])sharedNegative.push({kind:'input-seconds',code:rejects(()=>probe.walk(actor,{direction:{x:1,y:0},seconds}),Number.isFinite(seconds)?'ROOM_SET_NATIVE_STEP':'INVALID_NUMBER')});
  for(const patch of [{radiusM:.2},{heightM:1.7},{speedMps:4.8}])sharedNegative.push({kind:'changed-human-body',code:rejects(()=>probe.stand({...actor,...patch}),'ROOM_SET_NATIVE_BODY')});
  const oversized=' '.repeat(8_000_001);sharedNegative.push({kind:'oversized-decoder',code:rejects(()=>decodeRoomSetNativeDefinition(oversized),'DATA_BUDGET')},{kind:'oversized-constructor',code:rejects(()=>createRoomSetNativeProbe(oversized),'DATA_BUDGET')});
  const huge=structuredClone(d.world),surface=huge.surfaces.find(s=>s.role==='solid'&&String(s.bounds.min.x).length>5)||huge.surfaces.find(s=>s.role==='solid');huge.surfaces=Array.from({length:WORLD_CONTRACT.limits.surfaces},(_,i)=>({...surface,id:'set-budget-'+i}));const encodedBytes=Buffer.byteLength(JSON.stringify(huge));assert.ok(encodedBytes>WORLD_CONTRACT.limits.bytes);sharedNegative.push({kind:'actual-sdk-encoded-byte-limit',encodedBytes,code:rejects(()=>openWorld(JSON.stringify(huge)),'BYTE_LIMIT')});
  const report={schemaVersion:1,profile:'native-set-full-shared-v1',scope:'six-independent-fixed-v3-native-query-forms-only',setId:d.setIdentity.setId,availability:ROOM_SET_NATIVE_AVAILABILITY,sharedNegative,
    forms,totals:{forms:6,properTurnDefinitions:24,pathViews:forms.reduce((n,f)=>n+f.totals.pathViews,0),sharedNegativeCases:sharedNegative.length},
    guarantees:{allSixLocalNativeFormsProved:true,campaignPlacementProved:false,sourceEntryBound:false,storyExecuted:false,artistArrangementAdopted:false,renderedGeometryProved:false},limitations:['Six separate complete per-form artifacts stay within the unchanged8MB bound; no combined runtime save is supplied.','Counterweight first report is historical at cb3c7b3; current compatibility replays only its positive artifacts with a separately labelled report.','No v4/v5/L6 input, mated neighbour, production bundle, campaign/story/item/renderer/Pages adoption.']};
  canonicalRoomData(report);return {report};
}
