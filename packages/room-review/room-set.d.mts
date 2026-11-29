/** Pure development projection of the fixed complete reviewed six-form packet. */
import type {
 ReviewedRoomSetPacket,ReviewedRoomSetInput,ReviewedRoomSetSelection,RoomSetContext,
 RoomSetLocalForm,RoomGeometry,RoomLocalPathEvidence,Archetype,ContentBinding,
 SourceArtReference,AliasResolution,Relation,UnresolvedDesign,SourceLedger,RoomDiagnostic,MaterialProfile,
} from 'sewer-demons-revival/room-library';
export interface RoomSetComparisonForm {
 readonly archetypeId:string;readonly revision:number;
 readonly levelIds:Archetype['levelIds'];readonly referenceContentIds:readonly string[];
 readonly materialRoles:readonly string[];readonly geometryRef:Archetype['geometryRef'];
 readonly allowedQuarterTurns:Archetype['allowedQuarterTurns'];
 readonly contentBindings:readonly ContentBinding[];readonly references:readonly SourceArtReference[];
 readonly aliases:readonly AliasResolution[];readonly relations:readonly Relation[];readonly unresolved:readonly UnresolvedDesign[];
 readonly local:{
  readonly evidenceId:string;readonly frame:RoomLocalPathEvidence['frame'];readonly geometry:RoomGeometry;
  readonly anchors:RoomLocalPathEvidence['anchors'];readonly ports:RoomLocalPathEvidence['ports'];
  readonly reservedZones:Archetype['reservedZones'];
  /** Producer order and each ordered point list are preserved exactly. Numbers are per form. */
  readonly paths:readonly (RoomLocalPathEvidence['paths'][number]&{readonly recordNumber:number})[];
  readonly work:RoomLocalPathEvidence['work'];readonly diagnostics:RoomLocalPathEvidence['diagnostics'];
  readonly guarantees:RoomLocalPathEvidence['guarantees'];
 };
 readonly comparison:{
  readonly scope:'independent-quarter-turn-comparisons';readonly frame:RoomSetLocalForm['placementFrame'];
  /** Evidence floors/poses are isolated comparisons, not instances in a shared assembly. */
  readonly placements:RoomSetLocalForm['placements'];
 };
 readonly limits:readonly string[];
}
export interface RoomSetComparison {
 readonly reviewVersion:1;readonly scope:'development-room-set-comparison';
 readonly identity:{
  readonly packetId:string;readonly inputId:string;readonly selectionId:string;readonly libraryId:string;
  readonly designDigest:string;readonly catalogueDigest:string;readonly sourceIndexId:string;
  readonly sourceCommit:string;readonly artSelectionCommit:string;readonly artistCommit:string;readonly artistTree:string;
  readonly selectionAuthority:ReviewedRoomSetSelection['authority'];
 };
 readonly evidence:{
  /** Exact original-file metadata; complete UTF-8 source text remains in the producer packet. */
  readonly originalFiles:readonly Omit<ReviewedRoomSetInput['originalFiles'][number],'utf8'>[];
  readonly normalizations:ReviewedRoomSetInput['normalizations'];readonly normalizedDesignAuthoringCommit:string|null;
  readonly designEvidence:ReviewedRoomSetInput['library']['design']['evidence'];
  readonly visualScope:'reference-only';readonly visualFilesAdopted:false;
 };
 readonly bodyProfile:ReviewedRoomSetPacket['bodyProfile'];readonly forms:readonly RoomSetComparisonForm[];
 readonly levels:readonly (MaterialProfile&{readonly referenceContentIds:readonly string[];readonly formIds:readonly string[]})[];
 readonly sourceCoverage:ReviewedRoomSetPacket['sourceCoverage'];
 readonly sourceRouteCounts:Readonly<Record<'story-only'|'co-located'|'unbound',number>>;
 readonly counts:Readonly<Record<'forms'|'localPaths'|'checkedLocalPaths'|'comparisonPlacements'|'comparisonPaths'|'declaredLaneChecks'|'supportPanels'|'blockers'|'ports'|'anchors'|'reservedZones'|'originalFiles'|'visualManifests',number>>;
 readonly campaign:{readonly instanceCount:number;readonly sourceRouteBindingCount:number;readonly reason:string};
 readonly resources:{
  readonly contentBindings:readonly ContentBinding[];readonly aliases:readonly AliasResolution[];readonly relations:readonly Relation[];
  readonly unresolved:readonly UnresolvedDesign[];readonly sourceLedger:SourceLedger;
  readonly sourceRoutes:ReviewedRoomSetPacket['sourceRoutes'];readonly visualReferences:ReviewedRoomSetInput['visualReferences'];
 };
 readonly work:ReviewedRoomSetPacket['work'];readonly limits:ReviewedRoomSetPacket['limits'];
 readonly guarantees:ReviewedRoomSetPacket['guarantees'];readonly limitations:readonly string[];
}
export type RoomSetComparisonResult=
 |{readonly ok:true;readonly view:RoomSetComparison}
 |{readonly ok:false;readonly error:{readonly code:string;readonly path:string;readonly message:string;readonly diagnostics:readonly RoomDiagnostic[]};readonly view:RoomSetComparison|null};
/** Public complete-packet validation runs on every call; no mutable cache, IO, clock or RNG. */
export function projectRoomSetComparison(packet:unknown,options?:{
 readonly acceptedView?:RoomSetComparison|null;readonly context?:RoomSetContext;
}):RoomSetComparisonResult;
