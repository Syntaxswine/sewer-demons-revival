export type LevelId = 'L1'|'L2'|'L3'|'L4'|'L5'|'L6'|'L7'|'L8'|'L9';
export interface Place {placeId:string; contentId:string; passageIds:string[]; tags:string[]; layout:{x:number;y:number}}
export interface Level {levelId:LevelId; title:string; band:'sewer'|'between'|'hell'; places:Place[]}
export interface Route {routeId:string; fromPlaceId:string; toPlaceId:string; kind:'physical'|'story'; gateId:string|null}
export interface RunOvermap {schemaVersion:1; worldId:string; seed:string; generatorVersion:string; contentDigest:string; generationProfile:string; levels:Level[]; routes:Route[]}
export interface RouteState {routeId:string; status:'open'|'blocked'|'unknown'; reason?:string}
export interface HostSnapshot {runId:string; worldId:string; stateRevision:number; currentPlaceId:string; discoveredPlaceIds:string[]; visitedPlaceIds:string[]; discoveredRouteIds:string[]; routeStates:RouteState[]}
export interface TravelIntent {kind:'travel'; commandId:string; runId:string; worldId:string; stateRevision:number; routeId:string; fromPlaceId:string}
export function createSourceWorld(options?:{seed?:string}):Readonly<RunOvermap>;
export function generateCampaign(options?:{seed?:string;attemptLimit?:number}):Readonly<RunOvermap>;
export function validateWorld(world:unknown):Readonly<RunOvermap>;
export function validateSourceWorld(world:RunOvermap):RunOvermap;
export function placeIdFor(contentId:string):string;
export function routeIdFor(exitId:string):string;
export const CONTENT_DIGEST:string;
export const GENERATOR_VERSION:string;
export const SOURCE_REFERENCE_VERSION:string;
export function analyzeCampaign(world:RunOvermap, options?:{stepLimit?:number}):CampaignEvidence;
export interface CampaignEvidence {
  schemaVersion:1; profile:string; worldId:string;
  structural:{allNineLevelsPresent:boolean;reachablePlaceCount:number;unreachablePlaceIds:string[];protectedSourceSemantics:boolean};
  guarantees:{structural:boolean;abstractDependencyPreservation:boolean;completeAuthoredGateExecution:false;resourceViability:false;combatViability:false;fullClockViability:false;physicalNavigation:false};
  clock:{profile:string;sealLimit:number;movementClockLowerBound:number|null;lowerBoundWithinSealLimit:boolean;proven:string;omitted:string[];segments:unknown[]};
  authoredDependencies:unknown; search:{steps:number;stepLimit:number}; unresolvedSourceExits:unknown[]; alternativeEndings:unknown[];
}
