// Try tempting numerical patterns rather than promote them to theorems.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {signDomains} from './sign-domains.mjs';
import {wave} from './contours.mjs';
const observations=[];
for(const [name,indices,expected] of [
  ['adjacent indices',Array.from({length:10},(_,i)=>[i+1,i+2]),m=>2*(m+1)],
  ['odd indices two apart',[1,3,5,7,9].map(m=>[m,m+2]),m=>4*(m+1)]
])for(const [m,n] of indices)for(const resolution of [128,256,512]) {
  const counts=signDomains(wave(m,n),resolution),total=counts.positiveComponents+counts.negativeComponents;
  observations.push({family:name,m,n,...counts,total,temptingPattern:expected(m),matchesPattern:total===expected(m)});
}
writeFileSync(fileURLToPath(new URL('./pattern-observations.json',import.meta.url)),JSON.stringify({schemaVersion:1,claim:'Numerical observations only. Finite sampling agreement does not establish these proposed formulas.',observations},null,2)+'\n');
console.log(JSON.stringify({observations:observations.length,disagreements:observations.filter(o=>!o.matchesPattern)}));
