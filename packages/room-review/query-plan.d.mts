/** Presentation over the existing accepted vault view; no new C6 schema. */
import type {VaultReview} from './vault.mjs';
import type {Box,Support,Blocker,RoomGeometry} from 'sewer-demons-revival/room-library';
export interface LocalQueryPlan {
 readonly planVersion:1;readonly scope:'development-local-query-plan';
 readonly identity:VaultReview['identity']&{readonly archetypeId:string;readonly geometryRef:VaultReview['form']['geometryRef']};
 readonly frame:'archetype-local-x-y-horizontal-h-up-metres';readonly floor:RoomGeometry['floors'][number];
 readonly body:{readonly profileId:'human-standing-175-v1';readonly heightM:1.75;readonly radiusM:0.25;readonly footprintWidthM:0.5;readonly minH:number;readonly maxH:number};
 readonly bounds:Box;readonly supports:readonly Support[];
 readonly blockerSlice:readonly (Blocker&{readonly sliceMinH:number;readonly sliceMaxH:number})[];
 readonly totalBlockers:number;readonly excludedBlockers:number;
 readonly anchors:VaultReview['anchors'];readonly ports:VaultReview['ports'];readonly reservedZones:VaultReview['form']['reservedZones'];
 readonly selectedPath:VaultReview['paths'][number]&{readonly recordNumber:number;readonly label:string};readonly pathRecordCount:number;
 readonly projection:{readonly originX:number;readonly originY:number;readonly pixelsPerMetre:number;readonly screenXSign:1;readonly screenYSign:-1};
 readonly limits:readonly string[];
}
export interface QueryPlanOptions {readonly acceptedView?:LocalQueryPlan|null;readonly fromAnchorId?:string;readonly toAnchorId?:string}
export type QueryPlanResult={readonly ok:true;readonly view:LocalQueryPlan}|{readonly ok:false;readonly error:{readonly code:string;readonly message:string};readonly view:LocalQueryPlan|null};
export function projectLocalQueryPlan(vaultView:unknown,options?:QueryPlanOptions):QueryPlanResult;
export function renderLocalQueryPlanSvg(view:LocalQueryPlan):string;
export function renderLocalQueryPlanPage(view:LocalQueryPlan):string;
