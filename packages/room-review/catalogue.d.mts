/** Pure fixed-v10 development projection; no rendering, movement or source authority. */
import type {Archetype,RoomGeometry,RoomDiagnostic,MaterialProfile} from 'sewer-demons-revival/room-library';
import type {
 CatalogueContext,CataloguePolicy,MeasuredRoomCatalogueInput,MeasuredRoomCatalogueDescriptor,MeasuredRoomCatalogueLocal,
} from 'sewer-demons-revival/room-library/catalogue';

export type CatalogueLocalReference=MeasuredRoomCatalogueDescriptor['forms'][number];
export type CatalogueVisualReference=Pick<MeasuredRoomCatalogueInput['visualReferences'][number],
 'archetypeId'|'manifestRef'|'scope'|'visualFilesAdopted'>;
export interface CatalogueReviewIdentity {
 readonly context:CatalogueContext;readonly inputId:string;readonly descriptorId:string;readonly catalogueDigest:string;
 readonly sourceCommit:string;readonly artSelectionCommit:string;readonly artistCommit:string;readonly artistTree:string;
 readonly selectionAuthority:MeasuredRoomCatalogueInput['selection']['authority'];
}
export interface CatalogueReviewCampaign {
 readonly instanceCount:number;readonly sourceRouteBindingCount:number;readonly reason:string;
}
export interface CatalogueReviewFormSummary {
 readonly archetypeId:string;readonly revision:number;readonly levelIds:Archetype['levelIds'];
 /** Authored references, not an alias-resolved list of independent rooms. */
 readonly referenceContentIds:readonly string[];readonly materialRoles:readonly string[];
 readonly allowedQuarterTurns:Archetype['allowedQuarterTurns'];readonly geometryRef:Archetype['geometryRef'];
 readonly localArtifact:CatalogueLocalReference;
 readonly measurement:{readonly bounds:RoomGeometry['bounds'];readonly floors:RoomGeometry['floors'];
  readonly supportPanels:number;readonly blockers:number;readonly ports:number;readonly anchors:number;readonly reservedZones:number};
 readonly visualReference:CatalogueVisualReference;
}
export interface CatalogueReviewOverview {
 readonly reviewVersion:1;readonly scope:'development-measured-catalogue';readonly kind:'overview';
 readonly identity:CatalogueReviewIdentity;readonly policy:CataloguePolicy;
 readonly sourceCoverage:MeasuredRoomCatalogueDescriptor['sourceCoverage'];
 readonly counts:{readonly forms:number;readonly checkedBodyPaths:number;readonly checkedFullLanePaths:number;readonly ownSidePorts:number};
 readonly descriptor:{readonly artifactId:string;readonly input:MeasuredRoomCatalogueDescriptor['input'];readonly forms:readonly CatalogueLocalReference[]};
 /** Exact producer descriptor order. Local artifact bodies are supplied independently. */
 readonly forms:readonly CatalogueReviewFormSummary[];
 readonly levels:readonly (MaterialProfile&{readonly referenceContentIds:readonly string[];readonly formIds:readonly string[]})[];
 readonly evidence:{
  /** Original UTF-8 remains with the producer; metadata is enough for this overview. */
  readonly originalFiles:readonly Omit<MeasuredRoomCatalogueInput['originalFiles'][number],'utf8'>[];
  readonly normalizations:MeasuredRoomCatalogueInput['normalizations'];readonly normalizedDesignAuthoringCommit:string|null;
  readonly designEvidence:MeasuredRoomCatalogueInput['library']['design']['evidence'];
  readonly visualScope:'reference-only';readonly visualFilesAdopted:false;
 };
 readonly resources:{readonly sourceLedger:MeasuredRoomCatalogueInput['library']['sourceLedger'];
  readonly contentBindings:MeasuredRoomCatalogueInput['library']['design']['contentBindings'];
  readonly aliases:MeasuredRoomCatalogueInput['library']['aliases'];
  readonly relations:MeasuredRoomCatalogueInput['library']['design']['relations'];
  readonly unresolved:MeasuredRoomCatalogueInput['library']['design']['unresolved']};
 readonly campaign:CatalogueReviewCampaign;readonly guarantees:MeasuredRoomCatalogueDescriptor['guarantees'];readonly limitations:readonly string[];
}
export interface CatalogueReviewForm {
 readonly reviewVersion:1;readonly scope:'development-measured-catalogue';readonly kind:'selected-form';
 readonly identity:CatalogueReviewIdentity&{readonly localId:string;readonly archetypeId:string};
 readonly localArtifact:CatalogueLocalReference;readonly policy:CataloguePolicy;readonly sourceForm:Archetype;
 /** Exact finite query geometry; no UTF-8/mesh/visual resource is copied into this view. */
 readonly query:{readonly path:string;readonly sha256:string;readonly geometry:RoomGeometry};
 readonly sourceContext:MeasuredRoomCatalogueLocal['sourceContext'];readonly sourceContextDigest:string;
 /** Body/lane record arrays and each point list retain exact producer order. */
 readonly local:MeasuredRoomCatalogueLocal['local'];
 readonly comparisons:{readonly scope:'independent-proper-turn-query-evidence';readonly transforms:MeasuredRoomCatalogueLocal['transforms']};
 readonly visualReference:CatalogueVisualReference;readonly work:MeasuredRoomCatalogueLocal['work'];
 readonly guarantees:MeasuredRoomCatalogueLocal['guarantees'];readonly campaign:CatalogueReviewCampaign;readonly limitations:readonly string[];
}
export type CatalogueReviewView=CatalogueReviewOverview|CatalogueReviewForm;
export interface CatalogueReviewError {readonly code:string;readonly path:string;readonly message:string;readonly diagnostics:readonly RoomDiagnostic[]}
export type CatalogueReviewResult<View extends CatalogueReviewView>=
 |{readonly ok:true;readonly view:View}
 |{readonly ok:false;readonly error:CatalogueReviewError;readonly view:View|null};
export interface CatalogueReviewOptions<View extends CatalogueReviewView> {
 readonly context?:CatalogueContext;
 /** Opaque fallback of the same kind. Refusal returns it exactly; no child traversal/freeze. */
 readonly acceptedView?:View|null;
}
/** Public producer validates each artifact separately. Output is detached/frozen under its unchanged 8MB budget. */
export function projectCatalogueOverview(input:unknown,descriptor:unknown,options?:CatalogueReviewOptions<CatalogueReviewOverview>):CatalogueReviewResult<CatalogueReviewOverview>;
/** A producer-valid alternative local with a different descriptor artifact ID still refuses. */
export function projectCatalogueForm(input:unknown,descriptor:unknown,local:unknown,options?:CatalogueReviewOptions<CatalogueReviewForm>):CatalogueReviewResult<CatalogueReviewForm>;
