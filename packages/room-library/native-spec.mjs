// Optional provider's deterministic compiler input. No engine or visual import.
import {getReviewedRoomInput,validateReviewedRoomInput} from './reviewed.mjs';
import {transformPoint,transformBox,rotatePoint} from './geometry.mjs';
import {data,fields,need,point,hashData,freeze,ROOM_BODY_PROFILE} from './data.mjs';
import engine from '../../source/nautilus-selection.json' with {type:'json'};

export const ROOM_NATIVE_PROFILE='room-native-vault-disc-v1';
export const ROOM_NATIVE_MOVEMENT=freeze({id:'room-native-disc-slide-square-v1',sdkProfile:'disc-slide-v1',
  support:'exact-square-union-v1',contacts:'public-disc-segments-v1',unmatedPorts:'whole-step-refusal-v1',maxInputSeconds:.25});
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','ROOM_ENGINE_IDENTITY','/engine');
let reviewed;
export function roomNativeSpec(options={}){
  const o=data(options);fields(o,[],'/options',['input','quarterTurn','translation']);
  const input=o.input===undefined?(reviewed??=getReviewedRoomInput()):validateReviewedRoomInput(o.input);
  const request={quarterTurn:o.quarterTurn===undefined?0:o.quarterTurn,translation:o.translation===undefined?{x:8,y:8,h:2}:o.translation};
  need(Number.isInteger(request.quarterTurn)&&request.quarterTurn>=0&&request.quarterTurn<=3,'ROOM_NATIVE_TRANSFORM','/quarterTurn');point(request.translation,'/translation');
  const form=input.library.design.archetypes.find(a=>a.archetypeId==='dry-masonry-vaulted-bay');
  need(input.library.design.archetypes.length===1&&form?.allowedQuarterTurns.includes(request.quarterTurn),'ROOM_NATIVE_SCOPE','/input');
  const geometry=input.library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry;
  const source={inputId:input.inputId,libraryId:input.library.libraryId,selectionId:input.selection.selectionId,artistCommit:input.selection.artistCommit,
    archetypeId:form.archetypeId,geometryRef:form.geometryRef,visualManifestRef:input.visualReferences[0].manifestRef,visualScope:'reference-only'};
  const engineIdentity={packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256};
  const context=hashData({profile:ROOM_NATIVE_PROFILE,source,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_NATIVE_MOVEMENT});
  const reverseIds=[],derived=(kind,localId,sourceIds=[])=>{
    const nativeId='rn.'+kind+'.'+hashData({context,kind,localId});
    need(!reverseIds.some(r=>r.nativeId===nativeId),'ROOM_NATIVE_ID_COLLISION','/reverseIds');
    reverseIds.push({nativeId,kind,localId,sourceIds});return nativeId;
  };
  const worldId=derived('world',form.archetypeId),actorId=derived('actor','standing-query-body');
  const move=p=>transformPoint(p,request.translation,request.quarterTurn),box=b=>transformBox(b,request.translation,request.quarterTurn);
  const floors=[...geometry.floors].sort((a,b)=>a.surfaceH-b.surfaceH).map((f,index)=>({localFloorId:f.floorId,nativeFloorId:derived('floor',f.floorId),surfaceH:f.surfaceH+request.translation.h,index}));
  const floor=id=>floors.find(f=>f.localFloorId===id).nativeFloorId;
  const supports=geometry.supports.map(s=>({...s,id:derived('support',s.id,s.sourceIds),floorId:floor(s.floorId),surfaceH:s.surfaceH+request.translation.h,bounds:box(s.bounds)}));
  const blockers=geometry.blockers.map(s=>({...s,id:derived('blocker',s.id,s.sourceIds),bounds:box(s.bounds)}));
  const anchors=form.anchors.map(a=>({...a,nativeId:derived('anchor',a.anchorId),position:move(a.position),
    supportId:a.supportId===null?null:reverseIds.find(r=>r.kind==='support'&&r.localId===a.supportId).nativeId}));
  const ports=form.ports.map(p=>{const n=rotatePoint({...p.normal,h:0},request.quarterTurn);return {...p,nativeId:derived('port',p.portId),position:move(p.position),normal:{x:n.x,y:n.y},
    supportId:reverseIds.find(r=>r.kind==='support'&&r.localId===p.supportId).nativeId,sourceExitIds:input.library.design.contentBindings.flatMap(b=>(b.portBindings||[]).filter(x=>x.portId===p.portId).map(x=>x.sourceExitId)),sourceEntryBound:false};});
  const bounds=box(geometry.bounds);
  need(bounds.min.x>=0&&bounds.min.y>=0&&floors.every(f=>f.surfaceH>=0),'ROOM_NATIVE_TRANSFORM','/translation','Translate the unchanged local geometry into the nonnegative native world.');
  const world={kind:'nautilus-extended-world',version:1,id:worldId,name:'Reviewed LimeVault query shell',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(bounds.max.x+1),depthM:Math.ceil(bounds.max.y+1),minHeightM:Math.min(0,bounds.min.h),heightM:Math.ceil(bounds.max.h+1)},
    floors:floors.map(f=>({id:f.nativeFloorId,index:f.index,label:'Measured floor '+f.index,elevationM:f.surfaceH})),
    surfaces:[...supports.map(s=>({id:s.id,floorId:s.floorId,role:'floor',bounds:s.bounds,supports:true,supportFloorId:s.floorId})),
      ...blockers.map(s=>({id:s.id,floorId:floors[0].nativeFloorId,role:'solid',bounds:s.bounds,supports:false,supportFloorId:null}))],entities:[],links:[]};
  return freeze({schemaVersion:1,profile:ROOM_NATIVE_PROFILE,scope:'reviewed-vault-local-query-only',frame:'native-query-x-y-horizontal-h-up-metres',
    source,engineIdentity,request,body:ROOM_BODY_PROFILE,movement:ROOM_NATIVE_MOVEMENT,world,actorId,floorMapping:floors,reverseIds,anchors,ports,
    queryGeometry:{...geometry,bounds,floors:floors.map(f=>({floorId:f.nativeFloorId,surfaceH:f.surfaceH})),supports,blockers},
    guarantees:{queryBytesPinned:true,sourceEntryBound:false,campaignPlacementProved:false,renderedGeometryProved:false,storyExecuted:false}});
}
