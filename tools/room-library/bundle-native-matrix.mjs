// Current complete installed matrix. Historical FIRST artifacts are replayed separately.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileL3RoomBundleNative,createL3RoomBundleNativeProbe,validateL3RoomBundleNativeDefinition,encodeL3RoomBundleNativeDefinition,decodeL3RoomBundleNativeDefinition,createL3RoomBundleNativeCheckpoint,encodeL3RoomBundleNativeCheckpoint,decodeL3RoomBundleNativeCheckpoint} from 'sewer-demons-revival/room-library/bundles/nautilus';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {queryRoomBundleSegment} from 'sewer-demons-revival/room-library/bundles';
import {measureBundleSdkTolerances} from './bundle-native-tolerances.mjs';
import {createInteractionActor,createInteractionQueries,walkActor} from '@nautilus-engine/core/interactions';
import {openWorld,serializeWorld,compileWorld,WORLD_CONTRACT} from '@nautilus-engine/core/world';
import {contactShape,boundsContactShape,moveWithContacts} from '@nautilus-engine/core/traversal';
const hash=b=>createHash('sha256').update(b).digest('hex');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h);
const near=(a,b)=>assert.ok(distance(a,b)<1e-7,JSON.stringify({a,b}));
const turn=(p,q)=>[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];
function refused(fn,expected){let error;try{fn();}catch(e){error=e;}assert.ok(error,'Expected refusal');if(expected)assert.equal(error.code,expected);return{code:error.code,path:error.path};}
const ids={hub:'choked-arch-approach-v1',counter:'counterweight-side-room-v1',lime:'dry-masonry-vaulted-bay-v1',drain:'dead-letter-drain-v1'};

