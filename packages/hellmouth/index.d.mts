import type {RunOvermap} from '../campaign/index.js';
export interface Point {x:number;y:number;h:number}
export interface Context {runId:string;worldId:string;mapId:string;bindingDigest:string;bodyProfileId:'human-standing-175-v1'}
export interface LocationSnapshot {
  schemaVersion:1;context:Context;stateRevision:number;storyRevision:number;currentPlaceId:string;
  pose:{position:Point;floorId:string;motion:'idle'|'traversing';traversal:null|{routeId:string;direction:1|-1;distanceM:number;totalLengthM:number}};
  story:{passageId:string;title:string;description:string};
  actions:ReadonlyArray<{actionId:string;label:string;status:'available'|'blocked'|'unsupported';reason:null|string}>;
}
interface IntentContext {commandId:string;runId:string;worldId:string;mapId:string;bindingDigest:string;stateRevision:number}
export type NativeIntent = IntentContext & (
  {kind:'walk';payload:{direction:{x:number;y:number};seconds:number}} |
  {kind:'interact';payload:{actionId:string}} |
  {kind:'advance-traversal';payload:{seconds:number}}
);
export interface AcceptedMotion {
  readonly schemaVersion:1;readonly context:Readonly<Context>;readonly stateRevision:number;readonly commandId:string;
  readonly segments:ReadonlyArray<{readonly from:Readonly<Point>;readonly to:Readonly<Point>}>;
}
export interface HostResult {ok:boolean;code?:string;retry?:boolean;stateRevision?:number;events:readonly unknown[];readonly motion?:AcceptedMotion}
export interface HellmouthHost {
  inspect():Readonly<Record<string,unknown>>;
  snapshot():Readonly<LocationSnapshot>;
  save():string;
  load(saved:string):HostResult;
  dispatch(command:NativeIntent):HostResult;
}
export interface HostOptions {world?:RunOvermap;seed?:string;runId?:string;life?:Record<string,unknown>;saved?:string;persist?:(candidate:{expected:string;save:string})=>boolean}
export const NATIVE_PROFILE:'hellmouth-authored-aabb-route-v1';
export const SLIDING_NATIVE_PROFILE:'hellmouth-authored-disc-slide-route-v1';
export const BODY_PROFILE:Readonly<{id:'human-standing-175-v1';heightM:1.75;radiusM:0.25;speedMps:2.4}>;
export const ROOT_TRANSFORM:Readonly<{translation:Point;yawRadians:0;determinant:1}>;
export function toQueryPoint(point:Point):Point;
export function toArtPoint(point:Point):Point;
export const hellmouthDefinition:Readonly<Record<string,unknown>>;
export const hellmouthSelection:Readonly<Record<string,unknown>>;
