// Independent mathematical affine/rectangle-cell audit. No game-private geometry helper.
import assert from 'node:assert/strict';
export const PLACEMENT_AUDIT_LIMITS=Object.freeze({coordinateComparisonM:1e-12,segmentChecks:4096,partitionCells:2_000_000});
const rotate=(p,q)=>{const v=[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];return{x:v.x||0,y:v.y||0};};
const moved=(p,q,t)=>{const xy=rotate(p,q);return{x:xy.x+t.x,y:xy.y+t.y,h:p.h+t.h};};
function movedBox(b,q,t){const points=[];for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const h of[b.min.h,b.max.h])points.push(moved({x,y,h},q,t));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...points.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...points.map(p=>p[k]))]))};}
const positiveOverlap=(a,b)=>['x','y','h'].every(k=>a.min[k]<b.max[k]&&a.max[k]>b.min[k]);

/** Test/proof tool only: exact 2D closed-panel union and strict AABB clearance. */
export function exactPlacementBoxQuery(g,from,to,floorId,radiusM,heightM,work={segmentChecks:0,partitionCells:0}){
  assert.ok(g.supports.length<=2048&&g.blockers.length<=4096);assert.ok(++work.segmentChecks<=PLACEMENT_AUDIT_LIMITS.segmentChecks);
  const envelope={min:{x:Math.min(from.x,to.x)-radiusM,y:Math.min(from.y,to.y)-radiusM,h:from.h},max:{x:Math.max(from.x,to.x)+radiusM,y:Math.max(from.y,to.y)+radiusM,h:from.h+heightM}},panels=g.supports.filter(s=>s.floorId===floorId&&s.surfaceH===from.h&&s.bounds.min.x<envelope.max.x&&s.bounds.max.x>envelope.min.x&&s.bounds.min.y<envelope.max.y&&s.bounds.max.y>envelope.min.y);
  const cuts=k=>[...new Set([envelope.min[k],envelope.max[k],...panels.flatMap(s=>[Math.max(s.bounds.min[k],envelope.min[k]),Math.min(s.bounds.max[k],envelope.max[k])])])].sort((a,b)=>a-b),xs=cuts('x'),ys=cuts('y');let covered=true,cells=0;
  for(let x=1;x<xs.length;x++)for(let y=1;y<ys.length;y++)if(xs[x]>xs[x-1]&&ys[y]>ys[y-1]){assert.ok(++work.partitionCells<=PLACEMENT_AUDIT_LIMITS.partitionCells);cells++;if(!panels.some(s=>s.bounds.min.x<=xs[x-1]&&s.bounds.max.x>=xs[x]&&s.bounds.min.y<=ys[y-1]&&s.bounds.max.y>=ys[y]))covered=false;}
  const floorMatches=from.h===to.h&&g.floors.some(f=>f.floorId===floorId&&f.surfaceH===from.h),obstructionIds=g.blockers.filter(b=>positiveOverlap(envelope,b.bounds)).map(b=>b.id);
  return{from,to,floorId,radiusM,heightM,envelope,cells,covered,floorMatches,obstructionIds,clear:covered&&floorMatches&&obstructionIds.length===0};
}

