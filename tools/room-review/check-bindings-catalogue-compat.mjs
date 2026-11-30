/** Raw-Git controls for all old named resources, first examples and UI implementations. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),baseline='d99d04f11079b1a34b1e504bf55d87b0a5ca8d56';
const git=(args,encoding=null)=>execFileSync('git',args,{cwd:root,encoding,windowsHide:true,maxBuffer:20_000_000,timeout:30_000});
const names=git(['ls-tree','-r','--name-only',baseline,'docs/ui/room-review','packages/room-review','tools/room-review','tests/room-review'],'utf8').trim().split('\n');
const dirs=['first-vault','query-plan','six-form-comparison','six-form-comparison-v2','six-form-comparison-v2-r2','six-form-comparison-v2-r3','catalogue-report-first-laf-v1','catalogue-report-complete-v1'];
const resources=names.filter(p=>dirs.some(d=>p.startsWith('docs/ui/room-review/'+d+'/')));assert.equal(resources.length,169);
for(const path of [...resources,'docs/ui/room-review/bindings-model-v1/example.json'])assert.deepEqual(readFileSync(new URL('../../'+path,import.meta.url)),git(['show',baseline+':'+path]),path);
const oldFiles=names.filter(p=>!resources.includes(p)&&p!=='docs/ui/room-review/.gitattributes'&&p!=='docs/ui/room-review/bindings-model-v1/example.json');
for(const path of oldFiles)assert.equal(git(['hash-object','--path='+path,path],'utf8').trim(),git(['rev-parse',baseline+':'+path],'utf8').trim(),path);
console.log(JSON.stringify({ok:true,baseline,oldLiteralResources:169,oldFirstExampleExact:true,oldApiFiles:oldFiles.filter(p=>p.startsWith('packages/')).length,otherOldFiles:oldFiles.length}));
