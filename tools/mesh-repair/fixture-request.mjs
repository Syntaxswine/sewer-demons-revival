// Intent-to-request data adapter only. It never constructs or repairs geometry.
import assert from 'node:assert/strict';
export function fixtureRequest(mesh,seam,{lockedPositions,nudge=null}) {
  assert.ok(Array.isArray(lockedPositions));const uv=[],normal=[];let material;
  for(const row of seam.newCornerAttributeScaffold){
    material??=row.material;assert.equal(row.material,material);
    for(const side of ['A','B']){
      const position=row['position'+side],supplied=row['normal'+side],corner=mesh.corners.findIndex(c=>c.position===position&&mesh.normals[c.normal].every((v,k)=>Object.is(v,supplied[k])));
      assert.ok(corner>=0,'Supplied lip normal must match an original corner exactly');
      uv.push([position,row['uv'+side].slice()]);normal.push([position,corner]);
    }
  }
  if(nudge){assert.equal(nudge.meshId,mesh.id);assert.deepEqual(nudge.before,mesh.positions[nudge.selectedPosition]);}
  return {schemaVersion:1,mode:'stitch',selection:{a:seam.selected.A.slice(),b:seam.selected.B.slice(),winding:seam.winding,endpoints:{...seam.endRules}},aliases:seam.endpointAliases.map(a=>a.positions.slice()),lockedPositions:lockedPositions.slice(),nudges:{maxDistanceM:nudge?nudge.maxNudgeM:0,targets:nudge?[{position:nudge.selectedPosition,point:nudge.target.slice()}]:[]},attributes:{material,uvByPosition:uv,normal:{kind:'from-corners',byPosition:normal}},guards:{maxBridgeSpanM:seam.maxBridgeSpanM}};
}
