import type {Archetype,ContentBinding,UnresolvedDesign,FileRef,RoomGeometry,RoomLibrary,BodyProfile,Point,Box,SourceLedger,Relation,RoomDiagnostic} from './index.mjs';
export interface CatalogueFile {
  readonly role:'selection'|'design'|'query'|'visual-manifest';readonly archetypeId?:string;
  readonly source:FileRef&{readonly commit:string};readonly snapshotPath:string;readonly bytes:number;
}
export interface MeasuredRoomCatalogueSelection {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-selection-v1';readonly selectionId:string;
  readonly authority:FileRef&{readonly commit:string};readonly artistCommit:string;readonly artistTree:string;
  readonly catalogueDigest:string;readonly sourceIndexId:string;readonly files:readonly CatalogueFile[];
  readonly expected:{readonly designDigest:string;readonly libraryId:string;readonly libraryBytes:number;readonly counts:Readonly<Record<string,number>>};
  readonly normalizations:readonly {readonly path:'/design/evidence/authoringCommit';readonly from:null;readonly to:string;readonly reason:string}[];
  readonly example:{readonly archetypeId:'service-run.daylight-grate-gallery';readonly snapshotPath:string;readonly sha256:string};readonly scope:string;
}
export interface MeasuredRoomCatalogueExample {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-example-v1';readonly scope:'actual-gallery-interface-only';readonly exampleId:string;readonly selectionId:string;
  readonly sourceDesign:FileRef&{readonly commit:string};readonly archetype:Archetype;readonly contentBindings:readonly ContentBinding[];readonly unresolved:readonly UnresolvedDesign[];
  readonly geometryFile:FileRef&{readonly commit:string;readonly utf8:string;readonly geometry:RoomGeometry};
  readonly guarantees:{readonly completeCatalogueValidated:false;readonly localCatalogueEvidenceComplete:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export const measuredRoomCatalogueSelection:MeasuredRoomCatalogueSelection;
export function getMeasuredRoomCatalogueExample():MeasuredRoomCatalogueExample;
export interface CatalogueContext {
  readonly selectionId:string;readonly libraryId:string;readonly sourceIndexId:string;readonly designDigest:string;readonly originalFilesDigest:string;readonly policyDigest:string;readonly contextId:string;
}
export interface CataloguePolicy {
  readonly profile:'measured-catalogue-query-v1';readonly queryPolicy:'strict-square-aabb-local-v1';readonly body:BodyProfile;
  readonly limits:Readonly<Record<string,number>>;readonly visualScope:'manifest-reference-only';readonly sourcePermission:'not-evaluated';
}
export interface MeasuredRoomCatalogueInput {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-input-v1';readonly artifactId:string;readonly context:CatalogueContext;readonly policy:CataloguePolicy;
  readonly selection:MeasuredRoomCatalogueSelection;readonly normalizations:MeasuredRoomCatalogueSelection['normalizations'];readonly originalFiles:readonly (CatalogueFile&{readonly utf8:string})[];
  readonly library:RoomLibrary;readonly visualReferences:readonly {readonly archetypeId:string;readonly manifestRef:FileRef&{readonly commit:string};readonly manifest:Readonly<Record<string,import('./index.mjs').Json>>;readonly scope:'reference-only';readonly visualFilesAdopted:false}[];
  readonly guarantees:{readonly originalBytesRetained:true;readonly sourceLedgerPreserved:true;readonly visualFilesAdopted:false;readonly sourcePermissionEvaluated:false;readonly sourceEffectsExecuted:false;readonly campaignPlacementProved:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export interface CatalogueLocalPath {
  readonly fromAnchorId:string;readonly toAnchorId:string;readonly status:'checked'|'unbound';readonly localFloorId:string|null;readonly points:readonly Point[];readonly diagnosticCodes:readonly string[];
}
export interface CatalogueLaneProfile {readonly widthM:number;readonly heightM:number;readonly footprint:'conservative-square'}
export interface CatalogueSourceContext {
  readonly contentBindings:readonly ContentBinding[];readonly aliases:RoomLibrary['aliases'];readonly sourceExits:SourceLedger['sourceExits'];readonly sourceEffects:SourceLedger['sourceEffects'];readonly dynamicExits:SourceLedger['dynamicExits'];readonly relations:readonly Relation[];readonly unresolved:readonly UnresolvedDesign[];
}
export interface CatalogueQueryTransform {
  readonly quarterTurn:0|1|2|3;readonly translation:Point;readonly determinant:1;readonly frame:'independent-query-evidence-x-y-horizontal-h-up-metres';
  /** Each mapping is local to this independent query comparison, never a common world/provider floor. */
  readonly floorMapping:readonly {readonly localFloorId:string;readonly queryFloorId:string;readonly localSurfaceH:number;readonly querySurfaceH:number}[];
  readonly bounds:Box;readonly geometryDigest:string;readonly transformedForm:Archetype;
  readonly ordinaryPaths:readonly {readonly fromAnchorId:string;readonly toAnchorId:string;readonly queryFloorId:string;readonly points:readonly Point[]}[];
  readonly fullLanePaths:CatalogueQueryTransform['ordinaryPaths'];
  readonly lanes:readonly {readonly portId:string;readonly sourceExitIds:readonly string[];readonly queryFloorId:string;readonly ownSideEnvelope:Box;readonly fullDeclaredLaneChecked:true;readonly sourceEntryBound:false}[];
}
export interface MeasuredRoomCatalogueLocal {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-local-v1';readonly artifactId:string;readonly context:CatalogueContext;readonly policy:CataloguePolicy;readonly inputId:string;
  readonly archetypeId:string;readonly sourceForm:Archetype;readonly queryFile:{readonly path:string;readonly sha256:string;readonly utf8:string;readonly geometry:RoomGeometry};readonly sourceContext:CatalogueSourceContext;readonly sourceContextDigest:string;
  readonly local:{readonly frame:'shell-local-x-y-horizontal-h-up-metres';readonly anchors:readonly (Archetype['anchors'][number]&{readonly ordinaryBodyReady:boolean})[];readonly ordinaryPaths:readonly CatalogueLocalPath[];readonly laneProfile:CatalogueLaneProfile|null;readonly fullLanePaths:readonly CatalogueLocalPath[];
    readonly ports:readonly (Archetype['ports'][number]&{readonly sourceExitIds:readonly string[];readonly ownSideLaneReady:boolean;readonly isolatedPlaneBodyReady:boolean;readonly sourceEntryBound:false})[]};
  readonly transforms:readonly CatalogueQueryTransform[];readonly work:{readonly pathChecks:number;readonly pathCheckLimit:number};
  readonly guarantees:{readonly ordinaryAndDeclaredLaneSeparate:true;readonly strictFiniteSupport:true;readonly sourcePermissionEvaluated:false;readonly sourceEffectsExecuted:false;readonly nativeProviderProved:false;readonly campaignPlacementProved:false;readonly renderedGeometryProved:false};
}
export interface MeasuredRoomCatalogueDescriptor {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-descriptor-v1';readonly artifactId:string;readonly context:CatalogueContext;readonly policy:CataloguePolicy;
  readonly input:{readonly artifactId:string;readonly bytes:number;readonly sha256:string};
  readonly forms:readonly {readonly archetypeId:string;readonly artifactId:string;readonly bytes:number;readonly sha256:string;readonly geometryRef:FileRef;readonly sourceContextDigest:string;readonly localFloors:RoomGeometry['floors'];readonly ordinaryPaths:number;readonly fullLanePaths:number;readonly declaredLane:CatalogueLaneProfile|null;readonly ownSidePorts:number;readonly pathChecks:number}[];
  readonly sourceCoverage:{readonly artReferences:number;readonly passageDispositions:number;readonly sourceExits:number;readonly sourceEffects:number;readonly rootResolutionRecords:number;readonly directAliases:number;readonly physicalRoots:number;readonly protectedRelations:number;readonly levelIds:readonly import('./index.mjs').LevelId[]};
  readonly campaignInstances:readonly [];readonly sourceRouteBindings:readonly [];
  readonly guarantees:{readonly completeCatalogueValidated:true;readonly localCatalogueEvidenceComplete:true;readonly independentShellsOnly:true;readonly sourceLedgerPreserved:true;readonly sourcePermissionEvaluated:false;readonly sourceEffectsExecuted:false;readonly campaignPlacementProved:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export type MeasuredRoomCatalogueArtifact=MeasuredRoomCatalogueInput|MeasuredRoomCatalogueLocal|MeasuredRoomCatalogueDescriptor;
export const MEASURED_ROOM_CATALOGUE_POLICY:CataloguePolicy;
export const measuredRoomCatalogueContext:CatalogueContext;
/** Exactly the selected raw UTF8 files. Native Uint8Array spans (including Buffer)
 * use intrinsic length/copy, ignoring metadata/constructor/iterator shadows.
 * Proxy/prototype imitations and a pre-normalized design refuse. */
export function createMeasuredRoomCatalogueInput(files:Readonly<Record<string,string|Uint8Array>>):MeasuredRoomCatalogueInput;
export function getMeasuredRoomCatalogueInput():MeasuredRoomCatalogueInput;
export function validateMeasuredRoomCatalogueInput(input:unknown,expectedContext?:CatalogueContext):MeasuredRoomCatalogueInput;
export function createMeasuredRoomCatalogueLocal(archetypeId:string,options?:{readonly pathCheckLimit?:number}):MeasuredRoomCatalogueLocal;
export function createMeasuredRoomCatalogueDescriptor():MeasuredRoomCatalogueDescriptor;
export function validateMeasuredRoomCatalogueArtifact(input:unknown,expectedContext?:CatalogueContext):MeasuredRoomCatalogueArtifact;
export function encodeMeasuredRoomCatalogueArtifact(input:unknown,expectedContext?:CatalogueContext):string;
export function decodeMeasuredRoomCatalogueArtifact(text:string,expectedContext?:CatalogueContext):MeasuredRoomCatalogueArtifact;
export type CatalogueAcceptance=Readonly<{ok:true;artifact:MeasuredRoomCatalogueArtifact}>|Readonly<{ok:false;code:string;diagnostics:readonly RoomDiagnostic[]}>;
/** One complete bounded artifact at a time; descriptor references separately bounded input/local files. No callback. */
export function createMeasuredRoomCatalogueStore(options?:{readonly saved?:string|null;readonly context?:CatalogueContext}):Readonly<{snapshot():MeasuredRoomCatalogueArtifact|null;save():string|null;load(text:string):CatalogueAcceptance;accept(value:unknown):CatalogueAcceptance}>;
