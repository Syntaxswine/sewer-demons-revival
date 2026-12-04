// Pure CPU construction/validation. No environment, hashing or file operations.
import { need } from './errors.mjs';
import { createWork, space, cross, sub, dot, orient2, sign, dominant, project, squared, squaredRecord, unitNormal, boundedProduct } from './exact.mjs';
import { aliasesFor, selectedBoundary, patchIncidence, facePositions } from './topology.mjs';
import { badTriangleContact } from './intersections.mjs';
const isZero=v=>v.every(x=>x===0n);
function segmentCross(a,b,c,d,work){
  const A=orient2(a,b,c,work),B=orient2(a,b,d,work),C=orient2(c,d,a,work),D=orient2(c,d,b,work),between=(p,u,v)=>p.every((x,i)=>x>=(u[i]<v[i]?u[i]:v[i])&&x<=(u[i]>v[i]?u[i]:v[i]));
  return sign(A)*sign(B)<0&&sign(C)*sign(D)<0||A===0n&&between(c,a,b)||B===0n&&between(d,a,b)||C===0n&&between(a,c,d)||D===0n&&between(b,c,d);
}
function capFaces(loop, plane, vertices, scalar, work, exponent) {
  const refs=plane.points.map(i=>vertices[i]),normal=cross(sub(refs[1],refs[0]),sub(refs[2],refs[0]));need(!isZero(normal),'PLANE');
  const axis=dominant(normal),warp=scalar(plane.maxWarpM),norm2=dot(normal,normal),warpBound=boundedProduct(work,warp,warp,norm2);
  for(const id of loop){const distance=dot(normal,sub(vertices[id],refs[0]));need(boundedProduct(work,distance,distance)<=warpBound,'CAP_WARP');}
  const p=loop.map(id=>project(vertices[id],axis));
  for(let i=0;i<p.length;i++){
    need(!p[i].every((v,k)=>v===p[(i+1)%p.length][k]),'DEGENERATE_EDGE');
    for(let j=i+1;j<p.length;j++){if(j===i+1||i===0&&j===p.length-1)continue;need(!segmentCross(p[i],p[(i+1)%p.length],p[j],p[(j+1)%p.length],work),'CAP_NON_SIMPLE');}
  }
  const area=p.reduce((n,a,i)=>n+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0n),orientation=sign(area);need(orientation!==0,'CAP_NON_SIMPLE');
  const remaining=loop.map((_,i)=>i),faces=[];
  while(remaining.length>3){
    let found=false;
    const choices=remaining.map((id,i)=>({id,i})).sort((a,b)=>loop[a.id]-loop[b.id]);
    for(const choice of choices){const i=choice.i,a=remaining[(i+remaining.length-1)%remaining.length],b=remaining[i],c=remaining[(i+1)%remaining.length];if(sign(orient2(p[a],p[b],p[c],work))!==orientation)continue;
      const blocked=remaining.some(id=>id!==a&&id!==b&&id!==c&&[orient2(p[a],p[b],p[id],work),orient2(p[b],p[c],p[id],work),orient2(p[c],p[a],p[id],work)].every(v=>sign(v)===0||sign(v)===orientation));if(blocked)continue;
      faces.push([loop[a],loop[b],loop[c]]);remaining.splice(i,1);found=true;break;
    }
    need(found,'CAP_TRIANGULATION');
  }
  faces.push(remaining.map(i=>loop[i]));
  const sum=faces.reduce((n,t)=>n+orient2(project(vertices[t[0]],axis),project(vertices[t[1]],axis),project(vertices[t[2]],axis),work),0n);
  need(sum===area,'CAP_COVERAGE');return {faces,coverage:{projectedDoubleArea:squaredRecord(area,exponent),triangleDoubleArea:squaredRecord(sum,exponent),projectionAxis:axis,originalBoundaryPreserved:true}};
}
function stitchFaces(request, aliases, vertices, scalar, work) {
  const {a,b,endpoints,winding}=request.selection,faces=[],diagonals=[];
  for(let i=0;i<a.length;i++)if(request.guards.maxBridgeSpanM!==null){const max=scalar(request.guards.maxBridgeSpanM);need(squared(vertices[a[i]],vertices[b[i]])<=boundedProduct(work,max,max),'BRIDGE_SPAN','/selection/'+i);}
  for(let i=0;i<a.length-1;i++){
    const [a0,a1,b0,b1]=[a[i],a[i+1],b[i],b[i+1]].map(id=>aliases[id]);
    const first=squared(vertices[a0],vertices[b1]),second=squared(vertices[a1],vertices[b0]);
    const diagonal=first<second?0:first>second?1:Math.min(a0,b1)<Math.min(a1,b0)?0:Math.min(a0,b1)>Math.min(a1,b0)?1:Math.max(a0,b1)<=Math.max(a1,b0)?0:1;
    diagonals.push(diagonal===0?'a-current/b-next':'a-next/b-current');
    const candidates=diagonal===0?[[a0,a1,b1],[a0,b1,b0]]:[[a0,a1,b0],[a1,b1,b0]];
    for(let face of candidates){if(new Set(face).size!==3){need(i===0&&endpoints.start==='shared'||i===a.length-2&&endpoints.end==='shared','DEGENERATE_FACE');continue;}if(winding==='b-forward')face=[face[0],face[2],face[1]];faces.push(face);}
  }
  return {faces,coverage:{diagonals,originalBoundaryPreserved:true}};
}
export function repairGeometry(mesh,request,selected,limits) {
  const work=createWork(limits),positions=mesh.positions.map(p=>p.slice()),locked=new Set(request.lockedPositions),changes=[];
  const {aliases,totalSelected}=aliasesFor(mesh,request,selected);need(totalSelected<=limits.selectedVertices,'WORK_BUDGET','/selectedVertices');
  for(const target of request.nudges.targets){const before=positions[target.position],after=target.point.slice();if(before.every((v,k)=>Object.is(v,after[k])))continue;need(!locked.has(target.position),'LOCKED_POSITION','/nudges/'+target.position);positions[target.position]=after;changes.push({position:target.position,before:before.slice(),after});}
  for(const group of request.aliases)need(group.every(i=>positions[i].every((v,k)=>v===positions[group[0]][k])),'ALIAS_COINCIDENCE');
  const scalars=[request.nudges.maxDistanceM,request.guards.maxBridgeSpanM??0,...(request.mode==='cap'?[request.selection.plane.maxWarpM]:[])],s=space(positions.concat(changes.map(c=>c.before)),scalars,work),vertices=s.vertices.slice(0,positions.length);
  work.bits(8*(s.maxBits+1)+16);
  const nudge= s.scalar(request.nudges.maxDistanceM),nudgeBound=boundedProduct(work,nudge,nudge);
  changes.forEach((c,i)=>{const distance=squared(vertices[c.position],s.vertices[positions.length+i]);need(distance<=nudgeBound,'NUDGE_LIMIT','/nudges/'+c.position);c.squaredDistance=squaredRecord(distance,s.e);c.displacementM=Math.hypot(...c.after.map((v,k)=>v-c.before[k]));});
  const boundary=selectedBoundary(mesh,request,aliases);
  const built=request.mode==='stitch'?stitchFaces(request,aliases,vertices,s.scalar,work):capFaces(request.selection.loop.map(i=>aliases[i]),{...request.selection.plane,points:request.selection.plane.points.map(i=>aliases[i])},vertices,s.scalar,work,s.e);
  if(request.mode==='cap'&&request.selection.winding==='loop-reverse'){built.faces=built.faces.map(([a,b,c])=>[a,c,b]);built.coverage.inputDoubleArea=built.coverage.projectedDoubleArea;built.coverage.projectedDoubleArea={...built.coverage.projectedDoubleArea,numerator:String(-BigInt(built.coverage.projectedDoubleArea.numerator))};built.coverage.triangleDoubleArea={...built.coverage.triangleDoubleArea,numerator:String(-BigInt(built.coverage.triangleDoubleArea.numerator))};}
  const patch=built.faces;need(patch.length>0&&patch.length<=limits.addedFaces,'WORK_BUDGET','/addedFaces');
  for(const face of patch)need(!isZero(cross(sub(vertices[face[1]],vertices[face[0]]),sub(vertices[face[2]],vertices[face[0]]))),'DEGENERATE_FACE');
  const topology=patchIncidence(patch,boundary,request,aliases),changedIds=new Set(changes.map(c=>aliases[c.position]));
  const changed=boundary.faces.flatMap((face,i)=>face.some(id=>changedIds.has(id))?[i]:[]),all=boundary.faces.concat(patch),changedSet=new Set(changed.concat(patch.map((_,i)=>boundary.faces.length+i)));
  for(const id of changedSet)need(!isZero(cross(sub(vertices[all[id][1]],vertices[all[id][0]]),sub(vertices[all[id][2]],vertices[all[id][0]]))),'DEGENERATE_CHANGED_FACE');
  const boxes=all.map(face=>[0,1,2].map(k=>[Math.min(...face.map(i=>positions[i][k])),Math.max(...face.map(i=>positions[i][k]))]));
  for(const i of changedSet)for(let j=0;j<all.length;j++){
    if(i===j||changedSet.has(j)&&j<i)continue;work.charge('broadPhasePairs');
    if(![0,1,2].every(k=>boxes[i][k][1]>=boxes[j][k][0]&&boxes[j][k][1]>=boxes[i][k][0]))continue;
    need(!badTriangleContact(all[i],all[j],vertices,work),'FACE_INTERSECTION','/faces/'+i+'/'+j);
  }
  return {positions,faces:patch,changes,aliases,topology,coverage:built.coverage,work:{...work.counts},changedOriginalFaces:changed};
}
export function appendAttributes(mesh, request, geometry) {
  const append={normals:[],uvs:[],corners:[],triangles:[]},uv=new Map(request.attributes.uvByPosition),normals=new Map(request.attributes.normal.byPosition??[]);
  for(const face of geometry.faces){
    let flat;
    if(request.attributes.normal.kind==='flat'){
      // Exact direction before floating normalization; no original normal changes.
      const w=createWork({predicateCalls:100,predicateBits:8192}),s=space(face.map(i=>geometry.positions[i]),[],w);
      flat=mesh.normals.length+append.normals.length;append.normals.push(unitNormal(...s.vertices));
    }
    const corners=[];
    for(const position of face){need(uv.has(position),'ATTRIBUTE_POLICY','/attributes/uvByPosition/'+position);const uvId=mesh.uvs.length+append.uvs.length;append.uvs.push(uv.get(position).slice());let normal=flat;
      if(request.attributes.normal.kind==='from-corners'){need(normals.has(position),'ATTRIBUTE_POLICY','/attributes/normal/'+position);normal=mesh.corners[normals.get(position)].normal;need(mesh.normals[normal].some(v=>v!==0),'ATTRIBUTE_POLICY');}
      corners.push(mesh.corners.length+append.corners.length);append.corners.push({position,normal,uv:uvId});
    }
    append.triangles.push({corners,material:request.attributes.material});
  }
  return append;
}
