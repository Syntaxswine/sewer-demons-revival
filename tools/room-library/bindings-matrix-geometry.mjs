// Independent affine measurements; no SDK or adapter geometry helpers.
import assert from 'node:assert/strict';
import {formPoint,formDirection} from './catalogue-form-native-audit.mjs';
export function auditBindingMatrixTransform(d){
 const g=d.queryFile.geometry,f=d.request,ids=new Map(d.reverseIds.map(r=>[r.kind+':'+r.localId,r.nativeId]));let boxes=0,points=0;
 assert.equal(new Set(d.reverseIds.map(r=>r.nativeId)).size,d.reverseIds.length);
 for(const r of d.reverseIds){assert.equal(r.contentId,d.source.contentId);assert.equal(r.physicalLocationId,d.source.contentId);assert.ok(r.nativeId.length<=96);assert.deepEqual(r.geometryRef,{path:d.queryFile.path,sha256:d.queryFile.sha256});}
 for(const kind of ['supports','blockers'])for(const b of g[kind]){
  const actual=d.queryGeometry[kind].find(x=>x.id===ids.get((kind==='supports'?'support':'blocker')+':'+b.id));assert.ok(actual);const corners=[];
  for(const x of[b.bounds.min.x,b.bounds.max.x])for(const y of[b.bounds.min.y,b.bounds.max.y])for(const h of[b.bounds.min.h,b.bounds.max.h])corners.push(formPoint({x,y,h},f));
  assert.deepEqual(actual.bounds,{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...corners.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...corners.map(p=>p[k]))]))});
  assert.deepEqual(actual.sourceIds,b.sourceIds.map(id=>ids.get('source-element:'+id)));boxes++;
 }
 for(const a of d.templateEvidence.sourceForm.anchors){assert.deepEqual(d.anchors.find(n=>n.anchorId===a.anchorId).position,formPoint(a.position,f));points++;}
 for(const p of d.templateEvidence.sourceForm.ports){const actual=d.ports.find(n=>n.portId===p.portId);assert.deepEqual(actual.position,formPoint(p.position,f));assert.deepEqual(actual.normal,formDirection(p.normal,f.quarterTurn));assert.deepEqual([actual.clearWidthM,actual.clearHeightM],[p.clearWidthM,p.clearHeightM]);assert.equal(actual.matched,false);points++;}
 assert.deepEqual(d.floorMapping.map(m=>[m.localFloorId,m.localSurfaceH,m.nativeFloorIndex,m.elevationM]),g.floors.map((m,i)=>[m.floorId,m.surfaceH,i,m.surfaceH+f.translation.h]));
 return{profile:'independent-source-binding-affine-audit-v1',boxes,points,reverseIds:d.reverseIds.length,acceptanceToleranceM:0};
}
