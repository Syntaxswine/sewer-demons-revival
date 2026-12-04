// Complete runnable independent consumer. No SDK, renderer or asset dependency.
import assert from 'node:assert/strict';
import { planRepair,applyRepair,restoreRepair,encodeRepairValue } from 'sewer-demons-revival/mesh-repair';
import { bentSplitFixture,concaveCapFixture } from './examples.mjs';
const reports=[];
for(const fixture of [bentSplitFixture(),concaveCapFixture()]) {
  const plan=planRepair(fixture.mesh,fixture.request),result=applyRepair(fixture.mesh,plan);
  assert.deepEqual(restoreRepair(result),fixture.mesh);
  reports.push({meshId:fixture.mesh.id,inputId:plan.inputId,planId:plan.planId,resultId:result.resultId,report:result.report,coverage:plan.validation.coverage});
}
process.stdout.write(encodeRepairValue({scope:'Non-game authoring examples; no collision or whole-mesh watertight authority',reports})+'\n');
