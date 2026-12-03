/** Optional installed-core authoring host. No source/gameplay authority. */
export type Json=null|boolean|number|string|readonly Json[]|{readonly [key:string]:Json};
export interface ResourceReference {readonly path:string;readonly bytes:number;readonly sha256:string}
export interface NativeTransform {readonly x:number;readonly y:number;readonly h:number;readonly quarterTurns:0|1|2|3}
export interface NativeInstance {readonly id:string;readonly definition:{readonly id:string;readonly version:string};readonly transform:NativeTransform;readonly parameters:Readonly<Record<string,number|boolean>>;readonly initial:readonly Json[];readonly mode:'functional'|'decorative';readonly children:readonly NativeInstance[]}
export interface PartsDocument {readonly kind:'nautilus-functional-parts';readonly version:1;readonly profileId:'native-quarter-turn-parts-v1';readonly revision:number;readonly world:Readonly<Record<string,Json>>;readonly instances:readonly NativeInstance[];readonly connections:readonly Json[]}
export interface DefinitionLock {readonly id:string;readonly version:string;readonly sha256:string}
export interface CompiledParts {readonly id:string;readonly definitionLocks:readonly DefinitionLock[];readonly world:Readonly<Record<string,Json>>;readonly renderBindings:readonly Json[];readonly [key:string]:unknown}
export interface WorkshopCandidate {readonly document:PartsDocument;readonly scene:CompiledParts;readonly choices:Readonly<Record<string,string>>;readonly selection:string|null;readonly nextId:number;readonly origin:string;readonly modified:boolean;readonly revision:number}
export interface WorkshopState extends WorkshopCandidate {readonly undoDepth:number;readonly redoDepth:number}
export interface WorkshopLease {activate():void;deactivate():void;dispose():void}
export interface WorkshopErrorData {readonly code:string;readonly message:string;readonly diagnostics:readonly Json[]}
export type WorkshopResult={readonly ok:true;readonly state:WorkshopState;readonly text?:string}|{readonly ok:false;readonly state:WorkshopState;readonly error:WorkshopErrorData;readonly rejectedDraft?:Json|null};
export interface WorkshopParameter {readonly id:string;readonly type:'number';readonly default:number;readonly min:number;readonly max:number;readonly unit:'metres'|'scalar'}
export interface WorkshopComponent {readonly id:string;readonly version:string;readonly label:string;readonly family:string;readonly definition:string;readonly variants:readonly {readonly id:string;readonly path:string}[];readonly parameters:readonly WorkshopParameter[];readonly bounds:{readonly min:{readonly x:number;readonly y:number;readonly h:number};readonly max:{readonly x:number;readonly y:number;readonly h:number}};readonly pivot:{readonly x:number;readonly y:number;readonly h:number}}
export interface WorkshopRegistry {
 readonly reference:{readonly id:string;readonly version:1;readonly artistCommit:string;readonly resources:readonly ResourceReference[];readonly definitions:readonly {readonly id:string;readonly version:string;readonly path:string}[];readonly visuals:readonly {readonly definitionId:string;readonly id:string;readonly path:string}[]};
 readonly definitions:readonly Json[];readonly catalogue:readonly WorkshopComponent[];readonly recipeIds:readonly string[];readonly manifest:Readonly<Record<string,Json>>;
 component(id:string):WorkshopComponent;variant(id:string,finish:string):{readonly id:string;readonly path:string};recipe(id:string):Readonly<Record<string,Json>>;
 /** Copies and verifies actual supplied bytes on every read. */
 read(path:string,signal?:AbortSignal):Promise<Uint8Array>;
}
type AtRevision={readonly expectedRevision:number};
export type WorkshopCommand=AtRevision&(
 |{readonly type:'place';readonly definitionId:string;readonly transform:NativeTransform;readonly parameters?:Readonly<Record<string,number|boolean>>;readonly finish?:string}
 |{readonly type:'edit';readonly instanceId:string;readonly transform?:NativeTransform;readonly parameters?:Readonly<Record<string,number|boolean>>;readonly finish?:string}
 |{readonly type:'select';readonly instanceId:string|null}
 |{readonly type:'delete';readonly instanceId:string}
 |{readonly type:'recipe';readonly recipeId:string}
 |{readonly type:'load';readonly text:string|Json}
 |{readonly type:'undo'|'redo'|'starter'|'clear-history'});
export interface WorkshopService {
 dispatch(command:WorkshopCommand):Promise<WorkshopResult>;read():WorkshopState;exportSave():string;
 save():Promise<WorkshopResult>;reopen():Promise<WorkshopResult>;subscribe(observer:(state:WorkshopState)=>void):()=>void;dispose():void;
 inspect():Readonly<{disposed:boolean;revision:number;savedRevision:number|null;undoDepth:number;redoDepth:number;subscribers:number;historySerialized:false;registryId:string}>;
}
export const WORKSHOP_LIMITS:Readonly<{saveBytes:8_000_000;hostBytes:1_000_000;history:32;historyBytes:4_000_000;commandBytes:32_000;nodes:100_000;depth:24}>;
export class WorkshopError extends Error {readonly code:string;readonly details:Readonly<Record<string,unknown>>;constructor(code:string,message:string,details?:Record<string,unknown>)}
export const workshopSelection:Readonly<{version:1;id:string;artistCommit:string;baseline:string;manifest:string;components:readonly Omit<WorkshopComponent,'label'|'parameters'>[];recipes:readonly {readonly id:string;readonly path:string}[];resources:readonly ResourceReference[];sourceEffectsImplemented:false;nativeGameplayAdopted:false}>;
export function openWorkshopRegistry(options:{readResource:(path:string,options:{signal?:AbortSignal;maximumBytes:number})=>Promise<Uint8Array|ArrayBuffer>|Uint8Array|ArrayBuffer}):Promise<WorkshopRegistry>;
export function createStarterDocument():PartsDocument;
export function createWorkshopService(options:{registry:WorkshopRegistry;prepare:(candidate:WorkshopCandidate,options:{signal:AbortSignal})=>Promise<WorkshopLease>;persistence?:{save:(text:string)=>Promise<boolean>;load:()=>Promise<unknown>}|null}):Promise<WorkshopService>;
