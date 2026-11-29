import sourceIndex from '../../source/room-library/source-index.json' with {type:'json'};
import {catalogue,CONTENT_DIGEST,generationPolicy} from '../campaign/index.mjs';
import {data,hashData,freeze,need} from './data.mjs';
const index=data(sourceIndex);
need(index.schemaVersion===1&&index.profile==='room-source-index-v1'&&index.catalogueDigest===CONTENT_DIGEST,'SOURCE_INDEX_IDENTITY','/sourceIndex');
need(index.artSelectionCommit==='99a453321b27103f3a2c590e74ccb62502a57869'&&index.artReferences.length===187&&index.passageDispositions.length===245,'SOURCE_INDEX_COVERAGE','/sourceIndex');
export const roomSourceIndex=freeze(index);
export const sourceIndexId='room-source:'+hashData(index);
export const sourceArtById=new Map(index.artReferences.map(record=>[record.contentId,record]));
export const sourcePlaceById=new Map(catalogue.places.map(record=>[record.contentId,record]));
export const sourceExitById=new Map(catalogue.exits.map(record=>[record.exitId,record]));
export const sourceLedger=freeze({catalogueDigest:CONTENT_DIGEST,sourceCommit:catalogue.sourceCommit,artSelectionCommit:index.artSelectionCommit,sourceIndexId,
  artReferences:index.artReferences,passageDispositions:index.passageDispositions,sourcePassages:data(catalogue.passages),sourceExits:data(catalogue.exits),sourceEffects:data(catalogue.effects),dynamicExits:data(catalogue.unresolved),
  generationPolicyDigest:hashData(generationPolicy),protectedBundles:data(generationPolicy.bundles)});
