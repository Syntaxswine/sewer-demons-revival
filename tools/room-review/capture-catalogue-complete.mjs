/** Additive finite export. Existing missing/extra/different closures are untouched. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,lstatSync,realpathSync,renameSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildCompleteCatalogueReport,completeDirectory} from './catalogue-complete-build.mjs';
import {verifyCompleteResources} from './catalogue-complete-files.mjs';
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-catalogue-complete.mjs [--check].');
const check=args.length>0,root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),target=resolve(root,completeDirectory),receipt=target+'.receipt.json';
const status=lstatSync(target,{throwIfNoEntry:false});if(status)assert.ok(status.isDirectory()&&!status.isSymbolicLink());else assert.ok(!check,'Missing complete pack.');
const ensure=dir=>{assert.ok(dir===root||dir.startsWith(root+sep));let p=root;for(const name of relative(root,dir).split(sep).filter(Boolean)){p=join(p,name);const s=lstatSync(p,{throwIfNoEntry:false});if(s)assert.ok(s.isDirectory()&&!s.isSymbolicLink());else mkdirSync(p);assert.equal(realpathSync(p),p);}};
const tmp=resolve(root,'tmp');ensure(tmp);const destination=status?target:mkdtempSync(join(tmp,'u48-capture-'));
const emit=f=>{assert.ok(f.path.split('/').every(p=>p&&p!=='.'&&p!=='..'));const p=resolve(destination,f.path);assert.ok(p.startsWith(destination+sep));if(status){assert.equal(realpathSync(p),p);const s=lstatSync(p);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1);assert.equal(readFileSync(p,'utf8'),f.text,'Different resource preserved: '+f.path);}else{ensure(dirname(p));writeFileSync(p,f.text,{flag:'wx'});}};
try{
 const result=buildCompleteCatalogueReport({onPacket:p=>p.files.forEach(emit),onDescriptor:d=>emit(d.file)});
 const names=[];const walk=dir=>{for(const name of readdirSync(dir)){const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(p);else{assert.ok(s.isFile()&&s.nlink===1);names.push(relative(destination,p).replaceAll('\\','/'));}}};walk(destination);assert.deepEqual(names.sort(),result.files.map(f=>f.path));
 verifyCompleteResources(destination,result);
 const text=JSON.stringify(result,null,2)+'\n',receiptStatus=lstatSync(receipt,{throwIfNoEntry:false});
 if(receiptStatus){assert.ok(receiptStatus.isFile()&&!receiptStatus.isSymbolicLink()&&receiptStatus.nlink===1);assert.equal(readFileSync(receipt,'utf8'),text,'Different receipt preserved.');}else assert.ok(!status&&!check,'Missing receipt of existing report.');
 if(!status){assert.equal(lstatSync(target,{throwIfNoEntry:false}),undefined);renameSync(destination,target);if(!receiptStatus)writeFileSync(receipt,text,{flag:'wx'});}
 console.log(JSON.stringify({directory:target,resourceCount:result.resourceCount,totalBytes:result.totalBytes,descriptorId:result.descriptorId,packetBytes:result.packets.map(p=>({slot:p.slot,bytes:p.totalBytes})),check},null,2));
}catch(error){console.error('Existing pack preserved. Inert new capture, if any: '+destination);throw error;}
