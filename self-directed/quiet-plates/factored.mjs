import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {traceField} from './contours.mjs';
import {stitch} from './stitch.mjs';
import {factorWave} from './factors.mjs';
const paths=points=>points.map(line=>line.map((p,i)=>`${i?'L':'M'}${(p.x*340).toFixed(2)},${(p.y*340).toFixed(2)}`).join('')).join('');
const panels=[[1,3],[2,3],[3,5],[5,7]].map(([m,n],i)=>{
  const algebra=factorWave(m,n),remaining=stitch(traceField(algebra.residual).segments);
  const ox=48+(i%2)*374,oy=130+Math.floor(i/2)*412;
  const label=`${algebra.factors.length} exact line factor${algebra.factors.length===1?'':'s'}`;
  return `<g transform="translate(${ox} ${oy})"><rect width="340" height="340" rx="8" fill="#102e35"/><path d="${paths(remaining.paths)}" fill="none" stroke="#c9dfbe" stroke-width="1.15"/><path d="${paths(algebra.lines)}" fill="none" stroke="#e5c991" stroke-width="1.3"/><text x="0" y="368" fill="#9ab8b1" font-size="16">${m} : ${n} · ${label}</text></g>`;
}).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="810" height="1000" viewBox="0 0 810 1000"><rect width="810" height="1000" fill="#071b23"/><g font-family="Georgia,serif"><text x="48" y="64" font-size="31" fill="#ecdbb1">Straight lines in the silence</text><text x="48" y="96" font-size="15" fill="#9ab8b1">Gold: exact symmetry factors · green: sampled polynomial remainder</text>${panels}<text x="48" y="962" font-size="13" fill="#9ab8b1">Integer factor division is exact; the remaining curves are still sampled drawings.</text></g></svg>`;
writeFileSync(fileURLToPath(new URL('./factored-plates.svg',import.meta.url)),svg);
