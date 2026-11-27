import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {sheet} from './sheet.mjs';
const panels=[[2,3],[3,5]].flatMap(([m,n])=>[1,0,-1].map(balance=>({m,n,balance,label:`${m} : ${n} · b = ${balance}`})));
const {svg,statistics}=sheet(panels,{title:'Two voices in a square',subtitle:'A difference, one product, and a sum · same eigenvalue within each row',columns:3,size:300});
writeFileSync(fileURLToPath(new URL('./mode-family.svg',import.meta.url)),svg);
console.log(JSON.stringify(statistics));
