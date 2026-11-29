/** Finite payload verification. Reference provenance is checked by the builder. */
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
export function verifyCompleteResources(directory,receipt){
 const text=canonicalRoomData(receipt);assert.ok(Buffer.byteLength(text)<=256000,'Receipt budget.');const r=JSON.parse(text);
 assert.ok(r&&typeof r==='object'&&!Array.isArray(r)&&Array.isArray(r.files)&&r.files.length===90&&r.resourceCount===90);const root=resolve(directory);assert.equal(realpathSync(root),root);assert.ok(lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink());
 const wanted=[],directories=new Set();let total=0;
 for(const f of r.files){assert.ok(f&&typeof f==='object'&&!Array.isArray(f));assert.ok(typeof f.path==='string'&&f.path.length<=128&&/^[A-Za-z0-9._/-]+$/.test(f.path)&&f.path.split('/').every(p=>p&&p!=='.'&&p!=='..'),'Bounded relative path.');assert.ok(Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=2000000&&typeof f.sha256==='string'&&/^[0-9a-f]{64}$/.test(f.sha256));const mime=f.path.endsWith('.html')?'text/html':f.path.endsWith('.json')?'application/json':f.path.endsWith('.svg')?'image/svg+xml':'text/plain';assert.equal(f.mediaType,mime);const p=resolve(root,f.path);assert.ok(p.startsWith(root+sep));wanted.push(f.path);const parts=f.path.split('/');for(let i=1;i<parts.length;i++)directories.add(parts.slice(0,i).join('/'));total+=f.bytes;}
 assert.equal(new Set(wanted).size,90);assert.ok(total<=24000000&&total===r.totalBytes);
 let visits=0;const actual=[];
 const walk=(dir,depth)=>{assert.ok(depth<=4);for(const name of readdirSync(dir)){assert.ok(++visits<=256,'Finite closure walk.');const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink());assert.equal(realpathSync(p),p);if(s.isDirectory()){assert.ok(directories.has(relative(root,p).replaceAll('\\','/')),'Extra directory.');walk(p,depth+1);}else{assert.ok(s.isFile()&&s.nlink===1);actual.push(relative(root,p).replaceAll('\\','/'));}}};walk(root,0);assert.deepEqual(actual.sort(),[...wanted].sort(),'Missing/extra resource.');
 for(const f of r.files){const b=readFileSync(resolve(root,f.path));assert.equal(b.length,f.bytes,f.path);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256,f.path);}
 return Object.freeze({files:90,totalBytes:total,allHashesVerified:true,writes:false});
}
