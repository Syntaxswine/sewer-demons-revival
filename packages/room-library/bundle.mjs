import {isPromise} from 'node:util/types';
import {data,fields,need,freeze,canonical,hashData,RoomLibraryError} from './data.mjs';
import {transformPoint} from './geometry.mjs';
import {createL3BundleRecipe,bundleSelectedInput,ROOM_BUNDLE_LIMITS,ROOM_BUNDLE_QUERY_POLICY} from './bundle-recipe.mjs';
import {compileL3BundleGeometry,inspectRoomBundleGeometry,queryRoomBundleSegment,bundleWorkLimits,ROOM_BUNDLE_QUERY_PROFILES} from './bundle-geometry.mjs';

export const L3_ROOM_BUNDLE_PROFILE='l3-room-bundle-v1';
const cache=new Map();
function options(input={}){
  const o=data(input);fields(o,[],'/options',['quarterTurn','translation','queryLimits']);
  const recipeOptions={};for(const k of ['quarterTurn','translation'])if(o[k]!==undefined)recipeOptions[k]=o[k];
  return{recipe:createL3BundleRecipe(recipeOptions),queryLimits:bundleWorkLimits(o.queryLimits)};
}
function context(recipe,queryLimits){
  const body={schemaVersion:1,profile:L3_ROOM_BUNDLE_PROFILE,recipeId:recipe.recipeId,selectionId:recipe.selection.selectionId,inputId:recipe.inputId,libraryId:recipe.libraryId,sourceLedgerDigest:recipe.sourceLedgerDigest,request:recipe.request,body:recipe.body,queryPolicy:ROOM_BUNDLE_QUERY_POLICY,limits:ROOM_BUNDLE_LIMITS,queryLimits};
  return freeze({...body,contextId:'room-bundle-context:'+hashData(body)});
}
export function getL3RoomBundleContext(input={}){const o=options(input);return context(o.recipe,o.queryLimits);}

function unavailableCapabilities(recipe,candidate){
  const ordinary=ROOM_BUNDLE_QUERY_PROFILES[0],query=(i,from,to)=>queryRoomBundleSegment(candidate,{from,to,bundleFloorId:i.floorMap[0].bundleFloorId,profileId:ordinary.profileId});
  const hub=candidate.instances.find(i=>i.contentId==='TheChokedArch'),drain=candidate.instances.find(i=>i.contentId==='TheDeadLetterDrain');
  const lowFrom=hub.anchors.find(a=>a.sourceAnchorId==='standing.low-approach').position,lowMark=hub.anchors.find(a=>a.sourceAnchorId==='landmark.low-squeeze').position,lowTo={...lowMark,h:hub.floorMap[0].bundleSurfaceH};
  const drainStory=drain.anchors.find(a=>a.anchorId===drain.storyAnchorId).position;
  const waterTo=transformPoint({x:1.76,y:0,h:0},drain.translation,drain.quarterTurn),terminalTo=transformPoint({x:5.9,y:0,h:0},drain.translation,drain.quarterTurn);
  const low=query(hub,lowFrom,lowTo),water=query(drain,drainStory,waterTo),terminal=query(drain,drainStory,terminalTo);
  need(!low.clear&&low.diagnosticCodes.includes('OBSTRUCTED')&&!water.clear&&water.diagnosticCodes.includes('NO_SUPPORT')&&!terminal.clear&&terminal.diagnosticCodes.includes('OBSTRUCTED'),'BUNDLE_UNSUPPORTED_CAPABILITY','/capabilities');
  return[
    {capabilityId:'low-choke-standing',sourceExitIds:recipe.sourceAssociations.filter(a=>a.diagnosticCodes.includes('LOW_CHOKE_STANDING_UNAVAILABLE')).map(a=>a.sourceExitId),status:'unsupported',reason:'The authored 1.2 m choke has no standing-body route in either source branch.',query:low},
    {capabilityId:'drain-water',sourceExitIds:[],status:'unsupported',reason:'The dry margin is finite. Stagnant water has no standing support.',query:water},
    {capabilityId:'drain-terminal',sourceExitIds:[],status:'unsupported',reason:'The original terminal remains closed; no terminal port or dry floor is invented.',query:terminal},
    {capabilityId:'crawl-arrival',sourceExitIds:['TheCrawl:exit:0','TheCrawlCleared:exit:0'],status:'unbuilt',reason:'Neither original inbound source variant supplies a measured arrival port.',query:null},
    {capabilityId:'external-counterparts',sourceExitIds:recipe.sourceAssociations.filter(a=>a.diagnosticCodes.includes('EXTERNAL_COUNTERPART_UNBUILT')).map(a=>a.sourceExitId),status:'unbuilt',reason:'GreatSink, Corkscrew and Cistern counterparts remain outside this measured bundle.',query:null}
  ].map(c=>({...c,sourcePermissionEvaluated:false,sourceEntryBound:false,effectsExecuted:false}));
}

