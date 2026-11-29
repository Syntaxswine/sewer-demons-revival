import {validateSourceWorld,connectorLedger} from '../campaign/index.mjs';
import {validateRoomLibrary} from './library.mjs';
import {sourceExitById} from './source.mjs';
import {data,fields,text,need,freeze,hashData,canonical,order,overlap,ROOM_LIMITS,ROOM_BODY_PROFILE,RoomLibraryError} from './data.mjs';
import {rotatePoint,transformPoint,transformBox,supportedBody} from './geometry.mjs';
import {internalPath,segmentClear} from './paths.mjs';
export const ASSEMBLER_VERSION='room-assembly-0.1.0';
const nativeId=(kind,value)=>kind+':'+hashData(value);
const near=(a,b)=>Math.abs(a-b)<=1e-8;
const samePoint=(a,b)=>['x','y','h'].every(k=>near(a[k],b[k]));
function random(seed){let value=Number.parseInt(hashData(seed).slice(0,8),16)>>>0;return()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};}
function shuffled(values,next){const out=values.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function checkedWorld(input){try{return freeze(validateSourceWorld(data(input)));}catch(error){throw new RoomLibraryError('CAMPAIGN_'+(error.code||'INVALID'),'/world',error.message);}}
function unionBounds(boxes){return {min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...boxes.map(b=>b.min[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...boxes.map(b=>b.max[k]))]))};}
const movedNormal=(p,q)=>{const r=rotatePoint({...p.normal,h:0},q);return {x:r.x,y:r.y};};
const instanceBox=record=>transformBox(record.geometry.bounds,record.position,record.quarterTurn);
function candidateGeometry(records){
  const supports=[],blockers=[];
  for(const r of records){
    for(const s of r.geometry.supports){const bounds=transformBox(s.bounds,r.position,r.quarterTurn),surfaceH=s.surfaceH+r.position.h;supports.push({...s,id:r.root+'|'+s.id,floorId:String(surfaceH),surfaceH,bounds});}
    for(const s of r.geometry.blockers)blockers.push({...s,bounds:transformBox(s.bounds,r.position,r.quarterTurn)});
  }
  return {supports,blockers};
}

