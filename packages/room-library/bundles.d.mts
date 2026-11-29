import type {Point,Box,FileRef,Archetype,BodyProfile,Json,SourceLedger,AliasResolution,Relation,RoomGeometry,Anchor,Port,ReservedZone} from './index.mjs';
export const L3_BUNDLE_RECIPE_PROFILE:'l3-room-bundle-recipe-v1';
export const ROOM_BUNDLE_LIMITS:Readonly<{bytes:8000000;nodes:250000;depth:28;instances:4;mates:3;pathChecks:4096;pathSegments:8192;coverageWork:5000000;extentM:128}>;
export const ROOM_BUNDLE_QUERY_POLICY:Readonly<{id:'bundle-flat-square-aabb-v1';support:'exact-rectangle-union-v1';clearance:'strict-positive-volume-aabb-v1';mating:'exact-outer-plane-v1';permission:'never-evaluated-v1'}>;
export interface BundleSelectedFile {readonly role:'arrangement'|'proposal';readonly source:FileRef&{readonly commit:string};readonly snapshotPath:string;readonly bytes:number}
export interface L3BundleSelection {
  readonly schemaVersion:1;readonly profile:'l3-room-bundle-selection-v1';readonly selectionId:string;readonly scope:'fixed-v3-plus-reviewed039-l3-evidence-only';
  readonly artistCommit:string;readonly artistTree:string;readonly inputId:string;readonly libraryId:string;readonly catalogueDigest:string;readonly sourceIndexId:string;readonly sourceLedgerDigest:string;
  readonly files:readonly BundleSelectedFile[];readonly instanceIds:readonly string[];readonly contentIds:readonly string[];readonly mateIds:readonly string[];
}
export interface L3BundleEvidence {
  readonly schemaVersion:1;readonly profile:'l3-bundle-original-evidence-v1';readonly scope:'reviewed-art-source-evidence-only';readonly evidenceId:string;readonly selection:L3BundleSelection;
  readonly files:readonly (BundleSelectedFile&{readonly utf8:string})[];readonly arrangement:Readonly<Record<string,Json>>;readonly proposal:Readonly<Record<string,Json>>;
}
export interface BundleFloor {readonly bundleFloorId:string;readonly surfaceH:number;readonly sourceEvidenceFloorId:string}
export interface BundleFloorMap {
  /** Explicit query-metre mapping; never an L3/provider index or an old RoomAssembly floor. */
  readonly localFloorId:string;readonly localSurfaceH:number;readonly bundleFloorId:string;readonly bundleSurfaceH:number;
}
export interface BundleRecipeInstance {
  readonly instanceId:string;readonly contentId:string;readonly archetypeId:string;readonly quarterTurn:0|1|2|3;readonly translation:Point;
  readonly geometryRef:FileRef;readonly visualManifestRef:FileRef&{readonly commit:string};readonly sourceForm:Archetype;readonly storyAnchorId:string;readonly floorMap:readonly BundleFloorMap[];
}
export interface BundleMateEndpoint {
  readonly instanceId:string;readonly portId:string;
  /** Outer mating plane, distinct from its supported inward approach. Both are bundle metres. */
  readonly position:Point;readonly normal:{readonly x:number;readonly y:number};readonly approachAnchorId:string;readonly approachPosition:Point;
  readonly localFloorId:string;readonly bundleFloorId:string;readonly widthM:number;readonly heightM:number;
}
export interface BundleRecipeMate {readonly mateId:string;readonly a:BundleMateEndpoint;readonly b:BundleMateEndpoint;readonly planeRelationshipChecked:true;readonly seamSupportProved:false;readonly pathProved:false}
export interface BundleSourceExit {
  readonly exitId:string;readonly passageId:string;readonly targetPassageId:string|null;readonly expression:string|null;readonly fromContentId:string|null;readonly toContentId:string|null;
  readonly kind:string;readonly classification:string;readonly conditions:readonly string[];readonly actionLabel:string|null;readonly precedingActionEffects:readonly string[];readonly source:{readonly path:string;readonly line:number};
}
export interface BundleRecipeAssociation {
  readonly sourceExitId:string;readonly originalExit:BundleSourceExit;readonly fromInstanceId:string|null;readonly toInstanceId:string|null;readonly mateId:string|null;readonly proposalRegionIds:readonly string[];
  readonly geometryStatus:'not-inspected'|'unsupported'|'unbuilt';readonly diagnosticCodes:readonly string[];readonly permissionStatus:'not-evaluated';
  /** All original effects of this passage, not a claimed action-flow evaluation. */
  readonly passageEffectIds:readonly string[];readonly sourceEntryBound:false;readonly effectsExecuted:false;
}
export interface L3BundleRecipe {
  readonly schemaVersion:1;readonly profile:typeof L3_BUNDLE_RECIPE_PROFILE;readonly scope:'selected-l3-authoring-recipe-only';readonly recipeId:string;
  readonly request:{readonly quarterTurn:0|1|2|3;readonly translation:Point};readonly selection:L3BundleSelection;readonly evidenceId:string;readonly inputId:string;readonly libraryId:string;readonly sourceLedgerDigest:string;
  readonly body:BodyProfile;readonly queryPolicy:typeof ROOM_BUNDLE_QUERY_POLICY;readonly limits:typeof ROOM_BUNDLE_LIMITS;readonly frame:'bundle-query-x-y-horizontal-h-up-metres';
  readonly floors:readonly BundleFloor[];readonly instances:readonly BundleRecipeInstance[];readonly mates:readonly BundleRecipeMate[];readonly sourceAssociations:readonly BundleRecipeAssociation[];
  readonly sourceContext:{readonly passages:SourceLedger['sourcePassages'];readonly effects:SourceLedger['sourceEffects'];readonly dynamicExits:SourceLedger['dynamicExits'];readonly originalReferences:readonly Json[];readonly sourceStateEvidence:readonly Json[];readonly originalProtectedRelations:readonly Json[]};
  readonly sourceLedger:SourceLedger;readonly physicalAliases:readonly AliasResolution[];readonly protectedRelations:readonly Relation[];
  readonly interpretation:{readonly rawArtistEvidenceUnchanged:true;readonly quarterTurns:string;readonly floorMaps:string;readonly visualScope:'manifest-reference-only'};
  readonly guarantees:{readonly originalEvidencePinned:true;readonly sourceLedgerPreserved:true;readonly matePlanesChecked:true;readonly geometryProved:false;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false;readonly campaignPlacementProved:false;readonly storyExecuted:false};
}
export function getL3BundleSelection():L3BundleSelection;
export function getL3BundleEvidence():L3BundleEvidence;
/** Complete selected recipe only: no assembled support, clearance or route proof yet. */
export function createL3BundleRecipe(options?:{quarterTurn?:0|1|2|3;translation?:Point}):L3BundleRecipe;
export function validateL3BundleRecipe(input:unknown,expectedRecipeId?:string):L3BundleRecipe;
export function encodeL3BundleRecipe(input:L3BundleRecipe,expectedRecipeId?:string):string;
export function decodeL3BundleRecipe(text:string,expectedRecipeId?:string):L3BundleRecipe;

