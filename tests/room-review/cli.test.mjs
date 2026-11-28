import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,linkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {fixture} from './fixtures/protocol.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),script=join(root,'tools/room-review/report.mjs');
function temporary(fn){const folder=mkdtempSync(join(tmpdir(),'sdr-u4-review-'));try{return fn(folder);}finally{
  assert.equal(dirname(resolve(folder)),resolve(tmpdir()));assert.ok(basename(folder).startsWith('sdr-u4-review-'));
  rmSync(folder,{recursive:true});
}}
const run=args=>spawnSync(process.execPath,[script,...args],{cwd:root,encoding:'utf8',windowsHide:true,timeout:10000});
const save=(folder,name,data)=>{const path=join(folder,name);writeFileSync(path,JSON.stringify(data),'utf8');return path;};
test('offline command emits a standalone filtered report and comparison from explicit fixture files',()=>temporary(folder=>{
  const a=save(folder,'a.json',fixture()),b=save(folder,'b.json',fixture('fixture-seed-b')),out=join(folder,'report.html');
  const first=run(['--input',a,'--level','L1','--out',out]);assert.equal(first.status,0,first.stderr);assert.equal(JSON.parse(first.stdout).scope,'development-room-assembly-review');
  const html=readFileSync(out,'utf8');assert.ok(html.includes('Scope: L1'));assert.ok(html.includes('FIXTURE ONLY'));assert.ok(!html.includes('<script'));
  const second=run(['--input',a,'--compare',b,'--out',out]);assert.equal(second.status,0,second.stderr);assert.ok(readFileSync(out,'utf8').includes('Seed comparison'));
}));
test('failed projection leaves an existing report and all input bytes unchanged',()=>temporary(folder=>{
  const packet=fixture();packet.assembly.libraryId='wrong';const input=save(folder,'input.json',packet),out=join(folder,'report.html');writeFileSync(out,'previous accepted report');const before=readFileSync(input);
  const result=run(['--input',input,'--out',out]);assert.equal(result.status,1);assert.equal(JSON.parse(result.stderr).error.code,'library_mismatch');assert.equal(readFileSync(out,'utf8'),'previous accepted report');assert.deepEqual(readFileSync(input),before);
}));
test('input overwrite, including a hard-link output alias, is refused',()=>temporary(folder=>{
  const input=save(folder,'input.json',fixture()),before=readFileSync(input),alias=join(folder,'alias.json');linkSync(input,alias);
  for(const out of [input,alias]){const result=run(['--input',input,'--out',out]);assert.equal(result.status,1);assert.match(JSON.parse(result.stderr).error.message,/must not overwrite/);assert.deepEqual(readFileSync(input),before);}
}));
