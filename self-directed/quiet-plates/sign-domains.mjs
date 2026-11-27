// Cell-centre, four-neighbour estimate. This is not a topology certificate.
export function signDomains(field,resolution) {
  const grid=new Int8Array(resolution*resolution),seen=new Uint8Array(grid.length),queue=new Int32Array(grid.length);
  for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++) {
    const value=field((x+.5)/resolution,(y+.5)/resolution);grid[y*resolution+x]=Math.abs(value)<1e-12?0:value>0?1:-1;
  }
  const sizes={positive:[],negative:[]};let zeroSamples=0;
  for(let start=0;start<grid.length;start++) {
    if(!grid[start]){zeroSamples++;continue;}if(seen[start])continue;
    const sign=grid[start];let head=0,tail=1;queue[0]=start;seen[start]=1;
    while(head<tail) {
      const index=queue[head++],x=index%resolution;
      const neighbours=[x?index-1:-1,x<resolution-1?index+1:-1,index-resolution,index+resolution];
      for(const next of neighbours)if(next>=0&&next<grid.length&&!seen[next]&&grid[next]===sign){seen[next]=1;queue[tail++]=next;}
    }
    sizes[sign>0?'positive':'negative'].push(tail);
  }
  return {resolution,positiveComponents:sizes.positive.length,negativeComponents:sizes.negative.length,zeroSamples,smallestComponentCells:Math.min(...sizes.positive,...sizes.negative)};
}
