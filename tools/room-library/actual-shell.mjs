// Derived placement evidence only. No additional campaign room or source route.
import {validateRoomGeometry,inspectRoomPaths} from 'sewer-demons-revival/room-library';
import {validateArchetypeGeometry,transformPoint,transformBox,rotatePoint} from '../../packages/room-library/geometry.mjs';
import {segmentClear} from '../../packages/room-library/paths.mjs';
import {need,freeze,hashData} from '../../packages/room-library/data.mjs';
export function actualShellEvidence(library,archetypeId){
  const local=inspectRoomPaths(library,archetypeId),form=library.design.archetypes.find(a=>a.archetypeId===archetypeId),source=library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry,placements=[];
  for(const quarterTurn of [0,1,2,3]){
    need(form.allowedQuarterTurns.includes(quarterTurn),'PROPER_QUARTER_TURNS','/placements');
    const translation={x:16+16*quarterTurn,y:16,h:2},move=p=>transformPoint(p,translation,quarterTurn),bounds=b=>transformBox(b,translation,quarterTurn);
    const floorMapping=source.floors.map((f,i)=>({localFloorId:f.floorId,evidenceFloorId:'evidence.q'+quarterTurn+'.floor.'+i,surfaceH:f.surfaceH+translation.h})),floor=id=>floorMapping.find(f=>f.localFloorId===id).evidenceFloorId;
    const geometry=validateRoomGeometry({...source,bounds:bounds(source.bounds),floors:floorMapping.map(f=>({floorId:f.evidenceFloorId,surfaceH:f.surfaceH})),
      supports:source.supports.map(s=>({...s,bounds:bounds(s.bounds),surfaceH:s.surfaceH+translation.h,floorId:floor(s.floorId)})),blockers:source.blockers.map(b=>({...b,bounds:bounds(b.bounds)}))});
    const transformed={...form,anchors:form.anchors.map(a=>({...a,position:move(a.position)})),ports:form.ports.map(p=>{const normal=rotatePoint({...p.normal,h:0},quarterTurn);return {...p,position:move(p.position),normal:{x:normal.x,y:normal.y}};}),reservedZones:form.reservedZones.map(z=>({...z,bounds:bounds(z.bounds)}))};
    validateArchetypeGeometry(transformed,geometry);const work={pathChecks:0};
    const paths=local.paths.filter(p=>p.status==='checked').map(p=>{
      const points=p.points.map(move),evidenceFloorId=floor(p.localFloorId);need(points.slice(1).every((point,i)=>segmentClear(geometry,points[i],point,evidenceFloorId,work)),'TRANSFORMED_PATH_REFUSED','/placements');
      return {fromAnchorId:p.fromAnchorId,toAnchorId:p.toAnchorId,evidenceFloorId,points};
    });
    placements.push({quarterTurn,translation,determinant:1,bounds:geometry.bounds,floorMapping,paths,fullDeclaredPortLanesChecked:true,pathChecks:work.pathChecks});
  }
  const body={schemaVersion:1,profile:'room-actual-shell-evidence-v1',scope:'local-query-placements-only',libraryId:library.libraryId,archetypeId,geometryRef:form.geometryRef,
    local,placementFrame:'derived-query-world-x-y-horizontal-h-up-metres',placements,
    guarantees:{originalQueryBytesUnchanged:true,sourceCounterpartsCreated:false,campaignPlacementProved:false,nativeProviderProved:false,renderedGeometryProved:false}};
  return freeze({...body,evidenceId:'room-actual-shell:'+hashData(body)});
}
