// Numerical observations for the drawing study, not game tests or physics proof.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {wave,contours} from './contours.mjs';
import {stitch} from './stitch.mjs';
const samples=Array.from({length:37},(_,i)=>({x:(i+.37)/38,y:((i*13)%37+.61)/38}));
const observations=[];
for(const [m,n] of [[2,3],[3,5],[4,7],[5,8]])for(const resolution of [80,160,220]) {
  const f=wave(m,n),before=contours(m,n,{resolution,refine:false}),after=contours(m,n,{resolution,refine:true}),joined=stitch(after.segments);
  const residual=segments=>Math.max(...segments.flat().map(p=>Math.abs(f(p.x,p.y))));
  const antisymmetryError=Math.max(...samples.map(p=>Math.abs(f(p.x,p.y)+f(p.y,p.x))));
  const h=1e-4,k2=Math.PI**2*(m*m+n*n);
  const laplaceError=Math.max(...samples.map(({x,y})=>Math.abs((f(x+h,y)+f(x-h,y)+f(x,y+h)+f(x,y-h)-4*f(x,y))/(h*h)+k2*f(x,y))));
  observations.push({m,n,resolution,rawSegments:after.segments.length,distinctSegments:joined.segments,visitedSegments:joined.used,strokes:joined.paths.length,
    singularSampleVertices:joined.singularVertices,linearPointResidual:residual(before.segments),refinedPointResidual:residual(after.segments),antisymmetryError,finiteDifferenceLaplaceResidual:laplaceError});
}
const report={schemaVersion:1,equation:'cos(m*pi*x)cos(n*pi*y) - balance*cos(n*pi*x)cos(m*pi*y)',balance:1,
  method:'Marching squares with bilinear saddle decider; optional 32 bisections for edge intersections; 1e-7 coordinate quantization for drawing strokes.',observations,
  conclusions:['Edge refinement reduces field residual at drawn vertices; it does not certify cell-interior topology.', 'Stroke counts depend on singular-crossing conventions and are not component counts.', 'The Laplace equation check is finite-difference evidence, not a physical plate model.']};
writeFileSync(fileURLToPath(new URL('./observations.json',import.meta.url)),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({observations:observations.length,maxLinearResidual:Math.max(...observations.map(v=>v.linearPointResidual)),maxRefinedResidual:Math.max(...observations.map(v=>v.refinedPointResidual)),maxAntisymmetryError:Math.max(...observations.map(v=>v.antisymmetryError))}));
