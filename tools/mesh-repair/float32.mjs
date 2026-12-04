// Explicit format adapter/revalidation, not a second geometry kernel or glTF decoder.
import assert from 'node:assert/strict';
import {planRepair,applyRepair,restoreRepair,encodeRepairValue,decodeRepairValue} from 'sewer-demons-revival/mesh-repair';
import {createHash} from 'node:crypto';
const sha=v=>createHash('sha256').update(encodeRepairValue(v)).digest('hex');
export function roundMeshToFloat32(mesh) {
 const out=decodeRepairValue(encodeRepairValue(mesh));
 // The public decoder freezes output; create the new declared numeric domain explicitly.
 return {...out,positions:out.positions.map(p=>p.map(Math.fround)),normals:out.normals.map(p=>p.map(Math.fround)),uvs:out.uvs.map(p=>p.map(Math.fround))};
}
export function validateFloat32Construction(result,actualCandidate=roundMeshToFloat32(result.candidate)) {
 const original=restoreRepair(result),roundedOriginal=roundMeshToFloat32(original),request=structuredClone(result.plan.request);
 request.nudges.targets=request.nudges.targets.map(t=>({...t,point:t.point.map(Math.fround)}));
 request.attributes.uvByPosition=request.attributes.uvByPosition.map(([id,uv])=>[id,uv.map(Math.fround)]);
 const roundedPlan=planRepair(roundedOriginal,request),replay=applyRepair(roundedOriginal,roundedPlan),expected=roundMeshToFloat32(replay.candidate);
 // Require the actual fixed triangulation/corners, not a newly selected valid repair.
 assert.equal(encodeRepairValue(actualCandidate),encodeRepairValue(expected),'Rounded construction changed or no longer matches the independently replayed repair');
 const representationChanges=[];for(let i=0;i<result.candidate.positions.length;i++){const before=result.candidate.positions[i],after=actualCandidate.positions[i];if(before.some((v,k)=>!Object.is(v,after[k])))representationChanges.push({position:i,before:before.slice(),after:after.slice(),distanceM:Math.hypot(...before.map((v,k)=>after[k]-v))});}
 const value={schemaVersion:1,profile:'mesh-repair-float32-construction-check-v1',originalResultId:result.resultId,originalInputId:result.inputId,roundedReplayPlanId:roundedPlan.planId,roundedInputId:roundedPlan.inputId,candidateSHA256:sha(actualCandidate),candidate:actualCandidate,representationChanges,maximumRepresentationDisplacementM:Math.max(0,...representationChanges.map(c=>c.distanceM)),repairNudges:result.report.movedPoints,geometryRevalidated:true,selectedTopology:roundedPlan.validation.selectedTopology,work:roundedPlan.validation.work,roundingPolicy:'Declared float32 positions/normals/UV values; policy distances/limits unchanged. Revalidated with the same public kernel; fixed candidate must match.',scope:'Mapped numeric construction only. Not an actual glTF buffer decode, visual review, position weld, approved nudge, collision or asset replacement.'};
 return decodeRepairValue(encodeRepairValue(value));
}
