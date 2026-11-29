// Opt-in pure placement: fixed measured geometry plus an independently validated C2 world.
import {validateSourceWorld,GENERATOR_VERSION,generationPolicy,connectorLedger,routeIdFor} from '../campaign/index.mjs';
import {createL3RoomBundle} from './bundle.mjs';
import {bundleSelectedInput,getL3BundleEvidence} from './bundle-recipe.mjs';
import {data,fields,text,need,freeze,canonical,hashData,RoomLibraryError} from './data.mjs';

export const L3_ROOM_PLACEMENT_PROFILE='seeded-l3-room-placement-v1';
export const L3_ROOM_PLACEMENT_LIMITS=freeze({bytes:8_000_000,worldBytes:4_000_000,nodes:250_000,depth:28,worldPlaces:187,worldRoutes:4096,sourceExits:688,passages:245,instances:4,mates:3,candidates:1,extentM:128});
export const L3_ROOM_PLACEMENT_POLICY=freeze({id:'seeded-l3-whole-bundle-placement-v1',transform:'placement-seed-sha256-v1',coordinates:'independent-query-metres-v1',source:'public-c2-source-validation-v1',routePermission:'never-evaluated-v1',generatedConnectors:'always-unbound-no-source-exit-v1'});
// FIRST coverage remains historical when a later matrix is supplied separately.
export const L3_ROOM_PLACEMENT_STAGE=freeze({stage:'first-actual-world-placement',worldSeed:'placement-world-0',placementSeed:'l3-placement-0',completeExample:true,seedMatrixComplete:false,remainingSeedMatrix:'pending'});

export function deriveL3RoomPlacementTransform(placementSeed){
  text(placementSeed,'/placementSeed',128);
  const digest=hashData({profile:L3_ROOM_PLACEMENT_POLICY.transform,placementSeed}),byte=i=>Number.parseInt(digest.slice(i*2,i*2+2),16);
  return freeze({quarterTurn:byte(0)%4,translation:{x:24+2*(byte(1)%9),y:24+2*(byte(2)%9),h:1+byte(3)%6}});
}
function checkedWorld(input){
  const world=data(input,{maxBytes:L3_ROOM_PLACEMENT_LIMITS.worldBytes});
  try{validateSourceWorld(world);}catch(error){throw new RoomLibraryError('PLACEMENT_CAMPAIGN_'+(error.code||'INVALID'),'/world',error.message);}
  need(world.generatorVersion===GENERATOR_VERSION&&world.generationProfile===generationPolicy.profile,'PLACEMENT_PROCEDURAL_WORLD_REQUIRED','/world');
  return freeze(world);
}
const permission=()=>({permissionStatus:'not-evaluated',sourceEntryBound:false,effectsExecuted:false});

