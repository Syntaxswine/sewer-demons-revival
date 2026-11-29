import type {Point,FileRef,BodyProfile,RoomGeometry,Anchor,Port,ReservedZone,RoomDiagnostic} from './index.mjs';
import type {CatalogueContext,MeasuredRoomCatalogueLocal} from './catalogue.mjs';
import type {NativeRoomActor,NativeRoomWorld,NativeRoomDefinition,NativeRoomRefusal} from './nautilus.mjs';
export const CATALOGUE_NATIVE_PROFILE:'measured-catalogue-native-disc-v1';
export const CATALOGUE_NATIVE_CHECKPOINT_PROFILE:'measured-catalogue-native-checkpoint-v1';
export const CATALOGUE_NATIVE_EXAMPLE:'service-run.daylight-grate-gallery';
export const CATALOGUE_NATIVE_MOVEMENT:Readonly<{id:'catalogue-native-disc-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';clearance:'exact-disc-box-segments-v1';contacts:'public-disc-segments-v1';unmatchedPorts:'whole-step-refusal-v1';maxInputSeconds:.25;maxSolverSegments:8}>;
export const CATALOGUE_NATIVE_LIMITS:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:4096;coverageWork:5000000}>;
/** Availability/coverage metadata is separate from definition identities. */
export const CATALOGUE_NATIVE_AVAILABILITY:readonly Readonly<{archetypeId:string;enabled:boolean;code:'FIRST_INSTALLED_EXAMPLE'|'NATIVE_EVIDENCE_PENDING'}>[];
export const CATALOGUE_NATIVE_STAGE:Readonly<{stage:'first-installed-low-gallery';archetypeId:typeof CATALOGUE_NATIVE_EXAMPLE;exampleQuarterTurn:1;nativeMatrixComplete:false;otherForms:'pending-first-review'}>;
export interface RoomCatalogueNativeIdentity {
 readonly schemaVersion:1;readonly profile:'measured-catalogue-native-identity-v1';readonly catalogueNativeId:string;
 readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly catalogueContext:CatalogueContext;readonly sourceIndexId:string;readonly sourceLedgerDigest:string;readonly artistCommit:string;
 readonly forms:readonly {readonly archetypeId:string;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly manifestRef:FileRef&{readonly commit:string}}[];
 readonly engineIdentity:NativeRoomDefinition['engineIdentity'];readonly body:BodyProfile;readonly movement:typeof CATALOGUE_NATIVE_MOVEMENT;readonly limits:typeof CATALOGUE_NATIVE_LIMITS;
}
export interface RoomCatalogueNativeOptions {readonly archetypeId?:string;readonly quarterTurn?:0|1|2|3;readonly translation?:Point;readonly queryLimits?:{readonly pathChecks?:number;readonly coverageWork?:number}}
export interface CatalogueNativeFloor {readonly localFloorId:string;readonly localSurfaceH:number;readonly nativeFloorId:string;readonly nativeFloorIndex:number;readonly elevationM:number}
export interface CatalogueNativeReverseId {readonly nativeId:string;readonly kind:'world'|'actor'|'floor'|'source-element'|'support'|'blocker'|'anchor'|'port'|'reservation';readonly localId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly sourceIds:readonly string[]}
export interface RoomCatalogueNativeDefinition {
 readonly schemaVersion:1;readonly profile:typeof CATALOGUE_NATIVE_PROFILE;readonly scope:'fixed-v10-low-gallery-native-query-only';readonly contextId:string;readonly bindingId:string;
 readonly source:{readonly catalogueNativeId:string;readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly catalogueContextId:string;readonly sourceLedgerDigest:string;readonly sourceIndexId:string;readonly artistCommit:string;readonly localArtifactId:string;readonly localArtifactDigest:string;readonly archetypeId:string;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly manifestRef:FileRef&{readonly commit:string};readonly sourceContextDigest:string;readonly visualScope:'reference-only'};
 readonly catalogueIdentity:RoomCatalogueNativeIdentity;
 /** Selected complete local evidence only; the6.9MB aggregate input is identity-bound, not duplicated here. */
 readonly localArtifact:MeasuredRoomCatalogueLocal;
 readonly request:{readonly archetypeId:string;readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly queryLimits:{readonly pathChecks:number;readonly coverageWork:number}};
 readonly body:BodyProfile;readonly movement:typeof CATALOGUE_NATIVE_MOVEMENT;readonly limits:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:number;coverageWork:number}>;readonly engineIdentity:NativeRoomDefinition['engineIdentity'];
 readonly world:NativeRoomWorld;readonly encodedWorld:string;readonly actorId:string;readonly floorMapping:readonly CatalogueNativeFloor[];readonly reverseIds:readonly CatalogueNativeReverseId[];
 readonly anchors:readonly (Anchor&{readonly nativeId:string;readonly nativeFloorId:string|null})[];
 readonly ports:readonly (Port&{readonly nativeId:string;readonly nativeFloorId:string|null;readonly sourceExitIds:readonly string[];readonly matched:false;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false})[];
 readonly reservedZones:readonly (ReservedZone&{readonly nativeId:string})[];readonly queryGeometry:RoomGeometry;
 readonly interactions:NativeRoomDefinition['interactions'];readonly requirements:NativeRoomDefinition['requirements'];readonly consumer:NativeRoomDefinition['consumer'];readonly capabilityReports:NativeRoomDefinition['capabilityReports'];
 readonly providerEvidence:{readonly worldSHA256:string;readonly worldBytes:number;readonly worldLimits:Readonly<Record<string,number>>;readonly surfaces:number;readonly floors:number;readonly staticBindingsValidated:true;readonly standingAnchorsValidated:number;readonly guardWork:CatalogueNativeWork;
 readonly declaredLanes:readonly {readonly portId:string;readonly widthM:1;readonly heightM:1.9;readonly nativeFloorId:string;readonly from:Point;readonly to:Point;readonly envelope:{readonly min:Point;readonly max:Point};readonly staticFullLaneChecked:true}[]};
 readonly guarantees:{readonly selectedQueryPinned:true;readonly sourceContextPreserved:true;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false;readonly campaignPlacementProved:false;readonly renderedGeometryProved:false};
}
export interface CatalogueNativeWork {readonly pathChecks:number;readonly coverageWork:number}
export interface CatalogueNativeMotion {readonly contextId:string;readonly bindingId:string;readonly worldId:string;readonly actorRevision:number;readonly segments:readonly {readonly from:Point;readonly to:Point}[];readonly guardWork:CatalogueNativeWork}
export interface RoomCatalogueNativeWalk {readonly ok:true;readonly actor:NativeRoomActor;readonly state:NativeRoomDefinition['interactions'];readonly events:readonly [];readonly expected:{readonly worldRevision:number;readonly actorRevision:number};readonly contextId:string;readonly bindingId:string;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly motion?:CatalogueNativeMotion;readonly movement?:{readonly profile:'disc-slide-v1';readonly distanceM:number;readonly contacts:readonly unknown[]}}
export interface RoomCatalogueNativeProbe {
 readonly definition:RoomCatalogueNativeDefinition;
 /** Actual standing/story anchors, including the co-located AreaGrate view's story.area-grate; no source action executes. */
 actorAt(anchorId:string):NativeRoomActor;
 stand(actor:unknown):Readonly<{ok:true;actor:NativeRoomActor}>|NativeRoomRefusal;
 /** Stateless candidate. Caller owns acceptance. Semantic port refusal never becomes a slide fallback. */
 walk(actor:unknown,options:{readonly direction:{readonly x:number;readonly y:number};readonly seconds:number}):RoomCatalogueNativeWalk|NativeRoomRefusal;
}
export interface RoomCatalogueNativeCheckpoint {readonly schemaVersion:1;readonly profile:typeof CATALOGUE_NATIVE_CHECKPOINT_PROFILE;readonly checkpointId:string;readonly contextId:string;readonly bindingId:string;readonly definition:RoomCatalogueNativeDefinition;readonly actor:NativeRoomActor;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false}
export function getRoomCatalogueNativeIdentity():RoomCatalogueNativeIdentity;
export function compileRoomCatalogueNative(options?:RoomCatalogueNativeOptions):RoomCatalogueNativeDefinition;
export function validateRoomCatalogueNativeDefinition(value:unknown,expectedContextId?:string):RoomCatalogueNativeDefinition;
export function encodeRoomCatalogueNativeDefinition(value:unknown,expectedContextId?:string):string;
export function decodeRoomCatalogueNativeDefinition(text:string,expectedContextId?:string):RoomCatalogueNativeDefinition;
export function createRoomCatalogueNativeProbe(value:unknown,expectedContextId?:string):RoomCatalogueNativeProbe;
/** Full admitted pose validation, not authenticated movement or story history. */
export function createRoomCatalogueNativeCheckpoint(definition:unknown,actor:unknown,expectedContextId?:string):RoomCatalogueNativeCheckpoint;
export function validateRoomCatalogueNativeCheckpoint(value:unknown,expectedContextId?:string):RoomCatalogueNativeCheckpoint;
export function encodeRoomCatalogueNativeCheckpoint(value:unknown,expectedContextId?:string):string;
export function decodeRoomCatalogueNativeCheckpoint(text:string,expectedContextId?:string):RoomCatalogueNativeCheckpoint;
export type CatalogueNativeAcceptance=Readonly<{ok:true;checkpoint:RoomCatalogueNativeCheckpoint}>|Readonly<{ok:false;code:string;diagnostics:readonly RoomDiagnostic[]}>;
export function createRoomCatalogueNativeStore(options?:{readonly saved?:string|null;readonly contextId?:string}):Readonly<{snapshot():RoomCatalogueNativeCheckpoint|null;save():string|null;load(text:string):CatalogueNativeAcceptance;accept(definition:unknown,actor:unknown):CatalogueNativeAcceptance}>;
