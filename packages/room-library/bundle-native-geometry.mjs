// Strict host guards supplement the public solver's contact/support tolerances.
import {need,point} from './data.mjs';
import {supportCovered} from './geometry.mjs';

const axes=['x','y'];
function intersectsRectangle(from,to,b){
  let lo=0,hi=1;
  for(const k of axes){const d=to[k]-from[k];if(d===0){if(from[k]<b.min[k]||from[k]>b.max[k])return false;continue;}
    const a=(b.min[k]-from[k])/d,c=(b.max[k]-from[k])/d;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return false;
  }return true;
}
function pointRectangleDistance2(p,b){const x=Math.max(b.min.x-p.x,0,p.x-b.max.x),y=Math.max(b.min.y-p.y,0,p.y-b.max.y);return x*x+y*y;}
function pointSegmentDistance2(p,from,to){const dx=to.x-from.x,dy=to.y-from.y,length2=dx*dx+dy*dy,t=length2===0?0:Math.max(0,Math.min(1,((p.x-from.x)*dx+(p.y-from.y)*dy)/length2)),x=p.x-(from.x+t*dx),y=p.y-(from.y+t*dy);return x*x+y*y;}
export function exactDiscSegmentObstruction(from,to,radius,height,blockers){
  for(const b of blockers){
    if(!(from.h<b.bounds.max.h&&from.h+height>b.bounds.min.h))continue;
    if(intersectsRectangle(from,to,b.bounds))return b.id;
    const corners=[{x:b.bounds.min.x,y:b.bounds.min.y},{x:b.bounds.min.x,y:b.bounds.max.y},{x:b.bounds.max.x,y:b.bounds.min.y},{x:b.bounds.max.x,y:b.bounds.max.y}];
    const distance2=Math.min(pointRectangleDistance2(from,b.bounds),pointRectangleDistance2(to,b.bounds),...corners.map(p=>pointSegmentDistance2(p,from,to)));
    if(distance2<radius*radius)return b.id;
  }return null;
}
export const squareSweep=(from,to,radius,height=0)=>({min:{x:Math.min(from.x,to.x)-radius,y:Math.min(from.y,to.y)-radius,h:from.h},max:{x:Math.max(from.x,to.x)+radius,y:Math.max(from.y,to.y)+radius,h:from.h+height}});
export function bundleNativeGuards(definition){
  const g=definition.queryGeometry,work={pathChecks:0,coverageWork:0};
  function check(actor,from,to){
    point(from,'/motion/from');point(to,'/motion/to');need(++work.pathChecks<=definition.limits.pathChecks,'ROOM_BUNDLE_NATIVE_WORK','/motion');
    work.coverageWork+=g.supports.length*(2*g.supports.length+2)+g.blockers.length;
    need(work.coverageWork<=definition.limits.coverageWork,'ROOM_BUNDLE_NATIVE_WORK','/motion');
    if(from.h!==to.h||!g.floors.some(f=>f.floorId===actor.floorId&&f.surfaceH===from.h))return{ok:false,code:'ROOM_BUNDLE_NATIVE_FLOOR',reason:'A flat measured floor must support this body.'};
    if(!supportCovered(squareSweep(from,to,actor.radiusM),g.supports,actor.floorId,from.h))return{ok:false,code:'NO_SUPPORT',reason:'The whole square footprint needs finite measured support.'};
    const obstructionId=exactDiscSegmentObstruction(from,to,actor.radiusM,actor.heightM,g.blockers);
    if(obstructionId)return{ok:false,code:'BLOCKED',reason:'The body meets measured construction.',obstructionId};
    return{ok:true};
  }
  return{check,work};
}

export function bundleUnmatchedPort(definition,actor,from,to){
  for(const p of definition.ports.filter(p=>!p.matched&&p.nativeFloorId===actor.floorId)){
    const signed=q=>(q.x-p.position.x)*p.normal.x+(q.y-p.position.y)*p.normal.y+actor.radiusM,a=signed(from),b=signed(to);
    if(b<=0||b<=a)continue;
    const t=a<0?-a/(b-a):0,at={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
    const lateral=Math.abs((at.x-p.position.x)*p.normal.y-(at.y-p.position.y)*p.normal.x);
    if(lateral<=p.clearWidthM/2+actor.radiusM)return p;
  }return null;
}
