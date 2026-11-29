// Fixed L3 bundle compilation data; public SDK execution is isolated in the adapter.
import engine from '../../source/nautilus-selection.json' with {type:'json'};
import {createL3RoomBundle} from './bundle.mjs';
import {bundleSelectedInput,ROOM_BUNDLE_LIMITS} from './bundle-recipe.mjs';
import {validateRoomGeometry} from './geometry.mjs';
import {data,fields,need,freeze,hashData,ROOM_BODY_PROFILE} from './data.mjs';

export const L3_BUNDLE_NATIVE_PROFILE='l3-room-bundle-native-disc-v1';
export const L3_BUNDLE_NATIVE_CHECKPOINT_PROFILE='l3-room-bundle-native-checkpoint-v1';
export const L3_BUNDLE_NATIVE_MOVEMENT=freeze({id:'l3-bundle-native-disc-square-v1',sdkProfile:'disc-slide-v1',support:'exact-square-union-v1',clearance:'exact-disc-box-segments-v1',contacts:'public-disc-segments-v1',unmatchedPorts:'whole-step-refusal-v1',maxInputSeconds:.25,maxSolverSegments:8});
export const L3_BUNDLE_NATIVE_LIMITS=freeze({bytes:8_000_000,nodes:250_000,depth:28,nativeIdLength:96,pathChecks:4096,coverageWork:5_000_000});
// Coverage metadata does not alter a definition's geometry or binding identity.
export const L3_BUNDLE_NATIVE_STAGE=freeze({stage:'first-installed-seam-example',exampleMateId:'hub-lime-return',nativeMatrixComplete:false,remainingNativeMatrix:'pending'});
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','ROOM_BUNDLE_NATIVE_ENGINE','/engine');
export const bundleEngineIdentity=freeze({packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256});

