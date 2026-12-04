// Reproducible numerical FIRST packet; timing is intentionally separate.
import assert from 'node:assert/strict';
import { planRepair,applyRepair,restoreRepair,encodeRepairValue } from 'sewer-demons-revival/mesh-repair';
import { bentSplitFixture,concaveCapFixture } from './examples.mjs';
export function firstPacket(realFixture) {
  const run=f=>{const plan=planRepair(f.mesh,f.request),result=applyRepair(f.mesh,plan);assert.deepEqual(restoreRepair(result),f.mesh);return result;};
  const real=run(realFixture),split=run(bentSplitFixture()),cap=run(concaveCapFixture());
  return {schemaVersion:1,profile:'mesh-repair-first-c30-dry-run-v1',scope:{earlyCheckpoint:true,realSeams:['C30'],allFourBagSeams:false,denseSeams:false,artistFixtureConsumed:false,float32ExportRevalidation:false,visualAcceptance:false,engineAuthority:false},source:realFixture.source,real,examples:{split,cap},summary:{realFaces:real.report.addedFaces,realMovedPoints:real.report.movedPoints,realEdgesClosed:real.report.selectedTopology.selectedEdgesClosed,nonBagFaces:split.report.addedFaces,nonBagOpenEndEdges:split.report.selectedTopology.openEndEdges,capFaces:cap.report.addedFaces,allInputsRestored:true,clockOrRngUsed:false},limitations:['Only the fixed production C30 numerical dry run and small independent examples.','Artist owns actual texture/normal appearance and decoded candidate export checks.','All-four/dense/rounding/adversarial completeness remains a later gate; no global watertight/collision claim.']};
}
