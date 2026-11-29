import type {Point,FileRef,Archetype,BodyProfile,Json,SourceLedger,AliasResolution,Relation} from './index.mjs';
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
