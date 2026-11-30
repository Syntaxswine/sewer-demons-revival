/** Portable first report. Existing different resources/receipts are preserved before any file write. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import * as v from 'sewer-demons-revival/room-review/bindings/catalogue';
import {createSharedBindingReport} from 'sewer-demons-revival/room-review/bindings/report';
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view??r.report;};
export const sharedBindingReportDirectory='docs/ui/room-review/bindings-report-first-v1';
export function buildSharedBindingReport(options={}){
 const i=getRoomTemplateBindingInput(),d=p.getRoomBindingCatalogue();
 const models={overview:yes(v.projectBindingCatalogueOverview(i,d)),template:yes(v.projectBindingCatalogueTemplate(i,d,'industrial.dry-cooling-store',p.createRoomBindingTemplateEvidence('industrial.dry-cooling-store'))),
  cooling:yes(v.projectBindingCatalogueSource(i,d,'TheCooling',p.createRoomBindingSourceView('TheCooling'))),tallow:yes(v.projectBindingCatalogueSource(i,d,'TheTallowStore',p.createRoomBindingSourceView('TheTallowStore')))};
 return yes(createSharedBindingReport(i,d,models,options));
}
export function sharedBindingReportReceipt(b){return {reportVersion:b.reportVersion,scope:b.scope,reportId:b.reportId,baseline:b.reference.baseline,
 identity:b.reference.identity,models:b.reference.models,sourceContexts:b.reference.sourceContexts,coverage:b.reference.coverage,sourceCoverage:b.reference.sourceCoverage,
 totalResourceBytes:b.totalResourceBytes,serializedArtifactBytes:Buffer.byteLength(canonicalRoomData(b)),referenceBytes:Buffer.byteLength(canonicalRoomData(b.reference)),
 resources:b.resources.map(({utf8,...metadata})=>metadata),limits:b.reference.limits,claims:b.reference.claims};}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-bindings-report.mjs [--check].');const check=args.length!==0;
 const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),target=resolve(root,sharedBindingReportDirectory),receipt=target+'.receipt.json';
 const b=buildSharedBindingReport(),expected=new Map(b.resources.map(f=>[f.path,f])),receiptText=JSON.stringify(sharedBindingReportReceipt(b),null,2)+'\n';
 const ensure=dir=>{assert.ok(dir===root||dir.startsWith(root+sep));let path=root;for(const name of relative(root,dir).split(sep).filter(Boolean)){path=join(path,name);const s=lstatSync(path,{throwIfNoEntry:false});if(s)assert.ok(s.isDirectory()&&!s.isSymbolicLink());else{assert.ok(!check,'Missing directory.');mkdirSync(path);}assert.equal(realpathSync(path),path);}};
 const prior=[];const walk=dir=>{const status=lstatSync(dir,{throwIfNoEntry:false});if(!status)return;assert.ok(status.isDirectory()&&!status.isSymbolicLink());assert.equal(realpathSync(dir),dir);for(const name of readdirSync(dir)){const path=join(dir,name),s=lstatSync(path);assert.ok(!s.isSymbolicLink());if(s.isDirectory())walk(path);else{assert.ok(s.isFile()&&s.nlink===1);prior.push(relative(target,path).replaceAll('\\','/'));}}};walk(target);
 for(const path of prior){assert.ok(expected.has(path),'Unexpected resource preserved: '+path);assert.equal(readFileSync(join(target,path),'utf8'),expected.get(path).utf8,'Different prior resource preserved: '+path);}
 const existingReceipt=lstatSync(receipt,{throwIfNoEntry:false});if(existingReceipt){assert.ok(existingReceipt.isFile()&&!existingReceipt.isSymbolicLink()&&existingReceipt.nlink===1);assert.equal(readFileSync(receipt,'utf8'),receiptText,'Different prior receipt preserved.');}
 if(check){assert.deepEqual(prior.sort(),b.resources.map(f=>f.path));assert.ok(existingReceipt,'Missing receipt.');}
 else{ensure(target);for(const f of b.resources){const path=resolve(target,f.path);assert.ok(path.startsWith(target+sep));ensure(dirname(path));if(!lstatSync(path,{throwIfNoEntry:false}))writeFileSync(path,f.utf8,{flag:'wx'});}if(!existingReceipt)writeFileSync(receipt,receiptText,{flag:'wx'});}
 console.log(JSON.stringify({reportId:b.reportId,files:b.resources.length,totalResourceBytes:b.totalResourceBytes,serializedArtifactBytes:Buffer.byteLength(canonicalRoomData(b)),referenceBytes:Buffer.byteLength(canonicalRoomData(b.reference)),directory:target,check}));
}
