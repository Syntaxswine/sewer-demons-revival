// Positional topology is separate from the original render-corner pools.
import { need } from './errors.mjs';
import { LIMITS } from './constants.mjs';
export const edgeKey=(a,b)=>Math.min(a,b)+','+Math.max(a,b);
export function facePositions(mesh, triangle) { return triangle.corners.map(c=>mesh.corners[c].position); }
export function aliasesFor(mesh, request, selected) {
  const aliases=Array.from({length:mesh.positions.length},(_,i)=>i),set=new Set(selected),endpoints=request.mode==='stitch'?new Set([request.selection.a[0],request.selection.a.at(-1),request.selection.b[0],request.selection.b.at(-1)]):set;
  const total=new Set(selected);
  for(const group of request.aliases){
    const picked=group.filter(i=>endpoints.has(i));need(picked.length>0,'ALIAS_SELECTION');
    need(group.every(i=>!set.has(i)||endpoints.has(i)),"ALIAS_SELECTION");
    const representative=Math.min(...picked),point=mesh.positions[representative];
    for(const i of group){need(mesh.positions[i].every((v,k)=>v===point[k]),'ALIAS_COINCIDENCE','/aliases');aliases[i]=representative;total.add(i);}
  }
  return {aliases,totalSelected:total.size};
}
export function edgeMap(faces) {
  const edges=new Map();
  faces.forEach((face,index)=>{for(let i=0;i<3;i++){const a=face[i],b=face[(i+1)%3],key=edgeKey(a,b),list=edges.get(key)??[];list.push({face:index,a,b});edges.set(key,list);}});
  return edges;
}
export function selectedBoundary(mesh,request,aliasMap) {
  const faces=mesh.triangles.map(t=>facePositions(mesh,t).map(p=>aliasMap[p])),edges=edgeMap(faces),chosen=new Set();
  const chains=request.mode==='stitch'?[request.selection.a,request.selection.b]:[[...request.selection.loop,request.selection.loop[0]]];
  for(let k=0;k<chains.length;k++)for(let i=1;i<chains[k].length;i++){
    const a=aliasMap[chains[k][i-1]],b=aliasMap[chains[k][i]],key=edgeKey(a,b),list=edges.get(key);
    need(a!==b,'DEGENERATE_EDGE');need(!chosen.has(key),'SELECTION_CROSSING');chosen.add(key);
    need(list&&list.length===1,'NOT_BOUNDARY','/selection',key);
    const patchForward=request.mode==='stitch'?(request.selection.winding==='a-forward'?k===0:k===1):request.selection.winding==='loop-forward';
    const expected=patchForward?[a,b]:[b,a];need(list[0].a===expected[1]&&list[0].b===expected[0],'WINDING','/selection',key);
  }
  const degrees=new Map();for(const list of edges.values())if(list.length===1){for(const id of [list[0].a,list[0].b])degrees.set(id,(degrees.get(id)??0)+1);}
  // Interior selected chain vertices cannot branch into a different boundary fan.
  const interiors=request.mode==='cap'?[request.selection.loop]:chains.map(c=>c.slice(1,-1));
  for(const chain of interiors)for(const position of chain){
    const id=aliasMap[position],boundaryDegree=degrees.get(id)??0;
    need(boundaryDegree===2,'NONMANIFOLD_SELECTION','/selection');
  }
  return {faces,edges,chosen};
}
export function patchIncidence(patch, boundary, request, aliasMap) {
  const map=edgeMap(patch),rungs=new Set();
  if(request.mode==='stitch')for(const [end,index] of [['start',0],['end',request.selection.a.length-1]]){
    const a=aliasMap[request.selection.a[index]],b=aliasMap[request.selection.b[index]];
    if(request.selection.endpoints[end]==='shared')need(a===b,'ENDPOINT_ALIAS','/selection/endpoints/'+end);
    else{need(a!==b,'ENDPOINT_ALIAS');const key=edgeKey(a,b);need(!boundary.edges.has(key),'UNDECLARED_EDGE_CONTACT');rungs.add(key);}
  }
  for(const key of boundary.chosen){const existing=boundary.edges.get(key),added=map.get(key);need(added&&added.length===1&&existing[0].a===added[0].b&&existing[0].b===added[0].a,'PATCH_INCIDENCE');}
  for(const[key,list]of map){
    if(boundary.chosen.has(key)||rungs.has(key)){need(list.length===1,'PATCH_INCIDENCE');continue;}
    need(list.length===2&&list[0].a===list[1].b&&list[0].b===list[1].a,'PATCH_INCIDENCE');
    need(!boundary.edges.has(key),'UNDECLARED_EDGE_CONTACT');
  }
  for(const key of rungs)need(map.get(key)?.length===1,'PATCH_INCIDENCE');
  const vertices=new Set(patch.flat());need(vertices.size-map.size+patch.length===1,'PATCH_TOPOLOGY');
  return {selectedEdgesClosed:boundary.chosen.size,openEndEdges:rungs.size,patchVertices:vertices.size,patchEdges:map.size,patchFaces:patch.length,eulerCharacteristic:1};
}
export function rawInspection(mesh,limits=LIMITS) {
  const faces=mesh.triangles.map(t=>facePositions(mesh,t)),edges=edgeMap(faces),boundary=[];
  for(const[key,list]of edges)if(list.length===1){need(boundary.length<limits.boundaryEdges,'WORK_BUDGET','/boundaryEdges');boundary.push({id:list[0].face+':'+faces[list[0].face].findIndex((a,i)=>a===list[0].a&&faces[list[0].face][(i+1)%3]===list[0].b),positions:[list[0].a,list[0].b],face:list[0].face});}
  const groups=new Map();mesh.positions.forEach((p,i)=>{const key=p.map(v=>v===0?0:v).join(','),list=groups.get(key)??[];list.push(i);groups.set(key,list);});
  return {boundaryEdges:boundary,rawBoundaryCount:boundary.length,rawNonmanifoldEdgeCount:[...edges.values()].filter(v=>v.length>2).length,rawSameDirectionSharedEdges:[...edges.values()].filter(v=>v.length===2&&v[0].a===v[1].a).length,exactCoincidentPositionGroups:[...groups.values()].filter(v=>v.length>1),coincidenceIsDiagnosticOnly:true,entireMeshWatertightProved:false};
}
