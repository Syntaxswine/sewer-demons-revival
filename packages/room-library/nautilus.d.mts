import type {Point,Box,ReviewedRoomInput,BodyProfile,RoomGeometry} from './index.mjs';
/** Optional actual SDK query boundary. No campaign placement/story authority. */
export const ROOM_NATIVE_PROFILE:'room-native-vault-disc-v1';
export const ROOM_NATIVE_MOVEMENT:Readonly<{id:'room-native-disc-slide-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';contacts:'public-disc-segments-v1';unmatedPorts:'whole-step-refusal-v1';maxInputSeconds:.25}>;
export interface NativeRoomActor {
  readonly id:string;readonly revision:number;readonly position:Point;readonly floorId:string;
  readonly radiusM:.25;readonly heightM:1.75;readonly speedMps:2.4;readonly traversal:null;
}
export interface NativeRoomWorld {
  readonly kind:'nautilus-extended-world';readonly version:1;readonly id:string;readonly profileId:'native-metres-v1';readonly name:string;
  readonly bounds:{readonly widthM:number;readonly depthM:number;readonly minHeightM:number;readonly heightM:number};
  readonly floors:readonly {readonly id:string;readonly index:number;readonly label:string;readonly elevationM:number}[];
  readonly surfaces:readonly {readonly id:string;readonly floorId:string;readonly role:'floor'|'solid';readonly bounds:Box;readonly supports:boolean;readonly supportFloorId:string|null}[];
  readonly entities:readonly [];readonly links:readonly [];
}
export interface NativeRoomDefinition {
  readonly schemaVersion:1;readonly profile:typeof ROOM_NATIVE_PROFILE;readonly bindingId:string;
  readonly scope:'reviewed-vault-local-query-only';readonly frame:'native-query-x-y-horizontal-h-up-metres';
  readonly request:{readonly quarterTurn:0|1|2|3;readonly translation:Point};
  readonly source:{readonly inputId:string;readonly libraryId:string;readonly selectionId:string;readonly artistCommit:string;readonly archetypeId:string;readonly geometryRef:{readonly path:string;readonly sha256:string};readonly visualManifestRef:{readonly commit:string;readonly path:string;readonly sha256:string};readonly visualScope:'reference-only'};
  readonly engineIdentity:{readonly packageName:string;readonly packageVersion:string;readonly commit:string;readonly tree:string;readonly archiveSHA256:string;readonly payloadSHA256:string};
  readonly body:BodyProfile;readonly movement:typeof ROOM_NATIVE_MOVEMENT;readonly actorId:string;
  readonly world:NativeRoomWorld;
  readonly interactions:{readonly kind:'nautilus-standard-interactions';readonly version:1;readonly profile:'bounded-kinematic-v1';readonly worldId:string;readonly revision:0;readonly doors:readonly [];readonly stairs:readonly []};
  readonly floorMapping:readonly {readonly localFloorId:string;readonly nativeFloorId:string;readonly surfaceH:number;readonly index:number}[];
  readonly queryGeometry:RoomGeometry;
  readonly requirements:readonly {readonly schema:{readonly id:string;readonly version:number};readonly required:readonly {readonly id:string;readonly minVersion:number;readonly maxVersion:number}[];readonly optional:readonly []}[];
  readonly consumer:{readonly id:string;readonly contractVersion:1;readonly schemas:readonly {readonly id:string;readonly versions:readonly number[]}[];readonly capabilities:readonly {readonly id:string;readonly versions:readonly number[]}[]};
  readonly capabilityReports:readonly {readonly ok:true;readonly errors:readonly [];readonly warnings:readonly [];readonly accepted:readonly {readonly id:string;readonly version:number;readonly required:boolean}[]}[];
  readonly reverseIds:readonly {readonly nativeId:string;readonly kind:string;readonly localId:string;readonly sourceIds:readonly string[]}[];
  readonly anchors:readonly {readonly nativeId:string;readonly anchorId:string;readonly role:string;readonly position:Point;readonly supportId:string|null}[];
  readonly ports:readonly {readonly nativeId:string;readonly portId:string;readonly position:Point;readonly normal:{readonly x:number;readonly y:number};readonly clearWidthM:number;readonly clearHeightM:number;readonly approachAnchorId:string;readonly supportId:string;readonly sourceExitIds:readonly string[];readonly sourceEntryBound:false}[];
  readonly providerEvidence:{readonly worldBytes:number;readonly worldLimits:Readonly<Record<string,number>>;readonly surfaces:number;readonly floors:number;readonly staticBindingsValidated:true;readonly standingAnchorsValidated:number};
  readonly guarantees:{readonly queryBytesPinned:true;readonly sourceEntryBound:false;readonly campaignPlacementProved:false;readonly renderedGeometryProved:false;readonly storyExecuted:false};
}
export interface NativeRoomRefusal {readonly ok:false;readonly code:string;readonly reason:string;readonly events?:readonly []}
export interface NativeRoomMotion {readonly bindingId:string;readonly actorRevision:number;readonly segments:readonly {readonly from:Point;readonly to:Point}[]}
export interface NativeRoomWalk {
  readonly ok:true;readonly actor:NativeRoomActor;readonly bindingId:string;readonly motion?:NativeRoomMotion;
  readonly state:NativeRoomDefinition['interactions'];readonly events:readonly [];
  readonly expected:{readonly worldRevision:number;readonly actorRevision:number};
  readonly movement?:{readonly profile:'disc-slide-v1';readonly distanceM:number;readonly contacts:readonly unknown[]};
}
export interface RoomNativeProbe {
  readonly definition:NativeRoomDefinition;
  actorAt(anchorId:string):NativeRoomActor;
  /** Pure validation of an untrusted retained actor. No state is accepted/stored. */
  stand(actor:unknown):Readonly<{ok:true;actor:NativeRoomActor}>|NativeRoomRefusal;
  /** Pure candidate; caller owns any atomic acceptance. Refusals carry no motion. */
  walk(actor:unknown,options:{direction:{x:number;y:number};seconds:number}):NativeRoomWalk|NativeRoomRefusal;
}
export function compileReviewedRoomNative(options?:{input?:ReviewedRoomInput;quarterTurn?:0|1|2|3;translation?:Point}):NativeRoomDefinition;
export function validateRoomNativeDefinition(input:unknown):NativeRoomDefinition;
export function encodeRoomNativeDefinition(input:unknown):string;
export function decodeRoomNativeDefinition(input:string|unknown):NativeRoomDefinition;
export function createRoomNativeProbe(definition:unknown):RoomNativeProbe;
