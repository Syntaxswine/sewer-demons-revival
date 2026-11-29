// Pure conservative witnesses. These are not an installed provider substitute.
import {ROOM_BODY_PROFILE,ROOM_LIMITS,need,overlap,order} from './data.mjs';
import {supportCovered,supportedBody} from './geometry.mjs';
export function segmentClear(geometry,from,to,floorId,work,{radius=ROOM_BODY_PROFILE.radiusM,height=ROOM_BODY_PROFILE.heightM}={}){
  need(++work.pathChecks<=ROOM_LIMITS.pathChecks,'PATH_WORK_BUDGET','/assembly');
  if(from.h!==to.h)return false;
  const box={min:{x:Math.min(from.x,to.x)-radius,y:Math.min(from.y,to.y)-radius,h:from.h},max:{x:Math.max(from.x,to.x)+radius,y:Math.max(from.y,to.y)+radius,h:from.h+height}};
  return supportCovered(box,geometry.supports,floorId,from.h)&&!geometry.blockers.some(s=>overlap(box,s.bounds));
}
export function internalPath(form,geometry,storyAnchorId,approachAnchorId,work){
  const start=form.anchors.find(a=>a.anchorId===storyAnchorId),end=form.anchors.find(a=>a.anchorId===approachAnchorId);
  if(!start||!end||!supportedBody(geometry,start.position,start.supportId)||!supportedBody(geometry,end.position,end.supportId))return null;
  const nodes=form.anchors.filter(a=>a.role==='standing'||a===start||a===end).sort((a,b)=>order(a.anchorId,b.anchorId));
  const queue=[[start]],seen=new Set([start.anchorId]),edges=new Map();
  for(let i=0;i<queue.length;i++){
    const path=queue[i],at=path.at(-1);if(at.anchorId===end.anchorId)return path.map(a=>a.position);
    const support=geometry.supports.find(s=>s.id===at.supportId);
    for(const next of nodes){
      if(seen.has(next.anchorId)||!supportedBody(geometry,next.position,next.supportId))continue;
      const targetSupport=geometry.supports.find(s=>s.id===next.supportId);
      if(targetSupport.floorId!==support.floorId)continue;
      const key=[at.anchorId,next.anchorId].sort(order).join('|');
      if(!edges.has(key))edges.set(key,segmentClear(geometry,at.position,next.position,support.floorId,work));
      if(edges.get(key)){seen.add(next.anchorId);queue.push([...path,next]);}
    }
  }
  return null;
}