export function auditPlacementGeometry(reference,placement){
  const bundle=placement.bundle,g=bundle.candidate.geometry,base=reference.candidate.geometry,{quarterTurn:q,translation:t}=placement.frame.bundleToPlacement;
  const work={coordinateComparisons:0,metadataComparisons:0,segmentChecks:0,partitionCells:0},queries=[];let maxCoordinateDifferenceM=0;
  const equal=(a,b)=>{assert.deepEqual(a,b);work.metadataComparisons++;};
  function near(a,b,path){const d=Math.abs(a-b);maxCoordinateDifferenceM=Math.max(maxCoordinateDifferenceM,d);work.coordinateComparisons++;assert.ok(Number.isFinite(d)&&d<=PLACEMENT_AUDIT_LIMITS.coordinateComparisonM,JSON.stringify({path,a,b,d}));}
  const point=(a,b,path)=>{for(const k of['x','y','h'])near(a[k],b[k],path+'/'+k);};
  const bounds=(a,b,path)=>{point(a.min,b.min,path+'/min');point(a.max,b.max,path+'/max');};
  equal(g.sourceElements,base.sourceElements);equal(bundle.candidate.reverseIds,reference.candidate.reverseIds);bounds(g.bounds,movedBox(base.bounds,q,t),'/bounds');
  equal(g.floors.length,base.floors.length);for(const f of base.floors){const actual=g.floors.find(a=>a.floorId===f.floorId);assert.ok(actual);near(actual.surfaceH,f.surfaceH+t.h,'/floors/'+f.floorId);}
  for(const kind of['supports','blockers']){
    equal(g[kind].length,base[kind].length);
    for(const original of base[kind]){const actual=g[kind].find(a=>a.id===original.id);assert.ok(actual);equal(actual.sourceIds,original.sourceIds);bounds(actual.bounds,movedBox(original.bounds,q,t),'/'+kind+'/'+original.id);
      if(kind==='supports'){equal(actual.floorId,original.floorId);near(actual.surfaceH,original.surfaceH+t.h,'/supports/'+original.id+'/h');}
    }
  }
  equal(bundle.candidate.instances.length,4);
  for(const original of reference.candidate.instances){
    const actual=bundle.candidate.instances.find(i=>i.instanceId===original.instanceId);assert.ok(actual);equal(actual.contentId,original.contentId);equal(actual.archetypeId,original.archetypeId);equal(actual.geometryRef,original.geometryRef);equal(actual.quarterTurn,(original.quarterTurn+q)%4);point(actual.translation,moved(original.translation,q,t),'/instances/'+original.instanceId);
    equal(actual.anchors.length,original.anchors.length);for(const a of original.anchors){const b=actual.anchors.find(b=>b.anchorId===a.anchorId);assert.ok(b);equal([b.sourceAnchorId,b.role,b.supportId],[a.sourceAnchorId,a.role,a.supportId]);point(b.position,moved(a.position,q,t),'/anchors/'+a.anchorId);}
    equal(actual.ports.length,original.ports.length);for(const a of original.ports){const b=actual.ports.find(b=>b.portId===a.portId);assert.ok(b);equal([b.sourcePortId,b.kind,b.clearWidthM,b.clearHeightM,b.supportId,b.approachAnchorId],[a.sourcePortId,a.kind,a.clearWidthM,a.clearHeightM,a.supportId,a.approachAnchorId]);equal(b.normal,rotate(a.normal,q));point(b.position,moved(a.position,q,t),'/ports/'+a.portId);}
    equal(actual.reservedZones.length,original.reservedZones.length);for(const a of original.reservedZones){const b=actual.reservedZones.find(b=>b.zoneId===a.zoneId);assert.ok(b);equal([b.sourceZoneId,b.role,b.contents],[a.sourceZoneId,a.role,[]]);bounds(b.bounds,movedBox(a.bounds,q,t),'/reservations/'+a.zoneId);}
    const map=placement.floorMappings.find(m=>m.bundleInstanceId===original.instanceId);assert.ok(map);equal(map.localFloorId,original.floorMap[0].localFloorId);equal(map.localSurfaceH,original.floorMap[0].localSurfaceH);equal(map.bundleReferenceSurfaceH,original.floorMap[0].bundleSurfaceH);equal(map.bundleFloorId,original.floorMap[0].bundleFloorId);equal(map.queryFloorId,map.bundleFloorId);equal(map.placementSurfaceH,t.h);equal(map.querySurfaceH,t.h);equal(actual.floorMap[0].bundleSurfaceH,t.h);
    const placed=placement.instances.find(i=>i.bundleInstanceId===original.instanceId);assert.ok(placed);equal(placed.instanceId,map.instanceId);equal(placed.placementFloorId,map.placementFloorId);equal(placed.worldPlaceId,'place:'+original.contentId);equal(placed.storyAnchorId,original.storyAnchorId);
  }
  equal(new Set(placement.floorMappings.map(m=>m.placementFloorId)).size,1);equal(new Set(placement.instances.map(i=>i.instanceId)).size,4);

  // No midpoint or epsilon can cover a gap in these acceptance measurements.
  const query=(from,to,floorId,radiusM,heightM)=>exactPlacementBoxQuery(g,from,to,floorId,radiusM,heightM,work);
  const allAnchors=new Map(bundle.candidate.instances.flatMap(i=>i.anchors.map(a=>[a.anchorId,{anchor:a,floorId:i.floorMap[0].bundleFloorId}]))),allPorts=new Map(bundle.candidate.instances.flatMap(i=>i.ports.map(p=>[p.portId,p])));
  for(const pad of bundle.evidence.pads){const a=allAnchors.get(pad.anchorId);assert.ok(a);const checked=query(a.anchor.position,a.anchor.position,a.floorId,.25,1.75);assert.equal(checked.clear,true,pad.anchorId);queries.push({kind:'ordinary-standing-pad',anchorId:pad.anchorId,...checked});}
  equal(bundle.candidate.mates,reference.candidate.mates);
  for(const mate of bundle.candidate.mates){const a=allPorts.get(mate.a.portId),b=allPorts.get(mate.b.portId);equal(a.position,b.position);equal(a.normal,{x:-b.normal.x||0,y:-b.normal.y||0});equal([a.clearWidthM,b.clearWidthM,a.clearHeightM,b.clearHeightM],[1,1,2.4,2.4]);const instance=bundle.candidate.instances.find(i=>i.instanceId===mate.a.instanceId),floorId=instance.floorMap[0].bundleFloorId;
    for(const [radiusM,heightM,profileId]of[[.25,1.75,'ordinary-standing-square-v1'],[.5,2.4,'declared-lane-square-100-240-v1']]){const checked=query(a.position,a.position,floorId,radiusM,heightM);assert.equal(checked.clear,true,mate.mateId);queries.push({kind:'full-seam-pad',mateId:mate.mateId,profileId,...checked});}
  }
  const polylineComparisons=[];
  for(const kind of['paths','seams']){
    equal(bundle.evidence[kind].length,reference.evidence[kind].length);
    for(const path of bundle.evidence[kind]){const old=reference.evidence[kind].find(p=>p.mateId===path.mateId&&p.fromInstanceId===path.fromInstanceId&&p.toInstanceId===path.toInstanceId&&p.profileId===path.profileId);assert.ok(old);const profile=path.profileId==='ordinary-standing-square-v1'?{radiusM:.25,heightM:1.75}:{radiusM:.5,heightM:2.4};
      let samePolyline=path.points.length===old.points.length,maximumDeltaM=0;if(samePolyline)for(let i=0;i<path.points.length;i++){const expected=moved(old.points[i],q,t);for(const k of['x','y','h'])maximumDeltaM=Math.max(maximumDeltaM,Math.abs(path.points[i][k]-expected[k]));}samePolyline&&=maximumDeltaM<=PLACEMENT_AUDIT_LIMITS.coordinateComparisonM;
      point(path.points[0],moved(old.points[0],q,t),'/'+kind+'/start');point(path.points.at(-1),moved(old.points.at(-1),q,t),'/'+kind+'/end');polylineComparisons.push({kind,mateId:path.mateId,profileId:path.profileId,fromInstanceId:path.fromInstanceId,points:path.points.length,sameTransformedReferencePolyline:samePolyline,maxReferencePointDifferenceM:maximumDeltaM});
      for(let i=1;i<path.points.length;i++){const checked=query(path.points[i-1],path.points[i],path.bundleFloorId,profile.radiusM,profile.heightM);assert.equal(checked.clear,true,JSON.stringify({kind,mateId:path.mateId,from:path.fromInstanceId,i,checked}));queries.push({kind,profileId:path.profileId,mateId:path.mateId,fromInstanceId:path.fromInstanceId,segment:i-1,...checked});}
    }
  }
  for(const u of bundle.evidence.unmatchedPorts){const checked=query(u.query.from,u.query.to,u.query.bundleFloorId,.25,1.75);assert.equal(checked.covered,false);queries.push({kind:'unmatched-port-remains-unbuilt',portId:u.portId,...checked});}
  for(const c of bundle.unavailableCapabilities){const old=reference.unavailableCapabilities.find(x=>x.capabilityId===c.capabilityId);equal([c.status,c.sourceExitIds,c.sourceEntryBound,c.effectsExecuted],[old.status,old.sourceExitIds,false,false]);if(c.query){point(c.query.from,moved(old.query.from,q,t),'/unavailable/'+c.capabilityId+'/from');point(c.query.to,moved(old.query.to,q,t),'/unavailable/'+c.capabilityId+'/to');const checked=query(c.query.from,c.query.to,c.query.bundleFloorId,.25,1.75);assert.equal(checked.clear,false);if(c.capabilityId==='low-choke-standing'||c.capabilityId==='drain-terminal')assert.ok(checked.obstructionIds.length>0);if(c.capabilityId==='drain-water'||c.capabilityId==='drain-terminal')assert.equal(checked.covered,false);queries.push({kind:'unavailable-capability',capabilityId:c.capabilityId,...checked});}}
  assert.ok(polylineComparisons.filter(p=>p.kind==='paths'&&p.profileId==='declared-lane-square-100-240-v1'&&p.mateId==='lime-far-drain').every(p=>p.points>=6));
  return{profile:'placement-independent-affine-cell-audit-v1',referenceBundleId:reference.bundleId,limits:PLACEMENT_AUDIT_LIMITS,work,maxCoordinateDifferenceM,polylineComparisons,queries,
    scope:'Affine comparison tolerance records arithmetic only; all support and obstruction acceptance checks are exact.',sourcePermissionEvaluated:false,sourceEntryBound:false,nativeProviderProved:false};
}
