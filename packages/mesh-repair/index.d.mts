export type Vec2=readonly[number,number];
export type Vec3=readonly[number,number,number];
export interface Corner {readonly position:number;readonly normal:number;readonly uv:number}
export interface Triangle {readonly corners:readonly[number,number,number];readonly material:string}
export interface RepairMesh {readonly schemaVersion:1;readonly id:string;readonly units:'m';readonly positions:readonly Vec3[];readonly normals:readonly Vec3[];readonly uvs:readonly Vec2[];readonly corners:readonly Corner[];readonly triangles:readonly Triangle[]}
export interface RepairLimits {readonly bytes:number;readonly nodes:number;readonly depth:number;readonly originalFaces:number;readonly positions:number;readonly corners:number;readonly selectedVertices:number;readonly addedFaces:number;readonly boundaryEdges:number;readonly intersectionTests:number;readonly broadPhasePairs:number;readonly predicateCalls:number;readonly predicateBits:number}
export const MESH_REPAIR_LIMITS:Readonly<RepairLimits>;
export const MAX_NUDGE_M:0.005;
export class MeshRepairError extends Error {constructor(code:string,path?:string,detail?:string);readonly code:string;readonly path:string;readonly detail:string}
export function errorRecord(value:unknown):Readonly<{code:string;path:string;detail:string}>;
export interface AttributePolicy {readonly material:string;readonly uvByPosition:readonly(readonly[number,Vec2])[];readonly normal:Readonly<{kind:'flat'}>|Readonly<{kind:'from-corners';byPosition:readonly(readonly[number,number])[]}>}
interface RequestBase {readonly schemaVersion:1;readonly aliases:readonly(readonly number[])[];readonly lockedPositions:readonly number[];readonly nudges:Readonly<{maxDistanceM:number;targets:readonly Readonly<{position:number;point:Vec3}>[]}>;readonly attributes:AttributePolicy;readonly guards:Readonly<{maxBridgeSpanM:number|null}>;readonly limits?:Partial<RepairLimits>}
export interface StitchRequest extends RequestBase {readonly mode:'stitch';readonly selection:Readonly<{a:readonly number[];b:readonly number[];winding:'a-forward'|'b-forward';endpoints:Readonly<{start:'shared'|'open';end:'shared'|'open'}>}>}
export interface CapRequest extends RequestBase {readonly mode:'cap';readonly selection:Readonly<{loop:readonly number[];winding:'loop-forward'|'loop-reverse';plane:Readonly<{points:readonly[number,number,number];maxWarpM:number}>}>}
export type RepairRequest=StitchRequest|CapRequest;
export interface ExactRational {readonly numerator:string;readonly denominator:string}
export interface PositionChange {readonly position:number;readonly before:Vec3;readonly after:Vec3;readonly squaredDistance:ExactRational;readonly displacementM:number}
export interface WorkCounts {readonly intersectionTests:number;readonly broadPhasePairs:number;readonly predicateCalls:number;readonly predicateBitBound:number}
export interface PatchTopology {readonly selectedEdgesClosed:number;readonly openEndEdges:number;readonly patchVertices:number;readonly patchEdges:number;readonly patchFaces:number;readonly eulerCharacteristic:1}
export interface PoolCounts {readonly positions:number;readonly normals:number;readonly uvs:number;readonly corners:number;readonly triangles:number}
export interface RepairPatch {readonly originalCounts:PoolCounts;readonly positionChanges:readonly PositionChange[];readonly append:Readonly<{normals:readonly Vec3[];uvs:readonly Vec2[];corners:readonly Corner[];triangles:readonly Triangle[]}>}
export interface Coverage {readonly originalBoundaryPreserved:true;readonly diagonals?:readonly string[];readonly projectedDoubleArea?:ExactRational;readonly triangleDoubleArea?:ExactRational;readonly inputDoubleArea?:ExactRational;readonly projectionAxis?:number}
export interface RepairPlan {readonly schemaVersion:1;readonly profile:'selected-mesh-repair-v1-plan';readonly inputId:string;readonly planId:string;readonly request:RepairRequest&Readonly<{limits:RepairLimits}>;readonly patch:RepairPatch;readonly validation:Readonly<{selectedTopology:PatchTopology;coverage:Coverage;work:WorkCounts;changedOriginalFaces:readonly number[];newAndChangedFacesCheckedAgainstAllOriginals:true;originalRawBoundaryCount:number;originalRawNonmanifoldEdgeCount:number;unrelatedOriginalOverlaps:string;entireMeshWatertightProved:false}>}
export interface RepairReport {readonly addedFaces:number;readonly addedCorners:number;readonly addedNormals:number;readonly addedUvs:number;readonly movedPoints:number;readonly maximumDisplacementM:number;readonly candidateCanonicalBytes:number;readonly existingPositionsPreservedExceptDeclaredNudges:true;readonly existingTrianglesAndAttributeElementsPreserved:true;readonly selectedTopology:PatchTopology;readonly work:WorkCounts;readonly entireMeshWatertightProved:false;readonly collisionAuthority:false}
export interface RepairResult {readonly schemaVersion:1;readonly profile:'selected-mesh-repair-v1-result';readonly inputId:string;readonly candidateId:string;readonly resultId:string;readonly plan:RepairPlan;readonly candidate:RepairMesh;readonly report:RepairReport}
export interface MeshInspection {readonly schemaVersion:1;readonly profile:'selected-mesh-repair-v1-inspection';readonly inputId:string;readonly meshId:string;readonly units:'m';readonly counts:PoolCounts;readonly limits:RepairLimits;readonly topology:Readonly<{boundaryEdges:readonly Readonly<{id:string;positions:readonly[number,number];face:number}>[];rawBoundaryCount:number;rawNonmanifoldEdgeCount:number;rawSameDirectionSharedEdges:number;exactCoincidentPositionGroups:readonly(readonly number[])[];coincidenceIsDiagnosticOnly:true;entireMeshWatertightProved:false}>;readonly limitations:readonly string[]}
export function inspectMesh(mesh:unknown,options?:Readonly<{limits?:Partial<RepairLimits>}>):MeshInspection;
export function planRepair(mesh:unknown,request:unknown):RepairPlan;
export function applyRepair(mesh:unknown,plan:unknown):RepairResult;
/** Reconstruct/replay, using retained old values rather than subtracting deltas. */
export function restoreRepair(result:unknown,expectedInputId?:string):RepairMesh;
export function validateRepairResult(result:unknown,expectedInputId?:string):RepairResult;
export function encodeRepairValue(value:unknown):string;
/** Bounded data decoding; use validateRepairResult for semantic validation. */
export function decodeRepairValue(text:string):unknown;
export function executeRepairRequest(value:unknown):MeshInspection|RepairPlan|RepairResult|RepairMesh;
