import type {Archetype,ContentBinding,UnresolvedDesign,FileRef,RoomGeometry,Json} from './index.mjs';
export interface CatalogueFile {
  readonly role:'selection'|'design'|'query'|'visual-manifest';readonly archetypeId?:string;
  readonly source:FileRef&{readonly commit:string};readonly snapshotPath:string;readonly bytes:number;
}
export interface MeasuredRoomCatalogueSelection {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-selection-v1';readonly selectionId:string;
  readonly authority:FileRef&{readonly commit:string};readonly artistCommit:string;readonly artistTree:string;
  readonly catalogueDigest:string;readonly sourceIndexId:string;readonly files:readonly CatalogueFile[];
  readonly expected:{readonly designDigest:string;readonly libraryId:string;readonly libraryBytes:number;readonly counts:Readonly<Record<string,number>>};
  readonly normalizations:readonly {readonly path:'/design/evidence/authoringCommit';readonly from:null;readonly to:string;readonly reason:string}[];
  readonly example:{readonly archetypeId:'service-run.daylight-grate-gallery';readonly snapshotPath:string;readonly sha256:string};readonly scope:string;
}
export interface MeasuredRoomCatalogueExample {
  readonly schemaVersion:1;readonly profile:'measured-catalogue-example-v1';readonly scope:'actual-gallery-interface-only';readonly exampleId:string;readonly selectionId:string;
  readonly sourceDesign:FileRef&{readonly commit:string};readonly archetype:Archetype;readonly contentBindings:readonly ContentBinding[];readonly unresolved:readonly UnresolvedDesign[];
  readonly geometryFile:FileRef&{readonly commit:string;readonly utf8:string;readonly geometry:RoomGeometry};
  readonly guarantees:{readonly completeCatalogueValidated:false;readonly localCatalogueEvidenceComplete:false;readonly sourceEntryBound:false;readonly nativeProviderProved:false;readonly renderedGeometryProved:false};
}
export const measuredRoomCatalogueSelection:MeasuredRoomCatalogueSelection;
export function getMeasuredRoomCatalogueExample():MeasuredRoomCatalogueExample;
