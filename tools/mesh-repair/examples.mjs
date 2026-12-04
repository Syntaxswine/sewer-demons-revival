// Small non-game input generators, not repair implementations or game geometry.
export function exampleMesh(id,positions,faces,material='example:metal') {
  return {schemaVersion:1,id,units:'m',positions,normals:[[0,0,-1]],uvs:positions.map(p=>[p[0],p[1]]),corners:positions.map((_,i)=>({position:i,normal:0,uv:i})),triangles:faces.map(corners=>({corners,material}))};
}
const attributes=(mesh,ids)=>({material:mesh.triangles[0].material,uvByPosition:ids.map(i=>[i,[mesh.positions[i][0],mesh.positions[i][1]]]),normal:{kind:'flat'}});
export function bentSplitFixture(samples=7) {
  const positions=[],a=[],b=[],left=[],right=[],faces=[];
  for(let i=0;i<samples;i++){
    const t=i/(samples-1),y=t*1.2,z=.02*Math.sin(Math.PI*t);
    a.push(positions.length);positions.push([-.02,y,z]);left.push(positions.length);positions.push([-.25,y,z+.03]);
    b.push(positions.length);positions.push([.02,y,z+.006*Math.cos(2*Math.PI*t)]);right.push(positions.length);positions.push([.25,y,z+.066*Math.cos(2*Math.PI*t)]);
  }
  for(let i=0;i<samples-1;i++){faces.push([a[i],left[i],left[i+1]],[a[i],left[i+1],a[i+1]],[b[i],b[i+1],right[i+1]],[b[i],right[i+1],right[i]]);}
  const mesh=exampleMesh('example:bent-sheet-split',positions,faces),request={schemaVersion:1,mode:'stitch',selection:{a,b,winding:'a-forward',endpoints:{start:'open',end:'open'}},aliases:[],lockedPositions:[],nudges:{maxDistanceM:0,targets:[]},attributes:attributes(mesh,[...a,...b]),guards:{maxBridgeSpanM:.05}};
  return {mesh,request};
}
export function concaveCapFixture() {
  const loop=[[0,0,0],[2,0,0],[2,1,0],[1,.4,0],[0,1,0]],positions=loop.concat(loop.map(p=>[p[0],p[1],-.3])),faces=[];
  for(let i=0;i<loop.length;i++){const j=(i+1)%loop.length;faces.push([i,i+loop.length,j+loop.length],[i,j+loop.length,j]);}
  const mesh=exampleMesh('example:concave-open-rim',positions,faces),request={schemaVersion:1,mode:'cap',selection:{loop:loop.map((_,i)=>i),winding:'loop-forward',plane:{points:[0,1,2],maxWarpM:0}},aliases:[],lockedPositions:positions.map((_,i)=>i),nudges:{maxDistanceM:0,targets:[]},attributes:attributes(mesh,loop.map((_,i)=>i)),guards:{maxBridgeSpanM:null}};
  return {mesh,request};
}
