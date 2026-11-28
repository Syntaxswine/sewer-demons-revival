/** UI-owned review output. Producer inputs stay unknown until the C6 typed bridge. */
export type LevelId = 'L1'|'L2'|'L3'|'L4'|'L5'|'L6'|'L7'|'L8'|'L9';
export type Json = null | boolean | number | string | readonly Json[] | {readonly [key:string]:Json};
export interface ReviewPacket {readonly world:unknown; readonly library:unknown; readonly assembly:unknown; readonly artSelection:unknown}
export interface Diagnostic {
  readonly diagnosticId:string; readonly origin:'producer'|'projection'; readonly severity:string;
  readonly code:string; readonly message:string; readonly placeIds:readonly string[];
  readonly routeIds:readonly string[]; readonly archetypeIds:readonly string[]; readonly levelIds:readonly string[];
}
export interface PlaceReview {
  readonly placeId:string; readonly contentId:string; readonly passageIds:readonly string[]; readonly levelId:LevelId|null;
  readonly declaredPhysicalLocationId:string|null; readonly physicalLocationId:string|null; readonly aliasChain:readonly string[];
  readonly instanceId:string|null; readonly archetypeId:string|null; readonly anchorId:string|null;
  readonly contentStatus:string; readonly status:'bound'|'unbound'; readonly reason:string;
}
export interface ReviewIdentity {
  readonly assemblyId:string; readonly worldId:string; readonly seed:string; readonly libraryId:string;
  readonly catalogueDigest:string; readonly artSelectionCommit:string; readonly assemblerVersion:string;
  readonly bodyProfileId:string; readonly contentDigest:string; readonly generatorVersion:string; readonly generationProfile:string;
}
export interface AssemblyReview {
  readonly reviewVersion:1; readonly scope:'development-room-assembly-review'; readonly selectedLevelId:LevelId|null;
  readonly identity:ReviewIdentity; readonly totals:Readonly<Record<string,number|null>>;
  readonly levels:readonly {readonly levelId:LevelId;readonly title:string;readonly band:string;readonly canonicalPlaceCount:number;readonly placeIds:readonly string[]}[];
  readonly materialProfiles:readonly Json[]; readonly contentBindings:readonly Json[];
  readonly forms:readonly Json[]; readonly instances:readonly Json[]; readonly places:readonly PlaceReview[];
  readonly routes:readonly Json[]; readonly diagnostics:readonly Diagnostic[];
  readonly relations:readonly Json[]; readonly unresolved:readonly Json[]; readonly limits:readonly string[];
}
export interface AssemblyComparison {
  readonly reviewVersion:1; readonly scope:'development-room-assembly-review'; readonly kind:'comparison';
  readonly selectedLevelId:LevelId|null; readonly left:AssemblyReview; readonly right:AssemblyReview;
  readonly changes:readonly {readonly kind:'place'|'route';readonly id:string;readonly before:Json;readonly after:Json;readonly sourceIdentityChanged:boolean}[];
  readonly totals:{readonly changes:number;readonly sourceIdentityChanges:number}; readonly limits:readonly string[];
}
export type ReviewView = AssemblyReview | AssemblyComparison;
export interface ReviewOptions {readonly selectedLevelId?:LevelId|null;readonly acceptedView?:ReviewView|null}
export type ReviewResult<T extends ReviewView> = {readonly ok:true;readonly view:T}
  | {readonly ok:false;readonly error:{readonly code:string;readonly message:string};readonly view:ReviewView|null};
export function projectAssemblyReview(packet:unknown,options?:ReviewOptions):ReviewResult<AssemblyReview>;
export function compareAssemblyReviews(left:unknown,right:unknown,options?:ReviewOptions):ReviewResult<AssemblyComparison>;
export function renderAssemblyReport(view:ReviewView):string;
