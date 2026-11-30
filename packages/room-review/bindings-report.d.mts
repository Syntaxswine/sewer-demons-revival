/** FIRST offline development report. Source strings are data, with no execution or permission. */
import type {RoomDiagnostic} from 'sewer-demons-revival/room-library';
import type {BindingCatalogueContext} from 'sewer-demons-revival/room-library/bindings/catalogue';
import type {CompleteBindingReviewOverview,CompleteBindingReviewTemplate,CompleteBindingReviewSource} from 'sewer-demons-revival/room-review/bindings/catalogue';
import type {BindingReviewIdentity} from 'sewer-demons-revival/room-review/bindings';
export const SHARED_BINDING_REPORT_LIMITS:Readonly<{artifactBytes:4_000_000;referenceBytes:32_000;resourceBytes:2_000_000;totalResourceBytes:2_500_000;maximumResources:12;titleBytes:256;contextBytes:16_000}>;
export type SharedBindingReportPath='index.html'|'template.html'|'cooling.html'|'tallow.html'|'report.css'|'shared-template.svg'|'layout.json'|'report.json'|'data/overview.json'|'data/template.json'|'data/cooling.json'|'data/tallow.json';
export interface SharedBindingReportModels {
 readonly overview:unknown;readonly template:unknown;readonly cooling:unknown;readonly tallow:unknown;
}
export interface SharedBindingReportResourceReference {
 readonly path:SharedBindingReportPath;readonly mediaType:'text/html'|'text/css'|'image/svg+xml'|'application/json';readonly bytes:number;readonly sha256:string;
}
export interface SharedBindingReportResource extends SharedBindingReportResourceReference {readonly utf8:string}
export interface SharedBindingReportModelReference {readonly modelId:string;readonly bytes:number;readonly sha256:string}
export interface SharedBindingReportCoverage {
 readonly modelTemplates:number;readonly modelSourceRoots:number;readonly reportTemplatePages:1;readonly reportSourcePages:2;
 readonly includedTemplateIds:readonly ['industrial.dry-cooling-store'];readonly includedSourceRootIds:readonly ['TheCooling','TheTallowStore'];
 readonly pendingTemplatePageIds:readonly string[];readonly pendingSourcePageIds:readonly string[];
 readonly globalOrdinaryTemplatePaths:number;readonly globalOwnSideTemplateLanes:number;readonly globalSourcePortAssociations:number;
 readonly sharedOrdinaryTemplatePaths:number;readonly sharedFullOwnSideLanes:number;readonly fullInternalLanePaths:'not-measured';
}
export interface SharedBindingReportReference {
 readonly reportVersion:1;readonly scope:'development-shared-binding-report-first';readonly kind:'reference';readonly reportId:string;
 readonly baseline:'c2e31ce1d35f1e3de57ea81cee50c2336e4a09b4';readonly modelEntry:'sewer-demons-revival/room-review/bindings/catalogue';
 readonly presentation:{readonly title:string};readonly identity:BindingReviewIdentity;
 readonly models:Readonly<Record<'overview'|'template'|'cooling'|'tallow',SharedBindingReportModelReference>>;
 readonly sourceContexts:{readonly cooling:CompleteBindingReviewSource['identity']['sourceContext'];readonly tallow:CompleteBindingReviewSource['identity']['sourceContext']};
 readonly coverage:SharedBindingReportCoverage;readonly sourceCoverage:CompleteBindingReviewOverview['sourceCoverage'];readonly guarantees:CompleteBindingReviewOverview['guarantees'];
 /** Eleven payload hashes. report.json's own hash lives in the bundle/external receipt. */
 readonly resources:readonly SharedBindingReportResourceReference[];readonly referenceFile:'report.json';readonly resourceLedgerScope:string;
 readonly limits:typeof SHARED_BINDING_REPORT_LIMITS;
 readonly claims:{readonly developmentOnly:true;readonly browserLayoutObserved:false;readonly visualBytesAdopted:false;readonly nativeMovementProved:false;readonly sourceEffectsExecuted:false};
}
export interface SharedBindingReportBundle {
 readonly reportVersion:1;readonly scope:'development-shared-binding-report-first';readonly kind:'bundle';readonly reportId:string;
 readonly reference:SharedBindingReportReference;readonly totalResourceBytes:number;
 /** All twelve files, including report.json; no reference self-hash is asserted. */
 readonly resources:readonly SharedBindingReportResource[];
}
export type SharedBindingReportArtifact=SharedBindingReportReference|SharedBindingReportBundle;
export interface SharedBindingReportVerification {
 readonly scope:'constructed-resource-bundle'|'reference-metadata-only'|'supplied-resource-bundle';readonly resourceBytesChecked:boolean;
 readonly localLinkClosureChecked:boolean;readonly suppliedResourceBytesChecked:boolean;
}
export interface SharedBindingReportError {readonly code:string;readonly path:string;readonly message:string;readonly diagnostics:readonly RoomDiagnostic[]}
export type SharedBindingReportResult<Artifact extends SharedBindingReportArtifact>=
 |{readonly ok:true;readonly report:Artifact;readonly verification:SharedBindingReportVerification}
 |{readonly ok:false;readonly error:SharedBindingReportError;readonly report:Artifact|null};
export interface SharedBindingReportOptions<Artifact extends SharedBindingReportArtifact> {
 readonly context?:BindingCatalogueContext;
 /** Opaque fallback of the same kind; no child read, copy, freeze or authority. */
 readonly acceptedReport?:Artifact|null;
}
export interface SharedBindingReportCreateOptions extends SharedBindingReportOptions<SharedBindingReportBundle> {
 /** Bounded single-line inert UTF-8 text, escaped at HTML/SVG/attribute sinks. Never a URL or script. */
 readonly title?:string;
}
export function createSharedBindingReport(input:unknown,catalogue:unknown,models:SharedBindingReportModels,options?:SharedBindingReportCreateOptions):SharedBindingReportResult<SharedBindingReportBundle>;
/** Reconstructs expected metadata; absent caller file bytes are NOT checked. */
export function validateSharedBindingReportReference(input:unknown,catalogue:unknown,reference:unknown,options?:SharedBindingReportOptions<SharedBindingReportReference>):SharedBindingReportResult<SharedBindingReportReference>;
/** Captures a whole separately bounded report once, then verifies every supplied file/hash/link and expected escaped byte. */
export function validateSharedBindingReportBundle(input:unknown,catalogue:unknown,bundle:unknown,options?:SharedBindingReportOptions<SharedBindingReportBundle>):SharedBindingReportResult<SharedBindingReportBundle>;
