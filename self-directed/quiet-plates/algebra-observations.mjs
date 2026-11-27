import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {factorWave} from './factors.mjs';
import {wave} from './contours.mjs';
const observations=[];
for(let m=1;m<=8;m++)for(let n=1;n<=8;n++)if(m!==n) {
  const factored=factorWave(m,n),original=wave(m,n);
  const errors=Array.from({length:97},(_,i)=>{const x=(i+.37)/98,y=((i*37)%97+.61)/98;return Math.abs(factored.reconstruct(x,y)-original(x,y));});
  observations.push({m,n,factors:factored.factors,integerScale:factored.scale,matrix:factored.matrix,maxReconstructionError:Math.max(...errors)});
}
const report={schemaVersion:1,method:'Exact integer synthetic division by X-Y, X+Y, and monomial X/Y where parity forces them; numeric reconstruction compared with original cosines at 97 points per pair.',observations};
writeFileSync(fileURLToPath(new URL('./algebra-observations.json',import.meta.url)),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pairs:observations.length,maxReconstructionError:Math.max(...observations.map(o=>o.maxReconstructionError))}));
