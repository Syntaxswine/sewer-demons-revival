// Pure conservative query evidence. This module has no engine or source executor.
import {data,fields,array,unique,need,freeze,point,box,inside,overlap,hashData,ROOM_BODY_PROFILE} from './data.mjs';
import {validateRoomGeometry,transformPoint,transformBox,rotatePoint} from './geometry.mjs';
import {ROOM_BUNDLE_LIMITS} from './bundle-recipe.mjs';

const key=(instanceId,localId)=>instanceId+'.'+localId;
const samePoint=(a,b)=>['x','y','h'].every(k=>a[k]===b[k]);
const dimensions=Object.freeze([
  Object.freeze({profileId:'ordinary-standing-square-v1',radiusM:ROOM_BODY_PROFILE.radiusM,heightM:ROOM_BODY_PROFILE.heightM}),
  Object.freeze({profileId:'declared-lane-square-100-240-v1',radiusM:.5,heightM:2.4})
]);
export const ROOM_BUNDLE_QUERY_PROFILES=dimensions;

/** Only called with a reconstructed fixed recipe and its verified fixed-v3 input. */
export function compileL3BundleGeometry(recipe,input){
  const sourceElements=[],supports=[],blockers=[],reverseIds=[],bounds=[];
  const instances=recipe.instances.map(i=>{
    const source=input.library.geometryFiles.find(f=>f.path===i.geometryRef.path).geometry;
    const move=p=>transformPoint(p,i.translation,i.quarterTurn),moveBox=b=>transformBox(b,i.translation,i.quarterTurn);
    bounds.push(moveBox(source.bounds));
    const identify=(kind,localId)=>{const bundleId=key(i.instanceId,localId);reverseIds.push({bundleId,kind,instanceId:i.instanceId,archetypeId:i.archetypeId,localId,geometryRef:i.geometryRef});return bundleId;};
    const floor=localId=>{const mapped=i.floorMap.find(m=>m.localFloorId===localId);need(mapped,'BUNDLE_FLOOR_MAP','/compile');return mapped.bundleFloorId;};
    for(const s of source.sourceElements)sourceElements.push({...s,sourceId:identify('source-element',s.sourceId)});
    for(const s of source.supports)supports.push({...s,id:identify('support',s.id),floorId:floor(s.floorId),surfaceH:s.surfaceH+i.translation.h,bounds:moveBox(s.bounds),sourceIds:s.sourceIds.map(id=>key(i.instanceId,id))});
    for(const b of source.blockers)blockers.push({...b,id:identify('blocker',b.id),bounds:moveBox(b.bounds),sourceIds:b.sourceIds.map(id=>key(i.instanceId,id))});
    const anchors=i.sourceForm.anchors.map(a=>({...a,anchorId:identify('anchor',a.anchorId),sourceAnchorId:a.anchorId,position:move(a.position),supportId:a.supportId===null?null:key(i.instanceId,a.supportId)}));
    const ports=i.sourceForm.ports.map(p=>{const normal=rotatePoint({...p.normal,h:0},i.quarterTurn);return{...p,portId:identify('port',p.portId),sourcePortId:p.portId,position:move(p.position),normal:{x:normal.x,y:normal.y},supportId:p.supportId===null?null:key(i.instanceId,p.supportId),approachAnchorId:p.approachAnchorId===null?null:key(i.instanceId,p.approachAnchorId)};});
    const reservedZones=i.sourceForm.reservedZones.map(z=>({...z,zoneId:identify('reservation',z.zoneId),sourceZoneId:z.zoneId,bounds:moveBox(z.bounds)}));
    return{instanceId:i.instanceId,contentId:i.contentId,archetypeId:i.archetypeId,geometryRef:i.geometryRef,quarterTurn:i.quarterTurn,translation:i.translation,floorMap:i.floorMap,storyAnchorId:key(i.instanceId,i.storyAnchorId),anchors,ports,reservedZones};
  });
  const geometry={schemaVersion:1,profile:'room-aabb-flat-v1',units:'metres',frame:'x-y-horizontal-h-up',
    bounds:{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...bounds.map(b=>b.min[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...bounds.map(b=>b.max[k]))]))},
    floors:recipe.floors.map(f=>({floorId:f.bundleFloorId,surfaceH:f.surfaceH})),sourceElements,supports,blockers};
  const mates=recipe.mates.map(m=>({mateId:m.mateId,a:{instanceId:m.a.instanceId,portId:key(m.a.instanceId,m.a.portId)},b:{instanceId:m.b.instanceId,portId:key(m.b.instanceId,m.b.portId)}}));
  return freeze({schemaVersion:1,profile:'l3-bundle-geometry-candidate-v1',recipeId:recipe.recipeId,geometry,instances,mates,reverseIds});
}

