// Independent query arithmetic/cell audit; not a runtime authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {exactPlacementBoxQuery} from './placement-matrix-geometry.mjs';
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const rot=(p,q)=>{const r=[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];return{x:r.x||0,y:r.y||0};};
const move=(p,q,t)=>({...rot(p,q),x:rot(p,q).x+t.x,y:rot(p,q).y+t.y,h:p.h+t.h});
function box(b,q,t){const p=[];for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const h of[b.min.h,b.max.h])p.push(move({x,y,h},q,t));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...p.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...p.map(p=>p[k]))]))};}
export function auditCatalogueLocal(value){
 const source=value.queryFile.geometry,form=value.sourceForm,work={segmentChecks:0,partitionCells:0},queries=[];let coordinates=0,metadata=0,maxDifferenceM=0;
 const equal=(a,b)=>{metadata++;assert.deepEqual(a,b);};
 const near=(a,b)=>{coordinates++;const delta=Math.abs(a-b);maxDifferenceM=Math.max(maxDifferenceM,delta);assert.ok(Number.isFinite(delta)&&delta<=1e-12);};
 const point=(a,b)=>{for(const k of['x','y','h'])near(a[k],b[k]);};
 const bounds=(a,b)=>{point(a.min,b.min);point(a.max,b.max);};
 const query=(g,a,b,f,r,h,expected,kind)=>{const out=exactPlacementBoxQuery(g,a,b,f,r,h,work);assert.equal(out.clear,expected,JSON.stringify({archetypeId:value.archetypeId,kind,out}));queries.push({kind,...out});};
 for(const tr of value.transforms){
  const {quarterTurn:q,translation:t}=tr,floor=id=>tr.floorMapping.find(f=>f.localFloorId===id).queryFloorId;
  equal(tr.determinant,1);assert.ok(t.h>0);equal(tr.floorMapping.length,source.floors.length);
  for(const f of source.floors){const m=tr.floorMapping.find(x=>x.localFloorId===f.floorId);equal(m.localSurfaceH,f.surfaceH);near(m.querySurfaceH,f.surfaceH+t.h);}
  const g={...source,bounds:box(source.bounds,q,t),floors:tr.floorMapping.map(f=>({floorId:f.queryFloorId,surfaceH:f.querySurfaceH})),supports:source.supports.map(s=>({...s,bounds:box(s.bounds,q,t),floorId:floor(s.floorId),surfaceH:s.surfaceH+t.h})),blockers:source.blockers.map(b=>({...b,bounds:box(b.bounds,q,t)}))};
  equal(tr.geometryDigest,createHash('sha256').update(canonical(g)).digest('hex'));
  bounds(tr.bounds,g.bounds);equal(tr.transformedForm.geometryRef,form.geometryRef);
  for(const a of form.anchors){const b=tr.transformedForm.anchors.find(x=>x.anchorId===a.anchorId);equal([b.role,b.supportId],[a.role,a.supportId]);point(b.position,move(a.position,q,t));}
  for(const a of form.ports){const b=tr.transformedForm.ports.find(x=>x.portId===a.portId);equal([b.kind,b.clearWidthM,b.clearHeightM,b.supportId,b.approachAnchorId],[a.kind,a.clearWidthM,a.clearHeightM,a.supportId,a.approachAnchorId]);equal(b.normal,rot(a.normal,q));point(b.position,move(a.position,q,t));}
  for(const a of form.reservedZones){const b=tr.transformedForm.reservedZones.find(x=>x.zoneId===a.zoneId);equal([b.role,b.contents],[a.role,[]]);bounds(b.bounds,box(a.bounds,q,t));}
  for(const [name,local,r,h]of[['ordinaryPaths',value.local.ordinaryPaths,.25,1.75],['fullLanePaths',value.local.fullLanePaths,value.local.laneProfile?.widthM/2,value.local.laneProfile?.heightM]]){
   equal(tr[name].length,local.filter(p=>p.status==='checked').length);
   for(const p of tr[name]){const original=local.find(o=>o.fromAnchorId===p.fromAnchorId&&o.toAnchorId===p.toAnchorId);equal(p.points.length,original.points.length);equal(p.queryFloorId,floor(original.localFloorId));for(let i=0;i<p.points.length;i++)point(p.points[i],move(original.points[i],q,t));for(let i=1;i<p.points.length;i++)query(g,p.points[i-1],p.points[i],p.queryFloorId,r,h,true,name);}
  }
  for(const a of value.local.anchors.filter(a=>a.ordinaryBodyReady)){const support=source.supports.find(s=>s.id===a.supportId);const p=move(a.position,q,t);query(g,p,p,floor(support.floorId),.25,1.75,true,'ordinary-pad');}
  for(const lane of tr.lanes){const p=tr.transformedForm.ports.find(p=>p.portId===lane.portId),a=tr.transformedForm.anchors.find(a=>a.anchorId===p.approachAnchorId),r=p.clearWidthM/2,end={x:p.position.x-r*p.normal.x,y:p.position.y-r*p.normal.y,h:p.position.h};
   query(g,a.position,end,lane.queryFloorId,r,p.clearHeightM,true,'full-own-side-lane');query(g,p.position,p.position,lane.queryFloorId,.25,1.75,false,'isolated-plane');
  }
 }
 return{archetypeId:value.archetypeId,profile:'catalogue-independent-affine-cell-audit-v1',diagnosticCoordinateAllowanceM:1e-12,strictSupportAllowanceM:0,strictObstructionAllowanceM:0,coordinates,metadata,maxDifferenceM,work,queries};
}
