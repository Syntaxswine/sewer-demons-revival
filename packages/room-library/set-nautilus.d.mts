import type {Point,ContentBinding,SourceLedger,Relation,UnresolvedDesign} from './index.mjs';
import type {RoomFormNativeDefinition,RoomFormNativeProbe} from './form-nautilus.mjs';
import type {RoomNativeSetIdentity,RoomSetNativeFormId,ROOM_SET_NATIVE_PROFILE,ROOM_SET_NATIVE_MOVEMENT} from './set.mjs';
export {ROOM_SET_NATIVE_PROFILE,ROOM_SET_NATIVE_MOVEMENT,ROOM_SET_NATIVE_FORM_IDS,ROOM_SET_NATIVE_EXAMPLE,ROOM_SET_NATIVE_AVAILABILITY,getRoomNativeSetIdentity} from './set.mjs';
export interface RoomSetNativeOptions {readonly archetypeId:RoomSetNativeFormId;readonly input?:import('./index.mjs').ReviewedRoomSetInput;readonly quarterTurn?:0|1|2|3;readonly translation?:Point}
export interface RoomSetNativeSourceContext {
  readonly contentBindings:readonly ContentBinding[];readonly sourceExits:SourceLedger['sourceExits'];readonly sourceEffects:SourceLedger['sourceEffects'];readonly dynamicExits:SourceLedger['dynamicExits'];readonly relations:readonly Relation[];readonly unresolved:readonly UnresolvedDesign[];
}
export interface RoomSetNativeDefinition extends Omit<RoomFormNativeDefinition,'profile'|'scope'|'request'|'source'|'movement'> {
  readonly profile:typeof ROOM_SET_NATIVE_PROFILE;readonly scope:'reviewed-v3-set-per-form-query-only';readonly setIdentity:RoomNativeSetIdentity;
  readonly request:{readonly archetypeId:RoomSetNativeFormId;readonly quarterTurn:0|1|2|3;readonly translation:Point};
  readonly source:Omit<RoomFormNativeDefinition['source'],'archetypeId'>&{readonly archetypeId:RoomSetNativeFormId;readonly setId:string;readonly contextDigest:string};
  readonly sourceContext:RoomSetNativeSourceContext;readonly movement:typeof ROOM_SET_NATIVE_MOVEMENT;
}
export interface RoomSetNativeProbe extends Omit<RoomFormNativeProbe,'definition'> {readonly definition:RoomSetNativeDefinition}
/** Compiles one fixed v3 form. Availability is separate stage metadata;
 * independent query worlds do not provide assembly or source-entry authority. */
export function compileReviewedRoomSetNative(options:RoomSetNativeOptions):RoomSetNativeDefinition;
export function validateRoomSetNativeDefinition(value:unknown,expectedContextId?:string):RoomSetNativeDefinition;
export function encodeRoomSetNativeDefinition(value:unknown,expectedContextId?:string):string;
export function decodeRoomSetNativeDefinition(text:string,expectedContextId?:string):RoomSetNativeDefinition;
/** Stateless candidate query, not campaign/source authority or durable host state. */
export function createRoomSetNativeProbe(definition:unknown,expectedContextId?:string):RoomSetNativeProbe;
