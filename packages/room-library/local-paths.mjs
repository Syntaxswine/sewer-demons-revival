import {validateRoomLibrary} from './library.mjs';
import {supportedBody} from './geometry.mjs';
import {internalPath} from './paths.mjs';
import {id,need,freeze,hashData,data,order,ROOM_BODY_PROFILE,ROOM_LIMITS} from './data.mjs';
/** Conservative local query evidence; not a campaign placement or SDK trace. */
export function inspectRoomPaths(input,archetypeId){
  const library=validateRoomLibrary(input);id(archetypeId,'/archetypeId');
  const form=library.design.archetypes.find(f=>f.archetypeId===archetypeId);need(form,'ARCHETYPE_REFERENCE','/archetypeId');
  const geometry=library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry,work={pathChecks:0},diagnostics=[];
  const roots=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId])),bindings=new Map(library.design.contentBindings.map(b=>[b.contentId,b]));
  const anchors=form.anchors.map(a=>({...a,bodyReady:supportedBody(geometry,a.position,a.supportId)}));
  const nodes=form.anchors.filter(a=>['standing','story'].includes(a.role)).sort((a,b)=>order(a.anchorId,b.anchorId)),paths=[];
  need(nodes.length*(nodes.length-1)<=ROOM_LIMITS.pathChecks,'PATH_WORK_BUDGET','/anchors');
  for(const from of nodes)for(const to of nodes)if(from!==to){
    const points=internalPath(form,geometry,from.anchorId,to.anchorId,work),support=geometry.supports.find(s=>s.id===from.supportId),code=points?null:'LOCAL_PATH_UNBOUND';
    if(code)diagnostics.push({code,path:'/paths/'+from.anchorId+'/'+to.anchorId,message:'No supported conservative flat path was proved between these local anchors.'});
    paths.push({fromAnchorId:from.anchorId,toAnchorId:to.anchorId,status:points?'checked':'unbound',localFloorId:points?support.floorId:null,points:points||[],diagnosticCodes:code?[code]:[]});
  }
  const ports=form.ports.map(p=>({...p,ownSideLaneReady:['walk','authored-route'].includes(p.kind),
    isolatedPlaneBodyReady:p.supportId!==null&&supportedBody(geometry,p.position,p.supportId),sourceEntryBound:false,
    sourceExitIds:library.design.contentBindings.filter(b=>bindings.get(roots.get(b.contentId)).archetypeId===archetypeId).flatMap(b=>b.portBindings.filter(m=>m.portId===p.portId).map(m=>m.sourceExitId)).sort(order)}));
  const body={schemaVersion:1,profile:'room-local-path-evidence-v1',scope:'conservative-query-only',frame:'archetype-local-x-y-horizontal-h-up-metres',
    libraryId:library.libraryId,archetypeId,geometryRef:form.geometryRef,bodyProfileId:ROOM_BODY_PROFILE.bodyProfileId,
    anchors,paths,ports,diagnostics,work:{pathChecks:work.pathChecks,pathCheckLimit:ROOM_LIMITS.pathChecks},
    guarantees:{localQueryPathsOnly:true,campaignPlacementProved:false,sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false}};
  const result={...body,evidenceId:'room-local-paths:'+hashData(body)};data(result);return freeze(result);
}
