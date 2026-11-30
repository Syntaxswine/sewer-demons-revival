/** Exact baseline Git controls: all 169 named old resources and every old UI runtime/type file. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),baseline='053f3d4ccdc351542353fab95a2c005d68b81f56';
const git=(args,encoding=null)=>execFileSync('git',args,{cwd:root,encoding,windowsHide:true,maxBuffer:20_000_000,timeout:30_000});
const names=git(['ls-tree','-r','--name-only',baseline,'docs/ui/room-review','packages/room-review'],'utf8').trim().split('\n');
const resourceDirs=['first-vault','query-plan','six-form-comparison','six-form-comparison-v2','six-form-comparison-v2-r2','six-form-comparison-v2-r3','catalogue-report-first-laf-v1','catalogue-report-complete-v1'];
const resources=names.filter(p=>resourceDirs.some(d=>p.startsWith('docs/ui/room-review/'+d+'/')));
assert.equal(resources.length,169,'All named previous resource packs must be selected.');
for(const path of resources)assert.deepEqual(readFileSync(new URL('../../'+path,import.meta.url)),git(['show',baseline+':'+path]),path);
const oldApi=names.filter(p=>p.startsWith('packages/room-review/'));
for(const path of oldApi){const clean=git(['hash-object','--path='+path,path],'utf8').trim(),expected=git(['rev-parse',baseline+':'+path],'utf8').trim();assert.equal(clean,expected,path);}
console.log(JSON.stringify({ok:true,baseline,oldLiteralResources:resources.length,oldRuntimeTypeFiles:oldApi.length}));
