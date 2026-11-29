/** Explicit, bounded report-file IO. Never removes an output or follows linked paths. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,lstatSync,readdirSync} from 'node:fs';
import {resolve,join,relative,sep,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
export const REPORT_FOLDER='docs/ui/room-review/six-form-comparison';
export const REPORT_PATHS=Object.freeze(['.gitattributes','NOTICE.txt','geometry.json','index.html','local-evidence.json',...Array.from({length:6},(_,i)=>`plans/form-${String(i+1).padStart(2,'0')}.svg`),'provenance.json','source-ledger.json'].sort());
const sha=x=>createHash('sha256').update(x).digest('hex');
const within=(root,target)=>{const rel=relative(root,target);assert.ok(rel!==''&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep),'Output must stay within the explicit root.');};
const exists=path=>{try{return lstatSync(path);}catch(error){if(error.code==='ENOENT')return null;throw error;}};
const directory=path=>{const s=lstatSync(path);assert.ok(s.isDirectory()&&!s.isSymbolicLink(),'Linked/non-directory report path refused.');};
export function verifyPreservedRoomReview(root){
 const base=join(resolve(root),'docs/ui/room-review'),bytes=readFileSync(join(base,'query-plan/provenance.json'));
 assert.equal(sha(bytes),'3d94bd5631b1f3bd3770e6254a4ba1013b8f3b66ee203da4b38329a2b1233751');
 const c=JSON.parse(bytes).combinedClosure,files=[...c.unchangedSourceFiles,...c.derivedFiles];assert.equal(files.length+1,14);
 for(const f of files){assert.ok(/^(first-vault|query-plan)\/[A-Za-z0-9._/-]+$/.test(f.path)&&!f.path.split('/').includes('..'));const p=join(base,f.path),b=readFileSync(p);assert.equal(b.length,f.bytes,f.path);assert.equal(sha(b),f.sha256,f.path);}
 return Object.freeze({files:14,provenanceSHA256:sha(bytes)});
}
export function writeRoomSetReport(pack,{root,check=false}){
 root=resolve(root);directory(root);assert.equal(pack.reportVersion,1);assert.equal(pack.scope,'development-six-form-offline-report');
 assert.deepEqual(pack.files.map(f=>f.path),REPORT_PATHS,'Only the thirteen bounded report files are writable.');
 for(const f of pack.files){assert.equal(typeof f.text,'string');assert.equal(Buffer.byteLength(f.text),f.bytes);assert.equal(sha(f.text),f.sha256);}
 const out=join(root,REPORT_FOLDER);within(root,out);
 let ancestor=root;for(const part of REPORT_FOLDER.split('/')){ancestor=join(ancestor,part);if(exists(ancestor))directory(ancestor);}
 const scan=(folder,prefix='')=>{for(const entry of readdirSync(folder,{withFileTypes:true})){const rel=prefix+entry.name,path=join(folder,entry.name),s=lstatSync(path);assert.ok(!s.isSymbolicLink(),'Linked report output refused.');
  if(s.isDirectory()){assert.equal(rel,'plans','Unexpected report directory.');scan(path,rel+'/');}
  else{assert.ok(s.isFile()&&s.nlink===1,'Linked/non-file report output refused.');assert.ok(REPORT_PATHS.includes(rel),'Unexpected report file.');}
 }};
 if(exists(out))scan(out);
 if(check){for(const f of pack.files)assert.ok(readFileSync(join(out,f.path)).equals(Buffer.from(f.text)),`Report byte drift: ${f.path}`);}
 else{mkdirSync(join(out,'plans'),{recursive:true});for(const f of pack.files)writeFileSync(join(out,f.path),f.text,{encoding:'utf8'});}
 return {folder:REPORT_FOLDER,files:pack.files.map(({text,...f})=>f)};
}