export function assembleCampaignRooms(input){
  const options=data(input);fields(options,['world','library','seed'],'/options',['attemptLimit','extentM']);
  const world=checkedWorld(options.world),library=validateRoomLibrary(options.library);text(options.seed,'/seed',128);
  const attemptLimit=options.attemptLimit??32,extentM=options.extentM??256;
  need(Number.isSafeInteger(attemptLimit)&&attemptLimit>=1&&attemptLimit<=ROOM_LIMITS.attempts,'GENERATION_BUDGET','/attemptLimit');
  need(Number.isSafeInteger(extentM)&&extentM>=4&&extentM<=4096,'GENERATION_BUDGET','/extentM');
  const next=random({worldId:world.worldId,libraryId:library.libraryId,seed:options.seed,assemblerVersion:ASSEMBLER_VERSION});
  const forms=new Map(library.design.archetypes.map(a=>[a.archetypeId,a])),files=new Map(library.geometryFiles.map(f=>[f.path,f.geometry]));
  const bindings=new Map(library.design.contentBindings.map(b=>[b.contentId,b])),aliases=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId]));
  const places=new Map(world.levels.flatMap(l=>l.places.map(p=>[p.placeId,{...p,levelId:l.levelId}])));
  const work={pathChecks:0,placementAttempts:0},records=new Map(),components=new Map(),owner=new Map(),pathCache=new Map(),connections=new Map(),portUse=new Map(),rejections=new Map();
  // No old schematic grid is turned into metres. A multi-room protected bundle
  // needs its own measured placement witness; this first profile leaves it out.
  const protectedRoots=new Set(),unresolvedRoots=new Set(library.design.unresolved.flatMap(u=>u.contentIds.map(c=>aliases.get(c)))),unresolvedExits=new Set(library.design.unresolved.flatMap(u=>u.sourceExitIds));
  for(const group of library.sourceLedger.protectedBundles){const roots=new Set(group.map(c=>aliases.get(c)));if(roots.size>1)for(const root of roots)protectedRoots.add(root);}
  // Non-co-location spatial relations require measured bundle evidence. Retain
  // their source constraints, but do not certify a generic placement for them.
  for(const relation of library.design.relations)if(relation.kind!=='co-location')for(const c of relation.contentIds)protectedRoots.add(aliases.get(c));
  for(const b of library.design.contentBindings){
    if(b.status!=='archetype'||protectedRoots.has(b.contentId)||unresolvedRoots.has(b.contentId))continue;
    const form=forms.get(b.archetypeId),quarterTurn=shuffled(form.allowedQuarterTurns,next)[0];
    const record={root:b.contentId,form,geometry:files.get(form.geometryRef.path),quarterTurn,position:{x:0,y:0,h:0}};
    records.set(b.contentId,record);components.set(b.contentId,new Set([b.contentId]));owner.set(b.contentId,b.contentId);
  }
  function recordFor(placeId){return records.get(aliases.get(places.get(placeId).contentId));}
  function portFor(route){const b=bindings.get(places.get(route.fromPlaceId).contentId),r=recordFor(route.fromPlaceId),mapping=b.portBindings.find(p=>p.sourceExitId===sourceExitById.get(route.routeId.slice(6))?.exitId);return r&&mapping?r.form.ports.find(p=>p.portId===mapping.portId):null;}
  function free(route){const e=sourceExitById.get(route.routeId.slice(6));return route.kind==='physical'&&route.gateId===null&&e?.kind==='physical'&&!unresolvedExits.has(e.exitId)&&e.conditions.length===0&&e.precedingActionEffects.length===0&&e.passageId===e.fromContentId&&places.get(route.fromPlaceId).levelId===places.get(route.toPlaceId).levelId;}
  function localPath(route,port){
    const b=bindings.get(places.get(route.fromPlaceId).contentId),r=recordFor(route.fromPlaceId),key=[r.form.archetypeId,b.storyAnchorId,port.approachAnchorId].join('|');
    if(!pathCache.has(key))pathCache.set(key,internalPath(r.form,r.geometry,b.storyAnchorId,port.approachAnchorId,work));return pathCache.get(key);
  }
  const routes=world.routes.slice().sort((a,b)=>order(a.routeId,b.routeId));
  for(const route of shuffled(routes,next)){
    if(connections.has(route.routeId)||!free(route))continue;
    const a=recordFor(route.fromPlaceId),b=recordFor(route.toPlaceId),pa=portFor(route);if(!a||!b||a.root===b.root||pa?.kind!=='walk')continue;
    const reverse=routes.find(r=>r.fromPlaceId===route.toPlaceId&&r.toPlaceId===route.fromPlaceId&&free(r)&&portFor(r)?.kind==='walk');
    if(!reverse)continue;const pb=portFor(reverse),aUse=a.root+'|'+pa.portId,bUse=b.root+'|'+pb.portId;
    if(portUse.has(aUse)&&portUse.get(aUse)!==bUse||portUse.has(bUse)&&portUse.get(bUse)!==aUse)continue;
    if(!localPath(route,pa)||!localPath(reverse,pb)){rejections.set(route.routeId,'INTERNAL_PATH_UNBOUND');rejections.set(reverse.routeId,'INTERNAL_PATH_UNBOUND');continue;}
    if(pa.clearWidthM!==pb.clearWidthM||pa.clearHeightM!==pb.clearHeightM){rejections.set(route.routeId,'PORT_LANE_MISMATCH');rejections.set(reverse.routeId,'PORT_LANE_MISMATCH');continue;}
    const ak=owner.get(a.root),bk=owner.get(b.root),aMembers=[...components.get(ak)].map(c=>records.get(c)),bMembers=[...components.get(bk)].map(c=>records.get(c));
    let proposed=null;
    if(ak===bk)proposed=bMembers;
    else{
      const planeA=transformPoint(pa.position,a.position,a.quarterTurn),normalA=movedNormal(pa,a.quarterTurn),candidates=shuffled([0,1,2,3],next);let tried=0;
      for(const deltaQuarter of candidates){
        if(!bMembers.every(r=>r.form.allowedQuarterTurns.includes((r.quarterTurn+deltaQuarter)%4)))continue;
        const qb=(b.quarterTurn+deltaQuarter)%4,normalB=movedNormal(pb,qb);if(normalA.x!==-normalB.x||normalA.y!==-normalB.y)continue;
        need(++tried<=attemptLimit,'ASSEMBLY_SEARCH_EXHAUSTED','/routes/'+route.routeId);work.placementAttempts++;
        const rotated=rotatePoint(transformPoint(pb.position,b.position,b.quarterTurn),deltaQuarter),translation={x:planeA.x-rotated.x,y:planeA.y-rotated.y,h:planeA.h-rotated.h};
        const moved=bMembers.map(r=>({...r,position:transformPoint(r.position,translation,deltaQuarter),quarterTurn:(r.quarterTurn+deltaQuarter)%4}));
        if(moved.some(r=>aMembers.some(other=>overlap(instanceBox(r),instanceBox(other)))))continue;
        proposed=moved;break;
      }
    }
    if(!proposed)continue;
    const transformedB=proposed.find(r=>r.root===b.root),planeA=transformPoint(pa.position,a.position,a.quarterTurn),planeB=transformPoint(pb.position,transformedB.position,transformedB.quarterTurn),na=movedNormal(pa,a.quarterTurn),nb=movedNormal(pb,transformedB.quarterTurn);
    if(!samePoint(planeA,planeB)||planeA.h!==planeB.h||na.x!==-nb.x||na.y!==-nb.y)continue;
    const approachA=a.form.anchors.find(x=>x.anchorId===pa.approachAnchorId),approachB=b.form.anchors.find(x=>x.anchorId===pb.approachAnchorId);
    const from=transformPoint(approachA.position,a.position,a.quarterTurn),to=transformPoint(approachB.position,transformedB.position,transformedB.quarterTurn);
    const combined=ak===bk?proposed:[...aMembers,...proposed];
    if(!segmentClear(candidateGeometry(combined),from,to,String(from.h),work,{radius:pa.clearWidthM/2,height:pa.clearHeightM})){rejections.set(route.routeId,'SEAM_SUPPORT_OR_CLEARANCE_UNBOUND');rejections.set(reverse.routeId,'SEAM_SUPPORT_OR_CLEARANCE_UNBOUND');continue;}
    if(ak!==bk){for(const r of proposed){records.set(r.root,r);components.get(ak).add(r.root);owner.set(r.root,ak);}components.delete(bk);}
    connections.set(route.routeId,{reverseRouteId:reverse.routeId,fromPortId:pa.portId,toPortId:pb.portId});connections.set(reverse.routeId,{reverseRouteId:route.routeId,fromPortId:pb.portId,toPortId:pa.portId});
    portUse.set(aUse,bUse);portUse.set(bUse,aUse);
  }

  // Components have independent native chunks. Pack their measured envelopes
  // apart for review; no void, gap or overlapping corridor becomes a shortcut.
  const placedBounds=[],chunkGroups=[];
  for(const key of [...components.keys()].sort(order)){
    const members=[...components.get(key)].sort(order).map(c=>records.get(c)),bounds=unionBounds(members.map(instanceBox));
    let accepted=null;
    for(let attempt=0;attempt<attemptLimit;attempt++){
      work.placementAttempts++;const width=bounds.max.x-bounds.min.x,depth=bounds.max.y-bounds.min.y;
      if(width+2>extentM||depth+2>extentM)continue;
      const translation={x:1+Math.floor(next()*(extentM-width-1))-bounds.min.x,y:1+Math.floor(next()*(extentM-depth-1))-bounds.min.y,h:1-bounds.min.h};
      const moved=members.map(r=>({...r,position:{x:r.position.x+translation.x,y:r.position.y+translation.y,h:r.position.h+translation.h}})),placed=unionBounds(moved.map(instanceBox));
      const envelope={min:{x:placed.min.x-1,y:placed.min.y-1,h:placed.min.h},max:{x:placed.max.x+1,y:placed.max.y+1,h:placed.max.h}};
      if(placedBounds.some(b=>overlap(envelope,b)))continue;accepted={moved,placed,envelope};break;
    }
    need(accepted,'ASSEMBLY_SEARCH_EXHAUSTED','/instances','Measured components do not fit the bounded placement extent.');
    placedBounds.push(accepted.envelope);for(const r of accepted.moved)records.set(r.root,r);
    chunkGroups.push(accepted.moved.map(r=>r.root));
  }
  const instances=[],chunks=[],byRoot=new Map();
  for(const roots of chunkGroups){
    const chunkId=nativeId('chunk',{worldId:world.worldId,libraryId:library.libraryId,seed:options.seed,roots}),members=roots.map(c=>records.get(c)),bounds=unionBounds(members.map(instanceBox));
    const heights=[...new Set(members.flatMap(r=>r.geometry.floors.map(f=>f.surfaceH+r.position.h)))].sort((a,b)=>a-b);
    const chunkBounds={min:{x:0,y:0,h:0},max:{x:Math.ceil(bounds.max.x+1),y:Math.ceil(bounds.max.y+1),h:Math.ceil(bounds.max.h+1)}};
    need(heights.length<=32&&chunkBounds.max.h<=2048&&chunkBounds.max.x<=4096&&chunkBounds.max.y<=4096,'PROVIDER_LIMIT','/chunks/'+chunkId);
    need(members.reduce((n,r)=>n+r.geometry.supports.length+r.geometry.blockers.length,0)<=32768,'PROVIDER_LIMIT','/chunks/'+chunkId);
    const floors=heights.map(elevationM=>({floorId:nativeId('floor',{chunkId,elevationM}),elevationM}));
    for(const r of members){
      const content=world.levels.flatMap(l=>l.places.map(p=>({...p,levelId:l.levelId}))).find(p=>p.contentId===r.root);
      const instance={instanceId:nativeId('room',{worldId:world.worldId,libraryId:library.libraryId,physicalLocationId:r.root}),levelId:content.levelId,archetypeId:r.form.archetypeId,geometryRef:r.form.geometryRef,
        physicalLocationId:r.root,position:r.position,quarterTurn:r.quarterTurn,bounds:instanceBox(r),chunkId,
        floorBindings:r.geometry.floors.map(f=>({localFloorId:f.floorId,assemblyFloorId:floors.find(x=>x.elevationM===f.surfaceH+r.position.h).floorId,elevationM:f.surfaceH+r.position.h}))};
      instances.push(instance);byRoot.set(r.root,instance);
    }
    chunks.push({chunkId,instanceIds:members.map(r=>byRoot.get(r.root).instanceId).sort(order),bounds:chunkBounds,floors});
  }
  const diagnostics=[];function diagnostic(code,path,message,extra={}){need(diagnostics.length<ROOM_LIMITS.diagnostics,'DIAGNOSTIC_BUDGET','/diagnostics');diagnostics.push({code,path,message,...extra});}
  const placeBindings=[...places.values()].map(p=>{
    const b=bindings.get(p.contentId),root=aliases.get(p.contentId),candidate=byRoot.get(root),r=records.get(root),anchor=r?.form.anchors.find(a=>a.anchorId===b.storyAnchorId);
    const instance=anchor&&supportedBody(r.geometry,anchor.position,anchor.supportId)?candidate:null;
    const reason=candidate?'STORY_ANCHOR_UNREACHABLE':unresolvedRoots.has(root)?'DESIGN_UNRESOLVED_UNBOUND':protectedRoots.has(root)?'PROTECTED_BUNDLE_UNBOUND':b.status==='protected-native'?'PROTECTED_NATIVE_RETAINED':b.status==='co-located'?'COLOCATION_ROOT_UNBOUND':'SPECIAL_GEOMETRY_UNBOUND';
    if(!instance)diagnostic(reason,'/places/'+p.placeId,'This source view has no adopted instance in the candidate.',{placeId:p.placeId});
    return {placeId:p.placeId,contentId:p.contentId,passageIds:p.passageIds,physicalLocationId:root,instanceId:instance?.instanceId||null,storyAnchorId:instance?b.storyAnchorId:null,status:instance?'bound':'unbound',diagnosticCodes:instance?[]:[reason]};
  }).sort((a,b)=>order(a.placeId,b.placeId));
  const placeMap=new Map(placeBindings.map(p=>[p.placeId,p])),generated=new Map(connectorLedger(world).map(r=>[r.routeId,r]));
  const routeBindings=routes.map(route=>{
    const exit=sourceExitById.get(route.routeId.slice(6)),a=placeMap.get(route.fromPlaceId),b=placeMap.get(route.toPlaceId),connection=connections.get(route.routeId);
    let status='unbound',code='PORT_OR_GEOMETRY_UNBOUND',geometryPath=[],physicalFloorId=null;
    if(route.kind==='story'){status='story-only';code='STORY_TRANSFER_UNBOUND';}
    else if(a.instanceId&&a.instanceId===b.instanceId){status='co-located';code='SOURCE_TRIGGER_UNBOUND';}
    else if(connection&&a.instanceId&&b.instanceId){
      const ar=recordFor(route.fromPlaceId),br=recordFor(route.toPlaceId),pa=portFor(route),reverse=routes.find(r=>r.routeId===connection.reverseRouteId),pb=portFor(reverse);
      const first=localPath(route,pa).map(p=>transformPoint(p,ar.position,ar.quarterTurn)),last=localPath(reverse,pb).toReversed().map(p=>transformPoint(p,br.position,br.quarterTurn));
      geometryPath=[...first,transformPoint(pa.position,ar.position,ar.quarterTurn),...last].filter((p,i,all)=>!i||!samePoint(p,all[i-1]));
      const instance=byRoot.get(ar.root),support=ar.geometry.supports.find(s=>s.id===pa.supportId),floor=instance.floorBindings.find(f=>f.localFloorId===support.floorId);
      const geometry=candidateGeometry([...components.get(owner.get(ar.root))].map(c=>records.get(c)));
      need(geometryPath.every(p=>p.h===floor.elevationM)&&geometryPath.slice(1).every((p,i)=>segmentClear(geometry,geometryPath[i],p,String(floor.elevationM),work)),'ASSEMBLY_GEOMETRY_WITNESS','/routes/'+route.routeId);
      status='bound';code=null;physicalFloorId=floor.assemblyFloorId;
    }else if(unresolvedExits.has(exit?.exitId))code='DESIGN_UNRESOLVED_UNBOUND';
    else if(rejections.has(route.routeId))code=rejections.get(route.routeId);
    else if(generated.has(route.routeId))code='GENERATED_CONNECTOR_GEOMETRY_UNBOUND';
    else if(route.gateId!==null||exit?.conditions.length||exit?.precedingActionEffects.length)code='SOURCE_GATE_OR_EFFECT_UNBOUND';
    else if(!a.instanceId||!b.instanceId)code='ENDPOINT_GEOMETRY_UNBOUND';
    else if(places.get(route.fromPlaceId).levelId!==places.get(route.toPlaceId).levelId)code='CROSS_LEVEL_GEOMETRY_UNBOUND';
    if(code)diagnostic(code,'/routes/'+route.routeId,'The retained source connection is not an authorized gameplay transfer.',{routeId:route.routeId});
    return {...route,sourceExitId:exit?.exitId||null,generatedProvenance:generated.get(route.routeId)||null,conditions:exit?.conditions||[],precedingActionEffects:exit?.precedingActionEffects||[],direction:'directed',status,
      fromInstanceId:a.instanceId,toInstanceId:b.instanceId,fromPortId:connection?.fromPortId||null,toPortId:connection?.toPortId||null,geometryPath,physicalFloorId,diagnosticCodes:code?[code]:[]};
  });
  for(const [i,e] of library.sourceLedger.dynamicExits.entries())diagnostic('DYNAMIC_SOURCE_UNBOUND','/sourceLedger/dynamicExits/'+i,'Dynamic source exit '+e.exitId+' requires its original handler.');
  for(const r of library.design.relations)if(r.kind!=='co-location')diagnostic('RELATION_PHYSICAL_SCOPE_UNPROVED','/relations/'+r.relationId,r.evidence);
  diagnostic('ASSEMBLY_SCOPE','/','Query-sidecar candidate only; no rendered-geometry or gameplay claim. Checked '+work.pathChecks+' path segments and '+work.placementAttempts+' placement candidates.');
  const body={schemaVersion:1,profile:'room-assembly-v1',worldId:world.worldId,seed:options.seed,libraryId:library.libraryId,assemblerVersion:ASSEMBLER_VERSION,bodyProfileId:ROOM_BODY_PROFILE.bodyProfileId,
    scope:library.design.evidence.kind,limits:{attemptLimit,extentM,pathCheckLimit:ROOM_LIMITS.pathChecks},instances:instances.sort((a,b)=>order(a.instanceId,b.instanceId)),placeBindings,routeBindings,chunks:chunks.sort((a,b)=>order(a.chunkId,b.chunkId)),
    sourceLedger:library.sourceLedger,diagnostics,guarantees:{sourceLedgerPreserved:true,nativeProviderProved:false,authoredGameplayProved:false}};
  const result={...body,assemblyId:'assembly:'+hashData(body)};data(result);return freeze(result);
}

