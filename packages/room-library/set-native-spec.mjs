// New opt-in selected-form identity. No SDK import or legacy native replacement.
import {checkedNativeSetInput,getRoomNativeSetIdentity,nativeSourceBindings,ROOM_SET_NATIVE_PROFILE,ROOM_SET_NATIVE_MOVEMENT,ROOM_SET_NATIVE_FORM_IDS,ROOM_SET_NATIVE_AVAILABILITY,roomSetEngineIdentity} from './set-identity.mjs';
import {transformPoint,transformBox,rotatePoint,validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
import {data,fields,need,point,hashData,freeze,ROOM_BODY_PROFILE} from './data.mjs';
// Internal fixed-source association. precedingActionEffects contains arguments,
// not effect IDs. External actions must resolve uniquely in their own passage,
// conditional branch and preceding-exit source window; never search globally.
export function nativePrecedingEffectIds(ledger,incident,ownPassageIds){
  const ids=new Set();
  for(const exit of incident){
    if(ownPassageIds.includes(exit.passageId)||!exit.precedingActionEffects.length)continue;
    const passage=ledger.sourcePassages.find(p=>p.passageId===exit.passageId),exits=ledger.sourceExits.filter(e=>e.passageId===exit.passageId),index=exits.findIndex(e=>e.exitId===exit.exitId);
    need(passage&&index>=0&&passage.source.path===exit.source.path,'ROOM_SET_NATIVE_ACTION_CONTEXT','/sourceContext/'+exit.exitId);
    const after=index?exits[index-1].source.line:passage.source.line;
    for(const raw of exit.precedingActionEffects){
      const matches=ledger.sourceEffects.filter(e=>e.passageId===exit.passageId&&e.trigger==='action'&&e.line>after&&e.line<=exit.source.line&&e.source===raw&&hashData(e.conditions)===hashData(exit.conditions));
      need(matches.length===1&&!ids.has(matches[0]?.effectId),'ROOM_SET_NATIVE_ACTION_CONTEXT','/sourceContext/'+exit.exitId,'Expected one unambiguous original preceding action record.');
      ids.add(matches[0].effectId);
    }
  }
  return ids;
}
export function roomSetNativeSpec(options){
  const o=data(options);fields(o,['archetypeId'],'/options',['input','quarterTurn','translation']);
  need(ROOM_SET_NATIVE_FORM_IDS.includes(o.archetypeId),'ROOM_SET_NATIVE_FORM_ID','/archetypeId');
  need(ROOM_SET_NATIVE_AVAILABILITY.find(f=>f.archetypeId===o.archetypeId).enabled,'ROOM_SET_NATIVE_EVIDENCE_PENDING','/archetypeId');
  const input=checkedNativeSetInput(o.input),setIdentity=o.input===undefined?getRoomNativeSetIdentity():getRoomNativeSetIdentity(input);
  const request={archetypeId:o.archetypeId,quarterTurn:o.quarterTurn===undefined?0:o.quarterTurn,translation:o.translation===undefined?{x:8,y:8,h:2}:o.translation};
  need([0,1,2,3].includes(request.quarterTurn),'ROOM_SET_NATIVE_TRANSFORM','/quarterTurn');point(request.translation,'/translation');
  const form=input.library.design.archetypes.find(a=>a.archetypeId===request.archetypeId);
  need(form&&form.allowedQuarterTurns.includes(request.quarterTurn),'ROOM_SET_NATIVE_SCOPE','/archetypeId');
  const file=input.library.geometryFiles.find(f=>f.path===form.geometryRef.path),geometry=file.geometry;
  const sourceBindings=nativeSourceBindings(input.library,form.archetypeId);
  const contentIds=sourceBindings.map(b=>b.contentId),passageIds=[...new Set(sourceBindings.flatMap(b=>b.passageIds))];
  const incident=input.library.sourceLedger.sourceExits.filter(e=>contentIds.includes(e.fromContentId)||contentIds.includes(e.toContentId)),incidentIds=new Set(incident.map(e=>e.exitId)),precedingEffects=nativePrecedingEffectIds(input.library.sourceLedger,incident,passageIds);
  const sourceContext={contentBindings:sourceBindings,sourceExits:incident,
    sourceEffects:input.library.sourceLedger.sourceEffects.filter(e=>passageIds.includes(e.passageId)||precedingEffects.has(e.effectId)),dynamicExits:input.library.sourceLedger.dynamicExits.filter(e=>passageIds.includes(e.passageId)),
    relations:input.library.design.relations.filter(r=>r.contentIds.some(id=>contentIds.includes(id))||r.passageIds.some(id=>passageIds.includes(id))),unresolved:input.library.design.unresolved.filter(u=>u.contentIds.some(id=>contentIds.includes(id))||u.sourceExitIds.some(id=>incidentIds.has(id)))};
  const source={setId:setIdentity.setId,contextDigest:hashData(sourceContext),inputId:input.inputId,libraryId:input.library.libraryId,selectionId:input.selection.selectionId,sourceIndexId:input.library.sourceLedger.sourceIndexId,
    artistCommit:input.selection.artistCommit,archetypeId:form.archetypeId,revision:form.revision,formDigest:hashData(form),geometryRef:form.geometryRef,queryBytes:Buffer.byteLength(file.utf8),
    sourceLedgerDigest:hashData(input.library.sourceLedger),contentIds,passageIds,sourceExitIds:input.library.sourceLedger.sourceExits.filter(e=>contentIds.includes(e.fromContentId)).map(e=>e.exitId),
    visualManifestRef:input.visualReferences.find(v=>v.archetypeId===form.archetypeId).manifestRef,visualScope:'reference-only'};
  const engineIdentity=roomSetEngineIdentity;
  const contextId='room-set-form-context:'+hashData({profile:ROOM_SET_NATIVE_PROFILE,source,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_SET_NATIVE_MOVEMENT});
  const reverseIds=[],derived=(kind,localId,sourceIds=[])=>{
    const nativeId='rsn.'+kind+'.'+hashData({contextId,kind,localId});need(nativeId.length<=96&&!reverseIds.some(r=>r.nativeId===nativeId),'ROOM_SET_NATIVE_ID_COLLISION','/reverseIds');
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
  need(bounds.min.x>=0&&bounds.min.y>=0&&floors.every(f=>f.elevationM>=0),'ROOM_SET_NATIVE_TRANSFORM','/translation','Translate the unchanged measured geometry into nonnegative SDK coordinates.');
  const queryGeometry=validateRoomGeometry({...geometry,bounds,floors:floors.map(f=>({floorId:f.nativeFloorId,surfaceH:f.elevationM})),supports,blockers});
  validateArchetypeGeometry({...form,anchors:anchors.map(({nativeId,...a})=>a),ports:ports.map(({nativeId,sourceExitIds,sourceEntryBound,...p})=>p),reservedZones:form.reservedZones.map(z=>({...z,bounds:box(z.bounds)}))},queryGeometry);
  const world={kind:'nautilus-extended-world',version:1,id:worldId,name:'Reviewed '+form.archetypeId+' local query',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(bounds.max.x+1),depthM:Math.ceil(bounds.max.y+1),minHeightM:Math.min(0,bounds.min.h),heightM:Math.ceil(bounds.max.h+1)},
    floors:floors.map(f=>({id:f.nativeFloorId,index:f.index,label:'Measured local floor '+f.index,elevationM:f.elevationM})),
    surfaces:[...supports.map(s=>({id:s.id,floorId:s.floorId,role:'floor',bounds:s.bounds,supports:true,supportFloorId:s.floorId})),...blockers.map(s=>({id:s.id,floorId:floors[0].nativeFloorId,role:'solid',bounds:s.bounds,supports:false,supportFloorId:null}))],entities:[],links:[]};
  return freeze({schemaVersion:1,profile:ROOM_SET_NATIVE_PROFILE,scope:'reviewed-v3-set-per-form-query-only',frame:'native-query-x-y-horizontal-h-up-metres',
    contextId,setIdentity,source,sourceContext,sourceForm:form,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_SET_NATIVE_MOVEMENT,world,actorId,floorMapping:floors,reverseIds,anchors,ports,
    queryGeometry,
    guarantees:{queryBytesPinned:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,storyExecuted:false,artistArrangementAdopted:false}});
}
