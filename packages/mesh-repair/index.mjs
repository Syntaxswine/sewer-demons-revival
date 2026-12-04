// Original selected-mesh authoring API: bounded immutable data, no engine state.
import { PROFILE, LIMITS, MAX_NUDGE_M } from './constants.mjs';
import { need, MeshRepairError, errorRecord } from './errors.mjs';
import { detach, canonical, freeze, decode } from './data.mjs';
import { contentId } from './identity.mjs';
import { keys, limitsFrom, meshSchema, requestSchema } from './schema.mjs';
import { rawInspection } from './topology.mjs';
import { repairGeometry, appendAttributes } from './geometry.mjs';
export { LIMITS as MESH_REPAIR_LIMITS, MAX_NUDGE_M, MeshRepairError, errorRecord };
const poolNames=['positions','normals','uvs','corners','triangles'];
const countPools=mesh=>Object.fromEntries(poolNames.map(k=>[k,mesh[k].length]));
const inputId=mesh=>contentId('input',mesh);
export function inspectMesh(value,options={}) {
  const opts=detach(options);keys(opts,[],['limits']);const limits=limitsFrom(opts.limits??{}),mesh=meshSchema(detach(value,limits),limits);canonical(mesh,limits.bytes);
  const result={schemaVersion:1,profile:PROFILE+'-inspection',inputId:inputId(mesh),meshId:mesh.id,units:mesh.units,counts:countPools(mesh),limits,topology:rawInspection(mesh,limits),limitations:['Raw positional boundaries include render splits. Exact coincidences are candidates, never automatic aliases.','Unrelated original-original geometric intersections are not globally scanned.']};
  canonical(result,limits.bytes);return freeze(detach(result,limits));
}
export function planRepair(value,requestValue) {
  const request=detach(requestValue);need(request&&typeof request==="object"&&!Array.isArray(request),"SCHEMA");const limits=limitsFrom(request.limits??{}),mesh=meshSchema(detach(value,limits),limits);request.limits=limits;detach(request,limits);
  canonical(mesh,limits.bytes);canonical(request,limits.bytes);
  const {selected}=requestSchema(request,mesh,limits),geometry=repairGeometry(mesh,request,selected,limits),append=appendAttributes(mesh,request,geometry);
  const before=rawInspection(mesh,limits),body={schemaVersion:1,profile:PROFILE+'-plan',inputId:inputId(mesh),request,patch:{originalCounts:countPools(mesh),positionChanges:geometry.changes,append},validation:{selectedTopology:geometry.topology,coverage:geometry.coverage,work:geometry.work,changedOriginalFaces:geometry.changedOriginalFaces,newAndChangedFacesCheckedAgainstAllOriginals:true,originalRawBoundaryCount:before.rawBoundaryCount,originalRawNonmanifoldEdgeCount:before.rawNonmanifoldEdgeCount,unrelatedOriginalOverlaps:'Not globally scanned; unchanged originals are retained.',entireMeshWatertightProved:false}};
  const result={...body,planId:contentId('plan',body)};canonical(result,limits.bytes);return freeze(detach(result,limits));
}
function makeResult(mesh,plan) {
  const candidate=detach(mesh),{append,positionChanges}=plan.patch;
  for(const change of positionChanges)candidate.positions[change.position]=change.after.slice();
  for(const name of ['normals','uvs','corners','triangles'])candidate[name].push(...detach(append[name]));
  const candidateId=inputId(candidate),report={addedFaces:append.triangles.length,addedCorners:append.corners.length,addedNormals:append.normals.length,addedUvs:append.uvs.length,movedPoints:positionChanges.length,maximumDisplacementM:Math.max(0,...positionChanges.map(c=>c.displacementM)),candidateCanonicalBytes:Buffer.byteLength(canonical(candidate)),existingPositionsPreservedExceptDeclaredNudges:true,existingTrianglesAndAttributeElementsPreserved:true,selectedTopology:plan.validation.selectedTopology,work:plan.validation.work,entireMeshWatertightProved:false,collisionAuthority:false};
  const body={schemaVersion:1,profile:PROFILE+'-result',inputId:plan.inputId,candidateId,plan,candidate,report},result={...body,resultId:contentId('result',body)};canonical(result,plan.request.limits.bytes);return freeze(detach(result,plan.request.limits));
}
export function applyRepair(value,planValue) {
  const mesh=detach(value),plan=detach(planValue);keys(plan,['schemaVersion','profile','inputId','request','patch','validation','planId']);
  need(plan.schemaVersion===1&&plan.profile===PROFILE+'-plan','PLAN_SCHEMA');need(inputId(mesh)===plan.inputId,'STALE_INPUT');
  const expected=planRepair(mesh,plan.request);need(canonical(plan)===canonical(expected),'PLAN_TAMPER');return makeResult(mesh,expected);
}
export function restoreRepair(value,expectedInputId) {
  const result=detach(value);keys(result,['schemaVersion','profile','inputId','candidateId','plan','candidate','report','resultId']);
  need(result.schemaVersion===1&&result.profile===PROFILE+'-result','RESULT_SCHEMA');if(expectedInputId!==undefined)need(typeof expectedInputId==='string'&&result.inputId===expectedInputId,'CONTEXT');
  need(result.plan&&result.plan.patch&&result.candidate,'RESULT_SCHEMA');const counts=result.plan.patch.originalCounts;keys(counts,poolNames);
  const original=detach(result.candidate);
  for(const name of poolNames){need(Array.isArray(original[name])&&Number.isSafeInteger(counts[name])&&counts[name]>=0&&counts[name]<=original[name].length,'RESULT_TAMPER');original[name]=original[name].slice(0,counts[name]);}
  need(Array.isArray(result.plan.patch.positionChanges),'RESULT_SCHEMA');
  for(const change of result.plan.patch.positionChanges){keys(change,["position","before","after","squaredDistance","displacementM"]);need(Number.isSafeInteger(change.position)&&change.position>=0&&change.position<original.positions.length,'RESULT_TAMPER');original.positions[change.position]=detach(change.before);}
  need(inputId(original)===result.inputId,'RESULT_TAMPER');const replay=applyRepair(original,result.plan);need(canonical(replay)===canonical(result),'RESULT_TAMPER');return freeze(original);
}
export function validateRepairResult(value,expectedInputId) {const result=detach(value);restoreRepair(result,expectedInputId);return freeze(result);}
export function encodeRepairValue(value) {return canonical(detach(value));}
export function decodeRepairValue(text) {return freeze(decode(text));}
export function executeRepairRequest(value) {
  const message=detach(value);need(message&&typeof message.operation==='string','CLI_SCHEMA');
  switch(message.operation){
    case 'inspect': keys(message,['operation','mesh'],['options']);return inspectMesh(message.mesh,message.options??{});
    case 'plan': keys(message,['operation','mesh','request']);return planRepair(message.mesh,message.request);
    case 'apply': keys(message,['operation','mesh','plan']);return applyRepair(message.mesh,message.plan);
    case 'restore':keys(message,['operation','result'],['expectedInputId']);return restoreRepair(message.result,message.expectedInputId);
    case 'validate':keys(message,['operation','result'],['expectedInputId']);return validateRepairResult(message.result,message.expectedInputId);
    default:need(false,'CLI_OPERATION');
  }
}