export function bundleWorkLimits(input={}){
  const o=data(input);fields(o,[],'/queryLimits',['pathChecks','pathSegments','coverageWork']);
  const limits={pathChecks:o.pathChecks??ROOM_BUNDLE_LIMITS.pathChecks,pathSegments:o.pathSegments??ROOM_BUNDLE_LIMITS.pathSegments,coverageWork:o.coverageWork??ROOM_BUNDLE_LIMITS.coverageWork};
  for(const k of Object.keys(limits))need(Number.isSafeInteger(limits[k])&&limits[k]>0&&limits[k]<=ROOM_BUNDLE_LIMITS[k],'BUNDLE_WORK_LIMIT','/queryLimits/'+k);
  return limits;
}

function checkedCandidate(input){
  const c=data(input);fields(c,['schemaVersion','profile','recipeId','geometry','instances','mates','reverseIds'],'/candidate');
  need(c.schemaVersion===1&&c.profile==='l3-bundle-geometry-candidate-v1','BUNDLE_GEOMETRY_PROFILE','/candidate');
  const g=validateRoomGeometry(c.geometry);
  need(['x','y','h'].every(k=>Math.abs(g.bounds.min[k])<=ROOM_BUNDLE_LIMITS.extentM&&Math.abs(g.bounds.max[k])<=ROOM_BUNDLE_LIMITS.extentM&&g.bounds.max[k]-g.bounds.min[k]<=ROOM_BUNDLE_LIMITS.extentM),'BUNDLE_EXTENT','/geometry/bounds');
  array(c.instances,ROOM_BUNDLE_LIMITS.instances,'/instances');need(c.instances.length===4,'BUNDLE_INSTANCE_COUNT','/instances');const instances=unique(c.instances,'instanceId','/instances');
  const seenIds=new Map(),record=(bundleId,kind,instance,localId)=>{need(!seenIds.has(bundleId),'BUNDLE_DUPLICATE_ID','/reverseIds');seenIds.set(bundleId,{bundleId,kind,instanceId:instance.instanceId,archetypeId:instance.archetypeId,localId,geometryRef:instance.geometryRef});};
  for(const i of c.instances){
    const at='/instances/'+i.instanceId;fields(i,['instanceId','contentId','archetypeId','geometryRef','quarterTurn','translation','floorMap','storyAnchorId','anchors','ports','reservedZones'],at);point(i.translation,at+'/translation');need([0,1,2,3].includes(i.quarterTurn),'BUNDLE_TRANSFORM',at);
    array(i.floorMap,1,at+'/floorMap');need(i.floorMap.length===1,'BUNDLE_FLOOR_MAP',at);const map=i.floorMap[0];fields(map,['localFloorId','localSurfaceH','bundleFloorId','bundleSurfaceH'],at+'/floorMap');
    need(g.floors.some(f=>f.floorId===map.bundleFloorId&&f.surfaceH===map.bundleSurfaceH)&&map.localSurfaceH+i.translation.h===map.bundleSurfaceH,'BUNDLE_FLOOR_MAP',at);
    for(const [kind,list] of [['source-element',g.sourceElements],['support',g.supports],['blocker',g.blockers]])for(const s of list.filter(s=>(s.id??s.sourceId).startsWith(i.instanceId+'.'))){const id=s.id??s.sourceId;record(id,kind,i,id.slice(i.instanceId.length+1));if(kind==='support')need(s.floorId===map.bundleFloorId&&s.surfaceH===map.bundleSurfaceH,'BUNDLE_FLOOR_MAP',at);}
    array(i.anchors,128,at+'/anchors');unique(i.anchors,'anchorId',at+'/anchors');
    for(const a of i.anchors){fields(a,['anchorId','sourceAnchorId','role','position','supportId'],at+'/anchors');point(a.position,at+'/anchors/position');need(a.anchorId===key(i.instanceId,a.sourceAnchorId)&&['standing','story','encounter','landmark','item-reserved'].includes(a.role),'BUNDLE_ANCHOR',at);need(a.supportId===null||g.supports.some(s=>s.id===a.supportId&&s.floorId===map.bundleFloorId&&inside(a.position,s.bounds)),'BUNDLE_ANCHOR_SUPPORT',at);record(a.anchorId,'anchor',i,a.sourceAnchorId);}
    need(i.anchors.some(a=>a.anchorId===i.storyAnchorId&&a.role==='story'),'BUNDLE_STORY_ANCHOR',at);
    array(i.ports,64,at+'/ports');unique(i.ports,'portId',at+'/ports');
    for(const p of i.ports){fields(p,['portId','sourcePortId','kind','position','normal','clearWidthM','clearHeightM','supportId','approachAnchorId'],at+'/ports');point(p.position,at+'/ports');fields(p.normal,['x','y'],at+'/ports/normal');
      need(p.portId===key(i.instanceId,p.sourcePortId)&&p.kind==='walk'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>p.normal.x===x&&p.normal.y===y)&&p.clearWidthM===1&&p.clearHeightM===2.4,'BUNDLE_PORT_DATA',at);
      const a=i.anchors.find(a=>a.anchorId===p.approachAnchorId),s=g.supports.find(s=>s.id===p.supportId);need(a?.role==='standing'&&s&&a.supportId===s.id&&s.floorId===map.bundleFloorId&&p.position.h===map.bundleSurfaceH,'BUNDLE_PORT_APPROACH',at);
      const setback=(p.position.x-a.position.x)*p.normal.x+(p.position.y-a.position.y)*p.normal.y;
      need(setback>=p.clearWidthM/2&&a.position.h===p.position.h,'BUNDLE_PORT_SETBACK',at);record(p.portId,'port',i,p.sourcePortId);
    }
    array(i.reservedZones,128,at+'/reservedZones');unique(i.reservedZones,'zoneId',at+'/reservedZones');
    for(const z of i.reservedZones){fields(z,['zoneId','sourceZoneId','role','bounds','contents'],at+'/reservedZones');box(z.bounds,at+'/reservedZones');need(z.zoneId===key(i.instanceId,z.sourceZoneId)&&['item-reserved','encounter-reserved','clearance-reserved'].includes(z.role)&&Array.isArray(z.contents)&&z.contents.length===0,'BUNDLE_RESERVED_CONTENTS',at);record(z.zoneId,'reservation',i,z.sourceZoneId);}
  }
  need(g.sourceElements.every(s=>seenIds.has(s.sourceId))&&[...g.supports,...g.blockers].every(s=>seenIds.has(s.id)),'BUNDLE_UNOWNED_GEOMETRY','/geometry');
  array(c.reverseIds,8192,'/reverseIds');need(c.reverseIds.length===seenIds.size&&hashData(c.reverseIds)===hashData([...seenIds.values()]),'BUNDLE_REVERSE_IDS','/reverseIds');
  array(c.mates,ROOM_BUNDLE_LIMITS.mates,'/mates');need(c.mates.length===3,'BUNDLE_MATE_COUNT','/mates');unique(c.mates,'mateId','/mates');const used=new Set();
  const endpoint=e=>{fields(e,['instanceId','portId'],'/mate');const i=instances.get(e.instanceId),p=i?.ports.find(p=>p.portId===e.portId);need(i&&p&&!used.has(p.portId),'BUNDLE_MATE_REFERENCE','/mate');used.add(p.portId);return{i,p,a:i.anchors.find(a=>a.anchorId===p.approachAnchorId)};};
  for(const m of c.mates){fields(m,['mateId','a','b'],'/mates');const a=endpoint(m.a),b=endpoint(m.b);need(a.i!==b.i&&samePoint(a.p.position,b.p.position)&&a.p.normal.x===-b.p.normal.x&&a.p.normal.y===-b.p.normal.y&&a.p.clearWidthM===b.p.clearWidthM&&a.p.clearHeightM===b.p.clearHeightM&&a.i.floorMap[0].bundleFloorId===b.i.floorMap[0].bundleFloorId,'BUNDLE_MATE_PLANE','/mates/'+m.mateId);}
  return{...c,geometry:g};
}

