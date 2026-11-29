/** SVG/CSS annotation routing only. No room/body queries or world-coordinate edits. */
import {RoomSetReportError} from './room-set-report-render.mjs';
export const CALLOUT_ROUTING=Object.freeze({profile:'svg-grid-separated-leaders-v1',gridStepPx:8,markerClearancePx:6,leaderClearancePx:3,
 minX:24,maxX:600,minY:80,maxY:520,maxExpandedNodesPerCallout:65536,numericEpsilon:1e-8});
const fail=message=>{throw new RoomSetReportError(message);};
const E=CALLOUT_ROUTING.numericEpsilon,same=(a,b)=>a.x===b.x&&a.y===b.y;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function pointDistance2(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;if(!d)return (p.x-a.x)**2+(p.y-a.y)**2;
 const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d));return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2;}
function intersects(a,b,c,d){
 const on=(p,x,y)=>Math.abs(cross(x,y,p))<=E&&p.x>=Math.min(x.x,y.x)-E&&p.x<=Math.max(x.x,y.x)+E&&p.y>=Math.min(x.y,y.y)-E&&p.y<=Math.max(x.y,y.y)+E;
 const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);
 return ((u>E&&v< -E||u< -E&&v>E)&&(w>E&&z< -E||w< -E&&z>E))||on(a,c,d)||on(b,c,d)||on(c,a,b)||on(d,a,b);
}
function distance2(a,b,c,d){if(intersects(a,b,c,d))return 0;return Math.min(pointDistance2(a,c,d),pointDistance2(b,c,d),pointDistance2(c,a,b),pointDistance2(d,a,b));}
const nearBounds=(a,b,c,d,pad)=>Math.max(a.x,b.x)+pad>=Math.min(c.x,d.x)&&Math.max(c.x,d.x)+pad>=Math.min(a.x,b.x)&&Math.max(a.y,b.y)+pad>=Math.min(c.y,d.y)&&Math.max(c.y,d.y)+pad>=Math.min(a.y,b.y);
function trimStart(a,b,length){const size=Math.hypot(b.x-a.x,b.y-a.y);return size<=length?b:{x:a.x+(b.x-a.x)*length/size,y:a.y+(b.y-a.y)*length/size};}
const pieces=points=>points.slice(1).map((p,i)=>[points[i],p]);
function simplify(points){const out=[];for(const p of points){if(out.length&&same(p,out.at(-1)))continue;
 while(out.length>=2){const a=out.at(-2),b=out.at(-1);if(a.x===b.x&&b.x===p.x||a.y===b.y&&b.y===p.y)out.pop();else break;}out.push({...p});}return out;}
