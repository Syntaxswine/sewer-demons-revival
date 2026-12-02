// Exact reachable glTF closure, separate from the strict native definition schema.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,relative,dirname,sep,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fail(code,path){const e=new Error(code+': '+path);e.code=code;throw e;}
export function verifyVisualClosure(kit,manifest,closure){
 const expected=new Map();
 for(const r of closure.resources){
  if(expected.has(r.path))fail('VISUAL_CLOSURE_DUPLICATE',r.path);
  expected.set(r.path,r);
 }
 const checked=new Map(),roots=[manifest.scene,...manifest.components.map(c=>c.visual)];
 function load(path){
  const target=resolve(kit,path);
  if(!target.startsWith(kit+sep))fail('VISUAL_URI_OUTSIDE_KIT',path);
  const canonical=relative(kit,target).split(sep).join('/'),r=expected.get(canonical);
  if(!r)fail('VISUAL_RESOURCE_UNDECLARED',canonical);
  if(checked.has(canonical))return checked.get(canonical);
  let b;try{b=readFileSync(target);}catch(e){if(e.code==='ENOENT')fail('VISUAL_RESOURCE_MISSING',canonical);throw e;}
  if(b.length!==r.bytes||hash(b)!==r.sha256)fail('VISUAL_RESOURCE_HASH',canonical);
  checked.set(canonical,b);return b;
 }
 for(const root of roots){
  const b=load(root.path);assert.equal(hash(b),root.sha256,'Manifest glTF identity');
  const doc=JSON.parse(b.toString('utf8'));
  for(const row of [...doc.buffers,...doc.images]){
   if(typeof row.uri!=='string'||!row.uri||isAbsolute(row.uri)||/[\\:#?%]/.test(row.uri))fail('VISUAL_URI_UNSUPPORTED',String(row.uri));
   const path=relative(kit,resolve(kit,dirname(root.path),row.uri)).split(sep).join('/');
   const payload=load(path);
   if(row.byteLength!==undefined&&row.byteLength!==payload.length)fail('VISUAL_BUFFER_LENGTH',path);
  }
 }
 if(checked.size!==expected.size)fail('VISUAL_CLOSURE_RESOURCE_SET','Declared closure contains unreachable resources');
 return {resources:checked.size,buffers:closure.resources.filter(r=>r.path.endsWith('.bin')).length,
  totalBytes:[...checked.values()].reduce((n,b)=>n+b.length,0),completeReachableClosureVerified:true};
}