function queryEngine(c,limits){
  const g=c.geometry,work={pathChecks:0,pathSegments:0,coverageWork:0};
  function charge(n){work.coverageWork+=n;need(work.coverageWork<=limits.coverageWork,'BUNDLE_COVERAGE_BUDGET','/work');}
  function covered(rect,floorId,h){
    const panels=g.supports.filter(s=>s.floorId===floorId&&s.surfaceH===h&&s.bounds.min.x<rect.max.x&&s.bounds.max.x>rect.min.x&&s.bounds.min.y<rect.max.y&&s.bounds.max.y>rect.min.y);
    const cuts=[rect.min.x,rect.max.x,...panels.flatMap(s=>[Math.max(rect.min.x,s.bounds.min.x),Math.min(rect.max.x,s.bounds.max.x)])].sort((a,b)=>a-b);
    charge(g.supports.length+cuts.length*Math.max(1,panels.length));
    for(let i=1;i<cuts.length;i++){
      if(cuts[i]===cuts[i-1])continue;
      const intervals=panels.filter(s=>s.bounds.min.x<=cuts[i-1]&&s.bounds.max.x>=cuts[i]).map(s=>[s.bounds.min.y,s.bounds.max.y]).sort((a,b)=>a[0]-b[0]);
      let end=rect.min.y;for(const [min,max] of intervals){if(min>end)break;end=Math.max(end,max);}if(end<rect.max.y)return false;
    }return true;
  }
  function segment(from,to,floorId,profile){
    need(++work.pathChecks<=limits.pathChecks,'BUNDLE_PATH_BUDGET','/work');point(from,'/path/from');point(to,'/path/to');
    const envelope={min:{x:Math.min(from.x,to.x)-profile.radiusM,y:Math.min(from.y,to.y)-profile.radiusM,h:from.h},max:{x:Math.max(from.x,to.x)+profile.radiusM,y:Math.max(from.y,to.y)+profile.radiusM,h:from.h+profile.heightM}};
    charge(g.blockers.length);const obstructionIds=g.blockers.filter(b=>overlap(envelope,b.bounds)).map(b=>b.id),diagnosticCodes=[];
    if(from.h!==to.h||!g.floors.some(f=>f.floorId===floorId&&f.surfaceH===from.h))diagnosticCodes.push('FLOOR_MISMATCH');
    if(!inside(envelope.min,g.bounds)||!inside(envelope.max,g.bounds))diagnosticCodes.push('OUTSIDE_BOUNDS');
    if(!covered(envelope,floorId,from.h))diagnosticCodes.push('NO_SUPPORT');
    if(obstructionIds.length)diagnosticCodes.push('OBSTRUCTED');
    return{from,to,bundleFloorId:floorId,envelope,diagnosticCodes,obstructionIds,clear:diagnosticCodes.length===0};
  }
  function retain(points,floorId,profile){
    const segments=[];for(let i=1;i<points.length;i++){need(++work.pathSegments<=limits.pathSegments,'BUNDLE_SEGMENT_BUDGET','/work');const s=segment(points[i-1],points[i],floorId,profile);need(s.clear,'BUNDLE_PATH_UNAVAILABLE','/paths');segments.push(s);}
    return{profileId:profile.profileId,bundleFloorId:floorId,points,segments};
  }
  return{segment,retain,work};
}

