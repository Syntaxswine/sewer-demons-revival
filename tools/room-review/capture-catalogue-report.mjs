/** Exact early two-page capture. Existing different resources are preserved. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {getMeasuredRoomCatalogueInput,createMeasuredRoomCatalogueDescriptor,createMeasuredRoomCatalogueLocal} from 'sewer-demons-revival/room-library/catalogue';
import {createCatalogueReport} from 'sewer-demons-revival/room-review/catalogue-report';
export const reportDirectory='docs/ui/room-review/catalogue-report-first-laf-v1';
export function buildCatalogueReport(){
 const result=createCatalogueReport(getMeasuredRoomCatalogueInput(),createMeasuredRoomCatalogueDescriptor(),createMeasuredRoomCatalogueLocal('frontage.open-lost-found-counter'));
 assert.equal(result.ok,true,JSON.stringify(result.error));return result.pack;
}
export function reportReceipt(pack){return {reportVersion:pack.reportVersion,scope:pack.scope,packId:pack.packId,totalBytes:pack.totalBytes,identity:pack.identity,files:pack.files.map(({text,...r})=>r)};}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-catalogue-report.mjs [--check].');
 const check=args.length!==0,root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),target=resolve(root,reportDirectory);
 const ensure=dir=>{assert.ok(dir===root||dir.startsWith(root+sep));let p=root;for(const part of relative(root,dir).split(sep).filter(Boolean)){p=join(p,part);const s=lstatSync(p,{throwIfNoEntry:false});if(s)assert.ok(s.isDirectory()&&!s.isSymbolicLink());else{assert.ok(!check,'Missing directory');mkdirSync(p);}assert.equal(realpathSync(p),p);}};
 const pack=buildCatalogueReport();ensure(target);
 for(const f of pack.files){assert.ok(f.path.split('/').every(x=>x&&x!=='.'&&x!=='..'));const p=resolve(target,f.path);assert.ok(p.startsWith(target+sep));ensure(dirname(p));const s=lstatSync(p,{throwIfNoEntry:false});if(s){assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1);assert.equal(readFileSync(p,'utf8'),f.text,'Different resource preserved: '+f.path);}else{assert.ok(!check,'Missing resource: '+f.path);writeFileSync(p,f.text,{flag:'wx'});}}
 const actual=[];const walk=dir=>{for(const name of readdirSync(dir)){const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p);else{assert.ok(s.isFile()&&s.nlink===1);actual.push(relative(target,p).replaceAll('\\','/'));}}};walk(target);
 assert.deepEqual(actual.sort(),pack.files.map(f=>f.path));
 const receipt=resolve(root,reportDirectory+'.receipt.json'),receiptText=JSON.stringify(reportReceipt(pack),null,2)+'\n',status=lstatSync(receipt,{throwIfNoEntry:false});
 if(status){assert.ok(status.isFile()&&!status.isSymbolicLink()&&status.nlink===1);assert.equal(readFileSync(receipt,'utf8'),receiptText,'Different receipt preserved.');}else{assert.ok(!check,'Missing receipt.');writeFileSync(receipt,receiptText,{flag:'wx'});}
 console.log(JSON.stringify({...reportReceipt(pack),directory:target,check},null,2));
}
