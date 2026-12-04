// Original exact triangle-contact checks, independent of rendering and IO.
import { need } from './errors.mjs';
import { cross, sub, dominant, project, orient2, orient3, sign } from './exact.mjs';
const abs = n => n < 0n ? -n : n;
const min = (a,b) => a < b ? a : b, max = (a,b) => a > b ? a : b;
const same = (a,b) => a.every((v,i)=>v===b[i]);
const homogeneous = p => ({ n:p, d:1n });
function normalized(n,d) { return d < 0n ? { n:n.map(x=>-x),d:-d } : {n,d}; }
function inside(point, triangle, axis, work) {
  const p=project(point.n,axis), t=triangle.map(v=>project(v,axis));
  const a=sign(orient2(t[0],t[1],t[2],work));need(a!==0,'DEGENERATE_FACE');
  const tests=t.map((v,i)=>{const w=t[(i+1)%3];work.charge('predicateCalls');return sign((w[0]-v[0])*(p[1]-v[1]*point.d)-(w[1]-v[1])*(p[0]-v[0]*point.d));});
  return tests.every(s=>s===0||s===a);
}
function between(p,a,b) { return p.every((v,i)=>v>=min(a[i],b[i])&&v<=max(a[i],b[i])); }
function segmentPoints(a,b,c,d,axis,work) {
  const [p,q,r,s]=[a,b,c,d].map(v=>project(v,axis)),o1=orient2(p,q,r,work),o2=orient2(p,q,s,work),o3=orient2(r,s,p,work),o4=orient2(r,s,q,work);
  if(sign(o1)*sign(o2)<0&&sign(o3)*sign(o4)<0){
    const u=sub(q,p),v=sub(s,r),w=sub(r,p),den=u[0]*v[1]-u[1]*v[0],num=w[0]*v[1]-w[1]*v[0];
    return [normalized(a.map((x,i)=>x*den+(b[i]-x)*num),den)];
  }
  const out=[];
  if(o1===0n&&between(r,p,q))out.push(homogeneous(c));
  if(o2===0n&&between(s,p,q))out.push(homogeneous(d));
  if(o3===0n&&between(p,r,s))out.push(homogeneous(a));
  if(o4===0n&&between(q,r,s))out.push(homogeneous(b));
  return out;
}
function segmentTriangle(a,b,triangle,axis,work) {
  const sa=orient3(...triangle,a,work),sb=orient3(...triangle,b,work);
  if(sa===0n&&sb===0n){
    const out=[];
    if(inside(homogeneous(a),triangle,axis,work))out.push(homogeneous(a));
    if(inside(homogeneous(b),triangle,axis,work))out.push(homogeneous(b));
    for(let i=0;i<3;i++)out.push(...segmentPoints(a,b,triangle[i],triangle[(i+1)%3],axis,work));
    return out;
  }
  if(sign(sa)*sign(sb)>0)return [];
  const p=sa===0n?homogeneous(a):sb===0n?homogeneous(b):normalized(b.map((x,i)=>sa*x-sb*a[i]),sa-sb);
  return inside(p,triangle,axis,work)?[p]:[];
}
function allowed(point, shared, vertices) {
  for(const id of shared)if(point.n.every((v,i)=>v===vertices[id][i]*point.d))return true;
  for(let i=0;i<shared.length;i++)for(let j=i+1;j<shared.length;j++){
    const a=vertices[shared[i]],b=vertices[shared[j]],direction=sub(b,a),v=point.n.map((x,k)=>x-a[k]*point.d);
    if(cross(direction,v).every(x=>x===0n)&&point.n.every((x,k)=>x>=min(a[k],b[k])*point.d&&x<=max(a[k],b[k])*point.d))return true;
  }
  return false;
}
function zero(normal){return normal.every(n=>n===0n);}
export function badTriangleContact(idsA, idsB, vertices, work) {
  work.charge('intersectionTests');
  const A=idsA.map(i=>vertices[i]),B=idsB.map(i=>vertices[i]),shared=[...new Set(idsA.filter(i=>idsB.includes(i)))],nA=cross(sub(A[1],A[0]),sub(A[2],A[0])),nB=cross(sub(B[1],B[0]),sub(B[2],B[0]));
  need(!zero(nA),'DEGENERATE_FACE');
  const axisA=dominant(nA);
  if(zero(nB)){
    for(let i=0;i<3;i++)for(const p of segmentTriangle(B[i],B[(i+1)%3],A,axisA,work))if(!allowed(p,shared,vertices))return true;
    return false;
  }
  const signs=B.map(p=>sign(orient3(...A,p,work)));
  if(signs.every(s=>s>0)||signs.every(s=>s<0))return false;
  if(signs.every(s=>s===0)){
    if(shared.length===3)return true;
    if(shared.length===2){
      const [a,b]=shared.map(i=>project(vertices[i],axisA));
      const p=project(A[idsA.findIndex(i=>!shared.includes(i))],axisA),q=project(B[idsB.findIndex(i=>!shared.includes(i))],axisA);
      return sign(orient2(a,b,p,work))*sign(orient2(a,b,q,work))>=0;
    }
    for(const p of A)if(inside(homogeneous(p),B,axisA,work)&&!allowed(homogeneous(p),shared,vertices))return true;
    for(const p of B)if(inside(homogeneous(p),A,axisA,work)&&!allowed(homogeneous(p),shared,vertices))return true;
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(const p of segmentPoints(A[i],A[(i+1)%3],B[j],B[(j+1)%3],axisA,work))if(!allowed(p,shared,vertices))return true;
    return false;
  }
  const axisB=dominant(nB);
  for(let i=0;i<3;i++){
    for(const p of segmentTriangle(A[i],A[(i+1)%3],B,axisB,work))if(!allowed(p,shared,vertices))return true;
    for(const p of segmentTriangle(B[i],B[(i+1)%3],A,axisA,work))if(!allowed(p,shared,vertices))return true;
  }
  return false;
}
export function boxesOverlap(A,B) {return [0,1,2].every(k=>Math.max(...A.map(p=>p[k]))>=Math.min(...B.map(p=>p[k]))&&Math.max(...B.map(p=>p[k]))>=Math.min(...A.map(p=>p[k])));}