function inspect(c,limits){
  const engine=queryEngine(c,limits),{segment,retain}=engine;
  const pads=[],seams=[],paths=[],unmatchedPorts=[];
  for(const i of c.instances)for(const a of i.anchors.filter(a=>a.role==='standing'||a.anchorId===i.storyAnchorId)){
    const checked=segment(a.position,a.position,i.floorMap[0].bundleFloorId,dimensions[0]);need(checked.clear,'BUNDLE_STANDING_UNAVAILABLE','/pads/'+a.anchorId);pads.push({instanceId:i.instanceId,anchorId:a.anchorId,...checked,profileId:dimensions[0].profileId});
  }
  const end=e=>{const i=c.instances.find(i=>i.instanceId===e.instanceId),p=i.ports.find(p=>p.portId===e.portId);return{i,p,a:i.anchors.find(a=>a.anchorId===p.approachAnchorId)};};
  const ownPath=(i,from,to,profile)=>{
    const nodes=i.anchors.filter(a=>a.role==='standing'||a===from||a===to).sort((a,b)=>a.anchorId<b.anchorId?-1:a.anchorId>b.anchorId?1:0),queue=[{anchor:from,points:[from.position]}],seen=new Set([from.anchorId]),floor=i.floorMap[0].bundleFloorId;
    const valid=new Map(nodes.map(a=>[a.anchorId,segment(a.position,a.position,floor,profile).clear]));
    if(!valid.get(from.anchorId)||!valid.get(to.anchorId))return null;
    // Coordinate elbows are query waypoints, never new geometry or story anchors.
    // A full square's diagonal swept bounding box can be too conservative at a
    // doorway even when these two independently checked orthogonal legs fit.
    const connect=(a,b)=>{
      if(segment(a,b,floor,profile).clear)return[a,b];
      for(const elbow of [{x:b.x,y:a.y,h:a.h},{x:a.x,y:b.y,h:a.h}])if(segment(a,elbow,floor,profile).clear&&segment(elbow,b,floor,profile).clear)return[a,elbow,b];
      return null;
    };
    for(let n=0;n<queue.length;n++){const path=queue[n],at=path.anchor;if(at.anchorId===to.anchorId)return path.points;for(const next of nodes){if(seen.has(next.anchorId)||!valid.get(next.anchorId))continue;const connection=connect(at.position,next.position);if(connection){seen.add(next.anchorId);queue.push({anchor:next,points:[...path.points,...connection.slice(1)]});}}}return null;
  };
  for(const m of c.mates){
    const a=end(m.a),b=end(m.b),floor=a.i.floorMap[0].bundleFloorId;
    for(const profile of dimensions){
      const seamPad=segment(a.p.position,a.p.position,floor,profile);need(seamPad.clear,'BUNDLE_SEAM_UNAVAILABLE','/seams/'+m.mateId);
      for(const [from,to] of [[a,b],[b,a]]){
        const seam=retain([from.a.position,from.p.position,to.a.position],floor,profile);seams.push({mateId:m.mateId,fromInstanceId:from.i.instanceId,toInstanceId:to.i.instanceId,seamPad,...seam});
        const fromStory=from.i.anchors.find(a=>a.anchorId===from.i.storyAnchorId),toStory=to.i.anchors.find(a=>a.anchorId===to.i.storyAnchorId);
        const head=ownPath(from.i,fromStory,from.a,profile),tail=ownPath(to.i,to.a,toStory,profile);need(head&&tail,'BUNDLE_INTERNAL_PATH_UNAVAILABLE','/paths/'+m.mateId);
        const points=[...head,from.p.position,...tail];
        paths.push({mateId:m.mateId,fromInstanceId:from.i.instanceId,toInstanceId:to.i.instanceId,fromAnchorId:fromStory.anchorId,toAnchorId:toStory.anchorId,...retain(points,floor,profile)});
      }
    }
  }
  const used=new Set(c.mates.flatMap(m=>[m.a.portId,m.b.portId]));
  for(const i of c.instances)for(const p of i.ports.filter(p=>!used.has(p.portId))){
    const a=i.anchors.find(a=>a.anchorId===p.approachAnchorId),to={x:p.position.x+p.normal.x*(dimensions[0].radiusM+.01),y:p.position.y+p.normal.y*(dimensions[0].radiusM+.01),h:p.position.h};
    const query=segment(a.position,to,i.floorMap[0].bundleFloorId,dimensions[0]);need(!query.clear&&query.diagnosticCodes.includes('NO_SUPPORT'),'BUNDLE_UNMATCHED_SUPPORTED','/ports/'+p.portId);
    unmatchedPorts.push({instanceId:i.instanceId,portId:p.portId,status:'unbound',sourceEntryBound:false,query});
  }
  return freeze({schemaVersion:1,profile:'l3-bundle-pure-query-evidence-v1',scope:'candidate-query-only',fixedSourceValidated:false,queryMetresFrame:'bundle-query-x-y-horizontal-h-up-metres',candidateDigest:hashData(c),limits,work:engine.work,pads,seams,paths,unmatchedPorts,geometryProved:true,nativeProviderProved:false,sourcePermissionEvaluated:false,sourceEntryBound:false});
}

/** Modified candidates are inspected physically, but this never adopts their source identity. */
export function inspectRoomBundleGeometry(candidate,limits={}){return inspect(checkedCandidate(candidate),bundleWorkLimits(limits));}

/** A bounded explicit segment query for diagnostics; no movement or persistence occurs. */
export function queryRoomBundleSegment(candidate,supplied){
  const o=data(supplied);fields(o,['from','to','bundleFloorId','profileId'],'/query');const{from,to,bundleFloorId,profileId}=o;
  const c=checkedCandidate(candidate),profile=dimensions.find(p=>p.profileId===profileId);need(profile,'BUNDLE_QUERY_PROFILE','/profileId');
  const engine=queryEngine(c,bundleWorkLimits()),result=engine.segment(data(from),data(to),bundleFloorId,profile);
  return freeze({...result,work:engine.work,scope:'candidate-query-only',sourceEntryBound:false});
}