class Heap{
 values=[];
 less(a,b){return a.f<b.f||a.f===b.f&&(a.h<b.h||a.h===b.h&&a.id<b.id);}
 push(v){const a=this.values;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(!this.less(a[i],a[p]))break;[a[i],a[p]]=[a[p],a[i]];i=p;}}
 pop(){const a=this.values,top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;for(;;){let p=i,l=2*i+1,r=l+1;if(l<a.length&&this.less(a[l],a[p]))p=l;if(r<a.length&&this.less(a[r],a[p]))p=r;if(p===i)break;[a[i],a[p]]=[a[p],a[i]];i=p;}}return top;}
}
/** Input is the guarded presentation's at-most16 markers and fixed label boxes. */
export function routeCallouts(callouts){
 const c=CALLOUT_ROUTING,step=c.gridStepPx,cols=(c.maxX-c.minX)/step+1,rows=(c.maxY-c.minY)/step+1;
 if(callouts.length>16)fail('Bounded annotation capacity exceeded.');
 const points=Array.from({length:cols*rows},(_,id)=>({x:c.minX+(id%cols)*step,y:c.minY+Math.floor(id/cols)*step}));
 const bridges=callouts.map(q=>{const y=q.box.y+q.box.height/2,gy=c.minY+Math.round((y-c.minY)/step)*step;
  return simplify([{x:c.maxX,y:gy},{x:610,y:gy},{x:610,y},{x:q.box.x,y}]);});
 const markers=callouts.map(q=>q.marker),routed=[];
 const free=points.map(p=>markers.every(m=>(p.x-m.x)**2+(p.y-m.y)**2>=c.markerClearancePx**2));
 for(let owner=0;owner<callouts.length;owner++){
  const q=callouts[owner],bridge=bridges[owner],goal=(Math.round((bridge[0].y-c.minY)/step))*cols+cols-1;
  const occupied=routed.flatMap(other=>pieces(other.leader).map(([a,b],i)=>({a,b,start:i===0,source:other.marker})));
  const reserved=bridges.flatMap((p,i)=>i===owner?[]:pieces(p).map(([a,b])=>({a,b})));
  const edgeCache=new Map();let expanded=0;
  function safe(a,b,start=false){
   for(const m of markers){if(start&&same(m,q.marker))continue;if(m.x<Math.min(a.x,b.x)-c.markerClearancePx||m.x>Math.max(a.x,b.x)+c.markerClearancePx||m.y<Math.min(a.y,b.y)-c.markerClearancePx||m.y>Math.max(a.y,b.y)+c.markerClearancePx)continue;
    if(pointDistance2(m,a,b)<c.markerClearancePx**2-E)return false;}
   for(const old of occupied){let aa=a,cc=old.a;
    if(start&&old.start&&same(q.marker,old.source)){aa=trimStart(a,b,c.markerClearancePx);cc=trimStart(old.a,old.b,c.markerClearancePx);}
    if(nearBounds(aa,b,cc,old.b,c.leaderClearancePx)&&distance2(aa,b,cc,old.b)<c.leaderClearancePx**2-E)return false;
   }
   for(const old of reserved)if(nearBounds(a,b,old.a,old.b,c.leaderClearancePx)&&distance2(a,b,old.a,old.b)<c.leaderClearancePx**2-E)return false;
   return true;
  }
  if(!pieces(bridge).every(([a,b])=>safe(a,b)))fail('No separated annotation bridge.');
  const h=id=>Math.abs(points[id].x-points[goal].x)+Math.abs(points[id].y-points[goal].y);
  const starts=points.map((p,id)=>({id,length:Math.hypot(p.x-q.marker.x,p.y-q.marker.y)}))
   .filter(s=>free[s.id]&&s.length>=12&&s.length<=32&&safe(q.marker,points[s.id],true))
   .sort((a,b)=>(a.length+h(a.id))-(b.length+h(b.id))||a.length-b.length||a.id-b.id).slice(0,64);
  let leader=null;
  for(const start of starts){
   const score=new Float64Array(points.length);score.fill(Infinity);score[start.id]=start.length;
   const parent=new Int32Array(points.length);parent.fill(-2);parent[start.id]=-1;
   const heap=new Heap();heap.push({id:start.id,g:start.length,h:h(start.id),f:start.length+h(start.id)});
   while(heap.values.length){const current=heap.pop();if(current.g!==score[current.id])continue;
    if(++expanded>c.maxExpandedNodesPerCallout)fail('Annotation layout search budget exceeded.');
    if(current.id===goal){const route=[];for(let id=goal;id>=0;id=parent[id])route.push(points[id]);route.reverse();leader=simplify([q.marker,...route,...bridge.slice(1)]);break;}
    const id=current.id,x=id%cols,y=Math.floor(id/cols),next=[...(x+1<cols?[id+1]:[]),...(y>0?[id-cols]:[]),...(y+1<rows?[id+cols]:[]),...(x>0?[id-1]:[])];
    for(const to of next){if(!free[to])continue;const a=points[id],b=points[to],key=Math.min(id,to)*points.length+Math.max(id,to);
     if(!edgeCache.has(key))edgeCache.set(key,safe(a,b));if(!edgeCache.get(key))continue;
     if(intersects(a,b,q.marker,points[start.id])){
      const shared=same(a,points[start.id])||same(b,points[start.id]);
      const collinear=Math.abs(cross(q.marker,points[start.id],a))<=E&&Math.abs(cross(q.marker,points[start.id],b))<=E;
      if(!shared||collinear)continue;
     }
     const g=current.g+step;if(g>=score[to])continue;score[to]=g;parent[to]=id;const heuristic=h(to);heap.push({id:to,g,h:heuristic,f:g+heuristic});
    }
   }
   if(leader)break;
  }
  if(!leader)fail('No unambiguous bounded annotation route.');
  routed.push({...q,leader,routingExpandedNodes:expanded});
 }
 return routed;
}
