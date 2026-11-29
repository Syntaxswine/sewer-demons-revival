/** Bounded UI review of fixed accepted first-vault input; no renderer/native authority. */
import type {ReviewedRoomInput,ReviewedSourceFile,RoomAssembly,RoomLocalPathEvidence,RoomGeometry,Port,Anchor,Support,ReservedZone,FileRef,SourceArtReference} from 'sewer-demons-revival/room-library';
import type {RunOvermap} from 'sewer-demons-revival/campaign';
import type {AssemblyReview,ReviewIdentity} from './index.mjs';
export interface VaultPacket {readonly input:ReviewedRoomInput;readonly world:RunOvermap;readonly assembly:RoomAssembly;readonly local:RoomLocalPathEvidence}
export interface VaultReview {
 readonly reviewVersion:1;readonly scope:'development-vault-input-review';
 readonly identity:ReviewIdentity&{readonly inputId:string;readonly selectionId:string;readonly artistCommit:string;readonly artistTree:string;readonly localEvidenceId:string};
 readonly originals:readonly ReviewedSourceFile[];readonly normalizations:ReviewedRoomInput['normalizations'];
 readonly originalDesignAuthoringCommit:null;readonly normalizedDesignAuthoringCommit:string;
 readonly reference:SourceArtReference;
 readonly visualReference:{readonly manifestRef:FileRef&{readonly commit:string};readonly scope:'reference-only';readonly visualFilesAdopted:false;readonly fileCount:number;readonly frame:string};
 readonly form:{readonly archetypeId:string;readonly revision:number|string;readonly geometryRef:FileRef;readonly geometryDetails:RoomGeometry;readonly supports:readonly Support[];readonly ports:readonly Port[];readonly anchors:readonly Anchor[];readonly reservedZones:readonly ReservedZone[]};
 readonly anchors:RoomLocalPathEvidence['anchors'];readonly ports:RoomLocalPathEvidence['ports'];readonly paths:RoomLocalPathEvidence['paths'];
 readonly localWork:RoomLocalPathEvidence['work'];readonly localDiagnostics:RoomLocalPathEvidence['diagnostics'];
 readonly campaign:{readonly instances:0;readonly chunks:0;readonly boundRoutes:0;readonly routeCount:number;readonly placeCount:number;readonly levels:AssemblyReview['levels'];readonly diagnostics:AssemblyReview['diagnostics'];readonly unresolved:AssemblyReview['unresolved'];readonly relations:AssemblyReview['relations'];readonly reason:string};
 readonly sourceLedger:AssemblyReview['sourceLedger'];readonly relations:AssemblyReview['relations'];
 readonly counts:Readonly<Record<'references'|'dispositions'|'sourceExits'|'dynamicExits'|'relations'|'checkedPaths'|'localPaths'|'supports'|'blockers'|'reservedZones',number>>;
 readonly limits:readonly string[];
}
export type VaultResult={readonly ok:true;readonly view:VaultReview}|{readonly ok:false;readonly error:{readonly code:string;readonly message:string};readonly view:VaultReview|null};
export function projectVaultReview(packet:unknown,options?:{readonly acceptedView?:VaultReview|null}):VaultResult;
/** Requires the accompanying fixed relative evidence files and image in a portable pack. */
export function renderVaultReport(view:VaultReview):string;
