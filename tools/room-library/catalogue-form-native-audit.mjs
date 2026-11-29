// Independent proof-only affine, finite-support and disc-clearance measurements.
import assert from 'node:assert/strict';
import {auditGallerySegment} from './gallery-matrix-geometry.mjs';
export const auditFormSegment=auditGallerySegment;
export function formPoint(p,frame){const a=[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][frame.quarterTurn];return{x:a.x+frame.translation.x,y:a.y+frame.translation.y,h:p.h+frame.translation.h};}
export function formDirection(p,q){const a=[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];return{x:a.x||0,y:a.y||0};}
export function auditCatalogueFormTransform(d){
 const f=d.request,g=d.localArtifact.queryFile.geometry,native=(kind,id)=>d.reverseIds.find(r=>r.kind===kind&&r.localId===id)?.nativeId;
 let boxes=0,points=0;
 for(const kind of['supports','blockers'])for(const b of g[kind]){
  const actual=d.queryGeometry[kind].find(x=>x.id===native(kind==='supports'?'support':'blocker',b.id));assert.ok(actual);const ps=[];for(const x of[b.bounds.min.x,b.bounds.max.x])for(const y of[b.bounds.min.y,b.bounds.max.y])for(const h of[b.bounds.min.h,b.bounds.max.h])ps.push(formPoint({x,y,h},f));
  assert.deepEqual(actual.bounds,{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...ps.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...ps.map(p=>p[k]))]))});assert.deepEqual(actual.sourceIds,b.sourceIds.map(id=>native('source-element',id)));boxes++;
 }
 for(const a of d.localArtifact.sourceForm.anchors){assert.deepEqual(d.anchors.find(n=>n.anchorId===a.anchorId).position,formPoint(a.position,f));points++;}
 for(const p of d.localArtifact.sourceForm.ports){const actual=d.ports.find(n=>n.portId===p.portId);assert.deepEqual(actual.position,formPoint(p.position,f));assert.deepEqual(actual.normal,formDirection(p.normal,f.quarterTurn));assert.deepEqual([actual.clearWidthM,actual.clearHeightM],[p.clearWidthM,p.clearHeightM]);points++;}
 assert.deepEqual(d.floorMapping.map(m=>[m.localFloorId,m.localSurfaceH,m.nativeFloorIndex,m.elevationM]),g.floors.map((m,i)=>[m.floorId,m.surfaceH,i,m.surfaceH+f.translation.h]));
 return{profile:'catalogue-form-independent-affine-audit-v1',boxes,points,acceptanceToleranceM:0};
}
