import {data,fields,array,unique,ids,id,text,number,point,box,inside,overlap,need,freeze,ROOM_LIMITS,ROOM_BODY_PROFILE} from './data.mjs';
const epsilon=1e-8;
export function validateRoomGeometry(value){
  const g=data(value);fields(g,['schemaVersion','profile','units','frame','bounds','floors','sourceElements','supports','blockers'],'/geometry');
  need(g.schemaVersion===1&&g.profile==='room-aabb-flat-v1'&&g.units==='metres'&&g.frame==='x-y-horizontal-h-up','GEOMETRY_PROFILE','/geometry');
  box(g.bounds,'/geometry/bounds');
  array(g.floors,32,'/geometry/floors');need(g.floors.length>0,'MISSING_FLOOR','/geometry/floors');
  const floors=unique(g.floors,'floorId','/geometry/floors');
  for(const [i,f] of g.floors.entries()){fields(f,['floorId','surfaceH'],'/geometry/floors/'+i);number(f.surfaceH,'/geometry/floors/'+i+'/surfaceH',g.bounds.min.h,g.bounds.max.h);}
  need(new Set(g.floors.map(f=>f.surfaceH)).size===g.floors.length,'DUPLICATE_FLOOR_HEIGHT','/geometry/floors');
  array(g.sourceElements,8192,'/geometry/sourceElements');const sources=unique(g.sourceElements,'sourceId','/geometry/sourceElements');
  for(const [i,s] of g.sourceElements.entries()){fields(s,['sourceId','kind'],'/geometry/sourceElements/'+i);need(['mesh','construction'].includes(s.kind),'SOURCE_ELEMENT_KIND','/geometry/sourceElements/'+i);}
  array(g.supports,ROOM_LIMITS.supports,'/geometry/supports');array(g.blockers,ROOM_LIMITS.blockers,'/geometry/blockers');
  need(g.supports.length>0,'MISSING_SUPPORT','/geometry/supports');unique([...g.supports,...g.blockers],'id','/geometry/surfaces');
  for(const [kind,list] of [['supports',g.supports],['blockers',g.blockers]])for(const [i,s] of list.entries()){
    const path='/geometry/'+kind+'/'+i;fields(s,kind==='supports'?['id','floorId','surfaceH','bounds','sourceIds']:['id','bounds','sourceIds'],path);
    box(s.bounds,path+'/bounds',{flat:kind==='supports'});need(inside(s.bounds.min,g.bounds)&&inside(s.bounds.max,g.bounds),'GEOMETRY_OUTSIDE_BOUNDS',path);
    ids(s.sourceIds,path+'/sourceIds',{empty:false});need(s.sourceIds.every(v=>sources.has(v)),'MISSING_SOURCE_ELEMENT',path+'/sourceIds');
    if(kind==='supports')need(floors.has(s.floorId)&&s.surfaceH===floors.get(s.floorId).surfaceH&&s.bounds.min.h===s.surfaceH&&s.bounds.max.h===s.surfaceH,'SUPPORT_HEIGHT',path);
  }
  return freeze(g);
}