export function createL3RoomBundle(input={}){
  const {recipe,queryLimits}=options(input),ctx=context(recipe,queryLimits);
  if(cache.has(ctx.contextId))return cache.get(ctx.contextId);
  const candidate=compileL3BundleGeometry(recipe,bundleSelectedInput()),evidence=inspectRoomBundleGeometry(candidate,queryLimits);
  const paths=evidence.paths.map(p=>({...p,witnessId:'bundle-path:'+hashData(p)}));
  const sourceAssociations=recipe.sourceAssociations.map(a=>{
    const matches=a.mateId?paths.filter(p=>p.mateId===a.mateId&&p.fromInstanceId===a.fromInstanceId&&p.toInstanceId===a.toInstanceId):[];
    need(!a.mateId||matches.length===2,'BUNDLE_SOURCE_PATH','/sourceAssociations/'+a.sourceExitId);
    return{...a,geometryStatus:matches.length?'proved':a.geometryStatus,diagnosticCodes:matches.length?['PURE_GEOMETRY_ONLY_PERMISSION_UNBOUND']:a.diagnosticCodes,geometryWitnessIds:matches.map(p=>p.witnessId)};
  });
  const unavailable=unavailableCapabilities(recipe,candidate),capabilityWork={pathChecks:0,pathSegments:0,coverageWork:0};
  for(const c of unavailable)if(c.query)for(const k of Object.keys(capabilityWork))capabilityWork[k]+=c.query.work[k];
  const total=Object.fromEntries(Object.keys(capabilityWork).map(k=>[k,evidence.work[k]+capabilityWork[k]]));
  for(const k of Object.keys(total))need(total[k]<=queryLimits[k],'BUNDLE_TOTAL_WORK_BUDGET','/work/'+k);
  const body={schemaVersion:1,profile:L3_ROOM_BUNDLE_PROFILE,scope:'fixed-l3-pure-bundle-query-only',context:ctx,recipe,candidate,evidence:{...evidence,paths},sourceAssociations,
    unavailableCapabilities:unavailable,work:{geometry:evidence.work,capabilities:capabilityWork,total},sourceRouteBindings:[],campaignInstances:[],
    guarantees:{fixedSelectedGeometryValidated:true,sourceLedgerPreserved:true,wholeFootSupportProved:true,ordinaryBodyPathsProved:true,fullDeclaredLanePathsProved:true,seamUnionProved:true,
      sourcePermissionEvaluated:false,sourceEntryBound:false,storyExecuted:false,nativeProviderProved:false,renderedGeometryProved:false,campaignPlacementProved:false}};
  const bundle=freeze(data({...body,bundleId:'room-bundle:'+hashData(body)}));
  // Bounded memoization only; returned records are detached and recursively frozen.
  if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(ctx.contextId,bundle);return bundle;
}
export function validateL3RoomBundle(input,expectedContextId){
  const value=data(input);need(value?.schemaVersion===1&&value.profile===L3_ROOM_BUNDLE_PROFILE,'BUNDLE_PROFILE','/');
  if(expectedContextId!==undefined)need(typeof expectedContextId==='string'&&value.context?.contextId===expectedContextId,'BUNDLE_CONTEXT','/context');
  need(value.context?.limits&&hashData(value.context.limits)===hashData(ROOM_BUNDLE_LIMITS),'BUNDLE_LIMITS','/context/limits');
  const expected=createL3RoomBundle({...value.context.request,queryLimits:value.context.queryLimits});
  need(hashData(value)===hashData(expected),'BUNDLE_IDENTITY','/');return expected;
}
export const encodeL3RoomBundle=(input,expectedContextId)=>canonical(validateL3RoomBundle(input,expectedContextId));
export function decodeL3RoomBundle(text,expectedContextId){need(typeof text==='string','BUNDLE_TEXT_REQUIRED','/');return validateL3RoomBundle(text,expectedContextId);}

/** One common untrusted decoder for constructor and load; no async result is adopted. */
export function createL3RoomBundleStore(supplied={}){
  need(supplied&&[Object.prototype,null].includes(Object.getPrototypeOf(supplied))&&Reflect.ownKeys(supplied).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(supplied,k),'value')&&Object.getOwnPropertyDescriptor(supplied,k).enumerable),'PLAIN_DATA_REQUIRED','/store');
  fields(supplied,[],'/store',['saved','contextId','persist']);
  const contextId=supplied.contextId===undefined?getL3RoomBundleContext().contextId:supplied.contextId,persist=supplied.persist===undefined?()=>true:supplied.persist;
  need(typeof contextId==='string'&&typeof persist==='function','BUNDLE_STORE_BINDING','/store');
  let accepted=supplied.saved===undefined||supplied.saved===null?null:decodeL3RoomBundle(supplied.saved,contextId),busy=false;
  const refusal=error=>{const e=error instanceof RoomLibraryError?error:new RoomLibraryError('BUNDLE_REFUSED','/');return freeze({ok:false,code:e.code,diagnostics:e.diagnostics});};
  function commit(make){
    if(busy)return refusal(new RoomLibraryError('REENTRANT_BUNDLE','/'));busy=true;
    try{
      const candidate=make();need(candidate.context.contextId===contextId,'BUNDLE_CONTEXT','/context');const saved=canonical(candidate);let result;
      // Observe ordinary actual Promises without adopting asynchronous writes.
      // Intrinsic then still reads constructor/@@species. If that observation
      // throws, the candidate is refused but the host owns any unobserved
      // rejection. This trusted callback is not an arbitrary async sandbox.
      try{result=persist(saved);if(isPromise(result))void Promise.prototype.then.call(result,()=>{},()=>{});}catch{need(false,'PERSISTENCE_FAILED','/persist');}
      need(result===true,'PERSISTENCE_REFUSED','/persist');accepted=candidate;return freeze({ok:true,bundle:accepted});
    }catch(error){return refusal(error);}finally{busy=false;}
  }
  return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,generate:opts=>commit(()=>createL3RoomBundle(opts)),load:text=>commit(()=>decodeL3RoomBundle(text,contextId))});
}