/** Additive complete PURE bundle; the fixed recipe above remains recipe-only. */
export const L3_ROOM_BUNDLE_PROFILE:'l3-room-bundle-v1';
export interface BundleQueryProfile {readonly profileId:'ordinary-standing-square-v1'|'declared-lane-square-100-240-v1';readonly radiusM:number;readonly heightM:number}
export const ROOM_BUNDLE_QUERY_PROFILES:readonly BundleQueryProfile[];
export interface BundleWork {readonly pathChecks:number;readonly pathSegments:number;readonly coverageWork:number}
export interface L3RoomBundleOptions {readonly quarterTurn?:0|1|2|3;readonly translation?:Point;readonly queryLimits?:Partial<BundleWork>}
export interface L3RoomBundleContext {
  readonly schemaVersion:1;readonly profile:typeof L3_ROOM_BUNDLE_PROFILE;readonly contextId:string;readonly recipeId:string;readonly selectionId:string;readonly inputId:string;readonly libraryId:string;readonly sourceLedgerDigest:string;
  readonly request:L3BundleRecipe['request'];readonly body:BodyProfile;readonly queryPolicy:typeof ROOM_BUNDLE_QUERY_POLICY;readonly limits:typeof ROOM_BUNDLE_LIMITS;readonly queryLimits:BundleWork;
}
export interface BundleQueryInstance {
  readonly instanceId:string;readonly contentId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly floorMap:readonly BundleFloorMap[];
  readonly storyAnchorId:string;readonly anchors:readonly (Anchor&{readonly sourceAnchorId:string})[];readonly ports:readonly (Port&{readonly sourcePortId:string})[];readonly reservedZones:readonly (ReservedZone&{readonly sourceZoneId:string})[];
}
export interface BundleReverseId {
  readonly bundleId:string;readonly kind:'source-element'|'support'|'blocker'|'anchor'|'port'|'reservation';readonly instanceId:string;readonly archetypeId:string;readonly localId:string;readonly geometryRef:FileRef;
}
export interface BundleGeometryCandidate {
  readonly schemaVersion:1;readonly profile:'l3-bundle-geometry-candidate-v1';
  /** A label only for modified candidate inspection. Complete-bundle validation pins it. */
  readonly recipeId:string;readonly geometry:RoomGeometry;readonly instances:readonly BundleQueryInstance[];
  readonly mates:readonly {readonly mateId:string;readonly a:{readonly instanceId:string;readonly portId:string};readonly b:{readonly instanceId:string;readonly portId:string}}[];readonly reverseIds:readonly BundleReverseId[];
}
export interface BundleSegment {
  /** Query metres in the assembly frame, with square full-foot support throughout. */
  readonly from:Point;readonly to:Point;readonly bundleFloorId:string;readonly envelope:Box;readonly diagnosticCodes:readonly string[];readonly obstructionIds:readonly string[];readonly clear:boolean;
}
export interface BundlePath {
  readonly profileId:BundleQueryProfile['profileId'];readonly bundleFloorId:string;readonly points:readonly Point[];readonly segments:readonly BundleSegment[];
}
export interface BundleStoryPath extends BundlePath {
  readonly mateId:string;readonly fromInstanceId:string;readonly toInstanceId:string;readonly fromAnchorId:string;readonly toAnchorId:string;
}
export interface BundleQueryEvidence {
  readonly schemaVersion:1;readonly profile:'l3-bundle-pure-query-evidence-v1';readonly scope:'candidate-query-only';readonly fixedSourceValidated:false;readonly candidateDigest:string;readonly queryMetresFrame:'bundle-query-x-y-horizontal-h-up-metres';
  readonly limits:BundleWork;readonly work:BundleWork;readonly pads:readonly (BundleSegment&{readonly instanceId:string;readonly anchorId:string;readonly profileId:BundleQueryProfile['profileId']})[];
  readonly seams:readonly (BundlePath&{readonly mateId:string;readonly fromInstanceId:string;readonly toInstanceId:string;readonly seamPad:BundleSegment})[];readonly paths:readonly BundleStoryPath[];
  readonly unmatchedPorts:readonly {readonly instanceId:string;readonly portId:string;readonly status:'unbound';readonly sourceEntryBound:false;readonly query:BundleSegment}[];
  readonly geometryProved:true;readonly nativeProviderProved:false;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;
}
export interface BundleDiagnosticQuery extends BundleSegment {readonly work:BundleWork;readonly scope:'candidate-query-only';readonly sourceEntryBound:false}
/** Pure modified-candidate inspection does not validate fixed source identity or adopt geometry. */
export function inspectRoomBundleGeometry(candidate:unknown,limits?:Partial<BundleWork>):BundleQueryEvidence;
export function queryRoomBundleSegment(candidate:unknown,query:{from:Point;to:Point;bundleFloorId:string;profileId:BundleQueryProfile['profileId']}):BundleDiagnosticQuery;
export interface L3RoomBundle {
  readonly schemaVersion:1;readonly profile:typeof L3_ROOM_BUNDLE_PROFILE;readonly scope:'fixed-l3-pure-bundle-query-only';readonly bundleId:string;readonly context:L3RoomBundleContext;readonly recipe:L3BundleRecipe;readonly candidate:BundleGeometryCandidate;
  readonly evidence:Omit<BundleQueryEvidence,'paths'>&{readonly paths:readonly (BundleStoryPath&{readonly witnessId:string})[]};
  readonly sourceAssociations:readonly (Omit<BundleRecipeAssociation,'geometryStatus'>&{readonly geometryStatus:'proved'|'unsupported'|'unbuilt';readonly geometryWitnessIds:readonly string[]})[];
  readonly unavailableCapabilities:readonly {readonly capabilityId:string;readonly sourceExitIds:readonly string[];readonly status:'unsupported'|'unbuilt';readonly reason:string;readonly query:BundleDiagnosticQuery|null;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly effectsExecuted:false}[];
  readonly work:{readonly geometry:BundleWork;readonly capabilities:BundleWork;readonly total:BundleWork};readonly sourceRouteBindings:readonly [];readonly campaignInstances:readonly [];
  readonly guarantees:{readonly fixedSelectedGeometryValidated:true;readonly sourceLedgerPreserved:true;readonly wholeFootSupportProved:true;readonly ordinaryBodyPathsProved:true;readonly fullDeclaredLanePathsProved:true;readonly seamUnionProved:true;readonly sourcePermissionEvaluated:false;readonly sourceEntryBound:false;readonly storyExecuted:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false;readonly campaignPlacementProved:false};
}
export function getL3RoomBundleContext(options?:L3RoomBundleOptions):L3RoomBundleContext;
export function createL3RoomBundle(options?:L3RoomBundleOptions):L3RoomBundle;
export function validateL3RoomBundle(input:unknown,expectedContextId?:string):L3RoomBundle;
export function encodeL3RoomBundle(input:L3RoomBundle,expectedContextId?:string):string;
export function decodeL3RoomBundle(text:string,expectedContextId?:string):L3RoomBundle;
export type BundleStoreResult=Readonly<{ok:true;bundle:L3RoomBundle}>|Readonly<{ok:false;code:string;diagnostics:readonly {readonly code:string;readonly path:string;readonly message:string}[]}>;
export interface L3RoomBundleStore {snapshot():L3RoomBundle|null;save():string|null;generate(options?:L3RoomBundleOptions):BundleStoreResult;load(text:string):BundleStoreResult}
/**
 * persist is a trusted synchronous literal-true callback; async outcomes refuse.
 * Actual Promises are observed only when intrinsic Promise.prototype.then can
 * attach observers. Throwing/incompatible constructor or Symbol.species may
 * prevent observation: the save stays unchanged, but host-owned rejection can
 * still follow the host's unhandled-rejection policy. Unrelated asynchronous
 * work is also the callback's responsibility. No Promise is modified.
 */
export function createL3RoomBundleStore(options?:{saved?:string|null;contextId?:string;persist?:(saved:string)=>unknown}):Readonly<L3RoomBundleStore>;
