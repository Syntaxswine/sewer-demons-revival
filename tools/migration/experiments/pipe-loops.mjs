// Original self-directed maze toy. No campaign, engine or content dependency.
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function createPipeLoops({width=8,height=8,loops=8,seed='pipe-loops'}={}) {
  if (![width,height].every(n=>Number.isInteger(n)&&n>=2&&n<=32)) throw Error('Use dimensions from 2 to 32.');
  if (!Number.isInteger(loops)||loops<0||loops>(width-1)*(height-1)) throw Error('Requested loop count exceeds this grid.');
  if (typeof seed!=='string'||seed.length===0||seed.length>128) throw Error('Provide a short explicit seed.');
  let randomState=Number.parseInt(createHash('sha256').update(seed).digest('hex').slice(0,8),16)>>>0;
  const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296;};
  const nodes=Array.from({length:width*height},(_,id)=>({id,x:id%width,y:Math.floor(id/width)}));
  const candidates=[];
  for(const {id,x,y} of nodes){if(x+1<width)candidates.push([id,id+1]);if(y+1<height)candidates.push([id,id+width]);}
  for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
  const parent=nodes.map(node=>node.id),size=nodes.map(()=>1),tree=[],spares=[];
  function find(id){while(parent[id]!==id){parent[id]=parent[parent[id]];id=parent[id];}return id;}
  for(const [a,b] of candidates){let left=find(a),right=find(b);if(left===right){spares.push([a,b]);continue;}if(size[left]<size[right])[left,right]=[right,left];parent[right]=left;size[left]+=size[right];tree.push([a,b]);}
  return {kind:'pipe-loop-study',version:1,width,height,seed,loops,nodes,
    edges:[...tree.map(([a,b])=>({a,b,kind:'tree'})),...spares.slice(0,loops).map(([a,b])=>({a,b,kind:'loop'}))]};
}
export function pipeLoopsSVG(graph){
  const scale=44,padding=42,width=(graph.width-1)*scale+padding*2,height=(graph.height-1)*scale+padding*2+32;
  const point=id=>({x:padding+graph.nodes[id].x*scale,y:padding+graph.nodes[id].y*scale});
  const edges=graph.edges.map(edge=>{const a=point(edge.a),b=point(edge.b);return `<path d="M${a.x} ${a.y} L${b.x} ${b.y}" stroke="${edge.kind==='loop'?'#d8964b':'#79a99a'}" stroke-width="8" stroke-linecap="round"/>`;}).join('\n');
  const nodes=graph.nodes.map(node=>{const p=point(node.id);return `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#dbe5c9"/>`;}).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="An original connected maze study with ${graph.loops} extra passages"><rect width="100%" height="100%" rx="18" fill="#142421"/><g>${edges}\n${nodes}</g><text x="${padding}" y="${height-24}" fill="#dbe5c9" font-family="monospace" font-size="13">PIPE LOOPS / ${graph.nodes.length} nodes / ${graph.loops} cycles</text></svg>\n`;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(createPipeLoops(),null,2));
