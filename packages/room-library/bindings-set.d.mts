import type {BodyProfile,FileRef} from './index.mjs';
import type {BindingInputRef,BindingInputContext,BindingManifestReference} from './bindings.mjs';
import type {BindingCatalogueContext} from './binding-catalogue.mjs';
import type {NativeRoomDefinition} from './nautilus.mjs';
export const ROOM_BINDING_SET_NATIVE_PROFILE:'room-source-binding-set-native-disc-v1';
export const ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE:'room-source-binding-set-native-checkpoint-v1';
export const ROOM_BINDING_SET_NATIVE_MOVEMENT:Readonly<{id:'source-binding-set-native-disc-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';clearance:'exact-disc-box-segments-v1';contacts:'public-disc-segments-v1';unmatchedPorts:'whole-step-refusal-v1';maxInputSeconds:.25;maxSolverSegments:8}>;
export const ROOM_BINDING_SET_NATIVE_LIMITS:Readonly<{bytes:8000000;nodes:250000;depth:28;nativeIdLength:96;pathChecks:4096;coverageWork:5000000}>;
export const ROOM_BINDING_SET_GEOMETRY_POLICY:Readonly<{profile:'selected-query-no-inferred-surfaces-v1';bounds:'query-envelope-only';nativeSurfaces:'explicit-supports-and-blockers-only';floorMapping:'explicit-local-surface-to-native';visualScope:'manifest-reference-only';inferredSurfaces:0;liquidBehavior:false;sourcePermission:'not-evaluated'}>;
export interface RoomBindingSetNativeAvailability {readonly contentId:string;readonly physicalLocationId:string;readonly archetypeId:string;readonly enabled:boolean;readonly code:'FIRST_INSTALLED_SET_BINDING'|'BINDING_SET_NATIVE_EVIDENCE_PENDING'}
export const ROOM_BINDING_SET_NATIVE_AVAILABILITY:readonly RoomBindingSetNativeAvailability[];
export const ROOM_BINDING_SET_NATIVE_STAGE:Readonly<{stage:'first-crust-native-set-binding';contentIds:readonly ['TheCrust'];exampleQuarterTurn:0;exampleTranslation:{readonly x:24;readonly y:24;readonly h:2};allBindingsProved:false;allTransformsProved:false;allPathsProved:false;sourcePermissionEvaluated:false;sourceEvents:readonly []}>;
/** Complete fixed-v13 references; contains no stage/availability or repeated input body. */
export interface RoomBindingSetNativeIdentity {
 readonly schemaVersion:1;readonly profile:'room-source-binding-native-set-identity-v1';readonly setIdentityId:string;
 readonly input:BindingInputRef;readonly catalogue:BindingInputRef;readonly inputContext:BindingInputContext;readonly catalogueContext:BindingCatalogueContext;
 readonly selectionId:string;readonly libraryId:string;readonly sourceIndexId:string;readonly sourceLedgerDigest:string;readonly artistCommit:string;
 readonly roots:readonly {readonly contentId:string;readonly physicalLocationId:string;readonly archetypeId:string;readonly view:BindingInputRef;readonly sourceContextId:string}[];
 readonly templates:readonly {readonly archetypeId:string;readonly evidence:BindingInputRef;readonly geometryRef:FileRef;readonly manifestReference:BindingManifestReference}[];
 readonly engineIdentity:NativeRoomDefinition['engineIdentity'];readonly body:BodyProfile;readonly movement:typeof ROOM_BINDING_SET_NATIVE_MOVEMENT;readonly geometryPolicy:typeof ROOM_BINDING_SET_GEOMETRY_POLICY;readonly limits:typeof ROOM_BINDING_SET_NATIVE_LIMITS;
}
export interface RoomBindingNativeSet {readonly schemaVersion:1;readonly profile:'room-source-binding-native-set-v1';readonly identity:RoomBindingSetNativeIdentity;readonly availability:typeof ROOM_BINDING_SET_NATIVE_AVAILABILITY;readonly stage:typeof ROOM_BINDING_SET_NATIVE_STAGE;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly sourceEvents:readonly []}
export function getRoomBindingSetNativeIdentity():RoomBindingSetNativeIdentity;
/** SDK-free actual metadata. Only Crust has first-stage native evidence. */
export function getRoomBindingNativeSet():RoomBindingNativeSet;
