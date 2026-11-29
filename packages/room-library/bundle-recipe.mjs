import {readFileSync} from 'node:fs';
import selected from '../../source/room-library/bundles/l3-v1/selection.json' with {type:'json'};
import {getReviewedRoomSetInput} from './reviewed-set.mjs';
import {data,fields,need,point,hashBytes,hashData,canonical,freeze,ROOM_BODY_PROFILE} from './data.mjs';
import {transformPoint,rotatePoint} from './geometry.mjs';

export const L3_BUNDLE_RECIPE_PROFILE='l3-room-bundle-recipe-v1';
export const ROOM_BUNDLE_LIMITS=freeze({bytes:8_000_000,nodes:250_000,depth:28,instances:4,mates:3,pathChecks:4096,pathSegments:8192,coverageWork:5_000_000,extentM:128});
export const ROOM_BUNDLE_QUERY_POLICY=freeze({id:'bundle-flat-square-aabb-v1',support:'exact-rectangle-union-v1',clearance:'strict-positive-volume-aabb-v1',mating:'exact-outer-plane-v1',permission:'never-evaluated-v1'});
const pin=data(selected),{selectionId,...pinBody}=pin;
need(selectionId==='room-bundle-selection:99485a022fe3ff4949be9859c5f787204850b1bbb7edea6d3ef6cb54863f68fa'&&selectionId==='room-bundle-selection:'+hashData(pinBody),'BUNDLE_SELECTION_IDENTITY','/selection');
let inputCache,evidenceCache;
export function bundleSelectedInput(){
  if(!inputCache){const input=getReviewedRoomSetInput();need(input.inputId===pin.inputId&&input.library.libraryId===pin.libraryId&&hashData(input.library.sourceLedger)===pin.sourceLedgerDigest,'BUNDLE_INPUT_IDENTITY','/input');inputCache=input;}
  return inputCache;
}
export const getL3BundleSelection=()=>freeze(data(pin));
export function getL3BundleEvidence(){
  if(evidenceCache)return evidenceCache;
  const files=pin.files.map(f=>{const b=readFileSync(new URL('../../'+f.snapshotPath,import.meta.url));need(b.length===f.bytes&&hashBytes(b)===f.source.sha256,'BUNDLE_ORIGINAL_IDENTITY','/files/'+f.role);const utf8=new TextDecoder('utf-8',{fatal:true}).decode(b);need(Buffer.from(utf8).equals(b),'BUNDLE_ORIGINAL_UTF8','/files/'+f.role);return{...f,utf8};});
  const arrangement=data(files.find(f=>f.role==='arrangement').utf8),proposal=data(files.find(f=>f.role==='proposal').utf8),input=bundleSelectedInput(),ledger=input.library.sourceLedger;
  need(arrangement.profile==='artist-l3-authoring-arrangement-v1'&&arrangement.sourceProposal.sha256===pin.files.find(f=>f.role==='proposal').source.sha256,'BUNDLE_ARRANGEMENT_IDENTITY','/arrangement');
  need(hashData(arrangement.instances.map(i=>i.instanceId))===hashData(pin.instanceIds)&&arrangement.mates.length===3,'BUNDLE_ARRANGEMENT_IDENTITY','/instances');
  const exits=ledger.sourceExits.filter(e=>pin.contentIds.includes(e.fromContentId)||pin.contentIds.includes(e.toContentId));
  const sorted=list=>[...list].sort((a,b)=>a.exitId.localeCompare(b.exitId));
  need(exits.length===15&&hashData(sorted(exits))===hashData(sorted(arrangement.sourceAssociations.map(a=>a.sourceExit)))&&hashData(sorted(exits))===hashData(sorted(proposal.sourceAssociations.map(a=>a.sourceExit))),'BUNDLE_SOURCE_ASSOCIATIONS','/sourceAssociations');
  for(const r of arrangement.sourceReferences)need(hashData(r.passage)===hashData(ledger.sourcePassages.find(p=>p.passageId===r.passage.passageId)),'BUNDLE_SOURCE_REFERENCE','/sourceReferences');
  const body={schemaVersion:1,profile:'l3-bundle-original-evidence-v1',scope:'reviewed-art-source-evidence-only',selection:pin,files,arrangement,proposal};
  evidenceCache=freeze({...body,evidenceId:'room-bundle-evidence:'+hashData(body)});return evidenceCache;
}
function requestFrom(options){const o=data(options);fields(o,[],'/options',['quarterTurn','translation']);const quarterTurn=o.quarterTurn===undefined?0:o.quarterTurn,translation=o.translation===undefined?{x:16,y:16,h:2}:o.translation;need([0,1,2,3].includes(quarterTurn),'BUNDLE_TRANSFORM','/quarterTurn');point(translation,'/translation');return{quarterTurn,translation};}
const samePoint=(a,b)=>['x','y','h'].every(k=>a[k]===b[k]);
const instanceEndpoint=(instances,end)=>{
  const i=instances.find(i=>i.instanceId===end.instanceId),p=i?.sourceForm.ports.find(p=>p.portId===end.portId),a=i?.sourceForm.anchors.find(a=>a.anchorId===p?.approachAnchorId);
  need(i&&p&&a&&p.kind==='walk','BUNDLE_PORT_REFERENCE','/mates');
  const n=rotatePoint({...p.normal,h:0},i.quarterTurn);
  return{...end,position:transformPoint(p.position,i.translation,i.quarterTurn),normal:{x:n.x,y:n.y},approachAnchorId:a.anchorId,approachPosition:transformPoint(a.position,i.translation,i.quarterTurn),localFloorId:i.floorMap[0].localFloorId,bundleFloorId:i.floorMap[0].bundleFloorId,widthM:p.clearWidthM,heightM:p.clearHeightM};
};
export function createL3BundleRecipe(options={}){
  const request=requestFrom(options),input=bundleSelectedInput(),evidence=getL3BundleEvidence(),a=evidence.arrangement,library=input.library;
  const floor={bundleFloorId:'bundle.l3-dry-floor',surfaceH:request.translation.h,sourceEvidenceFloorId:'evidence.l3-flat-h0'};
  const instances=a.instances.map(i=>{
    const form=library.design.archetypes.find(f=>f.archetypeId===i.archetypeId),file=library.geometryFiles.find(g=>g.path===form?.geometryRef.path),binding=library.design.contentBindings.find(b=>b.contentId===i.contentId),local=file?.geometry.floors.find(f=>f.floorId===i.localFloorId),visual=input.visualReferences.find(v=>v.archetypeId===i.archetypeId);
    need(form&&binding?.archetypeId===form.archetypeId&&hashData(form.geometryRef)===hashData(i.queryGeometry)&&visual.manifestRef.sha256===i.visualManifest.sha256&&local&&i.evidenceFloorId===floor.sourceEvidenceFloorId,'BUNDLE_INSTANCE_SOURCE','/instances/'+i.instanceId);
    const translation=transformPoint(i.translation,request.translation,request.quarterTurn),quarterTurn=(i.quarterTurns+request.quarterTurn)%4;
    point(translation,'/instances/'+i.instanceId+'/translation');
    need(local.surfaceH+translation.h===floor.surfaceH,'BUNDLE_FLOOR_MAP','/instances/'+i.instanceId);
    return{instanceId:i.instanceId,contentId:i.contentId,archetypeId:i.archetypeId,quarterTurn,translation,geometryRef:form.geometryRef,visualManifestRef:visual.manifestRef,sourceForm:form,storyAnchorId:binding.storyAnchorId,floorMap:[{localFloorId:local.floorId,localSurfaceH:local.surfaceH,bundleFloorId:floor.bundleFloorId,bundleSurfaceH:floor.surfaceH}]};
  });
  const mates=a.mates.map(m=>{
    const x=instanceEndpoint(instances,m.a),y=instanceEndpoint(instances,m.b);
    need(samePoint(x.position,y.position)&&x.normal.x===-y.normal.x&&x.normal.y===-y.normal.y&&x.widthM===y.widthM&&x.heightM===y.heightM&&x.bundleFloorId===y.bundleFloorId,'BUNDLE_MATE_PLANE','/mates/'+m.mateId);
    return{mateId:m.mateId,a:x,b:y,planeRelationshipChecked:true,seamSupportProved:false,pathProved:false};
  });
  const ledger=library.sourceLedger,contextIds=a.sourceReferences.map(r=>r.passage.passageId),sourceContext={passages:ledger.sourcePassages.filter(p=>contextIds.includes(p.passageId)),effects:ledger.sourceEffects.filter(e=>contextIds.includes(e.passageId)),dynamicExits:ledger.dynamicExits.filter(e=>contextIds.includes(e.passageId)),originalReferences:a.sourceReferences,sourceStateEvidence:a.sourceStateEvidence,originalProtectedRelations:a.protectedRelations};
  const sourceAssociations=a.sourceAssociations.map(record=>{
    const e=record.sourceExit,from=instances.find(i=>i.contentId===e.fromContentId),to=instances.find(i=>i.contentId===e.toContentId),mate=from&&to?mates.find(m=>[m.a.instanceId,m.b.instanceId].includes(from.instanceId)&&[m.a.instanceId,m.b.instanceId].includes(to.instanceId)):null;
    const low=['TheChokedArch:exit:0','TheChokedArch:exit:2','TheCorkscrew:exit:1'].includes(e.exitId),crawl=e.passageId==='TheCrawl'||e.passageId==='TheCrawlCleared';
    need(!from||!to||mate,'BUNDLE_SOURCE_MATE','/sourceAssociations/'+e.exitId);
    return{sourceExitId:e.exitId,originalExit:e,fromInstanceId:from?.instanceId??null,toInstanceId:to?.instanceId??null,mateId:mate?.mateId??null,proposalRegionIds:record.proposalRegionIds,geometryStatus:mate?'not-inspected':low?'unsupported':'unbuilt',diagnosticCodes:mate?['GEOMETRY_NOT_INSPECTED']:low?['LOW_CHOKE_STANDING_UNAVAILABLE']:crawl?['UNKNOWN_CRAWL_ARRIVAL']:['EXTERNAL_COUNTERPART_UNBUILT'],permissionStatus:'not-evaluated',passageEffectIds:sourceContext.effects.filter(f=>f.passageId===e.passageId).map(f=>f.effectId),sourceEntryBound:false,effectsExecuted:false};
  });
  const body={schemaVersion:1,profile:L3_BUNDLE_RECIPE_PROFILE,scope:'selected-l3-authoring-recipe-only',request,selection:pin,evidenceId:evidence.evidenceId,inputId:input.inputId,libraryId:library.libraryId,sourceLedgerDigest:pin.sourceLedgerDigest,body:ROOM_BODY_PROFILE,queryPolicy:ROOM_BUNDLE_QUERY_POLICY,limits:ROOM_BUNDLE_LIMITS,frame:'bundle-query-x-y-horizontal-h-up-metres',floors:[floor],instances,mates,sourceAssociations,sourceContext,sourceLedger:ledger,physicalAliases:library.aliases,protectedRelations:library.design.relations,
    interpretation:{rawArtistEvidenceUnchanged:true,quarterTurns:'proper composition of whole-bundle and original placement',floorMaps:'new explicit local-to-bundle evidence mapping; no provider index',visualScope:'manifest-reference-only'},
    guarantees:{originalEvidencePinned:true,sourceLedgerPreserved:true,matePlanesChecked:true,geometryProved:false,sourcePermissionEvaluated:false,sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false,campaignPlacementProved:false,storyExecuted:false}};
  const recipe={...body,recipeId:'room-bundle-recipe:'+hashData(body)};data(recipe);return freeze(recipe);
}
export function validateL3BundleRecipe(input,expectedRecipeId){const value=data(input);need(value?.schemaVersion===1&&value.profile===L3_BUNDLE_RECIPE_PROFILE,'BUNDLE_RECIPE_PROFILE','/');if(expectedRecipeId!==undefined)need(value.recipeId===expectedRecipeId,'BUNDLE_RECIPE_CONTEXT','/recipeId');const expected=createL3BundleRecipe(value.request);need(hashData(value)===hashData(expected),'BUNDLE_RECIPE_IDENTITY','/');return expected;}
export const encodeL3BundleRecipe=(value,expectedRecipeId)=>canonical(validateL3BundleRecipe(value,expectedRecipeId));
export const decodeL3BundleRecipe=(text,expectedRecipeId)=>{need(typeof text==='string','BUNDLE_TEXT_REQUIRED','/');return validateL3BundleRecipe(text,expectedRecipeId);};
