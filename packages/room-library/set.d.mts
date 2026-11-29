import type {Point,FileRef,BodyProfile,ReviewedRoomSetInput,LevelId} from './index.mjs';
export const ROOM_SET_NATIVE_FORM_IDS:readonly ['dry-masonry-vaulted-bay','dry-service-cell.gauge-flat','dry-service-cell.sump-vaulted','old-drain.choked-approach','old-drain.counterweight-side','old-drain.dead-letter-terminal'];
export type RoomSetNativeFormId=typeof ROOM_SET_NATIVE_FORM_IDS[number];
export const ROOM_SET_NATIVE_EXAMPLE:'old-drain.counterweight-side';
export const ROOM_SET_NATIVE_PROFILE:'room-native-six-form-disc-v1';
export const ROOM_SET_NATIVE_MOVEMENT:Readonly<{id:'room-set-native-disc-slide-square-v1';sdkProfile:'disc-slide-v1';support:'exact-square-union-v1';contacts:'public-disc-segments-v1';unmatedPorts:'whole-step-refusal-v1';maxInputSeconds:.25}>;
/** Availability is stage metadata, outside set/context/binding identities. Pure import is not an SDK proof. */
export const ROOM_SET_NATIVE_AVAILABILITY:readonly {readonly archetypeId:RoomSetNativeFormId;readonly enabled:boolean;readonly code:'INSTALLED_PER_FORM'|'INTERFACE_EXAMPLE'|'NATIVE_EVIDENCE_PENDING'}[];
export interface RoomNativeSetIdentity {
  readonly schemaVersion:1;readonly profile:'room-native-v3-set-identity-v1';readonly scope:'fixed-v3-input-identity-only';readonly nativeProfile:typeof ROOM_SET_NATIVE_PROFILE;readonly setId:string;
  readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly sourceIndexId:string;readonly artistCommit:string;readonly sourceLedgerDigest:string;
  readonly engineIdentity:{readonly packageName:string;readonly packageVersion:string;readonly commit:string;readonly tree:string;readonly archiveSHA256:string;readonly payloadSHA256:string};
  readonly body:BodyProfile;readonly movement:typeof ROOM_SET_NATIVE_MOVEMENT;
  /** Local source query metadata only. No SDK floor or assembly placement. */
  readonly forms:readonly {readonly archetypeId:RoomSetNativeFormId;readonly revision:number;readonly formDigest:string;readonly geometryRef:FileRef;readonly queryBytes:number;readonly visualManifestRef:FileRef&{readonly commit:string};readonly levelIds:readonly LevelId[];readonly contentIds:readonly string[];readonly passageIds:readonly string[];
    readonly localFloors:readonly {readonly floorId:string;readonly surfaceH:number}[];
    readonly ports:readonly {readonly portId:string;readonly kind:'walk'|'authored-route'|'capability-boundary';readonly position:Point;readonly normal:{readonly x:number;readonly y:number};readonly clearWidthM:number;readonly clearHeightM:number;readonly approachAnchorId:string|null;readonly localFloorId:string|null}[];
  }[];
}
/** Default trusted frozen input, or full pinned validation of explicit v3 input. */
export function getRoomNativeSetIdentity(input?:ReviewedRoomSetInput):RoomNativeSetIdentity;
