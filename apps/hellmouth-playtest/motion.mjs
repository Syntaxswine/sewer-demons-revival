// View-only interpolation of already accepted, context-bound solver segments.
// No endpoint-chord fallback, authority, clocks, input or source effects.
const keys=['runId','worldId','mapId','bindingDigest','bodyProfileId'];
const sameContext=(a,b)=>a&&b&&keys.every(key=>a[key]===b[key]);
const finitePoint=p=>p&&['x','y','h'].every(key=>Number.isFinite(p[key]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.h-b.h);
const samePoint=(a,b)=>finitePoint(a)&&finitePoint(b)&&distance(a,b)<=1e-7;
const copy=p=>({x:p.x,y:p.y,h:p.h});
export function createMotionPresentation() {
  let active=null;
  return Object.freeze({
    clear(){active=null;},
    accept(packet,previous,current,nowMs,durationMs=100) {
      active=null;
      if(!previous?.pose||!current?.pose||!packet||packet.schemaVersion!==1||!Number.isFinite(nowMs)||!Number.isFinite(durationMs)||durationMs<=0||durationMs>250||!sameContext(packet.context,current.context)||!sameContext(previous.context,current.context)||packet.stateRevision!==current.stateRevision||current.stateRevision!==previous.stateRevision+1||previous.pose.motion!=='idle'||current.pose.motion!=='idle'||previous.pose.floorId!==current.pose.floorId||!Array.isArray(packet.segments)||packet.segments.length<1||packet.segments.length>4)return false;
      let from=previous.pose.position,total=0;const segments=[];
      for(const segment of packet.segments) {
        if(!segment||!samePoint(segment.from,from)||!finitePoint(segment.to)||segment.from.h!==segment.to.h)return false;
        const length=distance(segment.from,segment.to);if(length<=0)return false;
        segments.push({from:copy(segment.from),to:copy(segment.to),length});total+=length;from=segment.to;
      }
      if(!samePoint(from,current.pose.position)||total>.6000001)return false;
      active={context:{...current.context},revision:current.stateRevision,segments,total,start:nowMs,duration:durationMs};return true;
    },
    position(current,nowMs) {
      if(!active||!sameContext(active.context,current.context)||active.revision!==current.stateRevision||!Number.isFinite(nowMs)){active=null;return copy(current.pose.position);}
      const phase=Math.max(0,Math.min(1,(nowMs-active.start)/active.duration));
      if(phase>=1){active=null;return copy(current.pose.position);}
      let length=active.total*phase;
      for(const segment of active.segments) {if(length<=segment.length){const t=length/segment.length;return Object.fromEntries(['x','y','h'].map(key=>[key,segment.from[key]+(segment.to[key]-segment.from[key])*t]));}length-=segment.length;}
      return copy(current.pose.position);
    }
  });
}
