import type {RunOvermap,Route} from '../campaign/index.js';
import type {Point,FileRef,LevelId} from './index.mjs';
import type {L3RoomBundle,BundleWork} from './bundles.mjs';
export type PlacementReadonly<T> = T extends readonly (infer I)[] ? readonly PlacementReadonly<I>[] : T extends object ? {readonly [K in keyof T]:PlacementReadonly<T[K]>} : T;
export const L3_ROOM_PLACEMENT_PROFILE:'seeded-l3-room-placement-v1';
export const L3_ROOM_PLACEMENT_LIMITS:Readonly<{bytes:8000000;worldBytes:4000000;nodes:250000;depth:28;worldPlaces:187;worldRoutes:4096;sourceExits:688;passages:245;instances:4;mates:3;candidates:1;extentM:128}>;
export const L3_ROOM_PLACEMENT_POLICY:Readonly<{id:'seeded-l3-whole-bundle-placement-v1';transform:'placement-seed-sha256-v1';coordinates:'independent-query-metres-v1';source:'public-c2-source-validation-v1';routePermission:'never-evaluated-v1';generatedConnectors:'always-unbound-no-source-exit-v1'}>;
/** Historical FIRST coverage. No placeholder matrix API or later acceptance is implied. */
export const L3_ROOM_PLACEMENT_STAGE:Readonly<{stage:'first-actual-world-placement';worldSeed:'placement-world-0';placementSeed:'l3-placement-0';completeExample:true;seedMatrixComplete:false;remainingSeedMatrix:'pending'}>;
export interface L3PlacementTransform {readonly quarterTurn:0|1|2|3;readonly translation:Point}
export interface L3RoomPlacementOptions {readonly world:PlacementReadonly<RunOvermap>;readonly placementSeed:string;readonly queryLimits?:Partial<BundleWork>}
export interface PlacementPermission {readonly permissionStatus:'not-evaluated';readonly sourceEntryBound:false;readonly effectsExecuted:false}
export interface L3RoomPlacementContext {
  readonly schemaVersion:1;readonly profile:typeof L3_ROOM_PLACEMENT_PROFILE;readonly contextId:string;
  readonly world:{readonly worldId:string;readonly digest:string;readonly seed:string;readonly generatorVersion:string;readonly generationProfile:string;readonly contentDigest:string;readonly sourceCommit:string;readonly sourceIndexId:string};
  readonly bundle:{readonly bundleId:string;readonly contextId:string;readonly recipeId:string;readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly sourceLedgerDigest:string;readonly artistCommit:string;readonly evidenceId:string};
  readonly request:{readonly placementSeed:string;readonly queryLimits:BundleWork};readonly transform:L3PlacementTransform;
  readonly body:L3RoomBundle['recipe']['body'];readonly queryPolicy:L3RoomBundle['recipe']['queryPolicy'];readonly policy:typeof L3_ROOM_PLACEMENT_POLICY;readonly limits:typeof L3_ROOM_PLACEMENT_LIMITS;
}
/** The included bundle is already transformed. These IDs map frames; never apply
 * the translation twice, infer a narrative floor index, or add SDK geometry. */
