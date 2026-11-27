// Converts reviewed local A2 declarations to the public SDK's AABB vocabulary.
// Compilation is preparation, not acceptance of an artist artifact or a route.
import {copy,digest,freeze,requireThat} from '../campaign/data.mjs';
import {BODY_PROFILE,NATIVE_PROFILE,pointIn,pathLength} from './protocol.mjs';
export const ROOT_TRANSFORM=freeze({translation:{x:8,y:8,h:4},yawRadians:0,determinant:1});
export const toQueryPoint=point=>Object.fromEntries(['x','y','h'].map(axis=>[axis,point[axis]+ROOT_TRANSFORM.translation[axis]]));
export const toArtPoint=point=>Object.fromEntries(['x','y','h'].map(axis=>[axis,point[axis]-ROOT_TRANSFORM.translation[axis]]));
const transformedBox=bounds=>({min:toQueryPoint(bounds.min),max:toQueryPoint(bounds.max)});
const floorNames={'floor.hellmouth.flat':'Mouth floor','floor.hellmouth.stair-turn':'Stair turning landing','floor.hellmouth.stair-bottom':'Lower stair landing'};
function checkedPoint(value) {
  requireThat(value && Object.keys(value).sort().join('|')==='h|x|y' && Object.values(value).every(n=>Number.isFinite(n)&&Math.abs(n)<=1000),'SIDECAR_POINT');return value;
}
function checkedBounds(value) {
  requireThat(value && Object.keys(value).sort().join('|')==='max|min','SIDECAR_BOUNDS');checkedPoint(value.min);checkedPoint(value.max);
  requireThat(['x','y','h'].every(axis=>value.min[axis]<=value.max[axis]),'SIDECAR_BOUNDS');return value;
}
function records(array,max) {
  requireThat(Array.isArray(array)&&array.length<=max,'SIDECAR_BUDGET');const ids=new Set();
  for(const record of array) {
    requireThat(record&&typeof record.id==='string'&&/^[A-Za-z0-9_.:-]{1,192}$/.test(record.id)&&!ids.has(record.id),'SIDECAR_ID');ids.add(record.id);
    requireThat(Array.isArray(record.sourceMeshIds)&&record.sourceMeshIds.length>0&&record.sourceMeshIds.length<=512&&record.sourceMeshIds.every(id=>typeof id==='string'&&id.length>0&&id.length<=192),'SIDECAR_SOURCE_MESH');
  }
  return array;
}
export function compileSidecar(value,{sourceCommit,sidecarSHA256,enableStairs=false}={}) {
  const source=copy(value);
  requireThat(source.schemaVersion===1&&source.profileId===NATIVE_PROFILE&&source.layoutId==='artist-layout-a'&&source.units==='metres','SIDECAR_PROFILE');
  requireThat(typeof source.mapId==='string'&&/^[A-Za-z0-9_.:-]{1,192}$/.test(source.mapId),'SIDECAR_PROFILE');
  requireThat(/^[a-f0-9]{40}$/.test(sourceCommit||'')&&/^[a-f0-9]{64}$/.test(sidecarSHA256||''),'SIDECAR_SOURCE_IDENTITY');
  const body=source.bodyProfile;
  requireThat(body&&body.id===BODY_PROFILE.id&&body.heightM===BODY_PROFILE.heightM&&body.radiusM===BODY_PROFILE.radiusM&&body.walkSpeedMps===BODY_PROFILE.speedMps&&body.footprintSizeM?.x===.5&&body.footprintSizeM?.y===.5,'BODY_IDENTITY');
  requireThat(Array.isArray(source.sourceFiles)&&source.sourceFiles.length>=2&&source.sourceFiles.length<=32&&source.sourceFiles.every(file=>typeof file.path==='string'&&file.path.startsWith('assets/rooms/hellmouth/')&&!file.path.includes('..')&&/^[a-f0-9]{64}$/.test(file.sha256)),'SIDECAR_SOURCE_FILES');
  const supports=records(source.supports,128),blockers=records(source.blockers,4096),portals=records(source.passages,8),anchors=records(source.anchors,64),stairs=records(source.stairRoutes,8),boundaries=records(source.boundaries,32);
  requireThat(supports.length>0&&portals.length===2,'SIDECAR_TOPOLOGY');
  const elevations=new Map(),supportById=new Map();
  for(const support of supports) {
    checkedBounds(support.bounds);requireThat(Object.hasOwn(floorNames,support.floorId)&&support.bounds.min.h===support.surfaceH&&support.bounds.max.h===support.surfaceH&&support.bounds.min.x<support.bounds.max.x&&support.bounds.min.y<support.bounds.max.y,'SIDECAR_SUPPORT');
    requireThat(!elevations.has(support.floorId)||elevations.get(support.floorId)===support.surfaceH,'SIDECAR_FLOOR');elevations.set(support.floorId,support.surfaceH);supportById.set(support.id,support);
  }
  const floors=[...elevations].sort((a,b)=>a[1]-b[1]).map(([id,h],index)=>({id,index,label:floorNames[id],elevationM:h+ROOT_TRANSFORM.translation.h}));
  requireThat(floors.every((floor,index)=>floor.elevationM>=0&&(!index||floor.elevationM>floors[index-1].elevationM)),'SIDECAR_FLOOR');
  const mainFloor='floor.hellmouth.flat';requireThat(elevations.has(mainFloor),'SIDECAR_FLOOR');
  const surfaces=supports.map(support=>({id:support.id,floorId:support.floorId,role:'floor',bounds:transformedBox(support.bounds),supports:true,supportFloorId:support.floorId}));
  for(const blocker of blockers) {
    checkedBounds(blocker.bounds);
    requireThat(['solid','support-volume'].includes(blocker.kind)&&['x','y','h'].every(axis=>blocker.bounds.min[axis]<blocker.bounds.max[axis]),'SIDECAR_BLOCKER');
    requireThat(blocker.supportTopContactAllowed===(blocker.kind==='support-volume'),'SIDECAR_CONTACT_POLICY');
    // A top-contact allowance never grants support outside the explicitly
    // certified rectangles. Global 3-D queries see solids at every height;
    // floorId here is indexing ownership, not an obstacle height filter.
    surfaces.push({id:blocker.id,floorId:mainFloor,role:'solid',bounds:transformedBox(blocker.bounds),supports:false,supportFloorId:null});
  }
  requireThat(new Set(surfaces.map(s=>s.id)).size===surfaces.length,'SIDECAR_ID');
  const regions=boundaries.filter(b=>b.kind==='story-region').map(region=>{
    requireThat(['Hellmouth','TheArrivals','TheThroat'].includes(region.passageId)&&Array.isArray(region.bounds)&&region.bounds.length>0&&region.bounds.length<=8&&Array.isArray(region.floorIds)&&region.floorIds.every(id=>elevations.has(id)),'SIDECAR_REGION');
    region.bounds.forEach(checkedBounds);
    return {id:region.id,placeId:`place:${region.passageId}`,coLocatedPassageIds:region.coLocatedPassageIds||[],floorIds:region.floorIds,bounds:region.bounds.map(transformedBox)};
  });
  requireThat(regions.length===3&&new Set(regions.map(r=>r.placeId)).size===3,'SIDECAR_REGION');
  const regionById=new Map(regions.map(region=>[region.id,region]));
  const passages=portals.map(portal=>{
    checkedBounds(portal.bounds);const negative=regionById.get(portal.negativeRegionId),positive=regionById.get(portal.positiveRegionId);
    requireThat(['x','y'].includes(portal.axis)&&Number.isFinite(portal.coordinate)&&portal.bounds.min[portal.axis]===portal.coordinate&&portal.bounds.max[portal.axis]===portal.coordinate&&negative?.placeId==='place:Hellmouth'&&positive,'SIDECAR_PASSAGE');
    const expected=positive.placeId==='place:TheArrivals'?{forward:'Hellmouth:exit:2',back:['TheArrivals:exit:0','TheArrivals:exit:2'],axis:'x'}:{forward:'Hellmouth:exit:0',back:['TheThroat:exit:2'],axis:'y'};
    requireThat(portal.positiveSourceExitId===expected.forward&&digest(portal.negativeSourceExitIds)===digest(expected.back)&&portal.axis===expected.axis,'SIDECAR_SOURCE_EXIT');
    const point={x:portal.bounds.min.x,y:portal.bounds.min.y,h:elevations.get(mainFloor)};
    point[portal.axis]=portal.coordinate;
    return {id:portal.id,floorId:mainFloor,point:toQueryPoint(point),normal:{x:portal.axis==='x'?1:0,y:portal.axis==='y'?1:0},bounds:transformedBox(portal.bounds),negativePlaceId:negative.placeId,positivePlaceId:positive.placeId,forwardExitId:expected.forward,backExitIds:expected.back};
  });
  requireThat(new Set(passages.map(p=>p.positivePlaceId)).size===2,'SIDECAR_PASSAGE');
  const standingById=new Map();
  for(const anchor of anchors.filter(a=>a.kind==='standing')) {
    checkedPoint(anchor.position);const support=supportById.get(anchor.supportId);
    requireThat(support&&pointIn(anchor.position,support.bounds)&&anchor.position.h===support.surfaceH,'SIDECAR_ANCHOR_SUPPORT');
    standingById.set(anchor.id,{id:anchor.id,floorId:support.floorId,surfaceId:support.id,position:toQueryPoint(anchor.position),passageId:anchor.passageId});
  }
  const primer=anchors.find(a=>a.id==='interaction.primer'),spawn=standingById.get('standing.hub');
  requireThat(primer?.kind==='interaction-target'&&primer.passageId==='Hellmouth'&&spawn?.passageId==='Hellmouth'&&standingById.has(primer.standingAnchorId),'SIDECAR_PRIMER');
  checkedPoint(primer.position);checkedBounds(primer.approachVolume);
  requireThat(primer.interactionOriginOffsetH>0&&primer.interactionOriginOffsetH<=BODY_PROFILE.heightM&&primer.maxReachM>0&&primer.maxReachM<=1.5&&primer.inwardNormal.x===0&&primer.inwardNormal.y===1&&primer.inwardNormal.h===0&&primer.approachVolume.min.y>primer.position.y&&primer.requiresSourceEligibilityAtCommit===true,'SIDECAR_PRIMER');
  const interactionAnchors=[{id:primer.id,actionId:'Hellmouth:learn-inscription',floorId:standingById.get(primer.standingAnchorId).floorId,position:toQueryPoint(primer.position),approachBounds:transformedBox(primer.approachVolume),originHeightM:primer.interactionOriginOffsetH,reachM:primer.maxReachM}];
  const stairRoutes=[],unavailableStairs=[],pathNormalization=[];
  for(const stair of stairs) {
    const from=standingById.get(stair.fromAnchorId),to=standingById.get(stair.toAnchorId);
    requireThat(from?.surfaceId===stair.fromSupportId&&to?.surfaceId===stair.toSupportId&&stair.proposedClearWidthM>=.5&&stair.proposedClearWidthM<=stair.sourceStairWidthM&&stair.endpointSupportQueryRadiusM===stair.proposedClearWidthM/2,'SIDECAR_STAIR');
    const label=stair.id==='stair.first'?'First stair flight':'Second stair flight';
    if(!enableStairs) {unavailableStairs.push({id:stair.id,label,floorIds:[from.floorId,to.floorId],reason:'These stairs are not available.'});continue;}
    requireThat(Array.isArray(stair.points)&&stair.points.length>=2&&stair.points.length<=128&&Number.isFinite(stair.headroomM)&&stair.headroomM>=BODY_PROFILE.heightM,'STAIRS_UNAVAILABLE');
    stair.points.forEach(checkedPoint);
    const landing=record=>({floorId:record.floorId,surfaceId:record.surfaceId,position:record.position});
    const path=stair.points.map((point,index)=>{
      // Float32 tread tops can be a few nanometres below the authored decimal
      // floor. Preserve the original point, and explicitly align only a near-
      // floor height before the SDK's strict monotonic-route validation.
      const floor=[...elevations].find(([,h])=>Math.abs(point.h-h)<=1e-7);
      const h=floor?floor[1]:point.h;
      if(h!==point.h)pathNormalization.push({routeId:stair.id,pointIndex:index,floorId:floor[0],originalHeightM:point.h,queryArtHeightM:h,deltaM:h-point.h,toleranceM:1e-7});
      return toQueryPoint({...point,h});
    });
    requireThat(Math.abs(pathLength(path)-stair.lengthM)<=1e-6,'SIDECAR_ROUTE_LENGTH');
    stairRoutes.push({id:stair.id,label,from:landing(from),to:landing(to),path,widthM:stair.proposedClearWidthM,clearanceM:stair.headroomM,bidirectional:true,reachM:.35});
  }
  const unsupported=boundaries.filter(b=>b.kind==='unsupported-destination').map(boundary=>{
    checkedPoint(boundary.position);checkedPoint(boundary.outwardNormal);
    requireThat(boundary.sourceExitId==='TheThroat:exit:0'&&boundary.outwardNormal.x===0&&boundary.outwardNormal.y===-1&&boundary.outwardNormal.h===0,'SIDECAR_DESTINATION');
    const bottom=standingById.get('standing.stairs.bottom');requireThat(bottom,'SIDECAR_DESTINATION');
    const support=supportById.get(bottom.surfaceId),stop=boundary.safeCenterStop;
    if(enableStairs) requireThat(stop&&stop.axis==='y'&&stop.outwardDirection===-1&&stop.bodyProfileId===BODY_PROFILE.id&&stop.sourceSupportId===support.id&&stop.marginM>=.03&&stop.coordinate<bottom.position.y-ROOT_TRANSFORM.translation.y&&Math.abs(stop.coordinate-(support.bounds.min.y+BODY_PROFILE.radiusM+stop.marginM))<1e-7,'SIDECAR_CAPABILITY_STOP');
    const y=stop?stop.coordinate:boundary.position.y,point=toQueryPoint({...boundary.position,y});
    return {id:boundary.id,floorId:bottom.floorId,point,sourcePoint:toQueryPoint(boundary.position),sourceSafeCenterStop:stop||null,normal:{x:0,y:-1},bounds:transformedBox({min:{...support.bounds.min,y},max:{...support.bounds.max,y}}),unsupported:true,outwardDirection:1,actionId:boundary.sourceExitId};
  });
  requireThat(boundaries.every(b=>['story-region','closed-world-support','unsupported-destination'].includes(b.kind)),'UNSUPPORTED_SIDECAR_BOUNDARY');
  const composition=source.sceneComposition;
  if(enableStairs) {
    requireThat(source.authoringRevision==='a2-complete-v1'&&composition&&source.sourceFiles.some(file=>file.path===composition.path&&file.role==='active-composition')&&digest(composition.omittedAcceptedMeshIds)===digest(['gullet-shadow-shell'])&&digest(composition.replacementMeshIds)===digest(['a2-gullet-clearance-shell']),'SIDECAR_COMPOSITION');
    requireThat(!blockers.some(blocker=>blocker.sourceMeshIds.some(id=>composition.omittedAcceptedMeshIds.includes(id)))&&composition.replacementMeshIds.every(id=>blockers.some(blocker=>blocker.sourceMeshIds.includes(id))),'SIDECAR_REPLACEMENT');
  }
  const maximum=axis=>Math.max(...surfaces.map(surface=>surface.bounds.max[axis]),...anchors.map(a=>toQueryPoint(a.position)[axis]));
  const world={kind:'nautilus-extended-world',version:1,id:source.mapId,name:'Hellmouth · accepted local-right layout A',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(maximum('x')+1),depthM:Math.ceil(maximum('y')+1),minHeightM:0,heightM:Math.ceil(maximum('h')+1)},floors,surfaces,entities:[],links:[]};
  return freeze({schemaVersion:1,profile:NATIVE_PROFILE,mapId:source.mapId,layoutId:source.layoutId,scope:enableStairs?'flat-and-authored-stairs':'flat-stairs-unavailable',bodyProfile:BODY_PROFILE,rootTransform:ROOT_TRANSFORM,
    source:{commit:sourceCommit,sidecarSHA256,recordDigest:digest(source),files:source.sourceFiles,sceneComposition:composition||null,pathNormalization},
    sourceMeshRefs:[...supports,...blockers,...portals,...anchors,...stairs,...boundaries].map(record=>({id:record.id,sourceMeshIds:record.sourceMeshIds})),
    coverageLimits:source.coverageLimits,world,spawn:{floorId:spawn.floorId,surfaceId:spawn.surfaceId,position:spawn.position},standingAnchors:[...standingById.values()],anchors:interactionAnchors,passages,regions,stairRoutes,unavailableStairs,boundaries:unsupported});
}
