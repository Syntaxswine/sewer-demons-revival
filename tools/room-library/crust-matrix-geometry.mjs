// SDK-free independent affine/cell-union/disc measurements. Never a runtime mover.
import assert from 'node:assert/strict';
import {createRoomBindingSourceView,createRoomBindingTemplateEvidence} from 'sewer-demons-revival/room-library/bindings/catalogue';
import {getRoomBindingNativeSet} from 'sewer-demons-revival/room-library/bindings/set';
import {auditBindingMatrixTransform} from './bindings-matrix-geometry.mjs';
import {formPoint} from './catalogue-form-native-audit.mjs';
import {auditGallerySegment} from './gallery-matrix-geometry.mjs';
export function auditCrustPureFrame(d){
  const source=createRoomBindingSourceView('TheCrust'),template=createRoomBindingTemplateEvidence('mineral.cold-hard-shelf');
  assert.equal(d.source.contentId,'TheCrust');assert.deepEqual(d.sourceView,source);assert.deepEqual(d.templateEvidence,template);
  const affine=auditBindingMatrixTransform(d),g=d.queryGeometry,local=d.queryFile.geometry;
  assert.equal(local.supports.length,3);assert.equal(local.blockers.length,192);assert.equal(d.world.surfaces.length,195);
  assert.equal(local.bounds.max.h,3);assert.equal(Math.max(...local.blockers.map(b=>b.bounds.max.h)),.65);
  assert.equal(d.queryEnvelope.inferredSurfaces,0);assert.deepEqual(d.world.entities,[]);assert.deepEqual(d.world.links,[]);
  assert.deepEqual(d.sourceEvents,[]);assert.equal(d.geometryPolicy.liquidBehavior,false);
  const floor=id=>{const f=d.floorMapping.find(f=>f.localFloorId===id);assert.ok(f);return f.nativeFloorId;};
  const point=p=>formPoint(p,d.request),segment=(a,b,id,r=.25,h=1.75)=>auditGallerySegment(g,a,b,id,r,h);
  const ordinary=template.publicReport.paths.map(original=>{
    assert.equal(original.status,'checked');const points=original.points.map(point),nativeFloorId=floor(original.localFloorId);
    const segments=points.slice(1).map((p,i)=>segment(points[i],p,nativeFloorId));
    return {original,nativePoints:points,nativeFloorId,segments,clear:segments.every(s=>s.roundClear),walked:false};
  });
  assert.equal(ordinary.length,20);assert.ok(ordinary.every(p=>p.clear));
  const stationary=d.anchors.filter(a=>['story','standing'].includes(a.role)).map(a=>{
    const measurement=segment(a.position,a.position,a.nativeFloorId);assert.equal(measurement.roundClear,true);
    return{anchorId:a.anchorId,position:a.position,nativeFloorId:a.nativeFloorId,measurement,stationary:true,walked:false};
  });
  assert.equal(stationary.length,5);
  const landmarks=d.anchors.filter(a=>a.role==='landmark').map(a=>({anchorId:a.anchorId,position:a.position,
    bodyReady:false,hostStandingAnchor:false,query:segment(a.position,a.position,d.floorMapping[0].nativeFloorId)}));
  assert.equal(landmarks.length,2);assert.ok(landmarks.every(a=>!a.query.roundClear));
  const lanes=[],boundaries=[];
  for(const p of d.ports){
    const approach=d.anchors.find(a=>a.anchorId===p.approachAnchorId),to={x:p.position.x-p.normal.x*.5,y:p.position.y-p.normal.y*.5,h:p.position.h};
    assert.deepEqual([p.clearWidthM,p.clearHeightM],[1,2.4]);assert.equal(p.matched,false);
    const forward=segment(approach.position,to,p.nativeFloorId,.5,2.4),reverse=segment(to,approach.position,p.nativeFloorId,.5,2.4);
    assert.ok(forward.clear&&reverse.clear);
    lanes.push({portId:p.portId,sourceExitIds:p.sourceExitIds,from:approach.position,to,nativeFloorId:p.nativeFloorId,widthM:1,heightM:2.4,
      directions:[forward,reverse],scope:'full-own-side-box-query-only',walked:false});
    const safe={x:p.position.x-p.normal.x*.25,y:p.position.y-p.normal.y*.25,h:p.position.h};
    const atSafe=segment(safe,safe,p.nativeFloorId),plane=segment(p.position,p.position,p.nativeFloorId);
    assert.equal(atSafe.roundClear,true);assert.equal(plane.covered,false);
    const outside=[1e-7,.6].map(distanceM=>{const target={x:safe.x+p.normal.x*distanceM,y:safe.y+p.normal.y*distanceM,h:safe.h};
      const result=segment(safe,target,p.nativeFloorId);assert.equal(result.covered,false);return{distanceM,target,result};});
    boundaries.push({portId:p.portId,normal:p.normal,sourceExitIds:p.sourceExitIds,matched:false,safeCentre:safe,atSafe,isolatedPlane:plane,
      outside,hostWalkAttempted:false,sourcePermissionEvaluated:false});
  }
  assert.deepEqual(d.ports.map(p=>p.sourceExitIds),[['TheCrust:exit:0'],['TheCrust:exit:1']]);
  assert.deepEqual(source.scopedPortAssociations.map(p=>p.sourceRow.toContentId),['TheGypsumWalk','TheVentField']);
  assert.deepEqual(source.sourceContext.ownedEffects.map(e=>[e.effectId,e.source,e.conditions,e.trigger]),[
    ['TheCrust:effect:0','setup.passTime(setup.REST_TIME)',['$hp lt $maxhp'],'entry'],['TheCrust:effect:1','$hp to $maxhp',[],'entry'],
  ]);
  const origins=d.reverseIds.map(r=>({nativeId:r.nativeId,kind:r.kind,localId:r.localId,sourceIds:r.sourceIds,contentId:r.contentId,
    physicalLocationId:r.physicalLocationId,geometryRef:r.geometryRef}));
  const boxes=['supports','blockers'].flatMap(kind=>local[kind].map(b=>{
    const origin=d.reverseIds.find(r=>r.kind===(kind==='supports'?'support':'blocker')&&r.localId===b.id);
    const transformed=g[kind].find(n=>n.id===origin.nativeId),surface=d.world.surfaces.find(s=>s.id===origin.nativeId);
    assert.deepEqual(surface.bounds,transformed.bounds);assert.equal(surface.supports,kind==='supports');
    return{kind,localId:b.id,nativeId:origin.nativeId,localBounds:b.bounds,nativeBounds:transformed.bounds,sourceIds:origin.sourceIds};
  }));
  const metadata=getRoomBindingNativeSet();assert.deepEqual(metadata.availability.filter(r=>r.enabled).map(r=>r.contentId),['TheCrust']);
  return{schemaVersion:1,profile:'crust-sdk-free-frame-audit-v1',contextId:d.contextId,worldId:d.world.id,actorId:d.actorId,frame:d.request,
    source:d.source,sourceMechanics:{ownedEffects:source.sourceContext.ownedEffects,scopedPortAssociations:source.scopedPortAssociations,executed:false},
    affine,boxes,origins,floorMapping:d.floorMapping,anchors:d.anchors,ports:d.ports,ordinary,stationary,landmarks,lanes,boundaries,
    construction:{localSupportCount:3,localBlockerCount:192,localBlockerMaxH:.65,localQueryMaxH:3,nativeSolidMaxH:.65+d.request.translation.h,
      nativeQueryMaxH:3+d.request.translation.h,nativeSurfaces:195,inferredSurfaces:0,queryBoundsAreCeiling:false,liquidBehavior:false},
    totals:{ordinaryDirectedWitnesses:20,stationaryViews:5,fullOwnSideLanes:2,laneDirections:4,unbuiltPorts:2},
    body:d.body,movement:d.movement,limits:d.limits,availability:metadata.availability,firstStage:metadata.stage,
    sdkMovementExecuted:false,selectedForInstalledEvidence:true,fullWidthInternalPathsProved:false,sourcePermissionEvaluated:false,sourceEntryBound:false,sourceEvents:[]};
}
