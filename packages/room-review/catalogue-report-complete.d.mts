import type {CatalogueContext} from 'sewer-demons-revival/room-library/catalogue';
import type {CatalogueReviewIdentity,CatalogueReviewError} from 'sewer-demons-revival/room-review/catalogue';
export interface CatalogueReportResource {readonly path:string;readonly mediaType:'text/plain'|'text/html'|'application/json'|'image/svg+xml';readonly text:string;readonly bytes:number;readonly sha256:string}
export type CatalogueResourceReference=Omit<CatalogueReportResource,'text'>;
export type CatalogueCompleteIdentity=CatalogueReviewIdentity&{readonly modelEntry:'sewer-demons-revival/room-review/catalogue';readonly archetypeId?:string;readonly localId?:string};
export interface CatalogueOverviewCoverage {readonly forms:number;readonly bodyChecked:number;readonly laneChecked:number;readonly laneUnbound:number}
export interface CatalogueFormCoverage {readonly bodyRecords:number;readonly bodyChecked:number;readonly laneRecords:number;readonly laneChecked:number;readonly laneUnbound:number;readonly supports:number;readonly blockers:number;readonly anchors:number;readonly ports:number}
export interface CataloguePacketReference {
 readonly reportVersion:1;readonly scope:'development-catalogue-complete-packet';readonly kind:'overview'|'form';readonly slot:string;
 readonly identity:CatalogueCompleteIdentity;readonly coverage:CatalogueOverviewCoverage|CatalogueFormCoverage;readonly packetId:string;
 readonly totalBytes:number;readonly files:readonly CatalogueResourceReference[];
}
export interface CatalogueReportPacket extends Omit<CataloguePacketReference,'files'> {
 readonly reference:CataloguePacketReference;readonly files:readonly CatalogueReportResource[];
}
export interface CatalogueCompleteDescriptor {
 readonly reportVersion:1;readonly scope:'development-catalogue-complete-descriptor';readonly descriptorId:string;
 readonly identity:CatalogueCompleteIdentity;readonly totalBytes:number;readonly resourceCount:90;
 readonly file:CatalogueReportResource&{readonly path:'catalogue.json';readonly mediaType:'application/json'};
}
export interface CatalogueReportLimits {
 readonly producerArtifactBytes:8000000;readonly packetBytes:4000000;readonly resourceBytes:2000000;
 readonly packetResources:6;readonly packetReferences:15;readonly referenceBytes:256000;readonly descriptorBytes:256000;
 readonly completeResources:90;readonly completeBytes:24000000;
}
export const CATALOGUE_REPORT_LIMITS:CatalogueReportLimits;
export type CataloguePacketResult={readonly ok:true;readonly packet:CatalogueReportPacket}|{readonly ok:false;readonly error:CatalogueReviewError;readonly packet:CatalogueReportPacket|null};
export type CatalogueDescriptorResult={readonly ok:true;readonly descriptor:CatalogueCompleteDescriptor}|{readonly ok:false;readonly error:CatalogueReviewError;readonly descriptor:CatalogueCompleteDescriptor|null};
/** Each raw artifact is independently snapshotted/validated once. null local
 * creates the overview; a local artifact creates exactly one actual form packet.
 * No all-text complete-report object is constructed. No callback/time/storage. */
export function createCatalogueReportPacket(input:unknown,descriptor:unknown,local?:unknown,options?:{readonly context?:CatalogueContext;readonly acceptedPacket?:CatalogueReportPacket|null}):CataloguePacketResult;
/** Compact metadata only. Checks complete ordered identities/coverage/digests,
 * not absent payload text. The finite exporter/replay independently authenticates
 * each model and checks every actual resource hash. Prior children stay opaque. */
export function createCatalogueReportDescriptor(input:unknown,descriptor:unknown,references:unknown,options?:{readonly context?:CatalogueContext;readonly acceptedDescriptor?:CatalogueCompleteDescriptor|null}):CatalogueDescriptorResult;
