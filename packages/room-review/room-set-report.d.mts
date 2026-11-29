/** Pure offline development report; no new root/package export is implied. */
import type {RoomSetComparison,RoomSetComparisonResult} from './room-set.mjs';
import type {RoomSetContext} from 'sewer-demons-revival/room-library';
export interface RoomSetReportFile {readonly path:string;readonly text:string;readonly mediaType:string;readonly bytes:number;readonly sha256:string}
export interface RoomSetReportPack {
 readonly reportVersion:1;readonly scope:'development-six-form-offline-report';readonly identity:RoomSetComparison['identity'];
 readonly files:readonly RoomSetReportFile[];
}
export type RoomSetReportResult=
 |{readonly ok:true;readonly pack:RoomSetReportPack}
 |{readonly ok:false;readonly error:Extract<RoomSetComparisonResult,{ok:false}>['error'];readonly pack:RoomSetReportPack|null};
export const ROOM_SET_REPORT_SOURCE:Readonly<{
 baseline:string;model:string;producer:string;notice:{readonly commit:string;readonly path:string;readonly bytes:number;readonly sha256:string;readonly embeddedIn:string;readonly byteOffset:number};packet:{readonly packetId:string;readonly path:string;readonly bytes:number;readonly sha256:string};
}>;
/** Calls the accepted public model entry before constructing any candidate file. */
export function createRoomSetReport(packet:unknown,options?:{readonly acceptedPack?:RoomSetReportPack|null;readonly context?:RoomSetContext}):RoomSetReportResult;
export class RoomSetReportError extends TypeError {constructor(message:string,code?:string,path?:string);readonly code:string;readonly path:string}
/** Presentation-only: model authentication belongs to createRoomSetReport/public producer. */
export function renderRoomSetComparison(view:RoomSetComparison):Readonly<{
 html:string;plans:readonly {readonly path:string;readonly svg:string}[];
}>;
