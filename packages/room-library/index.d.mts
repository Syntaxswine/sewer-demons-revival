/** C6 pure data boundary. Test-only geometry is never accepted A5 geometry. */
import type {RunOvermap} from '../campaign/index.js';
export type LevelId = 'L1'|'L2'|'L3'|'L4'|'L5'|'L6'|'L7'|'L8'|'L9';
export type Json = null|boolean|number|string|readonly Json[]|{readonly [key:string]:Json};
export interface Point {readonly x:number;readonly y:number;readonly h:number}
export interface Box {readonly min:Point;readonly max:Point}
export interface FileRef {readonly path:string;readonly sha256:string}
export interface MaterialProfile {readonly levelId:LevelId;readonly profileId:string;readonly label:string;readonly roles:readonly string[]}
export interface BodyProfile {readonly bodyProfileId:'human-standing-175-v1';readonly heightM:1.75;readonly radiusM:0.25;readonly speedMps:2.4;readonly footprintM:{readonly x:0.5;readonly y:0.5}}
export interface Support {readonly id:string;readonly floorId:string;readonly surfaceH:number;readonly bounds:Box;readonly sourceIds:readonly string[]}
export interface Blocker {readonly id:string;readonly bounds:Box;readonly sourceIds:readonly string[]}
export interface RoomGeometry {
  readonly schemaVersion:1;readonly profile:'room-aabb-flat-v1';readonly units:'metres';readonly frame:'x-y-horizontal-h-up';
  readonly bounds:Box;readonly floors:readonly {readonly floorId:string;readonly surfaceH:number}[];
  readonly sourceElements:readonly {readonly sourceId:string;readonly kind:'mesh'|'construction'}[];
  readonly supports:readonly Support[];readonly blockers:readonly Blocker[];
}
export interface Port {
  readonly portId:string;readonly kind:'walk'|'authored-route'|'capability-boundary';readonly position:Point;
  readonly normal:{readonly x:number;readonly y:number};
  /** Guaranteed usable lane, which may be narrower than the measured doorway. */
  readonly clearWidthM:number;readonly clearHeightM:number;
  /** position is the outer mating plane; approachAnchorId is an inward landing. */
  readonly supportId:string|null;readonly approachAnchorId:string|null;
}
export interface Anchor {
  readonly anchorId:string;readonly role:'standing'|'story'|'encounter'|'landmark'|'item-reserved';
  readonly position:Point;readonly supportId:string|null;
}
/** contents is always empty; reserved zones confer no items or effects. */
export interface ReservedZone {readonly zoneId:string;readonly role:'item-reserved'|'encounter-reserved'|'clearance-reserved';readonly bounds:Box;readonly contents:readonly []}
export interface Archetype {
  readonly archetypeId:string;readonly revision:number;readonly levelIds:readonly LevelId[];readonly referenceContentIds:readonly string[];
  readonly geometryRef:FileRef;readonly allowedQuarterTurns:readonly (0|1|2|3)[];readonly materialRoles:readonly string[];
  readonly ports:readonly Port[];readonly anchors:readonly Anchor[];readonly reservedZones:readonly ReservedZone[];readonly limits:readonly string[];
}
export interface ContentBinding {
  readonly contentId:string;readonly passageIds:readonly string[];readonly physicalLocationId:string;readonly archetypeId:string|null;
  readonly status:'archetype'|'co-located'|'protected-native'|'requires-special';readonly reason:string;
  readonly storyAnchorId:string|null;
  /** This source-to-port association is separate from a reusable generic port. */
  readonly portBindings:readonly {readonly sourceExitId:string;readonly portId:string}[];
}
export interface Relation {
  readonly relationId:string;readonly kind:'co-location'|'adjacency'|'ordering'|'return-side'|'blocked-face'|'protected-bundle';
  readonly contentIds:readonly string[];readonly passageIds:readonly string[];readonly evidence:string;
}
export interface UnresolvedDesign {readonly unresolvedId:string;readonly contentIds:readonly string[];readonly sourceExitIds:readonly string[];readonly code:string;readonly reason:string}
export interface DesignCatalogue {
  readonly schemaVersion:1;readonly profile:'room-archetypes-v1';readonly libraryVersion:string;
  /** Existing packages/campaign CONTENT_DIGEST, not a design-body self-hash. */
  readonly catalogueDigest:string;readonly artSelectionCommit:string;
  readonly evidence:{readonly kind:'test-only'|'authored-candidate';readonly label:string;readonly authoringCommit:string|null};
  readonly materialProfiles:readonly MaterialProfile[];readonly archetypes:readonly Archetype[];
  readonly contentBindings:readonly ContentBinding[];readonly relations:readonly Relation[];readonly unresolved:readonly UnresolvedDesign[];
}
export interface AliasResolution {readonly contentId:string;readonly declaredPhysicalLocationId:string;readonly physicalLocationId:string;readonly chain:readonly string[]}
export interface SourceArtReference {
  readonly contentId:string;readonly levelId:LevelId;readonly passageIds:readonly string[];readonly physicalLocationId:string;
  readonly version:number;readonly image:FileRef;readonly record:FileRef;
  readonly source:Readonly<Record<string,Json>>;readonly interpretationLimits:readonly string[];
}
export interface SourceLedger {
  readonly catalogueDigest:string;readonly sourceCommit:string;readonly artSelectionCommit:string;readonly sourceIndexId:string;
  readonly artReferences:readonly SourceArtReference[];
  readonly passageDispositions:readonly Readonly<Record<string,Json>>[];
  readonly sourcePassages:readonly Readonly<Record<string,Json>>[];
  readonly sourceExits:readonly Readonly<Record<string,Json>>[];
  readonly sourceEffects:readonly Readonly<Record<string,Json>>[];
  readonly dynamicExits:readonly Readonly<Record<string,Json>>[];
  readonly generationPolicyDigest:string;readonly protectedBundles:readonly (readonly string[])[];
}
export interface RoomLibrary {
  readonly schemaVersion:1;readonly profile:'validated-room-library-v1';readonly libraryId:string;
  readonly design:DesignCatalogue;readonly sourceLedger:SourceLedger;readonly aliases:readonly AliasResolution[];
  /** Exact UTF-8 bytes are retained as text so geometry hashes restore exactly. */
  readonly geometryFiles:readonly {readonly path:string;readonly sha256:string;readonly utf8:string;readonly geometry:RoomGeometry}[];
}
export interface RoomDiagnostic {readonly code:string;readonly path:string;readonly message:string;readonly placeId?:string;readonly routeId?:string}
export interface Instance {
  readonly instanceId:string;readonly levelId:LevelId;readonly archetypeId:string;readonly geometryRef:FileRef;
  readonly physicalLocationId:string;readonly position:Point;readonly quarterTurn:0|1|2|3;readonly bounds:Box;
  readonly chunkId:string;readonly floorBindings:readonly {readonly localFloorId:string;readonly assemblyFloorId:string;readonly elevationM:number}[];
}
export interface PlaceBinding {
  readonly placeId:string;readonly contentId:string;readonly passageIds:readonly string[];readonly physicalLocationId:string;
  readonly instanceId:string|null;readonly storyAnchorId:string|null;readonly status:'bound'|'unbound';readonly diagnosticCodes:readonly string[];
}
export interface RouteBinding {
  readonly routeId:string;readonly sourceExitId:string|null;readonly generatedProvenance:Readonly<Record<string,Json>>|null;
  readonly fromPlaceId:string;readonly toPlaceId:string;readonly kind:'physical'|'story';readonly gateId:string|null;
  readonly conditions:readonly string[];readonly precedingActionEffects:readonly string[];readonly direction:'directed';
  readonly status:'bound'|'co-located'|'story-only'|'unbound';
  readonly fromInstanceId:string|null;readonly toInstanceId:string|null;readonly fromPortId:string|null;readonly toPortId:string|null;
  /** Transformed assembly query metres {x,y,h}, from/to story-anchor endpoints.
   * Both endpoint instances share a chunk; no cross-chunk/height/story path is invented.
   * Conservative square-body query witness only; never a source-entry trigger. */
  readonly geometryPath:readonly Point[];readonly physicalFloorId:string|null;
  readonly diagnosticCodes:readonly string[];
}
export interface AssemblyChunk {
  readonly chunkId:string;readonly instanceIds:readonly string[];readonly bounds:Box;
  readonly floors:readonly {readonly floorId:string;readonly elevationM:number}[];
}
export interface RoomAssembly {
  /** All transformed poses, paths and chunk bounds use x/y horizontal, h up, metres.
   * physicalFloorId resolves a common AssemblyChunk.floor, never a narrative layer
   * or shell-local floor. Source world.layout is never converted to these metres. */
  readonly schemaVersion:1;readonly profile:'room-assembly-v1';readonly assemblyId:string;readonly worldId:string;readonly seed:string;
  readonly libraryId:string;readonly assemblerVersion:string;readonly bodyProfileId:'human-standing-175-v1';
  readonly scope:'test-only'|'authored-candidate';readonly limits:{readonly attemptLimit:number;readonly extentM:number;readonly pathCheckLimit:number};
  readonly instances:readonly Instance[];readonly placeBindings:readonly PlaceBinding[];readonly routeBindings:readonly RouteBinding[];
  readonly chunks:readonly AssemblyChunk[];readonly sourceLedger:SourceLedger;readonly diagnostics:readonly RoomDiagnostic[];
  readonly guarantees:{readonly sourceLedgerPreserved:true;readonly nativeProviderProved:false;readonly authoredGameplayProved:false};
}
export type CampaignWorld=Readonly<RunOvermap>;
export class RoomLibraryError extends TypeError {readonly code:string;readonly path:string;readonly diagnostics:readonly RoomDiagnostic[]}
export const ROOM_BODY_PROFILE:BodyProfile;
export const ROOM_LIMITS:Readonly<Record<string,number>>;
export function canonicalRoomData(value:unknown):string;
export function digestRoomData(value:unknown):string;
export function validateRoomGeometry(value:unknown):RoomGeometry;
export const roomSourceIndex:Readonly<{schemaVersion:1;profile:'room-source-index-v1';artSelectionCommit:string;artSelectionTree:string;selectionCommit:string;selectionGitBytesSHA256:string;coverage:FileRef;catalogueDigest:string;originalSourceCommit:string;artReferences:readonly SourceArtReference[];passageDispositions:readonly Readonly<Record<string,Json>>[]}>;
export const sourceIndexId:string;
export const sourceLedger:SourceLedger;
export function resolvePhysicalLocations(bindings:readonly {readonly contentId:string;readonly physicalLocationId:string}[]):readonly AliasResolution[];
export function createRoomLibrary(design:unknown,geometryFiles:Readonly<Record<string,string|Uint8Array>>):RoomLibrary;
export function validateRoomLibrary(value:unknown):RoomLibrary;
export type AssemblyResult = {readonly ok:true;readonly assembly:RoomAssembly}|{readonly ok:false;readonly code:string;readonly diagnostics:readonly RoomDiagnostic[]};
export const ASSEMBLER_VERSION:string;
export interface AssemblyInputs {readonly world:CampaignWorld;readonly library:RoomLibrary}
export interface AssemblyOptions {readonly seed:string;readonly attemptLimit?:number;readonly extentM?:number}
export function assembleCampaignRooms(options:AssemblyInputs&AssemblyOptions):RoomAssembly;
/** Verify retained complete geometry and bindings against these exact inputs. */
export function validateRoomAssembly(value:unknown,inputs:AssemblyInputs):RoomAssembly;
export function encodeRoomAssembly(value:unknown,inputs:AssemblyInputs):string;
export function decodeRoomAssembly(text:string,inputs:AssemblyInputs):RoomAssembly;
export function createRoomAssemblyStore(options:AssemblyInputs&{readonly assembly?:RoomAssembly|null;readonly persist?:(completeSave:string)=>boolean}):Readonly<{
  snapshot:()=>RoomAssembly|null;save:()=>string|null;generate:(options:AssemblyOptions)=>AssemblyResult;load:(text:string)=>AssemblyResult;
}>;
export interface ReviewedSourceFile {
  readonly role:'selection'|'design'|'query'|'visual-manifest';readonly archetypeId?:string;
  readonly source:FileRef&{readonly commit:string};readonly snapshotPath:string;readonly bytes:number;
}
export interface ReviewedRoomSelection {
  readonly schemaVersion:1;readonly profile:'room-reviewed-selection-v1';readonly selectionId:string;
  readonly authority:FileRef&{readonly commit:string};readonly artistCommit:string;readonly artistTree:string;readonly sourceIndexId:string;
  readonly files:readonly ReviewedSourceFile[];readonly evidenceReferences:readonly Readonly<Record<string,Json>>[];
  readonly normalizations:readonly {readonly path:'/design/evidence/authoringCommit';readonly from:null;readonly to:string;readonly reason:string}[];
  readonly scope:string;
}
export interface ReviewedRoomInput {
  readonly schemaVersion:1;readonly profile:'reviewed-room-input-v1';readonly scope:'reviewed-query-input-only';readonly inputId:string;
  readonly selection:ReviewedRoomSelection;readonly originalFiles:readonly (ReviewedSourceFile&{readonly utf8:string})[];
  readonly normalizations:ReviewedRoomSelection['normalizations'];readonly library:RoomLibrary;
  readonly visualReferences:readonly {readonly archetypeId:string;readonly manifestRef:FileRef&{readonly commit:string};readonly manifest:Readonly<Record<string,Json>>;readonly scope:'reference-only';readonly visualFilesAdopted:false}[];
  readonly guarantees:{readonly originalInputBytesPinned:true;readonly visualManifestReferenced:true;readonly visualFilesAdopted:false;readonly nativeProviderProved:false;readonly authoredGameplayProved:false};
}
export interface RoomLocalPathEvidence {
  readonly schemaVersion:1;readonly profile:'room-local-path-evidence-v1';readonly scope:'conservative-query-only';readonly evidenceId:string;
  /** Local source-query metres, not campaign coordinates or SDK solver motion. */
  readonly frame:'archetype-local-x-y-horizontal-h-up-metres';readonly libraryId:string;readonly archetypeId:string;readonly geometryRef:FileRef;readonly bodyProfileId:'human-standing-175-v1';
  readonly anchors:readonly (Anchor&{readonly bodyReady:boolean})[];
  readonly paths:readonly {readonly fromAnchorId:string;readonly toAnchorId:string;readonly status:'checked'|'unbound';readonly localFloorId:string|null;readonly points:readonly Point[];readonly diagnosticCodes:readonly string[]}[];
  /** Own-side lane readiness does not provide an outboard landing or source exit. */
  readonly ports:readonly (Port&{readonly ownSideLaneReady:boolean;readonly isolatedPlaneBodyReady:boolean;readonly sourceEntryBound:false;readonly sourceExitIds:readonly string[]})[];
  readonly diagnostics:readonly RoomDiagnostic[];readonly work:{readonly pathChecks:number;readonly pathCheckLimit:number};
  readonly guarantees:{readonly localQueryPathsOnly:true;readonly campaignPlacementProved:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export const reviewedRoomSelection:ReviewedRoomSelection;
/** Pure pinned-byte constructor. Keys are original source paths in selection.files. */
export function createReviewedRoomInput(files:Readonly<Record<string,string|Uint8Array>>):ReviewedRoomInput;
/** Read only the shipped frozen selection snapshots; no Git or visual-file import. */
export function getReviewedRoomInput():ReviewedRoomInput;
export function validateReviewedRoomInput(value:unknown):ReviewedRoomInput;
export function inspectRoomPaths(library:RoomLibrary,archetypeId:string):RoomLocalPathEvidence;
/** Opt-in C6.5 selection; the legacy single-vault selection is unchanged. */
export interface ReviewedRoomSetSelection {
  readonly schemaVersion:1;readonly profile:'room-reviewed-set-selection-v1';readonly selectionId:string;
  readonly authority:FileRef&{readonly commit:string};readonly artistCommit:string;readonly artistTree:string;
  readonly catalogueDigest:string;readonly sourceIndexId:string;readonly files:readonly ReviewedSourceFile[];
  readonly expected:{readonly designDigest:string;readonly libraryId:string;readonly counts:Readonly<Record<string,number>>};
  readonly normalizations:ReviewedRoomSelection['normalizations'];
  readonly example:{readonly archetypeId:string;readonly snapshotPath:string;readonly sha256:string};readonly scope:string;
}
export interface ReviewedRoomSetExample {
  readonly schemaVersion:1;readonly profile:'room-set-interface-example-v1';readonly scope:'actual-form-interface-only';
  readonly exampleId:string;readonly selectionId:string;readonly sourceDesign:FileRef&{readonly commit:string};
  readonly archetype:Archetype;readonly contentBinding:ContentBinding;readonly unresolved:readonly UnresolvedDesign[];
  readonly geometryFile:{readonly path:string;readonly sha256:string;readonly utf8:string;readonly geometry:RoomGeometry};
  readonly guarantees:{readonly completeSetValidated:false;readonly campaignPlacementProved:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export const reviewedRoomSetSelection:ReviewedRoomSetSelection;
export function getReviewedRoomSetExample():ReviewedRoomSetExample;
export interface ReviewedRoomSetInput {
  readonly schemaVersion:1;readonly profile:'reviewed-room-set-input-v1';readonly scope:'six-individual-query-inputs-only';readonly inputId:string;
  readonly selection:ReviewedRoomSetSelection;readonly originalFiles:readonly (ReviewedSourceFile&{readonly utf8:string})[];
  readonly normalizations:ReviewedRoomSelection['normalizations'];readonly library:RoomLibrary;
  readonly visualReferences:ReviewedRoomInput['visualReferences'];
  readonly guarantees:{readonly originalInputBytesPinned:true;readonly sourceLedgerPreserved:true;readonly visualManifestReferenced:true;readonly visualFilesAdopted:false;readonly campaignPlacementProved:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly authoredGameplayProved:false};
}
export interface RoomSetLocalForm {
  readonly archetypeId:string;readonly geometryRef:FileRef;readonly local:RoomLocalPathEvidence;
  readonly placementFrame:'derived-query-evidence-x-y-horizontal-h-up-metres';
  /** Independent rotated comparison placements. These are NOT campaign instances,
   * a connected arrangement, native floor IDs or source-entry authority. */
  readonly placements:readonly {
    readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly determinant:1;readonly geometryDigest:string;readonly bounds:Box;
    readonly floorMapping:readonly {readonly localFloorId:string;readonly evidenceFloorId:string;readonly localSurfaceH:number;readonly surfaceH:number}[];
    readonly paths:readonly {readonly fromAnchorId:string;readonly toAnchorId:string;readonly evidenceFloorId:string;readonly points:readonly Point[]}[];
    readonly lanes:readonly {readonly portId:string;readonly evidenceFloorId:string;readonly plane:Point;readonly normal:{readonly x:number;readonly y:number};readonly approachAnchorId:string;readonly approach:Point;readonly clearWidthM:number;readonly clearHeightM:number;readonly ownSideEnvelope:Box;readonly fullDeclaredLaneChecked:true;readonly sourceEntryBound:false}[];
    readonly pathChecks:number;
  }[];
}
export interface RoomSetContext {readonly selectionId:string;readonly libraryId:string}
export interface RoomSetPacketOptions {readonly pathCheckLimit?:number}
export interface ReviewedRoomSetPacket {
  readonly schemaVersion:1;readonly profile:'reviewed-room-set-packet-v1';readonly scope:'six-local-query-forms-only';readonly packetId:string;
  readonly context:RoomSetContext;readonly bodyProfile:BodyProfile;readonly limits:{readonly bytes:8000000;readonly pathCheckLimit:number};
  readonly input:ReviewedRoomSetInput;readonly forms:readonly RoomSetLocalForm[];
  readonly sourceCoverage:Readonly<{catalogueDigest:string;sourceIndexId:string;levelIds:readonly LevelId[];artReferences:number;passageDispositions:number;contentBindings:number;directAliases:number;protectedRelations:number;sourceExits:number;sourceEffects:number;dynamicExits:number}>;
  /** Every original exit remains in input.library.sourceLedger with its conditions
   * and effects. These status records grant no source-entry or geometric route. */
  readonly sourceRoutes:readonly {readonly sourceExitId:string;readonly fromContentId:string|null;readonly toContentId:string|null;readonly status:'story-only'|'co-located'|'unbound';readonly sourceEntryBound:false;readonly diagnosticCodes:readonly string[];readonly unresolvedIds:readonly string[]}[];
  readonly work:{readonly pathChecks:number};readonly campaignInstances:readonly [];readonly sourceRouteBindings:readonly [];
  readonly guarantees:{readonly originalInputsRetained:true;readonly sourceLedgerPreserved:true;readonly localQueryEvidenceChecked:true;readonly artistArrangementAdopted:false;readonly campaignPlacementProved:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false;readonly authoredGameplayProved:false};
}
export function createReviewedRoomSetInput(files:Readonly<Record<string,string|Uint8Array>>):ReviewedRoomSetInput;
export function getReviewedRoomSetInput():ReviewedRoomSetInput;
export function validateReviewedRoomSetInput(value:unknown):ReviewedRoomSetInput;
export function createReviewedRoomSetPacket(input:ReviewedRoomSetInput,options?:RoomSetPacketOptions):ReviewedRoomSetPacket;
export function validateReviewedRoomSetPacket(value:unknown,context?:RoomSetContext):ReviewedRoomSetPacket;
export function encodeReviewedRoomSetPacket(value:unknown,context?:RoomSetContext):string;
export function decodeReviewedRoomSetPacket(text:string,context?:RoomSetContext):ReviewedRoomSetPacket;
export type RoomSetResult={readonly ok:true;readonly packet:ReviewedRoomSetPacket}|{readonly ok:false;readonly code:string;readonly diagnostics:readonly RoomDiagnostic[]};
export function createReviewedRoomSetStore(options?:{readonly saved?:string|null;readonly context?:RoomSetContext;readonly persist?:(completeSave:string)=>boolean}):Readonly<{
  snapshot:()=>ReviewedRoomSetPacket|null;save:()=>string|null;generate:(options?:RoomSetPacketOptions)=>RoomSetResult;load:(text:string)=>RoomSetResult;
}>;
