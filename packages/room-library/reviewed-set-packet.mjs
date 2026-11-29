// Pure local-query packet. These placements are comparison evidence, not rooms
// inserted into the campaign or an SDK world. No Artist arrangement is imported.
import {getReviewedRoomSetInput,validateReviewedRoomSetInput,reviewedRoomSetSelection} from './reviewed-set.mjs';
import {inspectRoomPaths} from './local-paths.mjs';
import {validateRoomGeometry,validateArchetypeGeometry,transformPoint,transformBox,rotatePoint} from './geometry.mjs';
import {segmentClear} from './paths.mjs';
import {isPromise} from 'node:util/types';
import {data,fields,need,freeze,hashData,canonical,ROOM_LIMITS,ROOM_BODY_PROFILE,RoomLibraryError} from './data.mjs';
const pin=reviewedRoomSetSelection;
const defaultContext=freeze({selectionId:pin.selectionId,libraryId:pin.expected.libraryId});
function context(input=defaultContext){
  const value=data(input);fields(value,['selectionId','libraryId'],'/context');
  need(value.selectionId===defaultContext.selectionId&&value.libraryId===defaultContext.libraryId,'ROOM_SET_CONTEXT','/context');return value;
}
function options(input={}){
  const value=data(input);fields(value,[],'/options',['pathCheckLimit']);const pathCheckLimit=Object.hasOwn(value,'pathCheckLimit')?value.pathCheckLimit:ROOM_LIMITS.pathChecks;
  need(Number.isSafeInteger(pathCheckLimit)&&pathCheckLimit>=1&&pathCheckLimit<=ROOM_LIMITS.pathChecks,'PATH_WORK_BUDGET','/options/pathCheckLimit');return {pathCheckLimit};
}
function localForm(library,form,work){
  const local=inspectRoomPaths(library,form.archetypeId),source=library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry;
  work.charge(local.work.pathChecks);const placements=[];
  for(const quarterTurn of form.allowedQuarterTurns){
    const translation={x:16+quarterTurn*16,y:16,h:2},move=p=>transformPoint(p,translation,quarterTurn),bounds=b=>transformBox(b,translation,quarterTurn);
    const floorMapping=source.floors.map((f,i)=>({localFloorId:f.floorId,evidenceFloorId:'evidence.'+form.archetypeId+'.q'+quarterTurn+'.floor.'+i,localSurfaceH:f.surfaceH,surfaceH:f.surfaceH+translation.h}));
    const floor=id=>floorMapping.find(f=>f.localFloorId===id).evidenceFloorId;
    const geometry=validateRoomGeometry({...source,bounds:bounds(source.bounds),floors:floorMapping.map(f=>({floorId:f.evidenceFloorId,surfaceH:f.surfaceH})),
      supports:source.supports.map(s=>({...s,bounds:bounds(s.bounds),surfaceH:s.surfaceH+translation.h,floorId:floor(s.floorId)})),blockers:source.blockers.map(b=>({...b,bounds:bounds(b.bounds)}))});
    const transformed={...form,anchors:form.anchors.map(a=>({...a,position:move(a.position)})),ports:form.ports.map(p=>{const normal=rotatePoint({...p.normal,h:0},quarterTurn);return {...p,position:move(p.position),normal:{x:normal.x,y:normal.y}};}),reservedZones:form.reservedZones.map(z=>({...z,bounds:bounds(z.bounds)}))};
    // Rechecks full declared lane width AND port height, rather than actor height.
    validateArchetypeGeometry(transformed,geometry);const pathWork={pathChecks:0};
    const paths=local.paths.filter(p=>p.status==='checked').map(p=>{
      const points=p.points.map(move),evidenceFloorId=floor(p.localFloorId);
      for(let i=1;i<points.length;i++){
        work.charge(1);need(segmentClear(geometry,points[i-1],points[i],evidenceFloorId,pathWork),'ROOM_SET_TRANSFORMED_PATH','/forms/'+form.archetypeId);
      }
      return {fromAnchorId:p.fromAnchorId,toAnchorId:p.toAnchorId,evidenceFloorId,points};
    });
    const lanes=transformed.ports.filter(p=>p.kind!=='capability-boundary').map(p=>{
      const a=transformed.anchors.find(a=>a.anchorId===p.approachAnchorId),support=geometry.supports.find(s=>s.id===p.supportId),half=p.clearWidthM/2,axis=p.normal.x?'x':'y',side=p.normal[axis]>0?'max':'min';
      const envelope={min:{x:Math.min(p.position.x,a.position.x)-half,y:Math.min(p.position.y,a.position.y)-half,h:p.position.h},max:{x:Math.max(p.position.x,a.position.x)+half,y:Math.max(p.position.y,a.position.y)+half,h:p.position.h+p.clearHeightM}};
      envelope[side][axis]=p.position[axis];
      return {portId:p.portId,evidenceFloorId:support.floorId,plane:p.position,normal:p.normal,approachAnchorId:a.anchorId,approach:a.position,clearWidthM:p.clearWidthM,clearHeightM:p.clearHeightM,ownSideEnvelope:envelope,fullDeclaredLaneChecked:true,sourceEntryBound:false};
    });
    placements.push({quarterTurn,translation,determinant:1,geometryDigest:hashData(geometry),bounds:geometry.bounds,floorMapping,paths,lanes,pathChecks:pathWork.pathChecks});
  }
  return {archetypeId:form.archetypeId,geometryRef:form.geometryRef,local,placementFrame:'derived-query-evidence-x-y-horizontal-h-up-metres',placements};
}
function makePacket(input,opts){
  const {library}=input,limit=opts.pathCheckLimit;let pathChecks=0;
  const work={charge:n=>{pathChecks+=n;need(pathChecks<=limit,'PATH_WORK_BUDGET','/work/pathChecks');}};
  const forms=library.design.archetypes.map(form=>localForm(library,form,work));
  const roots=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId]));
  const sourceRoutes=library.sourceLedger.sourceExits.map(e=>{
    const unresolved=library.design.unresolved.filter(u=>u.sourceExitIds.includes(e.exitId));
    const status=e.kind==='story'?'story-only':roots.has(e.fromContentId)&&roots.has(e.toContentId)&&roots.get(e.fromContentId)===roots.get(e.toContentId)?'co-located':'unbound';
    return {sourceExitId:e.exitId,fromContentId:e.fromContentId,toContentId:e.toContentId,status,sourceEntryBound:false,
      diagnosticCodes:[status==='story-only'?'STORY_EXECUTION_UNBOUND':status==='co-located'?'COLOCATED_SOURCE_TRIGGER_UNBOUND':'INDIVIDUAL_FORM_ONLY',...unresolved.map(u=>u.code)],unresolvedIds:unresolved.map(u=>u.unresolvedId)};
  });
  const sourceCoverage={catalogueDigest:library.sourceLedger.catalogueDigest,sourceIndexId:library.sourceLedger.sourceIndexId,levelIds:library.design.materialProfiles.map(p=>p.levelId),
    artReferences:library.sourceLedger.artReferences.length,passageDispositions:library.sourceLedger.passageDispositions.length,contentBindings:library.design.contentBindings.length,
    directAliases:library.aliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,protectedRelations:library.design.relations.length,sourceExits:library.sourceLedger.sourceExits.length,
    sourceEffects:library.sourceLedger.sourceEffects.length,dynamicExits:library.sourceLedger.dynamicExits.length};
  const body={schemaVersion:1,profile:'reviewed-room-set-packet-v1',scope:'six-local-query-forms-only',context:defaultContext,bodyProfile:ROOM_BODY_PROFILE,limits:{bytes:ROOM_LIMITS.bytes,pathCheckLimit:limit},input,forms,sourceCoverage,sourceRoutes,
    work:{pathChecks},campaignInstances:[],sourceRouteBindings:[],
    guarantees:{originalInputsRetained:true,sourceLedgerPreserved:true,localQueryEvidenceChecked:true,artistArrangementAdopted:false,campaignPlacementProved:false,sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false,authoredGameplayProved:false}};
  const result={...body,packetId:'room-set-packet:'+hashData(body)};data(result);return freeze(result);
}
export function createReviewedRoomSetPacket(input,opts={}){return makePacket(validateReviewedRoomSetInput(input),options(opts));}
export function validateReviewedRoomSetPacket(input,expectedContext){
  const checked=context(expectedContext),value=data(input);need(value?.schemaVersion===1&&value.profile==='reviewed-room-set-packet-v1','ROOM_SET_PACKET_PROFILE','/');
  need(value.context&&hashData(value.context)===hashData(checked),'ROOM_SET_CONTEXT','/context');
  need(value.limits?.bytes===ROOM_LIMITS.bytes,'ROOM_SET_PACKET_LIMITS','/limits');
  const expected=makePacket(validateReviewedRoomSetInput(value.input),options({pathCheckLimit:value.limits?.pathCheckLimit}));
  need(hashData(value)===hashData(expected),'ROOM_SET_PACKET_IDENTITY','/');return expected;
}
export function encodeReviewedRoomSetPacket(value,expectedContext){return canonical(validateReviewedRoomSetPacket(value,expectedContext));}
export function decodeReviewedRoomSetPacket(text,expectedContext){need(typeof text==='string','ROOM_SET_TEXT_REQUIRED','/');return validateReviewedRoomSetPacket(data(text),expectedContext);}
/** Constructor and load share the same bounded complete-artifact decoder. */
export function createReviewedRoomSetStore(supplied={}){
  need(supplied&&[Object.prototype,null].includes(Object.getPrototypeOf(supplied))&&Reflect.ownKeys(supplied).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(supplied,k),'value')&&Object.getOwnPropertyDescriptor(supplied,k).enumerable),'PLAIN_DATA_REQUIRED','/store');
  fields(supplied,[],'/store',['saved','context','persist']);const checked=context(supplied.context),persist=supplied.persist===undefined?()=>true:supplied.persist;
  need(typeof persist==='function','PERSISTENCE_BINDING','/persist');let accepted=supplied.saved===undefined||supplied.saved===null?null:decodeReviewedRoomSetPacket(supplied.saved,checked),busy=false;
  const refusal=error=>{const e=error instanceof RoomLibraryError?error:new RoomLibraryError('ROOM_SET_REFUSED','/');return freeze({ok:false,code:e.code,diagnostics:e.diagnostics});};
  function commit(make){
    if(busy)return refusal(new RoomLibraryError('REENTRANT_ROOM_SET','/'));busy=true;
    try{const candidate=make(),saved=canonical(candidate);let result;try{result=persist(saved);
        // Observe actual Promises without awaiting/adopting their result. Both
        // handlers discard the value, so a rejected write cannot escape later
        // or turn its derived observation into another rejected Promise. Do not
        // inspect/assimilate arbitrary thenables or overridden .then/.catch.
        if(isPromise(result))void Promise.prototype.then.call(result,()=>{},()=>{});
      }catch{need(false,'PERSISTENCE_FAILED','/persist');}
      need(result===true,'PERSISTENCE_REFUSED','/persist');accepted=candidate;return freeze({ok:true,packet:accepted});
    }catch(error){return refusal(error);}finally{busy=false;}
  }
  return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,
    generate:(opts={})=>commit(()=>makePacket(getReviewedRoomSetInput(),options(opts))),load:text=>commit(()=>decodeReviewedRoomSetPacket(text,checked))});
}
