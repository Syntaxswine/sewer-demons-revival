import type {Point,FileRef,BodyProfile,RoomGeometry,Anchor,Port,ReservedZone,RoomDiagnostic,SourceLedger} from './index.mjs';
import type {CatalogueContext,MeasuredRoomCatalogueLocal,MeasuredRoomCatalogueDescriptor} from './catalogue.mjs';
import type {NativeRoomActor,NativeRoomWorld,NativeRoomDefinition,NativeRoomRefusal} from './nautilus.mjs';
export const CATALOGUE_FORMS_NATIVE_PROFILE:'measured-catalogue-form-native-disc-v1';
export const CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE:'measured-catalogue-form-native-checkpoint-v1';
export const CATALOGUE_FORMS_NATIVE_EXAMPLE:'frontage.open-lost-found-counter';
export const CATALOGUE_FORMS_NATIVE_MOVEMENT:Readonly<{id:'catalogue-form-native-disc-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';clearance:'exact-disc-box-segments-v1';contacts:'public-disc-segments-v1';unmatchedPorts:'whole-step-refusal-v1';maxInputSeconds:.25;maxSolverSegments:8}>;
export const CATALOGUE_FORMS_NATIVE_LIMITS:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:4096;coverageWork:5000000}>;
/** Availability/coverage metadata is separate from definition identities. */
export const CATALOGUE_FORMS_NATIVE_AVAILABILITY:readonly Readonly<{archetypeId:string;enabled:boolean;code:'FIRST_INSTALLED_EXAMPLE'|'NATIVE_EVIDENCE_PENDING'|'INSTALLED_FORM_EVIDENCE'}>[];
export const CATALOGUE_FORMS_NATIVE_STAGE:Readonly<{stage:'first-installed-lost-found-frontage';archetypeId:typeof CATALOGUE_FORMS_NATIVE_EXAMPLE;exampleQuarterTurn:1;nativeMatrixComplete:false;otherForms:'pending-first-review'}>;
/** Current installed evidence, separate from historical FIRST and all identities. */
export const CATALOGUE_FORMS_NATIVE_COVERAGE:Readonly<{profile:'catalogue-forms-native-current-full-v1';forms:14;properTransforms:56;ordinaryPathsPerTurn:202;checkedFullLanePathsPerTurn:196;unboundFullLanePathsPerTurn:6;ownSideLanesPerTurn:22;retainedDefinitions:14;retainedCheckpoints:14;regeneratedDefinitions:42;regeneratedCheckpoints:42;sourcePermissionEvaluated:false;sourceEntryBound:false;storyExecuted:false;campaignPlacementProved:false;renderedGeometryProved:false}>;
export interface RoomCatalogueFormNativeIdentity {
 readonly schemaVersion:1;readonly profile:'measured-catalogue-forms-native-identity-v1';readonly catalogueFormsNativeId:string;
 readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly catalogueContext:CatalogueContext;readonly catalogueDescriptor:MeasuredRoomCatalogueDescriptor;readonly sourceIndexId:string;readonly sourceLedgerDigest:string;readonly artistCommit:string;
 readonly forms:readonly {readonly archetypeId:string;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly manifestRef:FileRef&{readonly commit:string}}[];
 readonly engineIdentity:NativeRoomDefinition['engineIdentity'];readonly body:BodyProfile;readonly movement:typeof CATALOGUE_FORMS_NATIVE_MOVEMENT;readonly limits:typeof CATALOGUE_FORMS_NATIVE_LIMITS;
}
export interface RoomCatalogueFormNativeOptions {readonly archetypeId?:string;readonly quarterTurn?:0|1|2|3;readonly translation?:Point;readonly queryLimits?:{readonly pathChecks?:number;readonly coverageWork?:number}}
export interface CatalogueFormNativeFloor {readonly localFloorId:string;readonly localSurfaceH:number;readonly nativeFloorId:string;readonly nativeFloorIndex:number;readonly elevationM:number}
export interface CatalogueFormNativeReverseId {readonly nativeId:string;readonly kind:'world'|'actor'|'floor'|'source-element'|'support'|'blocker'|'anchor'|'port'|'reservation';readonly localId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly sourceIds:readonly string[]}
export interface RoomCatalogueFormNativeDefinition {
 readonly schemaVersion:1;readonly profile:typeof CATALOGUE_FORMS_NATIVE_PROFILE;readonly scope:'fixed-v10-per-form-native-query-only';readonly contextId:string;readonly bindingId:string;
 readonly source:{readonly catalogueFormsNativeId:string;readonly selectionId:string;readonly inputId:string;readonly descriptorId:string;readonly libraryId:string;readonly catalogueContextId:string;readonly sourceLedgerDigest:string;readonly sourceIndexId:string;readonly artistCommit:string;readonly sourcePassagesDigest:string;readonly localArtifactId:string;readonly localArtifactDigest:string;readonly archetypeId:string;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly manifestRef:FileRef&{readonly commit:string};readonly sourceContextDigest:string;readonly visualScope:'reference-only'};
 readonly catalogueIdentity:RoomCatalogueFormNativeIdentity;
 /** Selected complete local evidence only; the6.9MB aggregate input is identity-bound, not duplicated here. */
 readonly localArtifact:MeasuredRoomCatalogueLocal;
 /** Original scoped passage metadata/body digests and macro names, not gameplay interpretation. */
 readonly sourcePassages:SourceLedger['sourcePassages'];
 readonly request:{readonly archetypeId:string;readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly queryLimits:{readonly pathChecks:number;readonly coverageWork:number}};
 readonly body:BodyProfile;readonly movement:typeof CATALOGUE_FORMS_NATIVE_MOVEMENT;readonly limits:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:number;coverageWork:number}>;readonly engineIdentity:NativeRoomDefinition['engineIdentity'];
 readonly world:NativeRoomWorld;readonly encodedWorld:string;readonly actorId:string;readonly floorMapping:readonly CatalogueFormNativeFloor[];readonly reverseIds:readonly CatalogueFormNativeReverseId[];
 readonly anchors:readonly (Anchor&{readonly nativeId:string;readonly nativeFloorId:string|null})[];
 readonly ports:readonly (Port&{readonly nativeId:string;readonly nativeFloorId:string|null;readonly sourceExitIds:readonly string[];readonly matched:false;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false})[];
 readonly reservedZones:readonly (ReservedZone&{readonly nativeId:string})[];readonly queryGeometry:RoomGeometry;
 readonly interactions:NativeRoomDefinition['interactions'];readonly requirements:NativeRoomDefinition['requirements'];readonly consumer:NativeRoomDefinition['consumer'];readonly capabilityReports:NativeRoomDefinition['capabilityReports'];
 readonly providerEvidence:{readonly worldSHA256:string;readonly worldBytes:number;readonly worldLimits:Readonly<Record<string,number>>;readonly surfaces:number;readonly floors:number;readonly staticBindingsValidated:true;readonly standingAnchorsValidated:number;readonly guardWork:CatalogueFormNativeWork;
 readonly declaredLanes:readonly {readonly portId:string;readonly widthM:number;readonly heightM:number;readonly nativeFloorId:string;readonly from:Point;readonly to:Point;readonly envelope:{readonly min:Point;readonly max:Point};readonly staticFullLaneChecked:true}[]};
 readonly guarantees:{readonly selectedQueryPinned:true;readonly sourceContextPreserved:true;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false;readonly campaignPlacementProved:false;readonly renderedGeometryProved:false};
}
export interface CatalogueFormNativeWork {readonly pathChecks:number;readonly coverageWork:number}
export interface CatalogueFormNativeMotion {readonly contextId:string;readonly bindingId:string;readonly worldId:string;readonly actorRevision:number;readonly segments:readonly {readonly from:Point;readonly to:Point}[];readonly guardWork:CatalogueFormNativeWork}
export interface RoomCatalogueFormNativeWalk {readonly ok:true;readonly actor:NativeRoomActor;readonly state:NativeRoomDefinition['interactions'];readonly events:readonly [];readonly expected:{readonly worldRevision:number;readonly actorRevision:number};readonly contextId:string;readonly bindingId:string;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly motion?:CatalogueFormNativeMotion;readonly movement?:{readonly profile:'disc-slide-v1';readonly distanceM:number;readonly contacts:readonly unknown[]}}
export interface RoomCatalogueFormNativeProbe {
 readonly definition:RoomCatalogueFormNativeDefinition;
 /** Actual selected standing/story anchors; no source action executes. */
 actorAt(anchorId:string):NativeRoomActor;
 stand(actor:unknown):Readonly<{ok:true;actor:NativeRoomActor}>|NativeRoomRefusal;
 /** Stateless candidate. Caller owns acceptance. Semantic port refusal never becomes a slide fallback.
  * Optional motion exists only for displacement committed by the public SDK and ends at its exact actor.
  * Literal SDK movement diagnostics may report tiny candidate travel without an actor/revision change. */
 walk(actor:unknown,options:{readonly direction:{readonly x:number;readonly y:number};readonly seconds:number}):RoomCatalogueFormNativeWalk|NativeRoomRefusal;
}
export interface RoomCatalogueFormNativeCheckpoint {readonly schemaVersion:1;readonly profile:typeof CATALOGUE_FORMS_NATIVE_CHECKPOINT_PROFILE;readonly checkpointId:string;readonly contextId:string;readonly bindingId:string;readonly definition:RoomCatalogueFormNativeDefinition;readonly actor:NativeRoomActor;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false}
export function getRoomCatalogueFormsNativeIdentity():RoomCatalogueFormNativeIdentity;
export function compileRoomCatalogueFormNative(options?:RoomCatalogueFormNativeOptions):RoomCatalogueFormNativeDefinition;
export function validateRoomCatalogueFormNativeDefinition(value:unknown,expectedContextId?:string):RoomCatalogueFormNativeDefinition;
export function encodeRoomCatalogueFormNativeDefinition(value:unknown,expectedContextId?:string):string;
export function decodeRoomCatalogueFormNativeDefinition(text:string,expectedContextId?:string):RoomCatalogueFormNativeDefinition;
export function createRoomCatalogueFormNativeProbe(value:unknown,expectedContextId?:string):RoomCatalogueFormNativeProbe;
/** Full admitted pose validation, not authenticated movement or story history. */
export function createRoomCatalogueFormNativeCheckpoint(definition:unknown,actor:unknown,expectedContextId?:string):RoomCatalogueFormNativeCheckpoint;
export function validateRoomCatalogueFormNativeCheckpoint(value:unknown,expectedContextId?:string):RoomCatalogueFormNativeCheckpoint;
export function encodeRoomCatalogueFormNativeCheckpoint(value:unknown,expectedContextId?:string):string;
export function decodeRoomCatalogueFormNativeCheckpoint(text:string,expectedContextId?:string):RoomCatalogueFormNativeCheckpoint;
export type CatalogueFormNativeAcceptance=Readonly<{ok:true;checkpoint:RoomCatalogueFormNativeCheckpoint}>|Readonly<{ok:false;code:string;diagnostics:readonly RoomDiagnostic[]}>;
export function createRoomCatalogueFormNativeStore(options?:{readonly saved?:string|null;readonly contextId?:string}):Readonly<{snapshot():RoomCatalogueFormNativeCheckpoint|null;save():string|null;load(text:string):CatalogueFormNativeAcceptance;accept(definition:unknown,actor:unknown):CatalogueFormNativeAcceptance}>;
