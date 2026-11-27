// Exploratory cell-centre sign connectivity. These counts are not certified.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {wave} from './contours.mjs';
import {signDomains} from './sign-domains.mjs';
const observations=[[1,3],[2,3],[3,5],[5,7]].flatMap(([m,n])=>[64,128,256,512].map(resolution=>({m,n,...signDomains(wave(m,n),resolution)})));
writeFileSync(fileURLToPath(new URL('./domain-observations.json',import.meta.url)),JSON.stringify({schemaVersion:1,method:'Cell-centre sign samples, 4-neighbour flood fill, |f|<1e-12 excluded. Resolution agreement is evidence only; narrow regions and unresolved crossings can change counts.',observations},null,2)+'\n');
console.log(JSON.stringify(observations.filter(o=>o.resolution===512)));
