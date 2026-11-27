import assert from 'node:assert/strict';
import {createPipeLoops} from './pipe-loops.mjs';
let count=0;
for(const [width,height] of [[2,2],[3,2],[8,8],[16,9]])for(let seed=0;seed<8;seed++)for(const loops of [0,1,(width-1)*(height-1)]){
  const options={width,height,loops,seed:String(seed)},graph=createPipeLoops(options);
  assert.deepEqual(createPipeLoops(options),graph);
  const adjacent=new Map(graph.nodes.map(node=>[node.id,[]])),seenEdges=new Set();
  for(const {a,b} of graph.edges){const left=graph.nodes[a],right=graph.nodes[b];assert.equal(Math.abs(left.x-right.x)+Math.abs(left.y-right.y),1);const key=[a,b].sort((x,y)=>x-y).join(':');assert.ok(!seenEdges.has(key));seenEdges.add(key);adjacent.get(a).push(b);adjacent.get(b).push(a);}
  const seen=new Set([0]),queue=[0];
  for(let i=0;i<queue.length;i++)for(const id of adjacent.get(queue[i]))if(!seen.has(id)){seen.add(id);queue.push(id);}
  assert.equal(seen.size,width*height);
  assert.equal(graph.edges.length-graph.nodes.length+1,loops);
  count++;
}
assert.throws(()=>createPipeLoops({width:3,height:2,loops:3}));
assert.throws(()=>createPipeLoops({width:0}));
console.log(`${count} maze studies: exact cycles, reachable cells, unique adjacent edges and replay passed.`);