export interface PlacementFloorMapping {
  readonly instanceId:string;readonly bundleInstanceId:string;readonly localFloorId:string;readonly localSurfaceH:number;
  readonly bundleFloorId:string;readonly bundleReferenceSurfaceH:0;
  readonly placementFloorId:string;readonly placementSurfaceH:number;readonly queryFloorId:string;readonly querySurfaceH:number;
  readonly queryFrame:'already-transformed-placement-metres';
}
export interface PlacementInstance {
  readonly instanceId:string;readonly bundleInstanceId:string;readonly physicalLocationId:string;readonly worldPlaceId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly visualManifestRef:FileRef&{readonly commit:string};
  readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly storyAnchorId:string;readonly placementFloorId:string;readonly queryFloorId:string;
  readonly contentViews:readonly {readonly contentId:string;readonly worldPlaceId:string;readonly passageIds:readonly string[];readonly aliasChain:readonly string[]}[];
}
export interface PlacementPlaceBinding extends PlacementPermission {
  readonly worldPlaceId:string;readonly contentId:string;readonly levelId:LevelId;readonly passageIds:readonly string[];readonly physicalLocationId:string;readonly rootWorldPlaceId:string;readonly aliasChain:readonly string[];
  readonly viewDisposition:'co-located-view'|'physical-root';readonly geometryStatus:'placed-candidate'|'unbuilt';readonly instanceId:string|null;readonly bundleInstanceId:string|null;readonly storyAnchorId:string|null;
}
export interface PlacementRouteGeometry {
  readonly mateId:string;readonly placementMateId:string;readonly fromInstanceId:string;readonly toInstanceId:string;readonly fromPortId:string;readonly toPortId:string;readonly placementFloorId:string;readonly queryFloorId:string;
  /** Resolve exact original transformed witnesses inside placement.bundle.evidence.paths. */
  readonly witnesses:readonly {readonly witnessId:string;readonly profileId:'ordinary-standing-square-v1'|'declared-lane-square-100-240-v1';readonly fromAnchorId:string;readonly toAnchorId:string;readonly frame:'placement-query-metres'}[];
}
export interface PlacementRoute extends Readonly<Route>,PlacementPermission {
  readonly sourceExitId:string|null;readonly sourcePassageId:string|null;
  readonly generatedProvenance:Readonly<{routeId:string;contentId:string;provenance:string;source:string;componentDigest:string}>|null;
  readonly conditions:readonly string[];readonly precedingActionEffects:readonly string[];
  /** All original effects of the owning passage, not evaluated action-flow binding. */
  readonly passageEffectIds:readonly string[];readonly direction:'directed';readonly fromInstanceId:string|null;readonly toInstanceId:string|null;
  readonly geometryStatus:'unbound'|'story-only'|'co-located-unbound'|'witnessed-candidate'|'unsupported';readonly diagnosticCodes:readonly string[];readonly geometry:PlacementRouteGeometry|null;
}
export interface PlacementGate extends PlacementPermission {readonly gateId:string;readonly worldRouteId:string;readonly sourceExitId:string;readonly sourcePassageId:string;readonly conditions:readonly string[];readonly precedingActionEffects:readonly string[];readonly passageEffectIds:readonly string[]}
export interface PlacementSourceExitDisposition extends PlacementPermission {
  readonly sourceExitId:string;readonly sourcePassageId:string;readonly classification:string;readonly kind:string;readonly worldRouteId:string|null;readonly fromWorldPlaceId:string|null;readonly toWorldPlaceId:string|null;
  readonly disposition:PlacementRoute['geometryStatus']|'dynamic-unbound'|'co-located-source-transfer-unbound'|'non-world-source-transfer-unbound';
}
export interface PlacementPassageDisposition extends PlacementPermission {
  readonly passageId:string;readonly sourceClassification:'place'|'state-variant'|'ending'|'system-or-action'|'widget';readonly canonicalContentId:string|null;readonly worldPlaceId:string|null;readonly physicalLocationId:string|null;readonly instanceId:string|null;
  readonly disposition:'same-place-state-view'|'physical-root'|'co-located-view'|'ending'|'system-or-action'|'widget';
}
export interface PlacementAliasResolution {readonly contentId:string;readonly declaredPhysicalLocationId:string;readonly physicalLocationId:string;readonly chain:readonly string[];readonly worldPlaceId:string;readonly rootWorldPlaceId:string;readonly instanceId:string|null}
export interface PlacementTotals {
  readonly worldLevels:9;readonly worldPlaces:187;readonly worldRoutes:number;readonly sourceExits:688;readonly sourceBackedWorldRoutes:number;readonly generatedWorldRoutes:number;readonly gates:number;readonly passages:245;
  readonly rootResolutionRecords:187;readonly directAliasDeclarations:15;readonly physicalRoots:172;readonly coLocatedViews:15;readonly instances:4;readonly mates:3;readonly witnessedWorldRoutes:6;readonly ordinaryBodyPaths:6;readonly fullLanePaths:6;readonly sourceEvents:0;
}
export interface L3RoomPlacement {
  readonly schemaVersion:1;readonly profile:typeof L3_ROOM_PLACEMENT_PROFILE;readonly scope:'first-whole-l3-bundle-placement-candidate';readonly placementId:string;readonly context:L3RoomPlacementContext;readonly request:L3RoomPlacementContext['request'];
  readonly frame:{readonly id:'placement-query-x-y-horizontal-h-up-metres';readonly bundleToPlacement:L3PlacementTransform;readonly transformedBundleAlreadyInPlacementFrame:true;readonly abstractWorldLayoutUsedAsMetres:false};
  readonly world:PlacementReadonly<RunOvermap>;readonly bundle:L3RoomBundle;readonly instances:readonly PlacementInstance[];readonly floorMappings:readonly PlacementFloorMapping[];readonly placeBindings:readonly PlacementPlaceBinding[];
  readonly worldRoutes:readonly PlacementRoute[];readonly gates:readonly PlacementGate[];readonly sourceExits:readonly PlacementSourceExitDisposition[];readonly passages:readonly PlacementPassageDisposition[];readonly aliases:readonly PlacementAliasResolution[];readonly totals:PlacementTotals;
  readonly guarantees:Readonly<{sourceWorldPolicyValidated:true;completeWorldRetained:true;selectedFourFormBundleLinked:true;transformedFiniteGeometryChecked:true;ordinaryBodyAndFullLaneWitnessesChecked:true;allWorldRoutesAccounted:true;allSourceDispositionsPreserved:true;sourcePermissionEvaluated:false;sourceEntryBound:false;storyExecuted:false;campaignPlacementProved:false;nativeProviderProved:false;renderedGeometryProved:false;playableWorldProved:false}>;
}
export function deriveL3RoomPlacementTransform(placementSeed:string):L3PlacementTransform;
export function createL3RoomPlacement(options:L3RoomPlacementOptions):L3RoomPlacement;
export function validateL3RoomPlacement(value:unknown,expectedContextId?:string):L3RoomPlacement;
export function encodeL3RoomPlacement(value:unknown,expectedContextId?:string):string;
export function decodeL3RoomPlacement(text:string,expectedContextId?:string):L3RoomPlacement;
export type PlacementStoreResult=Readonly<{ok:true;placement:L3RoomPlacement}>|Readonly<{ok:false;code:string;diagnostics:readonly {readonly code:string;readonly path:string;readonly message:string}[]}>;
export interface L3RoomPlacementStore {snapshot():L3RoomPlacement|null;save():string|null;load(saved:string):PlacementStoreResult;generate(options:L3RoomPlacementOptions):PlacementStoreResult}
/** Optional pinned context; constructor/load share the same bounded decoder.
 * No persistence callback, asynchronous acceptance or source execution exists. */
export function createL3RoomPlacementStore(options?:{readonly saved?:string|null;readonly contextId?:string}):L3RoomPlacementStore;
