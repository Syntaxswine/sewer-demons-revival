/** Complete fixed-v13 development model; all source text is inert data requiring sink escaping. */
import type {RoomGeometry,RoomDiagnostic,MaterialProfile} from 'sewer-demons-revival/room-library';
import type {RoomTemplateBindingInput,BindingInputRef} from 'sewer-demons-revival/room-library/bindings';
import type {
 RoomBindingCatalogue,RoomBindingTemplateEvidence,RoomBindingSourceView,RoomBindingCatalogueContext,
 BindingCatalogueTemplateReference,BindingCatalogueRootReference,
} from 'sewer-demons-revival/room-library/bindings/catalogue';
import type {BindingReviewIdentity} from 'sewer-demons-revival/room-review/bindings';

export const BINDING_CATALOGUE_REVIEW_LIMITS:Readonly<{overviewBytes:2_000_000;templateBytes:256_000;sourceBytes:64_000;descriptorBytes:80_000;referenceBytes:16_000;contextBytes:16_000}>;
export type CompleteBindingReviewKind='overview'|'template'|'source-root'|'descriptor';
export interface CompleteBindingReviewBase {
 readonly reviewVersion:1;readonly scope:'development-complete-binding-catalogue';readonly modelId:string;
 readonly identity:BindingReviewIdentity;readonly sourceEvents:readonly [];
 readonly guarantees:RoomBindingCatalogue['guarantees'];readonly limitations:readonly string[];
}
export interface CompleteBindingReviewCounts {
 readonly templates:number;readonly sourceRootViews:number;readonly readyTemplateModels:number;readonly readySourceRootModels:number;
 readonly ordinaryTemplatePaths:number;readonly checkedOrdinaryTemplatePaths:number;readonly fullOwnSideTemplateLanes:number;
 readonly sourceToPortAssociations:number;readonly fullInternalLanePaths:'not-measured';
}
export interface CompleteBindingReviewOverview extends CompleteBindingReviewBase {
 readonly kind:'overview';readonly policy:RoomBindingCatalogue['policy'];readonly sourceCoverage:RoomBindingCatalogue['sourceCoverage'];
 readonly producerCoverage:RoomBindingCatalogue['currentCoverage'];readonly counts:CompleteBindingReviewCounts;
 readonly modelCoverage:{readonly complete:true;readonly readyTemplateIds:readonly string[];readonly readySourceRootIds:readonly string[];readonly pendingSourceRootIds:readonly []};
 readonly catalogue:{readonly reference:BindingInputRef;readonly input:BindingInputRef;readonly firstIdentity:BindingInputRef;
  readonly firstStage:RoomBindingCatalogue['firstStage'];readonly totals:RoomBindingCatalogue['totals'];readonly templateReferences:RoomBindingCatalogue['templates'];
  readonly rootReferences:RoomBindingCatalogue['roots'];readonly sourceInventory:RoomBindingCatalogue['sourceInventory']};
 readonly levels:readonly MaterialProfile[];
 readonly sourceResources:{readonly sourceLedger:RoomTemplateBindingInput['library']['sourceLedger'];
  readonly contentBindings:RoomTemplateBindingInput['library']['design']['contentBindings'];readonly aliases:RoomTemplateBindingInput['library']['aliases'];
  readonly relations:RoomTemplateBindingInput['library']['design']['relations'];readonly unresolved:RoomTemplateBindingInput['library']['design']['unresolved']};
 readonly evidence:{readonly selection:RoomTemplateBindingInput['selection'];readonly normalizations:RoomTemplateBindingInput['normalizations'];
  readonly originalFiles:readonly Omit<RoomTemplateBindingInput['originals'][number],'utf8'>[];readonly visualReferences:RoomTemplateBindingInput['visualReferences'];
  readonly queryStorage:string;readonly visualFilesAdopted:false};
}
export interface CompleteBindingReviewTemplate extends CompleteBindingReviewBase {
 readonly kind:'template';readonly identity:BindingReviewIdentity&{readonly template:BindingInputRef};readonly templateReference:BindingCatalogueTemplateReference;
 /** Independent source roots share this report reference; no new measured paths are implied. */
 readonly sourceRootIds:readonly string[];readonly sourceForm:RoomBindingTemplateEvidence['sourceForm'];
 readonly query:{readonly geometryRef:RoomBindingTemplateEvidence['geometryRef'];readonly bytes:number;readonly sha256:string;readonly geometry:RoomGeometry};
 readonly ordinaryTemplateEvidence:RoomBindingTemplateEvidence['publicReport'];readonly ordinaryBody:RoomBindingTemplateEvidence['ordinaryBody'];
 readonly aggregatePortAssociations:RoomBindingTemplateEvidence['aggregatePortAssociations'];readonly fullOwnSideLanes:RoomBindingTemplateEvidence['ownSideLanes'];
 readonly fullInternalLanePaths:RoomBindingTemplateEvidence['fullInternalLanePaths'];readonly floorContext:RoomBindingTemplateEvidence['floorContext'];
 readonly templateLimitsScope:RoomBindingTemplateEvidence['templateLimitsScope'];readonly manifestReference:RoomBindingTemplateEvidence['manifestReference'];
}
export interface CompleteBindingReviewSource extends CompleteBindingReviewBase {
 readonly kind:'source-root';readonly identity:BindingReviewIdentity&{readonly source:BindingInputRef;readonly sourceContext:RoomBindingSourceView['context'];readonly template:BindingInputRef};
 readonly sourceReference:BindingCatalogueRootReference;readonly rootBinding:RoomBindingSourceView['rootBinding'];
 readonly colocatedStoryBindings:RoomBindingSourceView['colocatedStoryBindings'];readonly sourceArtReferences:RoomBindingSourceView['sourceArt'];
 readonly sourceContext:RoomBindingSourceView['sourceContext'];readonly authoringSourceRecord:RoomBindingSourceView['authoringSourceRecord'];
 readonly templateReference:RoomBindingSourceView['templateReference'];readonly templateEvidence:RoomBindingSourceView['templateEvidence'];
 readonly scopedPortAssociations:RoomBindingSourceView['scopedPortAssociations'];readonly aggregatePortAssociations:RoomBindingSourceView['aggregatePortAssociations'];
 readonly unboundOwnedExits:RoomBindingSourceView['unboundOwnedExits'];readonly floorContext:RoomBindingSourceView['floorContext'];readonly reservedZones:RoomBindingSourceView['reservedZones'];
}
export interface CompleteBindingModelReference<Kind extends CompleteBindingReviewKind=CompleteBindingReviewKind> {
 readonly kind:Kind;readonly modelId:string;readonly bytes:number;readonly sha256:string;
}
export interface CompleteBindingReviewDescriptor extends CompleteBindingReviewBase {
 readonly kind:'descriptor';readonly overview:CompleteBindingModelReference<'overview'>;
 readonly templates:readonly {readonly archetypeId:string;readonly producer:BindingCatalogueTemplateReference;readonly model:CompleteBindingModelReference<'template'>}[];
 readonly sourceRoots:readonly {readonly contentId:string;readonly physicalLocationId:string;readonly archetypeId:string;readonly producer:BindingCatalogueRootReference;
  readonly model:CompleteBindingModelReference<'source-root'>;readonly templateModel:CompleteBindingModelReference<'template'>}[];
 readonly counts:CompleteBindingReviewCounts;readonly sourceCoverage:RoomBindingCatalogue['sourceCoverage'];
 readonly bodyStorage:string;
}
export type CompleteBindingReviewView=CompleteBindingReviewOverview|CompleteBindingReviewTemplate|CompleteBindingReviewSource|CompleteBindingReviewDescriptor;
export interface CompleteBindingReviewError {readonly code:string;readonly path:string;readonly message:string;readonly diagnostics:readonly RoomDiagnostic[]}
export type CompleteBindingReviewResult<View extends CompleteBindingReviewView>=
 |{readonly ok:true;readonly view:View}
 |{readonly ok:false;readonly error:CompleteBindingReviewError;readonly view:View|null};
