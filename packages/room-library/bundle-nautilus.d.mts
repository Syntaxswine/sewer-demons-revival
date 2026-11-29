import type {Point,Box,FileRef,BodyProfile,RoomGeometry,ReservedZone,Anchor,Port} from './index.mjs';
import type {L3RoomBundle,L3RoomBundleOptions,BundleFloorMap,BundleWork} from './bundles.mjs';
import type {NativeRoomActor,NativeRoomWorld,NativeRoomDefinition,NativeRoomRefusal} from './nautilus.mjs';

export const L3_BUNDLE_NATIVE_PROFILE:'l3-room-bundle-native-disc-v1';
export const L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE:'l3-room-bundle-native-checkpoint-v1';
export const L3_BUNDLE_NATIVE_MOVEMENT:Readonly<{id:'l3-bundle-native-disc-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';clearance:'exact-disc-box-segments-v1';contacts:'public-disc-segments-v1';unmatchedPorts:'whole-step-refusal-v1';maxInputSeconds:.25;maxSolverSegments:8}>;
export const L3_BUNDLE_NATIVE_LIMITS:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:4096;coverageWork:5000000}>;
/** Coverage metadata only; not a guarantee of the pending native matrix. */
export const L3_BUNDLE_NATIVE_STAGE:Readonly<{stage:'first-installed-seam-example';exampleMateId:'hub-lime-return';nativeMatrixComplete:false;remainingNativeMatrix:'pending'}>;
export interface BundleNativeFloorMap extends BundleFloorMap {
  readonly instanceId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly nativeFloorId:string;readonly nativeFloorIndex:number;readonly elevationM:number;
}
export interface BundleNativeOrigin {readonly instanceId:string;readonly archetypeId:string;readonly localId:string;readonly geometryRef:FileRef;readonly sourceIds:readonly string[]}
export interface BundleNativeReverseId {readonly nativeId:string;readonly kind:'world'|'actor'|'floor'|'source-element'|'support'|'blocker'|'anchor'|'port'|'reservation'|'mate';readonly bundleId:string;readonly origins:readonly BundleNativeOrigin[]}
export interface BundleNativeAnchor extends Anchor {readonly sourceAnchorId:string;readonly nativeId:string;readonly instanceId:string;readonly localFloorId:string;readonly bundleFloorId:string;readonly nativeFloorId:string}
export interface BundleNativePort extends Port {
  readonly sourcePortId:string;
  readonly nativeId:string;readonly instanceId:string;readonly localFloorId:string;readonly bundleFloorId:string;readonly nativeFloorId:string;readonly sourceExitIds:readonly string[];readonly matched:boolean;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;
}
export interface BundleNativeMate {
  readonly mateId:string;readonly nativeId:string;readonly a:{readonly instanceId:string;readonly portId:string;readonly nativePortId:string};readonly b:{readonly instanceId:string;readonly portId:string;readonly nativePortId:string};
  readonly position:Point;readonly normal:{readonly x:number;readonly y:number};readonly widthM:1;readonly heightM:2.4;readonly bundleFloorId:string;readonly nativeFloorId:string;readonly sourceExitIds:readonly string[];readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;
}
export interface BundleNativeWork {readonly pathChecks:number;readonly coverageWork:number}
export interface L3RoomBundleNativeDefinition {
  readonly schemaVersion:1;readonly profile:typeof L3_BUNDLE_NATIVE_PROFILE;readonly scope:'fixed-l3-native-query-only';readonly frame:'bundle-query-metres-identical-to-sdk-metres';readonly contextId:string;readonly bindingId:string;
  readonly source:{readonly bundleId:string;readonly bundleContextId:string;readonly recipeId:string;readonly inputId:string;readonly libraryId:string;readonly selectionId:string;readonly sourceLedgerDigest:string;readonly artistCommit:string};
  readonly request:{readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly queryLimits:BundleWork};readonly body:BodyProfile;readonly movement:typeof L3_BUNDLE_NATIVE_MOVEMENT;readonly limits:typeof L3_BUNDLE_NATIVE_LIMITS;readonly engineIdentity:NativeRoomDefinition['engineIdentity'];
  readonly bundle:L3RoomBundle;readonly world:NativeRoomWorld;readonly encodedWorld:string;readonly actorId:string;readonly floorMapping:readonly BundleNativeFloorMap[];readonly reverseIds:readonly BundleNativeReverseId[];
  readonly anchors:readonly BundleNativeAnchor[];readonly ports:readonly BundleNativePort[];readonly mates:readonly BundleNativeMate[];readonly reservedZones:readonly (ReservedZone&{readonly sourceZoneId:string;readonly nativeId:string;readonly instanceId:string})[];readonly queryGeometry:RoomGeometry;
  readonly interactions:NativeRoomDefinition['interactions'];readonly requirements:NativeRoomDefinition['requirements'];readonly consumer:NativeRoomDefinition['consumer'];readonly capabilityReports:NativeRoomDefinition['capabilityReports'];
  readonly providerEvidence:{readonly worldSHA256:string;readonly worldBytes:number;readonly worldLimits:Readonly<Record<string,number>>;readonly surfaces:number;readonly floors:number;readonly staticBindingsValidated:true;readonly standingAnchorsValidated:number;readonly guardWork:BundleNativeWork;
    readonly declaredSeams:readonly {readonly mateId:string;readonly widthM:1;readonly heightM:2.4;readonly nativeFloorId:string;readonly from:Point;readonly to:Point;readonly envelope:Box;readonly staticFullLaneChecked:true}[]};
  readonly guarantees:{readonly queryGeometryPinned:true;readonly localBundleNativeFloorsExplicit:true;readonly sourceLedgerPreserved:true;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly campaignPlacementProved:false;readonly storyExecuted:false;readonly renderedGeometryProved:false};
}
export interface BundleNativeMotion {readonly contextId:string;readonly bindingId:string;readonly worldId:string;readonly actorRevision:number;readonly segments:readonly {readonly from:Point;readonly to:Point}[];readonly guardWork:BundleNativeWork}
export interface BundleNativeWalk {
  readonly ok:true;readonly actor:NativeRoomActor;readonly state:L3RoomBundleNativeDefinition['interactions'];readonly events:readonly [];readonly expected:{readonly worldRevision:number;readonly actorRevision:number};
  readonly contextId:string;readonly bindingId:string;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly motion?:BundleNativeMotion;
  readonly movement?:{readonly profile:'disc-slide-v1';readonly distanceM:number;readonly contacts:readonly unknown[]};
}
export interface L3RoomBundleNativeProbe {
  readonly definition:L3RoomBundleNativeDefinition;
  /** Original local anchor ID plus explicit instance ID, never an ambiguous room-local name. */
  actorAt(ref:{readonly instanceId:string;readonly anchorId:string}):NativeRoomActor;
  stand(actor:unknown):Readonly<{ok:true;actor:NativeRoomActor}>|NativeRoomRefusal;
  /** Stateless candidate; caller owns acceptance. Refusal carries no motion or source event. */
  walk(actor:unknown,options:{readonly direction:{readonly x:number;readonly y:number};readonly seconds:number}):BundleNativeWalk|NativeRoomRefusal;
}
export interface L3RoomBundleNativeCheckpoint {
  readonly schemaVersion:1;readonly profile:typeof L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE;readonly checkpointId:string;readonly contextId:string;readonly bindingId:string;readonly definition:L3RoomBundleNativeDefinition;readonly actor:NativeRoomActor;
  readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false;
}
export function compileL3RoomBundleNative(options?:L3RoomBundleOptions):L3RoomBundleNativeDefinition;
export function validateL3RoomBundleNativeDefinition(input:unknown,expectedContextId?:string):L3RoomBundleNativeDefinition;
export function encodeL3RoomBundleNativeDefinition(input:unknown,expectedContextId?:string):string;
export function decodeL3RoomBundleNativeDefinition(text:string,expectedContextId?:string):L3RoomBundleNativeDefinition;
export function createL3RoomBundleNativeProbe(input:unknown,expectedContextId?:string):L3RoomBundleNativeProbe;
/** Admitted pose/body/context validation, not authenticated movement or story history. */
export function createL3RoomBundleNativeCheckpoint(definition:unknown,actor:unknown,expectedContextId?:string):L3RoomBundleNativeCheckpoint;
export function validateL3RoomBundleNativeCheckpoint(input:unknown,expectedContextId?:string):L3RoomBundleNativeCheckpoint;
export function encodeL3RoomBundleNativeCheckpoint(input:unknown,expectedContextId?:string):string;
export function decodeL3RoomBundleNativeCheckpoint(text:string,expectedContextId?:string):L3RoomBundleNativeCheckpoint;

/** Current bounded query evidence only. Outside definition/context identity;
 * L3_BUNDLE_NATIVE_STAGE remains the exact historical FIRST checkpoint. */
export const L3_BUNDLE_NATIVE_FULL_COVERAGE:Readonly<{
  stage:'complete-installed-native-matrix';profile:'l3-bundle-native-full-matrix-v1';scope:'fixed-v3-original-four-form-three-mate-native-query-only';historicalFirstStage:'first-installed-seam-example';
  report:Readonly<{path:string;bytes:number;sha256:string}>;
  totals:Readonly<{properTurns:4;completeDefinitions:4;ordinarySeamDirections:24;completeSeamCheckpoints:12;completeSeamRestores:24;sourceAnchorPaths:24;drivenFullLanes:24;bodyInputs:number;laneInputs:number;actualSolverSegments:number;bentSlides:8;contactCases:number;unmatchedWholeStepRefusals:24;finiteWaterRefusals:12;sharedNegativeCases:number;sourceEvents:0}>;
  nativeMatrixComplete:true;sourcePermissionEvaluated:false;sourceEntryBound:false;storyExecuted:false;campaignPlacementProved:false;renderedGeometryProved:false;
}>;
