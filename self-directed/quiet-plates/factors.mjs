// Integer polynomial algebra: F(X,Y)=T_m(X)T_n(Y)-T_n(X)T_m(Y).
// The two-dimensional rows are coefficients by increasing power of X, then Y.
const trim=p=>{while(p.length>1&&p.at(-1)===0)p.pop();return p;};
function add(a,b) {return trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+(b[i]||0)));}
function chebyshev(n) {
  let previous=[1],current=[0,1];
  for(let i=2;i<=n;i++){const next=add([0,...current.map(c=>c*2)],previous.map(c=>-c));previous=current;current=next;}
  return n===0?previous:current;
}
function divideDiagonal(matrix,sign) {
  let degree=matrix.length-1;while(degree>0&&matrix[degree].every(c=>c===0))degree--;
  if(!degree)throw Error('No diagonal factor remains');
  const quotient=Array.from({length:degree},()=>[0]);let carry=matrix[degree];quotient[degree-1]=carry;
  for(let i=degree-1;i>=1;i--){carry=add(matrix[i]||[0],[0,...carry.map(c=>c*sign)]);quotient[i-1]=carry;}
  const remainder=add(matrix[0]||[0],[0,...carry.map(c=>c*sign)]);
  if(remainder.some(c=>c!==0))throw Error('Nonzero exact integer remainder');
  return quotient;
}
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b];}return a;};
const evaluate=(matrix,x,y)=>matrix.reduceRight((value,row)=>value*x+row.reduceRight((v,c)=>v*y+c,0),0);
export function factorWave(m,n) {
  if(![m,n].every(v=>Number.isInteger(v)&&v>=1&&v<=12)||m===n)throw Error('Distinct integer modes 1..12 required');
  const a=chebyshev(m),b=chebyshev(n),degree=Math.max(m,n),factors=[];
  let matrix=Array.from({length:degree+1},(_,i)=>Array.from({length:degree+1},(_,j)=>(a[i]||0)*(b[j]||0)-(b[i]||0)*(a[j]||0)));
  if(m%2&&n%2) {
    if(matrix[0].some(c=>c!==0)||matrix.some(row=>row[0]!==0))throw Error('Expected X/Y factors missing');
    matrix=matrix.slice(1).map(row=>row.slice(1));factors.push('X','Y');
  }
  matrix=divideDiagonal(matrix,1);factors.push('X-Y');
  if(m%2===n%2){matrix=divideDiagonal(matrix,-1);factors.push('X+Y');}
  if(matrix.flat().some(c=>!Number.isSafeInteger(c)))throw Error('Coefficient exceeds exact Number integer range');
  const scale=matrix.flat().reduce((value,c)=>gcd(value,Math.abs(c)),0)||1;
  matrix=matrix.map(row=>row.map(c=>c/scale));
  const residual=(x,y)=>evaluate(matrix,Math.cos(Math.PI*x),Math.cos(Math.PI*y));
  const reconstruct=(x,y)=>{
    const X=Math.cos(Math.PI*x),Y=Math.cos(Math.PI*y),values={X,Y,'X-Y':X-Y,'X+Y':X+Y};
    return factors.reduce((value,key)=>value*values[key],scale)*evaluate(matrix,X,Y);
  };
  const lines=factors.map(key=>key==='X'?[{x:.5,y:0},{x:.5,y:1}]:key==='Y'?[{x:0,y:.5},{x:1,y:.5}]:key==='X-Y'?[{x:0,y:0},{x:1,y:1}]:[{x:0,y:1},{x:1,y:0}]);
  return {m,n,scale,factors,matrix,residual,reconstruct,lines};
}
