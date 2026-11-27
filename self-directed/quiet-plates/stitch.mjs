// Drawing-only contour joiner. Exact singular crossings continue by angle;
// this is an aesthetic convention, not a topology certification.
export function stitch(segments, precision=1e7) {
  const key=p=>`${Math.round(p.x*precision)},${Math.round(p.y*precision)}`;
  const vertices=new Map(),edges=[],unique=new Set();
  function vertex(p) {const id=key(p);if(!vertices.has(id))vertices.set(id,{point:p,edges:[]});return id;}
  for(const [a,b] of segments) {
    const ka=key(a),kb=key(b);if(ka===kb)continue;
    const pair=[ka,kb].sort().join('|');if(unique.has(pair))continue;unique.add(pair);
    const index=edges.length;edges.push({a:vertex(a),b:vertex(b)});vertices.get(ka).edges.push(index);vertices.get(kb).edges.push(index);
  }
  const used=new Set(),paths=[];
  function trace(start,first) {
    const points=[vertices.get(start).point];let current=start,previous=null,next=first;
    while(next!==undefined) {
      used.add(next);const e=edges[next],target=e.a===current?e.b:e.a;
      previous=current;current=target;points.push(vertices.get(current).point);
      if(current===start)break;
      const options=vertices.get(current).edges.filter(id=>!used.has(id));
      const p=vertices.get(previous).point,c=vertices.get(current).point;
      const ux=c.x-p.x,uy=c.y-p.y;
      next=options.sort((ia,ib)=>{
        const score=id=>{const edge=edges[id],v=vertices.get(edge.a===current?edge.b:edge.a).point,dx=v.x-c.x,dy=v.y-c.y;return (ux*dx+uy*dy)/Math.hypot(dx,dy);};
        return score(ib)-score(ia)||ia-ib;
      })[0];
    }
    return points;
  }
  // Open boundaries first, then the remaining closed components.
  for(const [id,v] of vertices) if(v.edges.length===1&&!used.has(v.edges[0]))paths.push(trace(id,v.edges[0]));
  for(let i=0;i<edges.length;i++)if(!used.has(i))paths.push(trace(edges[i].a,i));
  return {paths,segments:edges.length,used:used.size,singularVertices:[...vertices.values()].filter(v=>v.edges.length>2).length};
}
