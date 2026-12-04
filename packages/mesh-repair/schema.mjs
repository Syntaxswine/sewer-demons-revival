// Strict local tool schema. It is not an engine, asset or game schema.
import { LIMITS, MAX_NUDGE_M } from './constants.mjs';
import { need } from './errors.mjs';
export function keys(value, required, optional=[], path='/') {
  need(value && typeof value==='object' && !Array.isArray(value),'SCHEMA',path);
  const actual=Object.keys(value);need(required.every(k=>actual.includes(k))&&actual.every(k=>required.includes(k)||optional.includes(k)),'SCHEMA',path);
}
const index=(n,length,path)=>need(Number.isSafeInteger(n)&&n>=0&&n<length,'INDEX',path);
const vector=(v,n,path)=>need(Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x)),'VECTOR',path);
const label=(s,path)=>need(typeof s==='string'&&s.length>0&&s.length<=256,'LABEL',path);
export function limitsFrom(value={}) { keys(value,[],Object.keys(LIMITS),'/limits');const out={...LIMITS};for(const[k,v]of Object.entries(value)){need(Number.isSafeInteger(v)&&v>0&&v<=LIMITS[k],'WORK_BUDGET','/limits/'+k);out[k]=v;}return out; }
export function meshSchema(mesh, limits) {
  need(mesh && typeof mesh === "object" && !Array.isArray(mesh), "SCHEMA");
  for(const k of ['skin','morphs','joints','weights','tangents'])need(!Object.hasOwn(mesh,k),'UNSUPPORTED_ATTRIBUTE','/mesh/'+k);
  keys(mesh,['schemaVersion','id','units','positions','normals','uvs','corners','triangles']);
  need(mesh.schemaVersion===1&&mesh.units==='m','SCHEMA');label(mesh.id,'/mesh/id');
  need(Array.isArray(mesh.positions)&&mesh.positions.length>0&&mesh.positions.length<=limits.positions,'DATA_BUDGET','/mesh/positions');
  need(Array.isArray(mesh.normals)&&Array.isArray(mesh.uvs)&&Array.isArray(mesh.corners)&&mesh.corners.length<=limits.corners,'DATA_BUDGET');
  mesh.positions.forEach((v,i)=>vector(v,3,'/mesh/positions/'+i));mesh.normals.forEach((v,i)=>vector(v,3,'/mesh/normals/'+i));mesh.uvs.forEach((v,i)=>vector(v,2,'/mesh/uvs/'+i));
  mesh.corners.forEach((c,i)=>{keys(c,['position','normal','uv']);index(c.position,mesh.positions.length,'/mesh/corners/'+i);index(c.normal,mesh.normals.length,'/mesh/corners/'+i);index(c.uv,mesh.uvs.length,'/mesh/corners/'+i);});
  need(Array.isArray(mesh.triangles)&&mesh.triangles.length>0&&mesh.triangles.length<=limits.originalFaces,'DATA_BUDGET','/mesh/triangles');
  mesh.triangles.forEach((t,i)=>{keys(t,['corners','material']);need(Array.isArray(t.corners)&&t.corners.length===3,'SCHEMA');t.corners.forEach(c=>index(c,mesh.corners.length,'/mesh/triangles/'+i));label(t.material,'/mesh/triangles/'+i+'/material');});
  return mesh;
}
export function requestSchema(request, mesh, limits) {
  keys(request,['schemaVersion','mode','selection','aliases','lockedPositions','nudges','attributes','guards'],['limits']);
  need(request.schemaVersion===1&&['stitch','cap'].includes(request.mode),'SCHEMA');
  const n=mesh.positions.length, selected=[];
  function chain(v,path){need(Array.isArray(v)&&v.length>=2&&v.length<=limits.selectedVertices,'SELECTION',path);v.forEach(i=>index(i,n,path));need(new Set(v).size===v.length,'SELECTION',path);selected.push(...v);}
  if(request.mode==='stitch'){
    keys(request.selection,['a','b','winding','endpoints']);chain(request.selection.a,'/selection/a');chain(request.selection.b,'/selection/b');
    need(request.selection.a.length===request.selection.b.length,'UNEQUAL_SAMPLING');need(['a-forward','b-forward'].includes(request.selection.winding),'WINDING');
    keys(request.selection.endpoints,['start','end']);need(Object.values(request.selection.endpoints).every(v=>['shared','open'].includes(v)),'SCHEMA');
  }else{
    keys(request.selection,['loop','winding','plane']);chain(request.selection.loop,'/selection/loop');need(request.selection.loop.length>=3,'SELECTION');need(['loop-forward','loop-reverse'].includes(request.selection.winding),'WINDING');
    keys(request.selection.plane,['points','maxWarpM']);need(Array.isArray(request.selection.plane.points)&&request.selection.plane.points.length===3,'PLANE');request.selection.plane.points.forEach(i=>{index(i,n,'/plane');need(request.selection.loop.includes(i),'PLANE');});need(Number.isFinite(request.selection.plane.maxWarpM)&&request.selection.plane.maxWarpM>=0,'PLANE');
  }
  need(new Set(selected).size<=limits.selectedVertices,'WORK_BUDGET','/selectedVertices');
  need(Array.isArray(request.aliases),'SCHEMA');const aliasMembers=new Set(),allSelected=new Set(selected);request.aliases.forEach(group=>{need(Array.isArray(group)&&group.length>=2,'ALIAS');group.forEach(i=>{index(i,n,'/aliases');need(!aliasMembers.has(i),'ALIAS');aliasMembers.add(i);allSelected.add(i);need(allSelected.size<=limits.selectedVertices,'WORK_BUDGET','/selectedVertices');});});
  need(Array.isArray(request.lockedPositions),'SCHEMA');request.lockedPositions.forEach(i=>index(i,n,'/lockedPositions'));need(new Set(request.lockedPositions).size===request.lockedPositions.length,'SCHEMA');
  keys(request.nudges,['maxDistanceM','targets']);need(Number.isFinite(request.nudges.maxDistanceM)&&request.nudges.maxDistanceM>=0&&request.nudges.maxDistanceM<=MAX_NUDGE_M,'NUDGE_LIMIT');need(Array.isArray(request.nudges.targets),'SCHEMA');const moved=new Set();request.nudges.targets.forEach(t=>{keys(t,['position','point']);index(t.position,n,'/nudges');need(selected.includes(t.position)||aliasMembers.has(t.position),'NUDGE_SELECTION');need(!moved.has(t.position),'NUDGE_SELECTION');moved.add(t.position);vector(t.point,3,'/nudges/point');});
  keys(request.guards,['maxBridgeSpanM']);need(request.guards.maxBridgeSpanM===null||typeof request.guards.maxBridgeSpanM==='number'&&Number.isFinite(request.guards.maxBridgeSpanM)&&request.guards.maxBridgeSpanM>=0,'SPAN_LIMIT');
  if(request.mode==='cap')need(request.guards.maxBridgeSpanM===null,'SPAN_LIMIT');
  keys(request.attributes,['material','uvByPosition','normal']);label(request.attributes.material,'/attributes/material');
  need(Array.isArray(request.attributes.uvByPosition),'ATTRIBUTE_POLICY');const uvs=new Set();request.attributes.uvByPosition.forEach(v=>{need(Array.isArray(v)&&v.length===2,'ATTRIBUTE_POLICY');index(v[0],n,'/attributes/uv');need(!uvs.has(v[0]),'ATTRIBUTE_POLICY');uvs.add(v[0]);vector(v[1],2,'/attributes/uv');});
  need(request.attributes.normal&&['flat','from-corners'].includes(request.attributes.normal.kind),'ATTRIBUTE_POLICY');
  if(request.attributes.normal.kind==='flat')keys(request.attributes.normal,['kind']);
  else{keys(request.attributes.normal,['kind','byPosition']);need(Array.isArray(request.attributes.normal.byPosition),'ATTRIBUTE_POLICY');const normals=new Set();request.attributes.normal.byPosition.forEach(v=>{need(Array.isArray(v)&&v.length===2,'ATTRIBUTE_POLICY');index(v[0],n,'/attributes/normal');index(v[1],mesh.corners.length,'/attributes/normal');need(!normals.has(v[0]),'ATTRIBUTE_POLICY');normals.add(v[0]);need(mesh.corners[v[1]].position===v[0],'ATTRIBUTE_POLICY');});}
  return { selected: [...new Set(selected)], limits };
}
