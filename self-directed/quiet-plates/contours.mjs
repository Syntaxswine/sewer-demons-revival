// Self-directed mathematical drawing. No game code or rendering dependency.
export const wave=(m,n,balance=1)=>(x,y)=>Math.cos(m*Math.PI*x)*Math.cos(n*Math.PI*y)-balance*Math.cos(n*Math.PI*x)*Math.cos(m*Math.PI*y);
export function contours(m,n,{resolution=220,balance=1,refine=true}={}) {
  if(![m,n].every(v=>Number.isInteger(v)&&v>=1&&v<=12)||!Number.isInteger(resolution)||resolution<32||resolution>1024||!Number.isFinite(balance)||Math.abs(balance)>4)
    throw Error('Use integer modes 1..12, resolution 32..1024 and finite balance -4..4.');
  if(m===n&&balance===1)return {segments:[],zeroEverywhere:true};
  return traceField(wave(m,n,balance),{resolution,refine});
}
export function traceField(field,{resolution=220,refine=true}={}) {
  if(typeof field!=='function'||!Number.isInteger(resolution)||resolution<32||resolution>1024)throw Error('Supply a field and resolution 32..1024.');
  const samples=Array.from({length:resolution+1},(_,y)=>Array.from({length:resolution+1},(_,x)=>field(x/resolution,y/resolution)));
  const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function crossing(a,b,fa,fb) {
    if(fa===0)return a;if(fb===0)return b;
    if(!refine)return interpolate(a,b,fa/(fa-fb));
    // Keep the sampled sign bracket. This refines each drawing point on its
    // grid edge; it does not discover unresolved loops inside a grid cell.
    let lo=0,hi=1,sign=fa>=0;
    for(let i=0;i<32;i++) {const mid=(lo+hi)/2,p=interpolate(a,b,mid);if((field(p.x,p.y)>=0)===sign)lo=mid;else hi=mid;}
    return interpolate(a,b,(lo+hi)/2);
  }
  const segments=[];
  for(let row=0;row<resolution;row++)for(let col=0;col<resolution;col++) {
    const corners=[{x:col/resolution,y:row/resolution},{x:(col+1)/resolution,y:row/resolution},{x:(col+1)/resolution,y:(row+1)/resolution},{x:col/resolution,y:(row+1)/resolution}];
    const values=[samples[row][col],samples[row][col+1],samples[row+1][col+1],samples[row+1][col]],hits=[];
    for(let edge=0;edge<4;edge++) {
      const a=values[edge],b=values[(edge+1)%4];if((a>=0)===(b>=0))continue;
      hits.push(crossing(corners[edge],corners[(edge+1)%4],a,b));
    }
    if(hits.length===2)segments.push(hits);
    else if(hits.length===4) {
      const determinant=values[0]*values[2]-values[1]*values[3];
      for(const [a,b] of determinant>=0?[[0,1],[2,3]]:[[0,3],[1,2]])segments.push([hits[a],hits[b]]);
    }
  }
  return {segments,zeroEverywhere:false};
}