export function validateRoomAssembly(input,context){
  const supplied=data(context);fields(supplied,['world','library'],'/inputs');const {world,library}=supplied;
  const value=data(input);need(value?.profile==='room-assembly-v1'&&value.schemaVersion===1,'ASSEMBLY_PROFILE','/');
  need(value.assemblerVersion===ASSEMBLER_VERSION&&value.bodyProfileId===ROOM_BODY_PROFILE.bodyProfileId,'ASSEMBLY_VERSION','/');
  need(value.worldId===world.worldId&&value.libraryId===library.libraryId,'ASSEMBLY_CONTEXT','/');
  const expected=assembleCampaignRooms({world,library,seed:value.seed,attemptLimit:value.limits?.attemptLimit,extentM:value.limits?.extentM});
  need(hashData(value)===hashData(expected),'ASSEMBLY_IDENTITY','/');return freeze(value);
}
export function encodeRoomAssembly(value,inputs){return canonical(validateRoomAssembly(value,inputs));}
export function decodeRoomAssembly(text,inputs){need(typeof text==='string','ASSEMBLY_TEXT_REQUIRED','/');return validateRoomAssembly(data(text),inputs);}
export function createRoomAssemblyStore(options){
  need(options&&[Object.prototype,null].includes(Object.getPrototypeOf(options))&&Reflect.ownKeys(options).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(options,k),'value')&&Object.getOwnPropertyDescriptor(options,k).enumerable),'PLAIN_DATA_REQUIRED','/store');
  fields(options,['world','library'],'/store',['assembly','persist']);
  const {world,library,assembly=null,persist=()=>true}=options;
  const checked={world:checkedWorld(world),library:validateRoomLibrary(library)};need(typeof persist==='function','PERSISTENCE_BINDING','/persist');
  let accepted=assembly===null?null:validateRoomAssembly(assembly,checked),busy=false;
  const refusal=error=>{const value=error instanceof RoomLibraryError?error:new RoomLibraryError('ASSEMBLY_REFUSED','/','The candidate was refused.');return freeze({ok:false,code:value.code,diagnostics:value.diagnostics});};
  function commit(make){
    if(busy)return refusal(new RoomLibraryError('REENTRANT_ASSEMBLY','/'));
    try{const candidate=make();busy=true;let response;try{response=persist(canonical(candidate));}catch{need(false,'PERSISTENCE_FAILED','/persist');}need(response===true,'PERSISTENCE_REFUSED','/persist','Persistence must synchronously accept the complete candidate.');accepted=candidate;return freeze({ok:true,assembly:accepted});}
    catch(error){return refusal(error);}finally{busy=false;}
  }
  return Object.freeze({snapshot:()=>accepted,save:()=>accepted?canonical(accepted):null,
    generate:options=>commit(()=>{const value=data(options);fields(value,['seed'],'/options',['attemptLimit','extentM']);return assembleCampaignRooms({...value,...checked});}),load:text=>commit(()=>decodeRoomAssembly(text,checked))});
}
