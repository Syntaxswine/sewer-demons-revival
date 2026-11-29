// Independent proof geometry: cell-union support and segment/rectangle distances.
// This is test tooling, never a second runtime mover or a source-permission oracle.
import assert from 'node:assert/strict';
import {exactPlacementBoxQuery} from './placement-matrix-geometry.mjs';
export const GALLERY_MATRIX_FRAMES=Object.freeze([0,1,2,3].map(q=>Object.freeze({quarterTurn:q,translation:Object.freeze({x:16+16*q,y:16+8*q,h:2+q})})));
export const rotateGallery=(p,q)=>{const a=[{x:p.x,y:p.y},{x:-p.y,y:p.x},{x:-p.x,y:-p.y},{x:p.y,y:-p.x}][q];return{x:a.x||0,y:a.y||0};};
export function galleryPoint(p,frame){const a=rotateGallery(p,frame.quarterTurn);return{x:a.x+frame.translation.x,y:a.y+frame.translation.y,h:p.h+frame.translation.h};}
export function galleryBounds(b,frame){const ps=[];for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const h of[b.min.h,b.max.h])ps.push(galleryPoint({x,y,h},frame));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...ps.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...ps.map(p=>p[k]))]))};}
const dot=(a,b)=>a.x*b.x+a.y*b.y,sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
function pointLine2(p,a,b){const ab=sub(b,a),ap=sub(p,a),n=dot(ab,ab),u=n?Math.max(0,Math.min(1,dot(ap,ab)/n)):0,d=sub(p,{x:a.x+u*ab.x,y:a.y+u*ab.y});return dot(d,d);}
function rectDistance2(a,b,r){
 let lo=0,hi=1;for(const k of['x','y']){const d=b[k]-a[k];if(!d){if(a[k]<r.min[k]||a[k]>r.max[k]){hi=-1;break;}}else{const u=(r.min[k]-a[k])/d,v=(r.max[k]-a[k])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}}
 if(lo<=hi)return 0;
 const ps=[{x:r.min.x,y:r.min.y},{x:r.max.x,y:r.min.y},{x:r.max.x,y:r.max.y},{x:r.min.x,y:r.max.y}];
 return Math.min(...ps.map(p=>pointLine2(p,a,b)),...ps.flatMap((p,i)=>[pointLine2(a,p,ps[(i+1)%4]),pointLine2(b,p,ps[(i+1)%4])]));
}
export function auditGallerySegment(g,from,to,floorId,radiusM,heightM){
 const box=exactPlacementBoxQuery(g,from,to,floorId,radiusM,heightM),roundObstructionIds=g.blockers.filter(b=>from.h<b.bounds.max.h&&from.h+heightM>b.bounds.min.h&&rectDistance2(from,to,b.bounds)<radiusM*radiusM).map(b=>b.id);
 return{...box,roundObstructionIds,roundClear:box.covered&&box.floorMatches&&!roundObstructionIds.length};
}
export function auditGalleryTransform(local,definition){
 const frame=definition.request,g=definition.queryGeometry,original=local.queryFile.geometry,checks={points:0,boxes:0,metadata:0};
 const native=(kind,id)=>definition.reverseIds.find(r=>r.kind===kind&&r.localId===id)?.nativeId;
 const same=(a,b)=>{assert.deepEqual(a,b);checks.metadata++;},point=(a,b)=>{assert.deepEqual(a,b);checks.points++;};
 // Exact equality, no tolerance is used to admit geometry or bridge support.
 for(const kind of['supports','blockers']){
  same(g[kind].length,original[kind].length);
  for(const b of original[kind]){const actual=g[kind].find(x=>x.id===native(kind==='supports'?'support':'blocker',b.id));assert.ok(actual);assert.deepEqual(actual.bounds,galleryBounds(b.bounds,frame));checks.boxes++;same(actual.sourceIds,b.sourceIds.map(s=>native('source-element',s)));}
 }
 for(const a of local.sourceForm.anchors){const actual=definition.anchors.find(x=>x.anchorId===a.anchorId);point(actual.position,galleryPoint(a.position,frame));same(actual.role,a.role);}
 for(const p of local.sourceForm.ports){const actual=definition.ports.find(x=>x.portId===p.portId);point(actual.position,galleryPoint(p.position,frame));same(actual.normal,rotateGallery(p.normal,frame.quarterTurn));same([actual.clearWidthM,actual.clearHeightM],[1,1.9]);}
 same(definition.floorMapping.map(f=>[f.localFloorId,f.localSurfaceH,f.elevationM,f.nativeFloorIndex]),[[original.floors[0].floorId,0,frame.translation.h,0]]);
 return{profile:'gallery-independent-affine-cell-disc-audit-v1',checks,acceptanceToleranceM:0};
}
