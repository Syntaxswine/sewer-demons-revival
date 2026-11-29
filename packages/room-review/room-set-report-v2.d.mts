/** Existing public presentation v2; revision3 adds table metadata, no native claim. */
import type {RoomSetComparison,RoomSetComparisonResult} from './room-set.mjs';
import type {RoomSetContext} from 'sewer-demons-revival/room-library';
import type {RoomSetReportFile} from './room-set-report.mjs';
export interface DiagramPoint {readonly x:number;readonly y:number}
export interface DiagramBox extends DiagramPoint {readonly width:number;readonly height:number}
export interface DiagramCallout {
 readonly key:string;readonly kind:'anchor'|'port';readonly sourceId:string;
 readonly localPoint:Readonly<{x:number;y:number;h:number}>;readonly order:number;
 readonly marker:DiagramPoint;readonly box:DiagramBox;
 readonly text:Readonly<{x:number;y:number;fontPx:14}>;
 readonly leader:readonly DiagramPoint[];readonly routingExpandedNodes:number;readonly sameProjectedPointKeys:readonly string[];
}
export interface RoomSetDiagramLayout {
 readonly archetypeId:string;readonly canvas:Readonly<{width:1000;height:580}>;
 readonly cssScale:1;readonly plottedFontPx:14;
 readonly projection:Readonly<{originX:number;originY:number;pixelsPerMetre:number;localFloorId:string;localFloorH:number}>;
 readonly bodySlice:Readonly<{minH:number;maxH:number}>;readonly declaredPortHeightsM:readonly number[];
 readonly callouts:readonly DiagramCallout[];readonly boundsScope:string;
}
export const ROOM_SET_REPORT_V2_PRESENTATION:Readonly<{
 profile:'fixed-css-scale-callout-rail-v2-r2';revision:3;diagramRevision:2;
 leaderRouting:Readonly<{profile:'svg-grid-separated-leaders-v1';gridStepPx:8;markerClearancePx:6;leaderClearancePx:3;minX:24;maxX:600;minY:80;maxY:520;maxExpandedNodesPerCallout:65536;numericEpsilon:1e-8}>;canvas:{readonly width:1000;readonly height:580};cssScale:1;
 plottedFontPx:14;ordinaryTextMinimumPx:14;maximumCallouts:16;
 orderedPathTable:Readonly<{minimumCssWidth:920;keyboardFocusable:true;recordAndStatusWrap:false;pointObjectWrap:false}>;
 calloutRail:{readonly x:620;readonly width:72;readonly firstY:92;readonly rowStep:27;readonly height:22};layoutBoundsScope:string;
}>;
export interface RoomSetReportV2Pack {
 readonly reportVersion:2;readonly scope:'development-six-form-offline-report-v2';
 readonly identity:RoomSetComparison['identity'];readonly files:readonly RoomSetReportFile[];
}
export type RoomSetReportV2Result=
 |{readonly ok:true;readonly pack:RoomSetReportV2Pack}
 |{readonly ok:false;readonly error:Extract<RoomSetComparisonResult,{ok:false}>['error'];readonly pack:RoomSetReportV2Pack|null};
/** Validates the exact frozen producer through the existing public model/factory. */
export function createRoomSetReportV2(packet:unknown,options?:{readonly acceptedPack?:RoomSetReportV2Pack|null;readonly context?:RoomSetContext}):RoomSetReportV2Result;
/** Presentation-shape checking only; use the factory for authenticated fixed input. */
export function renderRoomSetComparisonV2(view:RoomSetComparison):Readonly<{
 html:string;plans:readonly {readonly path:string;readonly svg:string}[];layouts:readonly RoomSetDiagramLayout[];
}>;
export {RoomSetReportError} from './room-set-report.mjs';