/** Exact rectangle-union coverage, independent of the later installed provider. */
export function supportCovered(rect,supports,floorId,h){
  const panels=supports.filter(s=>s.floorId===floorId&&s.surfaceH===h&&s.bounds.min.x<rect.max.x&&s.bounds.max.x>rect.min.x&&s.bounds.min.y<rect.max.y&&s.bounds.max.y>rect.min.y);
  const cuts=[rect.min.x,rect.max.x,...panels.flatMap(s=>[Math.max(rect.min.x,s.bounds.min.x),Math.min(rect.max.x,s.bounds.max.x)])]
    .filter(x=>x>=rect.min.x&&x<=rect.max.x).sort((a,b)=>a-b);
  need(cuts.length*Math.max(1,panels.length)<=ROOM_LIMITS.coverageWork,'GEOMETRY_WORK_BUDGET','/supports');
  for(let i=1;i<cuts.length;i++){
    if(cuts[i]===cuts[i-1])continue;
    const intervals=panels.filter(s=>s.bounds.min.x<=cuts[i-1]&&s.bounds.max.x>=cuts[i]).map(s=>[s.bounds.min.y,s.bounds.max.y]).sort((a,b)=>a[0]-b[0]);
    let end=rect.min.y;for(const [min,max] of intervals){if(min>end)break;end=Math.max(end,max);}
    if(end<rect.max.y)return false;
  }
  return true;
}
const bodyBox=(p,radius,height)=>({min:{x:p.x-radius,y:p.y-radius,h:p.h},max:{x:p.x+radius,y:p.y+radius,h:p.h+height}});
export function supportedBody(g,p,supportId,{radius=ROOM_BODY_PROFILE.radiusM,height=ROOM_BODY_PROFILE.heightM}={}){
  const support=g.supports.find(s=>s.id===supportId);if(!support||!inside(p,support.bounds)||p.h!==support.surfaceH)return false;
  const body=bodyBox(p,radius,height);
  return inside(body.min,g.bounds)&&inside(body.max,g.bounds)&&supportCovered(body,g.supports,support.floorId,p.h)&&!g.blockers.some(s=>overlap(body,s.bounds));
}
export function validateArchetypeGeometry(archetype,g,path='/archetype'){
  array(archetype.anchors,ROOM_LIMITS.anchors,path+'/anchors');const anchors=unique(archetype.anchors,'anchorId',path+'/anchors');
  for(const [i,a] of archetype.anchors.entries()){
    const at=path+'/anchors/'+i;fields(a,['anchorId','role','position','supportId'],at);point(a.position,at+'/position');
    need(['standing','story','encounter','landmark','item-reserved'].includes(a.role)&&inside(a.position,g.bounds),'ANCHOR_DATA',at);
    if(a.supportId!==null)need(g.supports.some(s=>s.id===a.supportId&&inside(a.position,s.bounds)),'ANCHOR_SUPPORT',at);
    if(a.role==='standing')need(supportedBody(g,a.position,a.supportId),'BODY_SUPPORT_OR_CLEARANCE',at);
  }
  need(archetype.anchors.some(a=>a.role==='standing'),'MISSING_STANDING_ANCHOR',path+'/anchors');
  array(archetype.ports,ROOM_LIMITS.ports,path+'/ports');unique(archetype.ports,'portId',path+'/ports');
  for(const [i,p] of archetype.ports.entries()){
    const at=path+'/ports/'+i;fields(p,['portId','kind','position','normal','clearWidthM','clearHeightM','supportId','approachAnchorId'],at);
    need(['walk','authored-route','capability-boundary'].includes(p.kind),'PORT_KIND',at);point(p.position,at+'/position');fields(p.normal,['x','y'],at+'/normal');
    need([[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>p.normal.x===x&&p.normal.y===y),'PORT_NORMAL',at+'/normal');
    number(p.clearWidthM,at+'/clearWidthM',.5,32);number(p.clearHeightM,at+'/clearHeightM',1.75,32);
    need(inside(p.position,g.bounds),'PORT_OUTSIDE',at);const axis=p.normal.x?'x':'y',side=p.normal[axis]>0?'max':'min';
    need(p.position[axis]===g.bounds[side][axis],'PORT_NOT_OUTER_PLANE',at);
    if(p.kind==='capability-boundary'){
      need(p.supportId===null||g.supports.some(s=>s.id===p.supportId),'PORT_SUPPORT_REFERENCE',at);
      need(p.approachAnchorId===null||anchors.has(p.approachAnchorId),'PORT_ANCHOR_REFERENCE',at);continue;
    }
    const approach=anchors.get(p.approachAnchorId),support=g.supports.find(s=>s.id===p.supportId),half=p.clearWidthM/2;
    need(approach?.role==='standing'&&support&&approach.supportId===p.supportId&&inside(p.position,support.bounds)&&p.position.h===support.surfaceH,'PORT_APPROACH',at);
    const setback=(p.position.x-approach.position.x)*p.normal.x+(p.position.y-approach.position.y)*p.normal.y;
    need(setback>=half-epsilon&&approach.position.h===p.position.h,'PORT_APPROACH_SETBACK',at);
    need(supportedBody(g,approach.position,p.supportId,{radius:half,height:p.clearHeightM}),'PORT_LANE_SUPPORT_OR_CLEARANCE',at);
    // Check the shell-owned half of the seam. The missing outboard half is not
    // claimed as a landing: a bound mate must prove the complete assembled union.
    const lane={min:{x:Math.min(p.position.x,approach.position.x)-half,y:Math.min(p.position.y,approach.position.y)-half,h:p.position.h},
      max:{x:Math.max(p.position.x,approach.position.x)+half,y:Math.max(p.position.y,approach.position.y)+half,h:p.position.h+p.clearHeightM}};
    lane[side][axis]=p.position[axis];
    need(inside(lane.min,g.bounds)&&inside(lane.max,g.bounds)&&supportCovered(lane,g.supports,support.floorId,p.position.h)&&!g.blockers.some(s=>overlap(lane,s.bounds)),'PORT_SEAM_ENVELOPE',at);
  }
  array(archetype.reservedZones,128,path+'/reservedZones');unique(archetype.reservedZones,'zoneId',path+'/reservedZones');
  for(const [i,z] of archetype.reservedZones.entries()){
    const at=path+'/reservedZones/'+i;fields(z,['zoneId','role','bounds','contents'],at);box(z.bounds,at+'/bounds');
    need(['item-reserved','encounter-reserved','clearance-reserved'].includes(z.role)&&Array.isArray(z.contents)&&z.contents.length===0,'RESERVED_ZONE_CONTENTS',at);
    need(inside(z.bounds.min,g.bounds)&&inside(z.bounds.max,g.bounds),'RESERVED_ZONE_OUTSIDE',at);
  }
}
export function rotatePoint(p,quarter){let {x,y,h}=p;for(let i=0;i<quarter;i++)[x,y]=[-y,x];return {x:x||0,y:y||0,h};}
export function transformPoint(p,position,quarter){const r=rotatePoint(p,quarter);return {x:r.x+position.x,y:r.y+position.y,h:r.h+position.h};}
export function transformBox(b,position,quarter){const points=[transformPoint(b.min,position,quarter),transformPoint(b.max,position,quarter)];return {min:Object.fromEntries(['x','y','h'].map(a=>[a,Math.min(...points.map(p=>p[a]))])),max:Object.fromEntries(['x','y','h'].map(a=>[a,Math.max(...points.map(p=>p[a]))]))};}