export function createL3RoomPlacement(supplied){
  const o=data(supplied);fields(o,['world','placementSeed'],'/options',['queryLimits']);text(o.placementSeed,'/placementSeed',128);
  const world=checkedWorld(o.world),transform=deriveL3RoomPlacementTransform(o.placementSeed),bundle=createL3RoomBundle({...transform,...(o.queryLimits===undefined?{}:{queryLimits:o.queryLimits})});
  const request={placementSeed:o.placementSeed,queryLimits:bundle.context.queryLimits},library=bundleSelectedInput().library,ledger=bundle.recipe.sourceLedger;
  need(world.contentDigest===ledger.catalogueDigest,'PLACEMENT_SOURCE_IDENTITY','/world/contentDigest');
  const contextBody={schemaVersion:1,profile:L3_ROOM_PLACEMENT_PROFILE,world:{worldId:world.worldId,digest:hashData(world),seed:world.seed,generatorVersion:world.generatorVersion,generationProfile:world.generationProfile,contentDigest:world.contentDigest,sourceCommit:ledger.sourceCommit,sourceIndexId:ledger.sourceIndexId},
    bundle:{bundleId:bundle.bundleId,contextId:bundle.context.contextId,recipeId:bundle.recipe.recipeId,selectionId:bundle.recipe.selection.selectionId,inputId:bundle.recipe.inputId,libraryId:bundle.recipe.libraryId,sourceLedgerDigest:bundle.recipe.sourceLedgerDigest,artistCommit:bundle.recipe.selection.artistCommit,evidenceId:bundle.recipe.evidenceId},
    request,transform,body:bundle.recipe.body,queryPolicy:bundle.recipe.queryPolicy,policy:L3_ROOM_PLACEMENT_POLICY,limits:L3_ROOM_PLACEMENT_LIMITS};
  const context=freeze({...contextBody,contextId:'room-placement-context:'+hashData(contextBody)}),scoped=(kind,value)=>'placed-'+kind+':'+hashData({contextId:context.contextId,value});
  const places=world.levels.flatMap(l=>l.places.map(p=>({...p,levelId:l.levelId}))),byContent=new Map(places.map(p=>[p.contentId,p])),aliasByContent=new Map(library.aliases.map(a=>[a.contentId,a]));
  need(places.length===L3_ROOM_PLACEMENT_LIMITS.worldPlaces&&ledger.sourceExits.length===L3_ROOM_PLACEMENT_LIMITS.sourceExits&&ledger.passageDispositions.length===L3_ROOM_PLACEMENT_LIMITS.passages,'PLACEMENT_SOURCE_COUNTS','/world');
  const sourceArrangement=getL3BundleEvidence().arrangement;
  const floorMappings=bundle.candidate.instances.flatMap(i=>i.floorMap.map(m=>{
    const original=sourceArrangement.instances.find(s=>s.instanceId===i.instanceId);need(original&&m.localSurfaceH+original.translation.h===0&&m.bundleSurfaceH===transform.translation.h,'PLACEMENT_FLOOR_MAPPING','/floors/'+i.instanceId);
    return{instanceId:scoped('instance',i.instanceId),bundleInstanceId:i.instanceId,localFloorId:m.localFloorId,localSurfaceH:m.localSurfaceH,bundleFloorId:m.bundleFloorId,bundleReferenceSurfaceH:0,
      placementFloorId:scoped('floor',m.bundleFloorId),placementSurfaceH:m.bundleSurfaceH,queryFloorId:m.bundleFloorId,querySurfaceH:m.bundleSurfaceH,queryFrame:'already-transformed-placement-metres'};
  }));
  const instances=bundle.candidate.instances.map(i=>{
    const place=byContent.get(i.contentId),alias=aliasByContent.get(i.contentId),recipe=bundle.recipe.instances.find(r=>r.instanceId===i.instanceId),floor=floorMappings.find(f=>f.bundleInstanceId===i.instanceId);
    need(place?.levelId==='L3'&&alias?.physicalLocationId===i.contentId,'PLACEMENT_PHYSICAL_ROOT','/instances/'+i.instanceId);
    return{instanceId:floor.instanceId,bundleInstanceId:i.instanceId,physicalLocationId:i.contentId,worldPlaceId:place.placeId,archetypeId:i.archetypeId,geometryRef:i.geometryRef,visualManifestRef:recipe.visualManifestRef,quarterTurn:i.quarterTurn,translation:i.translation,storyAnchorId:i.storyAnchorId,placementFloorId:floor.placementFloorId,queryFloorId:floor.queryFloorId,
      contentViews:library.aliases.filter(a=>a.physicalLocationId===i.contentId).map(a=>{const view=byContent.get(a.contentId);need(view,'PLACEMENT_ALIAS_WORLD','/aliases/'+a.contentId);return{contentId:view.contentId,worldPlaceId:view.placeId,passageIds:view.passageIds,aliasChain:a.chain};})};
  });
  need(instances.length===4&&bundle.candidate.mates.length===3,'PLACEMENT_BUNDLE_COUNT','/instances');
  const instanceFor=root=>instances.find(i=>i.physicalLocationId===root),placeBindings=places.map(p=>{
    const a=aliasByContent.get(p.contentId),instance=instanceFor(a?.physicalLocationId);need(a&&byContent.has(a.physicalLocationId),'PLACEMENT_ALIAS_WORLD','/places/'+p.placeId);
    const sourceBinding=library.design.contentBindings.find(b=>b.contentId===p.contentId);
    return{worldPlaceId:p.placeId,contentId:p.contentId,levelId:p.levelId,passageIds:p.passageIds,physicalLocationId:a.physicalLocationId,rootWorldPlaceId:byContent.get(a.physicalLocationId).placeId,aliasChain:a.chain,
      viewDisposition:a.chain.length>1?'co-located-view':'physical-root',geometryStatus:instance?'placed-candidate':'unbuilt',instanceId:instance?.instanceId??null,bundleInstanceId:instance?.bundleInstanceId??null,
      storyAnchorId:instance&&sourceBinding.storyAnchorId?instance.bundleInstanceId+'.'+sourceBinding.storyAnchorId:null,...permission()};
  }),bindingByPlace=new Map(placeBindings.map(p=>[p.worldPlaceId,p]));
  const aliases=library.aliases.map(a=>({...a,worldPlaceId:byContent.get(a.contentId).placeId,rootWorldPlaceId:byContent.get(a.physicalLocationId).placeId,instanceId:instanceFor(a.physicalLocationId)?.instanceId??null}));
  const generated=new Map(connectorLedger(world).map(r=>[r.routeId,r])),exitsByRoute=new Map(ledger.sourceExits.map(e=>[routeIdFor(e.exitId),e]));
  const worldRoutes=world.routes.map(route=>{
    const exit=exitsByRoute.get(route.routeId),gen=generated.get(route.routeId),from=bindingByPlace.get(route.fromPlaceId),to=bindingByPlace.get(route.toPlaceId),association=exit?bundle.sourceAssociations.find(a=>a.sourceExitId===exit.exitId):null;
    need(Boolean(exit)!==Boolean(gen),'PLACEMENT_ROUTE_PROVENANCE','/routes/'+route.routeId);
    let geometryStatus='unbound',diagnosticCodes=['ENDPOINT_OR_PORT_GEOMETRY_UNBUILT'],geometry=null;
    if(gen)diagnosticCodes=['GENERATED_CONNECTOR_GEOMETRY_UNBOUND'];
    else if(route.kind==='story'){geometryStatus='story-only';diagnosticCodes=['STORY_TRANSFER_NOT_PHYSICAL'];}
    else if(from.physicalLocationId===to.physicalLocationId){geometryStatus='co-located-unbound';diagnosticCodes=['CO_LOCATED_SOURCE_TRIGGER_UNBOUND'];}
    else if(association?.geometryStatus==='proved'){
      const fromInstance=instanceFor(from.physicalLocationId),toInstance=instanceFor(to.physicalLocationId),mate=bundle.candidate.mates.find(m=>m.mateId===association.mateId),floor=floorMappings.find(f=>f.instanceId===fromInstance?.instanceId),paths=bundle.evidence.paths.filter(p=>association.geometryWitnessIds.includes(p.witnessId));
      need(fromInstance&&toInstance&&mate&&paths.length===2&&paths.every(p=>p.fromInstanceId===fromInstance.bundleInstanceId&&p.toInstanceId===toInstance.bundleInstanceId&&p.bundleFloorId===floor.queryFloorId),'PLACEMENT_ROUTE_WITNESS','/routes/'+route.routeId);
      const end=mate.a.instanceId===fromInstance.bundleInstanceId?mate.a:mate.b,other=end===mate.a?mate.b:mate.a;
      geometry={mateId:mate.mateId,placementMateId:scoped('mate',mate.mateId),fromInstanceId:fromInstance.instanceId,toInstanceId:toInstance.instanceId,fromPortId:end.portId,toPortId:other.portId,placementFloorId:floor.placementFloorId,queryFloorId:floor.queryFloorId,
        witnesses:paths.map(p=>({witnessId:p.witnessId,profileId:p.profileId,fromAnchorId:p.fromAnchorId,toAnchorId:p.toAnchorId,frame:'placement-query-metres'}))};
      geometryStatus='witnessed-candidate';diagnosticCodes=['GEOMETRY_ONLY_PERMISSION_UNBOUND'];
    }else if(association){geometryStatus=association.geometryStatus==='unsupported'?'unsupported':'unbound';diagnosticCodes=association.diagnosticCodes;}
    return{...route,sourceExitId:exit?.exitId??null,sourcePassageId:exit?.passageId??null,generatedProvenance:gen??null,conditions:exit?.conditions??[],precedingActionEffects:exit?.precedingActionEffects??[],
      passageEffectIds:exit?ledger.sourceEffects.filter(e=>e.passageId===exit.passageId).map(e=>e.effectId):[],direction:'directed',fromInstanceId:from.instanceId,toInstanceId:to.instanceId,geometryStatus,diagnosticCodes,geometry,...permission()};
  }),routeById=new Map(worldRoutes.map(r=>[r.routeId,r]));
  const gates=worldRoutes.filter(r=>r.gateId!==null).map(r=>({gateId:r.gateId,worldRouteId:r.routeId,sourceExitId:r.sourceExitId,sourcePassageId:r.sourcePassageId,conditions:r.conditions,precedingActionEffects:r.precedingActionEffects,passageEffectIds:r.passageEffectIds,...permission()}));
  const sourceExits=ledger.sourceExits.map(e=>{
    const route=routeById.get(routeIdFor(e.exitId)),from=e.fromContentId?byContent.get(e.fromContentId):null,to=e.toContentId?byContent.get(e.toContentId):null;
    const disposition=route?route.geometryStatus:e.expression!==null?'dynamic-unbound':e.kind==='story'?'story-only':from&&to&&aliasByContent.get(from.contentId).physicalLocationId===aliasByContent.get(to.contentId).physicalLocationId?'co-located-source-transfer-unbound':'non-world-source-transfer-unbound';
    return{sourceExitId:e.exitId,sourcePassageId:e.passageId,classification:e.classification,kind:e.kind,worldRouteId:route?.routeId??null,fromWorldPlaceId:from?.placeId??null,toWorldPlaceId:to?.placeId??null,disposition,...permission()};
  });
  const passages=ledger.passageDispositions.map(p=>{
    const place=p.canonicalPlaceId?byContent.get(p.canonicalPlaceId):null,binding=place?bindingByPlace.get(place.placeId):null;
    return{passageId:p.passageId,sourceClassification:p.sourceClassification,canonicalContentId:p.canonicalPlaceId,worldPlaceId:place?.placeId??null,physicalLocationId:binding?.physicalLocationId??null,instanceId:binding?.instanceId??null,
      disposition:p.sourceClassification==='state-variant'?'same-place-state-view':p.sourceClassification==='place'?binding.viewDisposition:p.sourceClassification,...permission()};
  });
  const totals={worldLevels:world.levels.length,worldPlaces:places.length,worldRoutes:worldRoutes.length,sourceExits:sourceExits.length,sourceBackedWorldRoutes:worldRoutes.filter(r=>r.sourceExitId!==null).length,generatedWorldRoutes:generated.size,gates:gates.length,passages:passages.length,rootResolutionRecords:aliases.length,directAliasDeclarations:aliases.filter(a=>a.declaredPhysicalLocationId!==a.contentId).length,physicalRoots:new Set(aliases.map(a=>a.physicalLocationId)).size,coLocatedViews:aliases.filter(a=>a.chain.length>1).length,instances:instances.length,mates:bundle.candidate.mates.length,witnessedWorldRoutes:worldRoutes.filter(r=>r.geometryStatus==='witnessed-candidate').length,ordinaryBodyPaths:bundle.evidence.paths.filter(p=>p.profileId==='ordinary-standing-square-v1').length,fullLanePaths:bundle.evidence.paths.filter(p=>p.profileId==='declared-lane-square-100-240-v1').length,sourceEvents:0};
  need(totals.witnessedWorldRoutes===6&&totals.sourceBackedWorldRoutes+totals.generatedWorldRoutes===totals.worldRoutes,'PLACEMENT_ROUTE_COUNTS','/routes');
  const body={schemaVersion:1,profile:L3_ROOM_PLACEMENT_PROFILE,scope:'first-whole-l3-bundle-placement-candidate',context,request,frame:{id:'placement-query-x-y-horizontal-h-up-metres',bundleToPlacement:transform,transformedBundleAlreadyInPlacementFrame:true,abstractWorldLayoutUsedAsMetres:false},world,bundle,instances,floorMappings,placeBindings,worldRoutes,gates,sourceExits,passages,aliases,totals,
    guarantees:{sourceWorldPolicyValidated:true,completeWorldRetained:true,selectedFourFormBundleLinked:true,transformedFiniteGeometryChecked:true,ordinaryBodyAndFullLaneWitnessesChecked:true,allWorldRoutesAccounted:true,allSourceDispositionsPreserved:true,
      sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,campaignPlacementProved:false,nativeProviderProved:false,renderedGeometryProved:false,playableWorldProved:false}};
  return freeze(data({...body,placementId:'room-placement:'+hashData(body)}));
}
export function validateL3RoomPlacement(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===L3_ROOM_PLACEMENT_PROFILE,'PLACEMENT_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.context?.contextId===expectedContextId,'PLACEMENT_CONTEXT','/context');
  const expected=createL3RoomPlacement({world:value.world,placementSeed:value.request?.placementSeed,queryLimits:value.request?.queryLimits});
  need(hashData(value)===hashData(expected),'PLACEMENT_IDENTITY','/');return expected;
}
export const encodeL3RoomPlacement=(input,expectedContextId)=>canonical(validateL3RoomPlacement(input,expectedContextId));
export function decodeL3RoomPlacement(saved,expectedContextId){need(typeof saved==='string','PLACEMENT_TEXT_REQUIRED','/');return validateL3RoomPlacement(saved,expectedContextId);}

/** In-memory acceptance only. Both restore paths use the same bounded decoder. */
export function createL3RoomPlacementStore(options={}){
  need(options&&[Object.prototype,null].includes(Object.getPrototypeOf(options))&&Reflect.ownKeys(options).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(options,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(options,k),'value')),'PLAIN_DATA_REQUIRED','/store');
  fields(options,[],'/store',['saved','contextId']);const expected=options.contextId;if(expected!==undefined)text(expected,'/contextId',192);
  let accepted=options.saved===undefined||options.saved===null?null:decodeL3RoomPlacement(options.saved,expected);
  function commit(make){try{const candidate=make();if(expected!==undefined)need(candidate.context.contextId===expected,'PLACEMENT_CONTEXT','/context');accepted=candidate;return freeze({ok:true,placement:accepted});}catch(error){const e=error instanceof RoomLibraryError?error:new RoomLibraryError('PLACEMENT_REFUSED','/');return freeze({ok:false,code:e.code,diagnostics:e.diagnostics});}}
  return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,load:saved=>commit(()=>decodeL3RoomPlacement(saved,expected)),generate:options=>commit(()=>createL3RoomPlacement(options))});
}
