import type {CatalogueContext} from 'sewer-demons-revival/room-library/catalogue';
import type {CatalogueReviewIdentity,CatalogueReviewError} from 'sewer-demons-revival/room-review/catalogue';
export interface CatalogueReportResource {
 readonly path:string;readonly mediaType:'text/plain'|'text/html'|'application/json'|'image/svg+xml';
 readonly text:string;readonly bytes:number;readonly sha256:string;
}
export interface CatalogueReportPack {
 readonly reportVersion:1;readonly scope:'development-catalogue-first-laf-report';readonly packId:string;
 readonly identity:CatalogueReviewIdentity&{readonly localId:string;readonly archetypeId:'frontage.open-lost-found-counter';readonly modelEntry:'sewer-demons-revival/room-review/catalogue'};
 readonly totalBytes:number;readonly files:readonly CatalogueReportResource[];
}
export type CatalogueReportResult=
 |{readonly ok:true;readonly pack:CatalogueReportPack}
 |{readonly ok:false;readonly error:CatalogueReviewError;readonly pack:CatalogueReportPack|null};
/** Early overview plus ONE real LAF page. Each raw artifact is separately snapshotted
 * under public 8MB bounds, then validated through the accepted public model.
 * No old report/model API, input or query adapter is changed. */
export function createCatalogueReport(input:unknown,descriptor:unknown,lostAndFound:unknown,options?:{
 readonly context?:CatalogueContext;
 /** Opaque prior of this report scope; refusal never traverses or freezes its children. */
 readonly acceptedPack?:CatalogueReportPack|null;
}):CatalogueReportResult;
