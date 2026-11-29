// Pure selected-catalogue compiler data. The optional entry owns SDK execution.
import {getMeasuredRoomCatalogueInput,createMeasuredRoomCatalogueLocal,measuredRoomCatalogueSelection} from 'sewer-demons-revival/room-library/catalogue';
import engine from '../../source/nautilus-selection.json' with {type:'json'};
import {data,fields,need,freeze,hashData,point,ROOM_BODY_PROFILE} from './data.mjs';
import {transformPoint,transformBox,rotatePoint,validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
export const CATALOGUE_NATIVE_PROFILE='measured-catalogue-native-disc-v1';
export const CATALOGUE_NATIVE_CHECKPOINT_PROFILE='measured-catalogue-native-checkpoint-v1';
export const CATALOGUE_NATIVE_EXAMPLE='service-run.daylight-grate-gallery';
export const CATALOGUE_NATIVE_MOVEMENT=freeze({id:'catalogue-native-disc-square-v1',sdkProfile:'disc-slide-v1',support:'exact-square-union-v1',clearance:'exact-disc-box-segments-v1',contacts:'public-disc-segments-v1',unmatchedPorts:'whole-step-refusal-v1',maxInputSeconds:.25,maxSolverSegments:8});
export const CATALOGUE_NATIVE_LIMITS=freeze({bytes:8_000_000,nodes:250_000,depth:28,nativeIdLength:96,pathChecks:4096,coverageWork:5_000_000});
export const CATALOGUE_NATIVE_AVAILABILITY=freeze(measuredRoomCatalogueSelection.files.filter(f=>f.role==='query').map(f=>({archetypeId:f.archetypeId,enabled:f.archetypeId===CATALOGUE_NATIVE_EXAMPLE,code:f.archetypeId===CATALOGUE_NATIVE_EXAMPLE?'FIRST_INSTALLED_EXAMPLE':'NATIVE_EVIDENCE_PENDING'})));
export const CATALOGUE_NATIVE_STAGE=freeze({stage:'first-installed-low-gallery',archetypeId:CATALOGUE_NATIVE_EXAMPLE,exampleQuarterTurn:1,nativeMatrixComplete:false,otherForms:'pending-first-review'});
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','CATALOGUE_NATIVE_ENGINE','/engine');
const engineIdentity=freeze({packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256});
let identity;
export function getRoomCatalogueNativeIdentity(){
 if(identity)return identity;const input=getMeasuredRoomCatalogueInput(),library=input.library;
 const body={schemaVersion:1,profile:'measured-catalogue-native-identity-v1',selectionId:input.selection.selectionId,inputId:input.artifactId,libraryId:library.libraryId,catalogueContext:input.context,sourceIndexId:library.sourceLedger.sourceIndexId,sourceLedgerDigest:hashData(library.sourceLedger),artistCommit:input.selection.artistCommit,
  forms:library.design.archetypes.map(f=>({archetypeId:f.archetypeId,revision:f.revision,formDigest:hashData(f),geometryRef:f.geometryRef,manifestRef:input.visualReferences.find(v=>v.archetypeId===f.archetypeId).manifestRef})),engineIdentity,body:ROOM_BODY_PROFILE,movement:CATALOGUE_NATIVE_MOVEMENT,limits:CATALOGUE_NATIVE_LIMITS};
 return identity=freeze({...body,catalogueNativeId:'catalogue-native-identity:'+hashData(body)});
}
export function roomCatalogueNativeSpec(supplied={}){
 const o=data(supplied);fields(o,[],'/options',['archetypeId','quarterTurn','translation','queryLimits']);const archetypeId=o.archetypeId===undefined?CATALOGUE_NATIVE_EXAMPLE:o.archetypeId;
 const availability=CATALOGUE_NATIVE_AVAILABILITY.find(f=>f.archetypeId===archetypeId);need(availability,'CATALOGUE_NATIVE_FORM','/archetypeId');need(availability.enabled,'CATALOGUE_NATIVE_EVIDENCE_PENDING','/archetypeId');
 if(o.queryLimits!==undefined)fields(o.queryLimits,[],'/queryLimits',['pathChecks','coverageWork']);
 const request={archetypeId,quarterTurn:o.quarterTurn===undefined?0:o.quarterTurn,translation:o.translation===undefined?{x:16,y:16,h:2}:o.translation,queryLimits:{pathChecks:CATALOGUE_NATIVE_LIMITS.pathChecks,coverageWork:CATALOGUE_NATIVE_LIMITS.coverageWork,...(o.queryLimits||{})}};
 need([0,1,2,3].includes(request.quarterTurn),'CATALOGUE_NATIVE_TRANSFORM','/quarterTurn');point(request.translation,'/translation');fields(request.queryLimits,['pathChecks','coverageWork'],'/queryLimits');
 for(const k of ['pathChecks','coverageWork'])need(Number.isSafeInteger(request.queryLimits[k])&&request.queryLimits[k]>=1&&request.queryLimits[k]<=CATALOGUE_NATIVE_LIMITS[k],'CATALOGUE_NATIVE_WORK','/queryLimits/'+k);
 const catalogueIdentity=getRoomCatalogueNativeIdentity(),localArtifact=createMeasuredRoomCatalogueLocal(archetypeId),form=localArtifact.sourceForm,g=localArtifact.queryFile.geometry;
 const source={catalogueNativeId:catalogueIdentity.catalogueNativeId,selectionId:catalogueIdentity.selectionId,inputId:catalogueIdentity.inputId,libraryId:catalogueIdentity.libraryId,catalogueContextId:catalogueIdentity.catalogueContext.contextId,sourceLedgerDigest:catalogueIdentity.sourceLedgerDigest,sourceIndexId:catalogueIdentity.sourceIndexId,artistCommit:catalogueIdentity.artistCommit,
  localArtifactId:localArtifact.artifactId,localArtifactDigest:hashData(localArtifact),archetypeId,revision:form.revision,formDigest:hashData(form),geometryRef:form.geometryRef,manifestRef:catalogueIdentity.forms.find(f=>f.archetypeId===archetypeId).manifestRef,sourceContextDigest:localArtifact.sourceContextDigest,visualScope:'reference-only'};
 const limits={...CATALOGUE_NATIVE_LIMITS,...request.queryLimits},contextId='catalogue-native-context:'+hashData({profile:CATALOGUE_NATIVE_PROFILE,source,request,body:ROOM_BODY_PROFILE,movement:CATALOGUE_NATIVE_MOVEMENT,limits,engineIdentity});
 const reverseIds=[],seen=new Set(),derived=(kind,localId,sourceIds=[])=>{const nativeId='rcn.'+kind+'.'+hashData({contextId,kind,localId});need(nativeId.length<=96&&!seen.has(nativeId),'CATALOGUE_NATIVE_ID','/reverseIds');seen.add(nativeId);reverseIds.push({nativeId,kind,localId,archetypeId,geometryRef:form.geometryRef,sourceIds});return nativeId;};
 const worldId=derived('world',archetypeId),actorId=derived('actor',ROOM_BODY_PROFILE.bodyProfileId),move=p=>transformPoint(p,request.translation,request.quarterTurn),box=b=>transformBox(b,request.translation,request.quarterTurn);
 const floorMapping=g.floors.map((f,index)=>({localFloorId:f.floorId,localSurfaceH:f.surfaceH,nativeFloorId:derived('floor',f.floorId),nativeFloorIndex:index,elevationM:f.surfaceH+request.translation.h})),floor=id=>floorMapping.find(f=>f.localFloorId===id);
 const elements=new Map(g.sourceElements.map(s=>[s.sourceId,derived('source-element',s.sourceId)])),supports=new Map(g.supports.map(s=>[s.id,derived('support',s.id,s.sourceIds)]));
 const queryGeometry=validateRoomGeometry({...g,bounds:box(g.bounds),floors:floorMapping.map(f=>({floorId:f.nativeFloorId,surfaceH:f.elevationM})),sourceElements:g.sourceElements.map(s=>({...s,sourceId:elements.get(s.sourceId)})),
  supports:g.supports.map(s=>({...s,id:supports.get(s.id),floorId:floor(s.floorId).nativeFloorId,surfaceH:s.surfaceH+request.translation.h,bounds:box(s.bounds),sourceIds:s.sourceIds.map(s=>elements.get(s))})),blockers:g.blockers.map(b=>({...b,id:derived('blocker',b.id,b.sourceIds),bounds:box(b.bounds),sourceIds:b.sourceIds.map(s=>elements.get(s))}))});
 const nativeFloor=supportId=>{const s=g.supports.find(s=>s.id===supportId);return s?floor(s.floorId).nativeFloorId:null;};
 const anchors=form.anchors.map(a=>({...a,nativeId:derived('anchor',a.anchorId),position:move(a.position),supportId:supports.get(a.supportId)??null,nativeFloorId:nativeFloor(a.supportId)}));
 const ports=form.ports.map(p=>{const n=rotatePoint({...p.normal,h:0},request.quarterTurn);return{...p,nativeId:derived('port',p.portId),position:move(p.position),normal:{x:n.x,y:n.y},supportId:supports.get(p.supportId)??null,nativeFloorId:nativeFloor(p.supportId),sourceExitIds:localArtifact.local.ports.find(a=>a.portId===p.portId).sourceExitIds,matched:false,sourcePermissionEvaluated:false,sourceEntryBound:false};});
 const reservedZones=form.reservedZones.map(z=>({...z,nativeId:derived('reservation',z.zoneId),bounds:box(z.bounds)}));
 const trim=(a,keys)=>Object.fromEntries(Object.entries(a).filter(([k])=>!keys.includes(k)));
 validateArchetypeGeometry({...form,anchors:anchors.map(a=>trim(a,['nativeId','nativeFloorId'])),ports:ports.map(p=>trim(p,['nativeId','nativeFloorId','sourceExitIds','matched','sourcePermissionEvaluated','sourceEntryBound'])),reservedZones:reservedZones.map(z=>trim(z,['nativeId']))},queryGeometry);
 need(queryGeometry.bounds.min.x>=0&&queryGeometry.bounds.min.y>=0&&floorMapping.every(f=>f.elevationM>=0),'CATALOGUE_NATIVE_TRANSFORM','/translation','Keep the measured query geometry in nonnegative SDK coordinates.');
 const b=queryGeometry.bounds,world={kind:'nautilus-extended-world',version:1,id:worldId,name:'Measured low Gallery query',profileId:'native-metres-v1',bounds:{widthM:Math.ceil(b.max.x+1),depthM:Math.ceil(b.max.y+1),minHeightM:Math.min(0,b.min.h),heightM:Math.ceil(b.max.h+1)},floors:floorMapping.map(f=>({id:f.nativeFloorId,index:f.nativeFloorIndex,elevationM:f.elevationM,label:'Measured shell-local floor'})),
  surfaces:[...queryGeometry.supports.map(s=>({id:s.id,floorId:s.floorId,role:'floor',bounds:s.bounds,supports:true,supportFloorId:s.floorId})),...queryGeometry.blockers.map(s=>({id:s.id,floorId:floorMapping[0].nativeFloorId,role:'solid',bounds:s.bounds,supports:false,supportFloorId:null}))],entities:[],links:[]};
 return freeze({schemaVersion:1,profile:CATALOGUE_NATIVE_PROFILE,scope:'fixed-v10-low-gallery-native-query-only',contextId,source,catalogueIdentity,localArtifact,request,body:ROOM_BODY_PROFILE,movement:CATALOGUE_NATIVE_MOVEMENT,limits,engineIdentity,world,actorId,floorMapping,reverseIds,anchors,ports,reservedZones,queryGeometry,
  guarantees:{selectedQueryPinned:true,sourceContextPreserved:true,sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,campaignPlacementProved:false,renderedGeometryProved:false}});
}
