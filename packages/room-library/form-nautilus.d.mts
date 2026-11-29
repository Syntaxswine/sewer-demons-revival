import type {Point,FileRef,Archetype,ReviewedRoomSetInput} from './index.mjs';
import type {NativeRoomDefinition,NativeRoomActor,NativeRoomRefusal,NativeRoomWalk} from './nautilus.mjs';
/** Sump pilot ONLY. The other five individual forms await this fixed review. */
export const ROOM_FORM_NATIVE_PILOT:'dry-service-cell.sump-vaulted';
export const ROOM_FORM_NATIVE_PROFILE:'room-native-selected-form-disc-v1';
export const ROOM_FORM_NATIVE_MOVEMENT:Readonly<{id:'room-form-native-disc-slide-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';contacts:'public-disc-segments-v1';unmatedPorts:'whole-step-refusal-v1';maxInputSeconds:.25}>;
export interface RoomFormNativeOptions {readonly archetypeId:typeof ROOM_FORM_NATIVE_PILOT;readonly input?:ReviewedRoomSetInput;readonly quarterTurn?:0|1|2|3;readonly translation?:Point}
export interface RoomFormNativeDefinition extends Omit<NativeRoomDefinition,'profile'|'scope'|'request'|'source'|'floorMapping'|'reverseIds'|'movement'|'providerEvidence'|'guarantees'> {
  readonly profile:typeof ROOM_FORM_NATIVE_PROFILE;readonly scope:'reviewed-selected-form-local-query-pilot';readonly contextId:string;
  readonly request:{readonly archetypeId:typeof ROOM_FORM_NATIVE_PILOT;readonly quarterTurn:0|1|2|3;readonly translation:Point};
  readonly source:{readonly inputId:string;readonly libraryId:string;readonly selectionId:string;readonly sourceIndexId:string;readonly artistCommit:string;readonly archetypeId:typeof ROOM_FORM_NATIVE_PILOT;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly queryBytes:number;readonly sourceLedgerDigest:string;readonly contentIds:readonly string[];readonly passageIds:readonly string[];readonly sourceExitIds:readonly string[];readonly visualManifestRef:FileRef&{readonly commit:string};readonly visualScope:'reference-only'};
  readonly sourceForm:Archetype;readonly movement:typeof ROOM_FORM_NATIVE_MOVEMENT;
  /** Local authored height -> translated SDK elevation. Native index is not L4. */
  readonly floorMapping:readonly {readonly localFloorId:string;readonly nativeFloorId:string;readonly localSurfaceH:number;readonly elevationM:number;readonly index:number}[];
  readonly reverseIds:readonly {readonly nativeId:string;readonly kind:string;readonly localId:string;readonly archetypeId:string;readonly querySHA256:string;readonly sourceIds:readonly string[]}[];
  readonly providerEvidence:NativeRoomDefinition['providerEvidence']&{readonly declaredLanes:readonly {readonly portId:string;readonly widthM:number;readonly heightM:number;readonly nativeFloorId:string;readonly approach:Point;readonly safeEdge:Point;readonly fullSquareLaneChecked:true}[]};
  readonly guarantees:NativeRoomDefinition['guarantees']&{readonly artistArrangementAdopted:false};
}
export interface RoomFormNativeProbe {
  readonly definition:RoomFormNativeDefinition;
  actorAt(anchorId:string):NativeRoomActor;
  stand(actor:unknown):Readonly<{ok:true;actor:NativeRoomActor}>|NativeRoomRefusal;
  /** Stateless candidate only. Actual bent SDK segments, no story effects. */
  walk(actor:unknown,options:{direction:{x:number;y:number};seconds:number}):NativeRoomWalk|NativeRoomRefusal;
}
export function compileReviewedRoomFormNative(options:RoomFormNativeOptions):RoomFormNativeDefinition;
export function validateRoomFormNativeDefinition(value:unknown,expectedContextId?:string):RoomFormNativeDefinition;
export function encodeRoomFormNativeDefinition(value:unknown,expectedContextId?:string):string;
export function decodeRoomFormNativeDefinition(text:string,expectedContextId?:string):RoomFormNativeDefinition;
/** Constructor text and object inputs share the same bounded definition validator. */
export function createRoomFormNativeProbe(definition:unknown,expectedContextId?:string):RoomFormNativeProbe;
