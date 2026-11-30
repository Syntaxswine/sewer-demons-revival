/** SDK-free fixed-v13 development models. Raw source strings require escaping at any later presentation sink. */
import type {RoomDiagnostic,RoomGeometry,MaterialProfile} from 'sewer-demons-revival/room-library';
import type {RoomTemplateBindingInput,BindingInputRef,BindingInputContext} from 'sewer-demons-revival/room-library/bindings';
import type {
 RoomBindingCatalogue,RoomBindingTemplateEvidence,RoomBindingSourceView,RoomBindingCatalogueContext,BindingCatalogueContext,
} from 'sewer-demons-revival/room-library/bindings/catalogue';

export const BINDING_REVIEW_LIMITS:Readonly<{overviewBytes:4_000_000;templateBytes:256_000;sourceBytes:256_000;referenceBytes:16_000;contextBytes:16_000}>;
export type BindingReviewRootId='TheCooling'|'TheTallowStore';
export type BindingReviewTemplateReference=RoomBindingCatalogue['templates'][number];
export type BindingReviewSourceReference=RoomBindingCatalogue['roots'][number];
export interface BindingReviewIdentity {
 readonly input:BindingInputRef;readonly catalogue:BindingInputRef;
 readonly inputContext:BindingInputContext;readonly catalogueContext:BindingCatalogueContext;
 readonly selectionId:string;readonly libraryId:string;readonly artistCommit:string;readonly artistTree:string;readonly sourceLedgerDigest:string;
}
export interface BindingReviewBase {
 readonly reviewVersion:1;readonly scope:'development-shared-template-bindings';
 readonly identity:BindingReviewIdentity;readonly sourceEvents:readonly [];
 readonly guarantees:RoomBindingCatalogue['guarantees'];readonly limitations:readonly string[];
}
export interface BindingReviewOverview extends BindingReviewBase {
 readonly kind:'overview';readonly policy:RoomBindingCatalogue['policy'];readonly sourceCoverage:RoomBindingCatalogue['sourceCoverage'];
 readonly producerCoverage:RoomBindingCatalogue['currentCoverage'];
 readonly modelCoverage:{readonly readySourceRootIds:readonly ['TheCooling','TheTallowStore'];readonly pendingSourceRootIds:readonly string[];readonly readyTemplateIds:readonly ['industrial.dry-cooling-store']};
 readonly counts:{readonly templates:number;readonly sourceRootViews:number;readonly readySourceRootModels:2;readonly pendingSourceRootModels:15;
  readonly ordinaryTemplatePaths:number;readonly checkedOrdinaryTemplatePaths:number;readonly fullOwnSideTemplateLanes:number;
  readonly sourceToPortAssociations:number;readonly fullInternalLanePaths:'not-measured'};
 readonly catalogue:{readonly reference:BindingInputRef;readonly input:BindingInputRef;readonly firstIdentity:BindingInputRef;
  readonly firstStage:RoomBindingCatalogue['firstStage'];readonly totals:RoomBindingCatalogue['totals'];
  readonly templateReferences:readonly BindingReviewTemplateReference[];
  readonly rootReferences:readonly {readonly reference:BindingReviewSourceReference;readonly modelStatus:'ready'|'pending'}[];
  readonly sourceInventory:RoomBindingCatalogue['sourceInventory']};
 readonly levels:readonly MaterialProfile[];
 readonly sourceResources:{readonly sourceLedger:RoomTemplateBindingInput['library']['sourceLedger'];
  readonly contentBindings:RoomTemplateBindingInput['library']['design']['contentBindings'];readonly aliases:RoomTemplateBindingInput['library']['aliases'];
  readonly relations:RoomTemplateBindingInput['library']['design']['relations'];readonly unresolved:RoomTemplateBindingInput['library']['design']['unresolved']};
 readonly evidence:{readonly selection:RoomTemplateBindingInput['selection'];readonly normalizations:RoomTemplateBindingInput['normalizations'];
  readonly originalFiles:readonly Omit<RoomTemplateBindingInput['originals'][number],'utf8'>[];readonly visualReferences:RoomTemplateBindingInput['visualReferences'];
  readonly queryStorage:string;readonly visualFilesAdopted:false};
}
export interface BindingReviewTemplate extends BindingReviewBase {
 readonly kind:'template';readonly identity:BindingReviewIdentity&{readonly template:BindingInputRef};
 readonly templateReference:BindingReviewTemplateReference;readonly sourceRootIds:readonly BindingReviewRootId[];
 readonly sourceForm:RoomBindingTemplateEvidence['sourceForm'];
 /** Exactly one finite public query body; original UTF-8 remains in complete input only. */
 readonly query:{readonly geometryRef:RoomBindingTemplateEvidence['geometryRef'];readonly bytes:number;readonly sha256:string;readonly geometry:RoomGeometry};
 readonly ordinaryTemplateEvidence:RoomBindingTemplateEvidence['publicReport'];readonly ordinaryBody:RoomBindingTemplateEvidence['ordinaryBody'];
 readonly aggregatePortAssociations:RoomBindingTemplateEvidence['aggregatePortAssociations'];readonly fullOwnSideLanes:RoomBindingTemplateEvidence['ownSideLanes'];
 readonly fullInternalLanePaths:RoomBindingTemplateEvidence['fullInternalLanePaths'];readonly floorContext:RoomBindingTemplateEvidence['floorContext'];
 readonly templateLimitsScope:RoomBindingTemplateEvidence['templateLimitsScope'];readonly manifestReference:RoomBindingTemplateEvidence['manifestReference'];
}
export interface BindingReviewSource extends BindingReviewBase {
 readonly kind:'source-root';
 readonly identity:BindingReviewIdentity&{readonly source:BindingInputRef;readonly sourceContext:RoomBindingSourceView['context'];readonly template:BindingInputRef};
 readonly sourceReference:BindingReviewSourceReference;readonly rootBinding:RoomBindingSourceView['rootBinding'];
 readonly colocatedStoryBindings:RoomBindingSourceView['colocatedStoryBindings'];
 /** Artwork/manifest references only; no visual bytes are adopted. */
 readonly sourceArtReferences:RoomBindingSourceView['sourceArt'];readonly sourceContext:RoomBindingSourceView['sourceContext'];
 readonly authoringSourceRecord:RoomBindingSourceView['authoringSourceRecord'];readonly templateReference:RoomBindingSourceView['templateReference'];
 readonly templateEvidence:BindingInputRef;readonly scopedPortAssociations:RoomBindingSourceView['scopedPortAssociations'];
 readonly aggregatePortAssociations:RoomBindingSourceView['aggregatePortAssociations'];readonly unboundOwnedExits:RoomBindingSourceView['unboundOwnedExits'];
 readonly floorContext:RoomBindingSourceView['floorContext'];readonly reservedZones:RoomBindingSourceView['reservedZones'];
}
export type BindingReviewView=BindingReviewOverview|BindingReviewTemplate|BindingReviewSource;
export interface BindingReviewError {readonly code:string;readonly path:string;readonly message:string;readonly diagnostics:readonly RoomDiagnostic[]}
export type BindingReviewResult<View extends BindingReviewView>=
 |{readonly ok:true;readonly view:View}
 |{readonly ok:false;readonly error:BindingReviewError;readonly view:View|null};
export interface BindingReviewOptions<View extends BindingReviewView> {
 /** Catalogue context for overview/template; selected root context for source-root. */
 readonly context?:RoomBindingCatalogueContext;
 /** Opaque fallback of the same kind. Refusal never reads/freezes its children. It grants no authentication. */
 readonly acceptedView?:View|null;
}
export function projectBindingOverview(input:unknown,catalogue:unknown,options?:BindingReviewOptions<BindingReviewOverview>):BindingReviewResult<BindingReviewOverview>;
/** Only industrial.dry-cooling-store is implemented at this checkpoint. */
export function projectBindingTemplate(input:unknown,catalogue:unknown,template:unknown,options?:BindingReviewOptions<BindingReviewTemplate>):BindingReviewResult<BindingReviewTemplate>;
/** Requested root identity is explicit. The fifteen other producer roots return model-pending. */
export function projectBindingSource(input:unknown,catalogue:unknown,contentId:string,source:unknown,options?:BindingReviewOptions<BindingReviewSource>):BindingReviewResult<BindingReviewSource>;
