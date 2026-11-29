/** Raw-Git compatibility check. Does not import a worker or modify old outputs. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),baseline='1474b2f0b2ac27a8fa066c4969728fe10f3f046d';
const git=args=>execFileSync('git',args,{cwd:root,encoding:null,windowsHide:true,maxBuffer:8_000_000}),sha=b=>createHash('sha256').update(b).digest('hex');
const folders=['first-vault','query-plan','six-form-comparison','six-form-comparison-v2','six-form-comparison-v2-r2','six-form-comparison-v2-r3','catalogue-report-first-laf-v1'].map(x=>'docs/ui/room-review/'+x);
const paths=git(['ls-tree','-r','--name-only',baseline,'--',...folders]).toString('utf8').trim().split('\n');assert.equal(paths.length,79);
const actual=[];const walk=p=>{for(const name of readdirSync(resolve(root,p))){const f=p+'/'+name,s=lstatSync(resolve(root,f));assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(f);else actual.push(f);}};folders.forEach(walk);assert.deepEqual(actual.sort(),[...paths].sort());
const preserved=[];
for(const path of paths){
 const original=git(['show',baseline+':'+path]),current=readFileSync(join(root,path));assert.ok(current.equals(original),'Old resource bytes: '+path);preserved.push({path,bytes:current.length,sha256:sha(current)});
}
const modelPaths=['packages/room-review/catalogue-report.mjs','packages/room-review/catalogue-report.d.mts','packages/room-review/catalogue-report-plan.mjs','packages/room-review/catalogue-report-render.mjs','docs/ui/room-review/catalogue-report-first-laf-v1.receipt.json','packages/room-review/catalogue.mjs','packages/room-review/catalogue.d.mts','docs/ui/room-review/catalogue-model-v1/example.json'];
for(const path of modelPaths){
 // These source files retain their existing text checkout filters. Compare the
 // clean Git blob without rewriting their checkout EOLs. Old pack bytes above
 // are compared literally, including their own -text/EOL identities.
 assert.equal(git(['hash-object','--path='+path,path]).toString().trim(),git(['rev-parse',baseline+':'+path]).toString().trim(),path);
}
console.log(JSON.stringify({ok:true,baseline,oldReportResources:79,unchangedGitModelAndExampleResources:modelPaths,preserved},null,2));
