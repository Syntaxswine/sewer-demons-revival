// New opt-in selected-form identity. No SDK import or legacy native replacement.
import {getReviewedRoomSetInput,validateReviewedRoomSetInput} from './reviewed-set.mjs';
import {transformPoint,transformBox,rotatePoint,validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
import {data,fields,need,point,hashData,freeze,ROOM_BODY_PROFILE} from './data.mjs';
import engine from '../../source/nautilus-selection.json' with {type:'json'};
export const ROOM_FORM_NATIVE_PROFILE='room-native-selected-form-disc-v1';
export const ROOM_FORM_NATIVE_MOVEMENT=freeze({id:'room-form-native-disc-slide-square-v1',sdkProfile:'disc-slide-v1',support:'exact-square-union-v1',contacts:'public-disc-segments-v1',unmatedPorts:'whole-step-refusal-v1',maxInputSeconds:.25});
export const ROOM_FORM_NATIVE_PILOT='dry-service-cell.sump-vaulted';
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','ROOM_FORM_ENGINE_IDENTITY','/engine');
let reviewed;
export function roomFormNativeSpec(options){
  const o=data(options);fields(o,['archetypeId'],'/options',['input','quarterTurn','translation']);
  need(o.archetypeId===ROOM_FORM_NATIVE_PILOT,'ROOM_FORM_PILOT_SCOPE','/archetypeId');
  const input=o.input===undefined?(reviewed??=getReviewedRoomSetInput()):validateReviewedRoomSetInput(o.input);
  const request={archetypeId:o.archetypeId,quarterTurn:o.quarterTurn===undefined?0:o.quarterTurn,translation:o.translation===undefined?{x:8,y:8,h:2}:o.translation};
  need([0,1,2,3].includes(request.quarterTurn),'ROOM_FORM_TRANSFORM','/quarterTurn');point(request.translation,'/translation');
  const form=input.library.design.archetypes.find(a=>a.archetypeId===request.archetypeId);
  need(form&&form.allowedQuarterTurns.includes(request.quarterTurn),'ROOM_FORM_SCOPE','/archetypeId');
  const file=input.library.geometryFiles.find(f=>f.path===form.geometryRef.path),geometry=file.geometry;
  const roots=new Map(input.library.aliases.map(a=>[a.contentId,a.physicalLocationId])),bindings=new Map(input.library.design.contentBindings.map(b=>[b.contentId,b]));
  const sourceBindings=[...bindings.values()].filter(b=>bindings.get(roots.get(b.contentId)).archetypeId===form.archetypeId);
  const contentIds=sourceBindings.map(b=>b.contentId),passageIds=[...new Set(sourceBindings.flatMap(b=>b.passageIds))];
  const source={inputId:input.inputId,libraryId:input.library.libraryId,selectionId:input.selection.selectionId,sourceIndexId:input.library.sourceLedger.sourceIndexId,
    artistCommit:input.selection.artistCommit,archetypeId:form.archetypeId,revision:form.revision,formDigest:hashData(form),geometryRef:form.geometryRef,queryBytes:Buffer.byteLength(file.utf8),
    sourceLedgerDigest:hashData(input.library.sourceLedger),contentIds,passageIds,sourceExitIds:input.library.sourceLedger.sourceExits.filter(e=>contentIds.includes(e.fromContentId)).map(e=>e.exitId),
    visualManifestRef:input.visualReferences.find(v=>v.archetypeId===form.archetypeId).manifestRef,visualScope:'reference-only'};
  const engineIdentity={packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256};
  const contextId='room-form-context:'+hashData({profile:ROOM_FORM_NATIVE_PROFILE,source,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_FORM_NATIVE_MOVEMENT});
  const reverseIds=[],derived=(kind,localId,sourceIds=[])=>{
    const nativeId='rf.'+kind+'.'+hashData({contextId,kind,localId});need(nativeId.length<=96&&!reverseIds.some(r=>r.nativeId===nativeId),'ROOM_FORM_ID_COLLISION','/reverseIds');
    reverseIds.push({nativeId,kind,localId,archetypeId:form.archetypeId,querySHA256:form.geometryRef.sha256,sourceIds});return nativeId;
  };
  const worldId=derived('world',form.archetypeId),actorId=derived('actor','standing-query-body');
  const move=p=>transformPoint(p,request.translation,request.quarterTurn),box=b=>transformBox(b,request.translation,request.quarterTurn);
  const floors=[...geometry.floors].sort((a,b)=>a.surfaceH-b.surfaceH).map((f,index)=>({localFloorId:f.floorId,nativeFloorId:derived('floor',f.floorId),localSurfaceH:f.surfaceH,elevationM:f.surfaceH+request.translation.h,index}));
  const floor=id=>floors.find(f=>f.localFloorId===id).nativeFloorId;
  const supports=geometry.supports.map(s=>({...s,id:derived('support',s.id,s.sourceIds),floorId:floor(s.floorId),surfaceH:s.surfaceH+request.translation.h,bounds:box(s.bounds)}));
  const blockers=geometry.blockers.map(s=>({...s,id:derived('blocker',s.id,s.sourceIds),bounds:box(s.bounds)}));
  const support=id=>reverseIds.find(r=>r.kind==='support'&&r.localId===id)?.nativeId??null;
  const anchors=form.anchors.map(a=>({...a,nativeId:derived('anchor',a.anchorId),position:move(a.position),supportId:support(a.supportId)}));
  const ports=form.ports.map(p=>{const n=rotatePoint({...p.normal,h:0},request.quarterTurn);return {...p,nativeId:derived('port',p.portId),position:move(p.position),normal:{x:n.x,y:n.y},supportId:support(p.supportId),
    sourceExitIds:sourceBindings.flatMap(b=>b.portBindings.filter(m=>m.portId===p.portId).map(m=>m.sourceExitId)),sourceEntryBound:false};});
  const bounds=box(geometry.bounds);
  need(bounds.min.x>=0&&bounds.min.y>=0&&floors.every(f=>f.elevationM>=0),'ROOM_FORM_TRANSFORM','/translation','Translate the unchanged measured geometry into nonnegative SDK coordinates.');
  const queryGeometry=validateRoomGeometry({...geometry,bounds,floors:floors.map(f=>({floorId:f.nativeFloorId,surfaceH:f.elevationM})),supports,blockers});
  validateArchetypeGeometry({...form,anchors:anchors.map(({nativeId,...a})=>a),ports:ports.map(({nativeId,sourceExitIds,sourceEntryBound,...p})=>p),reservedZones:form.reservedZones.map(z=>({...z,bounds:box(z.bounds)}))},queryGeometry);
  const world={kind:'nautilus-extended-world',version:1,id:worldId,name:'Reviewed SumpVault local query pilot',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(bounds.max.x+1),depthM:Math.ceil(bounds.max.y+1),minHeightM:Math.min(0,bounds.min.h),heightM:Math.ceil(bounds.max.h+1)},
    floors:floors.map(f=>({id:f.nativeFloorId,index:f.index,label:'Measured local floor '+f.index,elevationM:f.elevationM})),
    surfaces:[...supports.map(s=>({id:s.id,floorId:s.floorId,role:'floor',bounds:s.bounds,supports:true,supportFloorId:s.floorId})),...blockers.map(s=>({id:s.id,floorId:floors[0].nativeFloorId,role:'solid',bounds:s.bounds,supports:false,supportFloorId:null}))],entities:[],links:[]};
  return freeze({schemaVersion:1,profile:ROOM_FORM_NATIVE_PROFILE,scope:'reviewed-selected-form-local-query-pilot',frame:'native-query-x-y-horizontal-h-up-metres',
    contextId,source,sourceForm:form,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_FORM_NATIVE_MOVEMENT,world,actorId,floorMapping:floors,reverseIds,anchors,ports,
    queryGeometry,
    guarantees:{queryBytesPinned:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,storyExecuted:false,artistArrangementAdopted:false}});
}
