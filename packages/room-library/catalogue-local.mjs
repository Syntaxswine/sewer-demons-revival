// Pure exact conservative local witnesses; no provider, movement or source effects.
import {data,need,freeze,hashData,ROOM_BODY_PROFILE,ROOM_LIMITS,order} from './data.mjs';
import {supportedBody,validateRoomGeometry,validateArchetypeGeometry,rotatePoint,transformPoint,transformBox} from './geometry.mjs';
import {segmentClear} from './paths.mjs';
function preceding(ledger,incident,own){
 const ids=new Set();for(const e of incident){if(own.includes(e.passageId)||!e.precedingActionEffects.length)continue;
  const passage=ledger.sourcePassages.find(p=>p.passageId===e.passageId),exits=ledger.sourceExits.filter(x=>x.passageId===e.passageId),i=exits.findIndex(x=>x.exitId===e.exitId);
  need(passage&&i>=0&&passage.source.path===e.source.path,'CATALOGUE_ACTION_CONTEXT','/sourceContext/'+e.exitId);
  const after=i?exits[i-1].source.line:passage.source.line;
  for(const raw of e.precedingActionEffects){const matches=ledger.sourceEffects.filter(x=>x.passageId===e.passageId&&x.trigger==='action'&&x.line>after&&x.line<=e.source.line&&x.source===raw&&hashData(x.conditions)===hashData(e.conditions));need(matches.length===1,'CATALOGUE_ACTION_CONTEXT','/sourceContext/'+e.exitId);ids.add(matches[0].effectId);}
 }return ids;
}
export function catalogueSourceContext(library,archetypeId){
 const roots=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId])),bindings=new Map(library.design.contentBindings.map(b=>[b.contentId,b]));
 const contentBindings=library.design.contentBindings.filter(b=>bindings.get(roots.get(b.contentId)).archetypeId===archetypeId),contentIds=contentBindings.map(b=>b.contentId),passageIds=[...new Set(contentBindings.flatMap(b=>b.passageIds))];
 const sourceExits=library.sourceLedger.sourceExits.filter(e=>contentIds.includes(e.fromContentId)||contentIds.includes(e.toContentId)),exitIds=new Set(sourceExits.map(e=>e.exitId)),actionIds=preceding(library.sourceLedger,sourceExits,passageIds);
 return {contentBindings,aliases:library.aliases.filter(a=>contentIds.includes(a.contentId)),sourceExits,sourceEffects:library.sourceLedger.sourceEffects.filter(e=>passageIds.includes(e.passageId)||actionIds.has(e.effectId)),dynamicExits:library.sourceLedger.dynamicExits.filter(e=>passageIds.includes(e.passageId)),relations:library.design.relations.filter(r=>r.contentIds.some(c=>contentIds.includes(c))||r.passageIds.some(p=>passageIds.includes(p))),unresolved:library.design.unresolved.filter(u=>u.contentIds.some(c=>contentIds.includes(c))||u.sourceExitIds.some(e=>exitIds.has(e)))};
}
function paths(form,g,profile,work){
 const nodes=form.anchors.filter(a=>['standing','story'].includes(a.role)).sort((a,b)=>order(a.anchorId,b.anchorId)),edges=new Map(),records=[];
 const ready=a=>supportedBody(g,a.position,a.supportId,profile);
 for(const from of nodes)for(const to of nodes)if(from!==to){
  let points=null;const queue=ready(from)?[[from]]:[],seen=new Set([from.anchorId]);
  for(let i=0;i<queue.length;i++){const route=queue[i],at=route.at(-1);if(at===to){points=route.map(a=>a.position);break;}
   const floor=g.supports.find(s=>s.id===at.supportId).floorId;
   for(const next of nodes){if(seen.has(next.anchorId)||!ready(next)||g.supports.find(s=>s.id===next.supportId).floorId!==floor)continue;
    const key=[at.anchorId,next.anchorId].sort(order).join('|');if(!edges.has(key)){work.charge();edges.set(key,segmentClear(g,at.position,next.position,floor,work.counter,profile));}
    if(edges.get(key)){seen.add(next.anchorId);queue.push([...route,next]);}
   }
  }
  records.push({fromAnchorId:from.anchorId,toAnchorId:to.anchorId,status:points?'checked':'unbound',localFloorId:points?g.supports.find(s=>s.id===from.supportId).floorId:null,points:points||[],diagnosticCodes:points?[]:['LOCAL_PROFILE_PATH_UNBOUND']});
 }return records;
}
export function catalogueLocalBody(input,archetypeId,pathCheckLimit){
 const {library}=input,form=library.design.archetypes.find(f=>f.archetypeId===archetypeId);need(form,'CATALOGUE_FORM','/archetypeId');
 const file=library.geometryFiles.find(f=>f.path===form.geometryRef.path),g=file.geometry;
 let checks=0;const work={counter:{pathChecks:0},charge(){need(++checks<=pathCheckLimit,'PATH_WORK_BUDGET','/work/pathChecks');}};
 const ordinaryProfile={radius:ROOM_BODY_PROFILE.radiusM,height:ROOM_BODY_PROFILE.heightM};
 const ordinaryPaths=paths(form,g,ordinaryProfile,work),ports=form.ports.filter(p=>p.kind!=='capability-boundary');
 const widths=[...new Set(ports.map(p=>p.clearWidthM))],heights=[...new Set(ports.map(p=>p.clearHeightM))];
 need(widths.length<=1&&heights.length<=1,'CATALOGUE_LANE_PROFILE','/ports','Mixed declared lanes require a separately named measurement, not implicit widening.');
 const laneProfile=ports.length?{widthM:widths[0],heightM:heights[0],footprint:'conservative-square'}:null;
 const fullLanePaths=laneProfile?paths(form,g,{radius:laneProfile.widthM/2,height:laneProfile.heightM},work):[];
 const sourceContext=catalogueSourceContext(library,archetypeId),sourceExitIds=portId=>sourceContext.contentBindings.flatMap(b=>b.portBindings.filter(p=>p.portId===portId).map(p=>p.sourceExitId));
 const local={frame:'shell-local-x-y-horizontal-h-up-metres',anchors:form.anchors.map(a=>({...a,ordinaryBodyReady:supportedBody(g,a.position,a.supportId)})),ordinaryPaths,laneProfile,fullLanePaths,
  ports:form.ports.map(p=>({...p,sourceExitIds:sourceExitIds(p.portId),ownSideLaneReady:p.kind!=='capability-boundary',isolatedPlaneBodyReady:p.supportId!==null&&supportedBody(g,p.position,p.supportId),sourceEntryBound:false}))};
 const transforms=form.allowedQuarterTurns.map(q=>{
  const translation={x:24+q*16,y:24,h:2+q},move=p=>transformPoint(p,translation,q),box=b=>transformBox(b,translation,q);
  const floorMapping=g.floors.map((f,i)=>({localFloorId:f.floorId,queryFloorId:'catalogue.'+archetypeId+'.q'+q+'.f'+i,localSurfaceH:f.surfaceH,querySurfaceH:f.surfaceH+translation.h})),floor=id=>floorMapping.find(f=>f.localFloorId===id).queryFloorId;
  const geometry=validateRoomGeometry({...g,bounds:box(g.bounds),floors:floorMapping.map(f=>({floorId:f.queryFloorId,surfaceH:f.querySurfaceH})),supports:g.supports.map(s=>({...s,bounds:box(s.bounds),floorId:floor(s.floorId),surfaceH:s.surfaceH+translation.h})),blockers:g.blockers.map(b=>({...b,bounds:box(b.bounds)}))});
  const transformedForm={...form,anchors:form.anchors.map(a=>({...a,position:move(a.position)})),ports:form.ports.map(p=>{const n=rotatePoint({...p.normal,h:0},q);return {...p,position:move(p.position),normal:{x:n.x,y:n.y}};}),reservedZones:form.reservedZones.map(z=>({...z,bounds:box(z.bounds)}))};
  validateArchetypeGeometry(transformedForm,geometry);
  const checkPaths=(records,profile)=>records.filter(p=>p.status==='checked').map(p=>{const points=p.points.map(move),queryFloorId=floor(p.localFloorId);for(let i=1;i<points.length;i++){work.charge();need(segmentClear(geometry,points[i-1],points[i],queryFloorId,work.counter,profile),'CATALOGUE_TRANSFORMED_PATH','/paths');}return{fromAnchorId:p.fromAnchorId,toAnchorId:p.toAnchorId,queryFloorId,points};});
  return{quarterTurn:q,translation,determinant:1,frame:'independent-query-evidence-x-y-horizontal-h-up-metres',floorMapping,bounds:geometry.bounds,geometryDigest:hashData(geometry),transformedForm,
   ordinaryPaths:checkPaths(ordinaryPaths,ordinaryProfile),fullLanePaths:laneProfile?checkPaths(fullLanePaths,{radius:laneProfile.widthM/2,height:laneProfile.heightM}):[],
   lanes:transformedForm.ports.filter(p=>p.kind!=='capability-boundary').map(p=>{const a=transformedForm.anchors.find(a=>a.anchorId===p.approachAnchorId),support=geometry.supports.find(s=>s.id===p.supportId),half=p.clearWidthM/2,axis=p.normal.x?'x':'y',side=p.normal[axis]>0?'max':'min';const envelope={min:{x:Math.min(p.position.x,a.position.x)-half,y:Math.min(p.position.y,a.position.y)-half,h:p.position.h},max:{x:Math.max(p.position.x,a.position.x)+half,y:Math.max(p.position.y,a.position.y)+half,h:p.position.h+p.clearHeightM}};envelope[side][axis]=p.position[axis];return{portId:p.portId,sourceExitIds:sourceExitIds(p.portId),queryFloorId:support.floorId,ownSideEnvelope:envelope,fullDeclaredLaneChecked:true,sourceEntryBound:false};})};
 });
 return {archetypeId,sourceForm:form,queryFile:{path:file.path,sha256:file.sha256,utf8:file.utf8,geometry:g},sourceContext,sourceContextDigest:hashData(sourceContext),local,transforms,work:{pathChecks:checks,pathCheckLimit},guarantees:{ordinaryAndDeclaredLaneSeparate:true,strictFiniteSupport:true,sourcePermissionEvaluated:false,sourceEffectsExecuted:false,nativeProviderProved:false,campaignPlacementProved:false,renderedGeometryProved:false}};
}
