/** Preserve old reports, every old UI source/tool/test and both immutable model receipts. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),baseline='c2e31ce1d35f1e3de57ea81cee50c2336e4a09b4';
const git=(args,encoding=null)=>execFileSync('git',args,{cwd:root,encoding,windowsHide:true,maxBuffer:20_000_000,timeout:30_000});
const names=git(['ls-tree','-r','--name-only',baseline,'docs/ui/room-review','packages/room-review','tools/room-review','tests/room-review'],'utf8').trim().split('\n');
const dirs=['first-vault','query-plan','six-form-comparison','six-form-comparison-v2','six-form-comparison-v2-r2','six-form-comparison-v2-r3','catalogue-report-first-laf-v1','catalogue-report-complete-v1'];
const literal=names.filter(p=>dirs.some(d=>p.startsWith('docs/ui/room-review/'+d+'/')));assert.equal(literal.length,169);
const receipts=['docs/ui/room-review/bindings-model-v1/example.json','docs/ui/room-review/bindings-catalogue-model-v1/example.json'];
for(const path of [...literal,...receipts])assert.deepEqual(readFileSync(new URL('../../'+path,import.meta.url)),git(['show',baseline+':'+path]),path);
const old=names.filter(p=>!literal.includes(p)&&!receipts.includes(p)&&p!=='docs/ui/room-review/.gitattributes');
for(const path of old)assert.equal(git(['hash-object','--path='+path,path],'utf8').trim(),git(['rev-parse',baseline+':'+path],'utf8').trim(),path);
console.log(JSON.stringify({ok:true,baseline,oldLiteralResources:169,firstAndCompleteModelReceiptsExact:true,oldApiFiles:old.filter(p=>p.startsWith('packages/')).length,otherOldFiles:old.length}));