export interface CompleteBindingReviewOptions<View extends CompleteBindingReviewView> {
 /** Catalogue context for overview/template/descriptor, exact source context for source-root. */
 readonly context?:RoomBindingCatalogueContext;
 /** Opaque fallback; no prior child traversal, serialization or freezing. This grants no authority. */
 readonly acceptedView?:View|null;
}
export type CompleteBindingReviewSelection=
 |{readonly kind:'overview'}|{readonly kind:'descriptor'}
 |{readonly kind:'template';readonly archetypeId:string}
 |{readonly kind:'source-root';readonly contentId:string};
export function projectBindingCatalogueOverview(input:unknown,catalogue:unknown,options?:CompleteBindingReviewOptions<CompleteBindingReviewOverview>):CompleteBindingReviewResult<CompleteBindingReviewOverview>;
export function projectBindingCatalogueTemplate(input:unknown,catalogue:unknown,archetypeId:string,artifact:unknown,options?:CompleteBindingReviewOptions<CompleteBindingReviewTemplate>):CompleteBindingReviewResult<CompleteBindingReviewTemplate>;
/** A co-located story is retained inside its physical root, not promoted to an eighteenth root model. */
export function projectBindingCatalogueSource(input:unknown,catalogue:unknown,contentId:string,artifact:unknown,options?:CompleteBindingReviewOptions<CompleteBindingReviewSource>):CompleteBindingReviewResult<CompleteBindingReviewSource>;
/** Builds/hashes/discards one body at a time and returns only bounded references. */
export function projectBindingCatalogueDescriptor(input:unknown,catalogue:unknown,options?:CompleteBindingReviewOptions<CompleteBindingReviewDescriptor>):CompleteBindingReviewResult<CompleteBindingReviewDescriptor>;
/** Candidate is captured once, then compared to the complete fixed reconstruction for the explicit selection. No caller reseal is sufficient. */
export function validateBindingCatalogueReview(input:unknown,catalogue:unknown,selection:CompleteBindingReviewSelection,candidate:unknown,options?:CompleteBindingReviewOptions<CompleteBindingReviewView>):CompleteBindingReviewResult<CompleteBindingReviewView>;