export function l3BundleNativeSpec(supplied={}){
  const o=data(supplied);fields(o,[],'/options',['quarterTurn','translation','queryLimits']);
  const bundle=createL3RoomBundle(o),request={...bundle.recipe.request,queryLimits:bundle.context.queryLimits},candidate=bundle.candidate;
  const source={bundleId:bundle.bundleId,bundleContextId:bundle.context.contextId,recipeId:bundle.recipe.recipeId,inputId:bundle.recipe.inputId,libraryId:bundle.recipe.libraryId,selectionId:bundle.recipe.selection.selectionId,sourceLedgerDigest:bundle.recipe.sourceLedgerDigest,artistCommit:bundle.recipe.selection.artistCommit};
  const contextId='l3-bundle-native-context:'+hashData({profile:L3_BUNDLE_NATIVE_PROFILE,source,request,body:ROOM_BODY_PROFILE,movement:L3_BUNDLE_NATIVE_MOVEMENT,limits:L3_BUNDLE_NATIVE_LIMITS,bundleLimits:ROOM_BUNDLE_LIMITS,engineIdentity:bundleEngineIdentity});
  const reverseIds=[],used=new Set();
  function derived(kind,bundleId,origins=[]){
    const nativeId='rbn.'+kind+'.'+hashData({contextId,kind,bundleId});
    need(nativeId.length<=L3_BUNDLE_NATIVE_LIMITS.nativeIdLength&&!used.has(nativeId),'ROOM_BUNDLE_NATIVE_ID','/reverseIds');used.add(nativeId);reverseIds.push({nativeId,kind,bundleId,origins});return nativeId;
  }
  const origin=(record,sourceIds=[])=>({instanceId:record.instanceId,archetypeId:record.archetypeId,localId:record.localId,geometryRef:record.geometryRef,sourceIds});
  const worldId=derived('world',bundle.bundleId),actorId=derived('actor',ROOM_BODY_PROFILE.bodyProfileId);
  const nativeFloors=bundle.recipe.floors.map((f,index)=>{
    const origins=candidate.instances.flatMap(i=>i.floorMap.filter(m=>m.bundleFloorId===f.bundleFloorId).map(m=>({instanceId:i.instanceId,archetypeId:i.archetypeId,localId:m.localFloorId,geometryRef:i.geometryRef,sourceIds:[]})));
    return{bundleFloorId:f.bundleFloorId,nativeFloorId:derived('floor',f.bundleFloorId,origins),surfaceH:f.surfaceH,index};
  });
  const floor=id=>nativeFloors.find(f=>f.bundleFloorId===id);
  const floorMapping=candidate.instances.flatMap(i=>i.floorMap.map(m=>({...m,instanceId:i.instanceId,archetypeId:i.archetypeId,geometryRef:i.geometryRef,nativeFloorId:floor(m.bundleFloorId).nativeFloorId,nativeFloorIndex:floor(m.bundleFloorId).index,elevationM:m.bundleSurfaceH})));
  const mapping=new Map(),records=new Map(candidate.reverseIds.map(r=>[r.bundleId,r]));
  const deriveRecord=(kind,id,sourceIds=[])=>{
    const r=records.get(id);need(r&&r.kind===kind,'ROOM_BUNDLE_NATIVE_REVERSE_SOURCE','/reverseIds/'+id);
    const originals=sourceIds.map(s=>{const source=records.get(s);need(source&&source.instanceId===r.instanceId,'ROOM_BUNDLE_NATIVE_REVERSE_SOURCE','/sourceIds');return source.localId;});
    const nativeId=derived(kind,id,[origin(r,originals)]);mapping.set(id,nativeId);return nativeId;
  };
  const g=candidate.geometry;
  const sourceElements=g.sourceElements.map(s=>({...s,sourceId:deriveRecord('source-element',s.sourceId)}));
  const supports=g.supports.map(s=>({...s,id:deriveRecord('support',s.id,s.sourceIds),floorId:floor(s.floorId).nativeFloorId,sourceIds:s.sourceIds.map(id=>mapping.get(id))}));
  const blockers=g.blockers.map(s=>({...s,id:deriveRecord('blocker',s.id,s.sourceIds),sourceIds:s.sourceIds.map(id=>mapping.get(id))}));
  const anchors=[],ports=[],reservedZones=[];
  const library=bundleSelectedInput().library;
  for(const i of candidate.instances){
    const mapped=floorMapping.find(m=>m.instanceId===i.instanceId),binding=library.design.contentBindings.find(b=>b.contentId===i.contentId);
    for(const a of i.anchors)anchors.push({...a,nativeId:deriveRecord('anchor',a.anchorId),instanceId:i.instanceId,localFloorId:mapped.localFloorId,bundleFloorId:mapped.bundleFloorId,nativeFloorId:mapped.nativeFloorId,supportId:a.supportId===null?null:mapping.get(a.supportId)});
    for(const p of i.ports)ports.push({...p,nativeId:deriveRecord('port',p.portId),instanceId:i.instanceId,localFloorId:mapped.localFloorId,bundleFloorId:mapped.bundleFloorId,nativeFloorId:mapped.nativeFloorId,supportId:mapping.get(p.supportId),
      sourceExitIds:binding.portBindings.filter(b=>b.portId===p.sourcePortId).map(b=>b.sourceExitId),sourcePermissionEvaluated:false,sourceEntryBound:false});
    for(const z of i.reservedZones)reservedZones.push({...z,nativeId:deriveRecord('reservation',z.zoneId),instanceId:i.instanceId});
  }
  const mates=candidate.mates.map(m=>{
    const a=ports.find(p=>p.portId===m.a.portId),b=ports.find(p=>p.portId===m.b.portId);
    return{mateId:m.mateId,nativeId:derived('mate',m.mateId),a:{instanceId:a.instanceId,portId:a.portId,nativePortId:a.nativeId},b:{instanceId:b.instanceId,portId:b.portId,nativePortId:b.nativeId},position:a.position,normal:a.normal,widthM:a.clearWidthM,heightM:a.clearHeightM,bundleFloorId:a.bundleFloorId,nativeFloorId:a.nativeFloorId,sourceExitIds:bundle.sourceAssociations.filter(s=>s.mateId===m.mateId).map(s=>s.sourceExitId),sourcePermissionEvaluated:false,sourceEntryBound:false};
  });
  const matched=new Set(mates.flatMap(m=>[m.a.portId,m.b.portId]));
  const queryGeometry=validateRoomGeometry({...g,sourceElements,supports,blockers,floors:nativeFloors.map(f=>({floorId:f.nativeFloorId,surfaceH:f.surfaceH}))});
  need(g.bounds.min.x>=0&&g.bounds.min.y>=0&&nativeFloors.every(f=>f.surfaceH>=0),'ROOM_BUNDLE_NATIVE_COORDINATES','/request','Use a proper bundle translation with nonnegative SDK horizontal coordinates and floor elevations.');
  const world={kind:'nautilus-extended-world',version:1,id:worldId,name:'Fixed L3 measured bundle query',profileId:'native-metres-v1',
    bounds:{widthM:Math.ceil(g.bounds.max.x+1),depthM:Math.ceil(g.bounds.max.y+1),minHeightM:Math.min(0,g.bounds.min.h),heightM:Math.ceil(g.bounds.max.h+1)},
    floors:nativeFloors.map(f=>({id:f.nativeFloorId,index:f.index,label:'Common measured bundle floor '+f.index,elevationM:f.surfaceH})),
    surfaces:[...supports.map(s=>({id:s.id,floorId:s.floorId,role:'floor',bounds:s.bounds,supports:true,supportFloorId:s.floorId})),...blockers.map(s=>({id:s.id,floorId:nativeFloors[0].nativeFloorId,role:'solid',bounds:s.bounds,supports:false,supportFloorId:null}))],entities:[],links:[]};
  return freeze({schemaVersion:1,profile:L3_BUNDLE_NATIVE_PROFILE,scope:'fixed-l3-native-query-only',frame:'bundle-query-metres-identical-to-sdk-metres',contextId,source,request,body:ROOM_BODY_PROFILE,movement:L3_BUNDLE_NATIVE_MOVEMENT,limits:L3_BUNDLE_NATIVE_LIMITS,engineIdentity:bundleEngineIdentity,
    bundle,world,actorId,floorMapping,reverseIds,anchors,ports:ports.map(p=>({...p,matched:matched.has(p.portId)})),mates,reservedZones,queryGeometry,
    guarantees:{queryGeometryPinned:true,localBundleNativeFloorsExplicit:true,sourceLedgerPreserved:true,sourcePermissionEvaluated:false,sourceEntryBound:false,campaignPlacementProved:false,storyExecuted:false,renderedGeometryProved:false}});
}
