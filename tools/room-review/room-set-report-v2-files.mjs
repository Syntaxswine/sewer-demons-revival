/** Bounded opt-in v2 file IO; never overwrites a different existing resource. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,lstatSync,readdirSync} from 'node:fs';
import {resolve,join,relative,sep,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {REPORT_PATHS,verifyPreservedRoomReview} from './room-set-report-files.mjs';
export const REPORT_V2_FOLDER='docs/ui/room-review/six-form-comparison-v2-r3';
export const REPORT_V2_PATHS=Object.freeze([...REPORT_PATHS,'layout.json'].sort());
const sha=x=>createHash('sha256').update(x).digest('hex');
const exists=path=>{try{return lstatSync(path);}catch(error){if(error.code==='ENOENT')return null;throw error;}};
const directory=path=>{const s=lstatSync(path);assert.ok(s.isDirectory()&&!s.isSymbolicLink(),'Linked/non-directory v2 path refused.');};
const within=(root,path)=>{const r=relative(root,path);assert.ok(r!==''&&!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep),'V2 output must stay within its explicit root.');};
export function verifyFrozenRoomSetReportV1(root){
 const prior=verifyPreservedRoomReview(root),folder=join(resolve(root),'docs/ui/room-review/six-form-comparison');
 const p=readFileSync(join(folder,'provenance.json'));
 assert.equal(sha(p),'acc37ab7236f807540c8064ef428db3a61cb0a32ac6050f69a7335bee85bdf8d','Frozen v1 provenance drift.');
 const c=JSON.parse(p).portableClosure;
 assert.deepEqual([...c.outputs.map(f=>f.path),c.self].sort(),REPORT_PATHS);
 for(const f of c.outputs){const b=readFileSync(join(folder,f.path));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.path);}
 return Object.freeze({v1Files:13,v1ProvenanceSHA256:sha(p),earlierPacket:prior});
}
export function writeRoomSetReportV2(pack,{root,check=false}){
 root=resolve(root);directory(root);assert.equal(pack.reportVersion,2);assert.equal(pack.scope,'development-six-form-offline-report-v2');
 assert.deepEqual(pack.files.map(f=>f.path),REPORT_V2_PATHS,'Only the fourteen v2 resource paths are allowed.');
 for(const f of pack.files){assert.equal(typeof f.text,'string');assert.equal(Buffer.byteLength(f.text),f.bytes);assert.equal(sha(f.text),f.sha256);}
 const out=join(root,REPORT_V2_FOLDER);within(root,out);
 let ancestor=root;for(const part of REPORT_V2_FOLDER.split('/')){ancestor=join(ancestor,part);if(exists(ancestor))directory(ancestor);}
 const scan=(folder,prefix='')=>{for(const entry of readdirSync(folder,{withFileTypes:true})){const rel=prefix+entry.name,path=join(folder,entry.name),s=lstatSync(path);
  assert.ok(!s.isSymbolicLink(),'Linked v2 output refused.');
  if(s.isDirectory()){assert.equal(rel,'plans','Unexpected v2 directory.');scan(path,rel+'/');}
  else assert.ok(s.isFile()&&s.nlink===1&&REPORT_V2_PATHS.includes(rel),'Unexpected/linked v2 resource.');
 }};
 if(exists(out))scan(out);
 // Validate the complete existing closure before any directory/file creation.
 for(const f of pack.files){const path=join(out,f.path),s=exists(path);
  if(s){assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1);assert.ok(readFileSync(path).equals(Buffer.from(f.text)),`Existing v2 resource differs; preserved: ${f.path}`);}
  else assert.ok(!check,`Missing v2 resource: ${f.path}`);
 }
 if(!check){mkdirSync(join(out,'plans'),{recursive:true});for(const f of pack.files){const path=join(out,f.path);if(!exists(path))writeFileSync(path,f.text,{encoding:'utf8',flag:'wx'});}}
 return {folder:REPORT_V2_FOLDER,files:pack.files.map(({text,...f})=>f)};
}

/** Historical a30 and accepted r2 stay separate immutable resource closures. */
export function verifyArchivedRoomSetReportV2(root){
 const folder=join(resolve(root),'docs/ui/room-review/six-form-comparison-v2');
 const bytes=readFileSync(join(folder,'provenance.json'));
 assert.equal(sha(bytes),'64577b69e0275f2b45b81adf930efd297946ab9fb4e867b551173c0541089109','Archived v2 provenance drift.');
 const c=JSON.parse(bytes).portableClosure;assert.equal(c.fileCount,14);
 assert.deepEqual([...c.outputs.map(f=>f.path),c.self].sort(),REPORT_V2_PATHS);
 for(const f of c.outputs){const b=readFileSync(join(folder,f.path));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.path);}
 const r2Folder=join(resolve(root),'docs/ui/room-review/six-form-comparison-v2-r2'),r2Bytes=readFileSync(join(r2Folder,'provenance.json'));
 assert.equal(sha(r2Bytes),'e593da36c6406feb4da84e9ee5168b488a26991381463516beda0644a21dd3e7','Accepted r2 provenance drift.');
 const r2=JSON.parse(r2Bytes).portableClosure;assert.equal(r2.fileCount,14);
 assert.deepEqual([...r2.outputs.map(f=>f.path),r2.self].sort(),REPORT_V2_PATHS);
 for(const f of r2.outputs){const b=readFileSync(join(r2Folder,f.path));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.path);}
 return Object.freeze({files:14,provenanceSHA256:sha(bytes),revision2:Object.freeze({files:14,provenanceSHA256:sha(r2Bytes)})});
}