export function runL3BundleNativeMatrix({onArtifact}){
  assert.equal(typeof onArtifact,'function','Stream complete bounded artifacts; do not aggregate definitions.');
  const artifacts=[],turns=[],sharedNegative=[];
  function emit(path,value){const text=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';assert.ok(Buffer.byteLength(text)<=8_000_000,path);onArtifact(path,text);const ref={path,bytes:Buffer.byteLength(text),sha256:hash(text)};artifacts.push(ref);return ref;}
  for(const quarterTurn of [0,1,2,3]){
    console.error('Checking original four-form L3 bundle, whole proper turn',quarterTurn);
    const d=compileL3RoomBundleNative({quarterTurn,translation:{x:32,y:32,h:5}}),probe=createL3RoomBundleNativeProbe(d,d.contextId),base=createInteractionQueries(d.world,{movementProfile:'disc-slide-v1'}),box=createInteractionQueries(d.world);
    const index=compileWorld(d.world),definitionText=encodeL3RoomBundleNativeDefinition(d),definitionRef=emit('turn-'+quarterTurn+'/definition.json',definitionText),restoredDefinition=decodeL3RoomBundleNativeDefinition(definitionText,d.contextId);
    assert.equal(encodeL3RoomBundleNativeDefinition(restoredDefinition),definitionText);assert.equal(d.floorMapping.length,4);assert.ok(d.floorMapping.every(f=>f.localSurfaceH===0&&f.bundleSurfaceH===5&&f.elevationM===5&&f.nativeFloorIndex===0));
    const traces=[],lanes=[],seams=[],paths=[],contacts=[],boundaries=[],negative=[],seamTexts=new Map();let bodyInputs=0,laneInputs=0;
    const instance=id=>d.bundle.candidate.instances.find(i=>i.instanceId===id),anchor=id=>d.anchors.find(a=>a.anchorId===id),reverse=id=>d.reverseIds.find(r=>r.nativeId===id);
    const local=(id,p)=>{const i=instance(id),xy=turn(p,i.quarterTurn);return{x:i.translation.x+xy.x,y:i.translation.y+xy.y,h:i.translation.h};};
    const at=(id,name)=>probe.actorAt({instanceId:id,anchorId:name});
    function walk(active,actor,direction,seconds=.25){
      const original=canonicalRoomData(actor),options={direction,seconds};let query=null;
      const raw=walkActor(d.interactions,actor,options,{...base,move:input=>{const result=base.move(input);query={from:input.from,to:input.to,result};return result;}});
      const result=active.walk(actor,options);bodyInputs++;assert.equal(canonicalRoomData(actor),original);assert.deepEqual(result.events,[]);
      if(result.ok){
        assert.equal(raw.ok,true,JSON.stringify({raw,result}));assert.deepEqual(result.actor,raw.actor);assert.deepEqual(result.movement,raw.movement);assert.ok(Object.isFrozen(result.motion.segments));
        assert.equal(result.motion.contextId,d.contextId);assert.equal(result.motion.bindingId,d.bindingId);assert.equal(result.motion.actorRevision,result.actor.revision);
        const {from,to}=query,delta={x:to.x-from.x,y:to.y-from.y},reach=Math.hypot(delta.x,delta.y),shape=contactShape({id:actor.id,points:[from],radiusM:actor.radiusM,minH:from.h,maxH:from.h+actor.heightM}),bounds={min:{x:from.x-actor.radiusM-reach,y:from.y-actor.radiusM-reach,h:from.h},max:{x:from.x+actor.radiusM+reach,y:from.y+actor.radiusM+reach,h:from.h+actor.heightM}},obstacles=index.queryBounds(bounds).surfaces.map(s=>boundsContactShape(s.id,s.bounds)),solver=moveWithContacts(shape,delta,obstacles);
        const segments=solver.segments.map(s=>({from:{x:from.x+s.from.x,y:from.y+s.from.y,h:from.h},to:{x:from.x+s.to.x,y:from.y+s.to.y,h:from.h}}));query.directPublicSolver={...solver,absoluteSegments:segments};
        assert.deepEqual(result.motion.segments,segments);assert.deepEqual(result.movement.contacts,solver.contacts);const ss=result.motion.segments;if(ss.length){assert.deepEqual(ss[0].from,actor.position);assert.deepEqual(ss.at(-1).to,result.actor.position);}for(let j=1;j<ss.length;j++)assert.deepEqual(ss[j-1].to,ss[j].from);
        assert.equal(active.stand(result.actor).ok,true);
      }else assert.equal(result.motion,undefined);
      const entry={from:actor,options,result,literalPublicSdk:{...raw,query}};traces.push(entry);return result;
    }
    function to(active,start,target){let actor=start,n=0;while(distance(actor.position,target)>1e-7){assert.ok(n++<100,JSON.stringify({target,actor}));const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),r=walk(active,actor,{x:dx/len,y:dy/len},Math.min(.25,len/2.4));assert.equal(r.ok,true,JSON.stringify({target,r}));assert.ok(distance(actor.position,r.actor.position)>1e-8);actor=r.actor;}near(actor.position,target);return actor;}
    for(const m of d.mates)for(const direction of [1,-1]){
      const fromPort=d.ports.find(p=>p.portId===(direction===1?m.a.portId:m.b.portId)),toPort=d.ports.find(p=>p.portId===(direction===1?m.b.portId:m.a.portId)),start=at(fromPort.instanceId,anchor(fromPort.approachAnchorId).sourceAnchorId);
      const seam=to(probe,start,m.position);assert.deepEqual(seam.position,m.position);
      const saved=encodeL3RoomBundleNativeCheckpoint(createL3RoomBundleNativeCheckpoint(d,seam,d.contextId));
      let checkpointRef;if(direction===1){seamTexts.set(m.mateId,saved);checkpointRef=emit('turn-'+quarterTurn+'/seam-'+m.mateId+'.json',saved);}else{assert.equal(saved,seamTexts.get(m.mateId),'Same admitted seam actor reached from either side has identical complete checkpoint.');checkpointRef=artifacts.find(a=>a.path==='turn-'+quarterTurn+'/seam-'+m.mateId+'.json');}
      const restored=decodeL3RoomBundleNativeCheckpoint(saved,d.contextId);assert.equal(encodeL3RoomBundleNativeCheckpoint(restored),saved);assert.deepEqual(restored.actor,seam);
      const continued=to(createL3RoomBundleNativeProbe(restored.definition,d.contextId),restored.actor,anchor(toPort.approachAnchorId).position);
      seams.push({mateId:m.mateId,direction,fromInstanceId:fromPort.instanceId,toInstanceId:toPort.instanceId,start,seam,continued,checkpoint:checkpointRef,completeDefinitionAndActorRestored:true});
    }
    for(const path of d.bundle.evidence.paths.filter(p=>p.profileId==='ordinary-standing-square-v1')){
      const from=anchor(path.fromAnchorId),start=at(path.fromInstanceId,from.sourceAnchorId);let actor=start;for(const point of path.points)actor=to(probe,actor,point);
      near(actor.position,anchor(path.toAnchorId).position);paths.push({mateId:path.mateId,fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,points:path.points,start,final:actor});
    }
    // Full-width, full-height box lanes use public timed movement, not the human probe.
    for(const path of d.bundle.evidence.paths.filter(p=>p.profileId==='declared-lane-square-100-240-v1')){
      const from=anchor(path.fromAnchorId);let actor=createInteractionActor({id:d.actorId+'.lane',position:from.position,floorId:from.nativeFloorId,radiusM:.5,heightM:2.4,speedMps:2.4});const initial=actor,trace=[];
      for(const target of path.points){let n=0;while(distance(actor.position,target)>1e-7){assert.ok(n++<100);const dx=target.x-actor.position.x,dy=target.y-actor.position.y,len=Math.hypot(dx,dy),options={direction:{x:dx/len,y:dy/len},seconds:Math.min(.25,len/2.4)},r=walkActor(d.interactions,actor,options,box);assert.equal(r.ok,true,JSON.stringify({path,target,r}));assert.ok(distance(actor.position,r.actor.position)>1e-8);const exact=queryRoomBundleSegment(d.bundle.candidate,{from:actor.position,to:r.actor.position,bundleFloorId:path.bundleFloorId,profileId:path.profileId});assert.equal(exact.clear,true);trace.push({from:actor,options,result:r,exactCandidate:exact});actor=r.actor;laneInputs++;}near(actor.position,target);}
      assert.equal(box.landing({actor,landing:{position:actor.position,floorId:actor.floorId}}).ok,true);refused(()=>probe.stand(actor),'ROOM_BUNDLE_NATIVE_BODY');
      lanes.push({mateId:path.mateId,fromAnchorId:path.fromAnchorId,toAnchorId:path.toAnchorId,profileId:path.profileId,widthM:1,heightM:2.4,points:path.points,initial,final:actor,trace});
    }
    for(const plan of [{id:ids.counter,start:{x:.8,y:.4},direction:{x:1,y:1},kind:'counterweight-wall-bent-slide'},{id:ids.lime,start:{x:1.4,y:0},direction:{x:1,y:1},kind:'lime-sidewall-bent-slide'}]){
      const start=to(probe,at(plan.id,'standing.centre'),local(plan.id,plan.start)),result=walk(probe,start,turn(plan.direction,instance(plan.id).quarterTurn));assert.equal(result.ok,true,JSON.stringify({plan,result}));assert.ok(result.movement.contacts.length>0,plan.kind);assert.ok(result.motion.segments.length>=2,plan.kind);
      assert.ok(result.movement.contacts.every(c=>reverse(c.id)?.kind==='blocker'));contacts.push({kind:plan.kind,from:start,final:result.actor,segments:result.motion.segments,contacts:result.movement.contacts.map(c=>({...c,source:reverse(c.id)}))});
    }
    for(const p of d.ports.filter(p=>!p.matched)){
      const edge={x:p.position.x-p.normal.x*.25,y:p.position.y-p.normal.y*.25,h:p.position.h},actor=to(probe,at(p.instanceId,anchor(p.approachAnchorId).sourceAnchorId),edge);assert.deepEqual(actor.position,edge);
      for(const magnitude of [1e-7,.001,1]){const result=walk(probe,actor,{x:p.normal.x*magnitude,y:p.normal.y*magnitude});assert.equal(result.code,'ROOM_BUNDLE_PORT_UNBOUND',JSON.stringify({magnitude,result}));boundaries.push({kind:'whole-step-unmatched-port',portId:p.portId,magnitude,from:actor,result,traceIndex:traces.length-1});}
      assert.equal(walk(probe,actor,{x:-p.normal.x*.1,y:-p.normal.y*.1}).ok,true);
    }
    const lowStart=at(ids.hub,'standing.low-approach'),low=walk(probe,lowStart,turn({x:0,y:1},instance(ids.hub).quarterTurn));assert.equal(low.ok,true);assert.ok(low.movement.contacts.length>0);assert.ok(distance(lowStart.position,low.actor.position)<.59);
    const lowTarget=local(ids.hub,{x:0,y:2.1}),lowMeasurement={...lowStart,position:lowTarget};assert.equal(probe.stand(lowMeasurement).ok,false);
    const lowRaw=box.sweep({state:d.interactions,actor:lowStart,from:lowStart.position,to:lowTarget});assert.equal(lowRaw.code,'BLOCKED');refused(()=>createL3RoomBundleNativeCheckpoint(d,lowMeasurement),'ROOM_BUNDLE_NATIVE_CHECKPOINT_ACTOR');
    contacts.push({kind:'low-choke-approach-contact-stopped-not-a-command-refusal',from:lowStart,final:low.actor,movement:low.movement,segments:low.motion.segments,destinationMeasurementOnly:{actor:lowMeasurement,raw:lowRaw,admitted:false}});
    let water=to(probe,at(ids.drain,'standing.centre'),local(ids.drain,{x:.9,y:0}));water=to(probe,water,local(ids.drain,{x:1.25,y:0}));
    for(const magnitude of [1e-7,.001,1]){const result=walk(probe,water,turn({x:magnitude,y:0},instance(ids.drain).quarterTurn));assert.equal(result.code,'NO_SUPPORT');boundaries.push({kind:'exact-finite-dry-water-margin',magnitude,from:water,result,traceIndex:traces.length-1});}
    const roof=d.queryGeometry.blockers.find(b=>reverse(b.id).origins.some(o=>o.localId.includes('roof'))&&b.bounds.min.h>6.75)??d.queryGeometry.blockers.find(b=>b.bounds.min.h>6.75);assert.ok(roof);
    const roofActor={...lowStart,position:{x:(roof.bounds.min.x+roof.bounds.max.x)/2,y:(roof.bounds.min.y+roof.bounds.max.y)/2,h:roof.bounds.min.h-1.75+.01}},rawRoof=box.sweep({state:d.interactions,actor:roofActor,from:roofActor.position,to:roofActor.position});assert.equal(rawRoof.code,'BLOCKED');refused(()=>probe.stand(roofActor),'ROOM_BUNDLE_NATIVE_FLOOR');contacts.push({kind:'unsupported-height-overhead-contact-only',actor:roofActor,raw:rawRoof,source:reverse(roof.id),admitted:false});
    const terminalFrom=local(ids.drain,{x:5.5,y:0}),terminalTo=local(ids.drain,{x:6.1,y:0}),terminalActor={...water,position:terminalFrom},terminal=box.sweep({state:d.interactions,actor:terminalActor,from:terminalFrom,to:terminalTo});assert.equal(terminal.code,'BLOCKED');assert.equal(probe.stand(terminalActor).code,'NO_SUPPORT');contacts.push({kind:'closed-terminal-contact-only-no-dry-route',actor:terminalActor,to:terminalTo,raw:terminal,admitted:false});
    assert.equal(d.bundle.sourceAssociations.length,15);assert.ok(d.bundle.sourceAssociations.every(s=>s.permissionStatus==='not-evaluated'&&!s.sourceEntryBound&&!s.effectsExecuted));assert.ok(!d.ports.some(p=>/crawl|water|terminal|squeeze/i.test(p.sourcePortId)));
    for(const s of d.bundle.sourceAssociations.filter(s=>s.geometryStatus!=='proved'))negative.push({kind:'unbuilt-or-unsupported-original-source-association',sourceExitId:s.sourceExitId,geometryStatus:s.geometryStatus,diagnosticCodes:s.diagnosticCodes});
    negative.push({kind:'unknown-external-anchor',...refused(()=>at('unbuilt.external','standing.centre'),'ROOM_BUNDLE_NATIVE_ANCHOR')});
    const changed=compileL3RoomBundleNative({quarterTurn,translation:{x:48,y:48,h:6}});negative.push({kind:'other-transform-context',...refused(()=>decodeL3RoomBundleNativeDefinition(definitionText,changed.contextId),'ROOM_BUNDLE_NATIVE_CONTEXT')});refused(()=>createL3RoomBundleNativeProbe(changed).stand(lowStart),'ROOM_BUNDLE_NATIVE_BODY');
    const report={schemaVersion:1,profile:'l3-bundle-native-turn-matrix-v1',scope:'original-four-instance-three-mate-native-query-only',quarterTurn,translation:d.request.translation,contextId:d.contextId,bindingId:d.bindingId,definition:definitionRef,source:d.source,engineIdentity:d.engineIdentity,floorMapping:d.floorMapping,world:d.providerEvidence,seams,paths,lanes,contacts,boundaries,negative,traces,
      totals:{ordinarySeamDirections:seams.length,completeSeamCheckpoints:seamTexts.size,completeSeamRestores:seams.length,sourceAnchorPaths:paths.length,drivenFullLanes:lanes.length,bodyInputs,laneInputs,actualSolverSegments:traces.filter(t=>t.result.ok).reduce((n,t)=>n+t.result.motion.segments.length,0),bentSlides:contacts.filter(c=>c.kind.includes('bent-slide')).length,contactCases:contacts.length,unmatchedWholeStepRefusals:boundaries.filter(b=>b.kind==='whole-step-unmatched-port').length,finiteWaterRefusals:boundaries.filter(b=>b.kind==='exact-finite-dry-water-margin').length,sourceEvents:0},sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false};
    const reportRef=emit('turn-'+quarterTurn+'/report.json',report);turns.push({quarterTurn,contextId:d.contextId,bindingId:d.bindingId,definition:definitionRef,report:reportRef,totals:report.totals});
    if(quarterTurn===0){
      for(const [kind,edit]of [['source',x=>x.bundle.sourceAssociations[0].originalExit.conditions.push('invented')],['world',x=>x.world.surfaces.pop()],['encoded-world',x=>x.encodedWorld+=' '],['floor-map',x=>x.floorMapping[0].elevationM+=.01],['reverse-id',x=>x.reverseIds[0].bundleId='other'],['body',x=>x.body.radiusM=.2],['movement',x=>x.movement.support='centre-only'],['limits',x=>x.limits.bytes++],['authority',x=>x.guarantees.sourceEntryBound=true],['reservation',x=>x.reservedZones[0].contents.push('invented')]]){
        const x=structuredClone(d);edit(x);const{bindingId,...body}=x;x.bindingId='l3-bundle-native:'+digestRoomData(body);sharedNegative.push({kind:'resealed-'+kind,...refused(()=>validateL3RoomBundleNativeDefinition(x),'ROOM_BUNDLE_NATIVE_IDENTITY')});assert.equal(encodeL3RoomBundleNativeDefinition(d),definitionText);
      }
      for(const seconds of [0,.250000001,NaN])sharedNegative.push({kind:'input-seconds',...refused(()=>probe.walk(lowStart,{direction:{x:1,y:0},seconds}),Number.isFinite(seconds)?'ROOM_BUNDLE_NATIVE_STEP':'INVALID_NUMBER')});
      for(const patch of [{heightM:1.7},{radiusM:.2},{speedMps:4.8}])sharedNegative.push({kind:'changed-body',...refused(()=>probe.stand({...lowStart,...patch}),'ROOM_BUNDLE_NATIVE_BODY')});
      sharedNegative.push({kind:'wrong-actor-id',...refused(()=>probe.stand({...lowStart,id:'wrong'}),'ROOM_BUNDLE_NATIVE_BODY')},{kind:'unsupported-height-one-nanometre',...refused(()=>probe.stand({...lowStart,position:{...lowStart.position,h:lowStart.position.h+1e-9}}),'ROOM_BUNDLE_NATIVE_FLOOR')});
      const oversized=' '.repeat(8_000_001);for(const [kind,fn]of [['definition-decoder',()=>decodeL3RoomBundleNativeDefinition(oversized)],['probe-constructor',()=>createL3RoomBundleNativeProbe(oversized)],['checkpoint-decoder',()=>decodeL3RoomBundleNativeCheckpoint(oversized)]])sharedNegative.push({kind:'oversized-'+kind,...refused(fn,'DATA_BUDGET')});
      sharedNegative.push({kind:'actual-charged-bundle-path-budget',...refused(()=>compileL3RoomBundleNative({queryLimits:{pathChecks:1}}),'BUNDLE_PATH_BUDGET')});
      const text=serializeWorld(d.world),padded=text+' '.repeat(WORLD_CONTRACT.limits.bytes-Buffer.byteLength(text));assert.equal(Buffer.byteLength(padded),8_000_000);openWorld(padded);sharedNegative.push({kind:'actual-sdk-exact-byte-boundary',acceptedBytes:8_000_000,refusedBytes:8_000_001,...refused(()=>openWorld(padded+' '),'BYTE_LIMIT')});
      const huge={...structuredClone(d.world),floors:[{...d.world.floors[0],id:'f'}],surfaces:[]},surface={id:'s',floorId:'f',role:'solid',bounds:{min:{x:1,y:1,h:5},max:{x:2,y:2,h:6}},supports:false,supportFloorId:null};huge.surfaces=Array.from({length:WORLD_CONTRACT.limits.surfaces+1},(_,i)=>({...surface,id:'s'+i}));const hugeText=JSON.stringify(huge);assert.ok(Buffer.byteLength(hugeText)<8_000_000);sharedNegative.push({kind:'test-only-actual-sdk-surface-limit-world-not-an-adopted-bundle',surfaces:huge.surfaces.length,encodedBytes:Buffer.byteLength(hugeText),...refused(()=>openWorld(hugeText))});
      sharedNegative.push(...measureBundleSdkTolerances(d));
    }
  }
  const sum=key=>turns.reduce((n,t)=>n+t.totals[key],0),report={schemaVersion:1,profile:'l3-bundle-native-full-matrix-v1',scope:'fixed-v3-original-four-form-three-mate-native-query-only',historicalFirstScope:'first-installed-seam-example',historicalFirstArtifactsUnchanged:true,turns,sharedNegative,artifacts,
    totals:{properTurns:4,completeDefinitions:4,ordinarySeamDirections:sum('ordinarySeamDirections'),completeSeamCheckpoints:sum('completeSeamCheckpoints'),completeSeamRestores:sum('completeSeamRestores'),sourceAnchorPaths:sum('sourceAnchorPaths'),drivenFullLanes:sum('drivenFullLanes'),bodyInputs:sum('bodyInputs'),laneInputs:sum('laneInputs'),actualSolverSegments:sum('actualSolverSegments'),bentSlides:sum('bentSlides'),contactCases:sum('contactCases'),unmatchedWholeStepRefusals:sum('unmatchedWholeStepRefusals'),finiteWaterRefusals:sum('finiteWaterRefusals'),sharedNegativeCases:sharedNegative.length,sourceEvents:0},
    nativeMatrixComplete:true,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,campaignPlacementProved:false,renderedGeometryProved:false,
    limitations:['Four fixed empty forms and three original measured mates only; no newer art, campaign placement, source permission/effect/clock/item or rendering authority.','Full1x2.4m box lanes and unsupported-height/terminal contact-only measurements are separate from admitted1.75m/r.25 disc actors.','Low obstruction may accept a contact-stopped approach; the unsupported destination refuses. Closed terminal has no dry approach route.','Literal SDK contact/support tolerances are recorded separately from exact host support and whole-step unmatched-port refusals.','Complete independent artifacts each stay within8MB; no oversized aggregate runtime object or save is introduced.']};
  return{report};
}
