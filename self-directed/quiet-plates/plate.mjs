// Self-directed drawing study. No game dependencies, runtime, or helper process.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {sheet} from './sheet.mjs';
const {svg,statistics}=sheet([[2,3],[3,5],[4,7],[5,8]].map(([m,n])=>({m,n})));
writeFileSync(fileURLToPath(new URL('./quiet-plates.svg',import.meta.url)),svg);
console.log(JSON.stringify(statistics));
console.log('Wrote quiet-plates.svg. Four idealised standing-wave level sets; no background helper.');
