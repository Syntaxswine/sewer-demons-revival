/** Strict outside-ancestry offline public replay; one packet's text at a time. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
for(const f of input.payload){const p=resolve(pkg,f.path);assert.ok(p.startsWith(pkg+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);const b=readFileSync(p);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.path);}
const helpers=new Set();for(const f of input.helpers){const p=resolve(root,f.path);assert.ok(p.startsWith(root+sep));assert.equal(realpathSync(p),p);assert.equal(sha(readFileSync(p)),f.sha256);helpers.add(p);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){assert.equal(existsSync(join(root,'node_modules',name)),false);assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});}
for(const name of ['window','document','HTMLElement'])assert.equal(typeof globalThis[name],'undefined');
const resolutions=new Set();
const hook=registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const p=fileURLToPath(result.url);assert.equal(realpathSync(p),p);if(!helpers.has(p)){assert.ok(p.startsWith(pkg+sep),'Source fallback: '+specifier);resolutions.add(p.slice(pkg.length+1).replaceAll('\\','/'));}}else assert.ok(result.url.startsWith('node:'));return result;}});
try{
 const {buildCompleteCatalogueReport}=await import('./catalogue-complete-build.mjs');
 const expected=input.expectedReceipt,seen=[],references=[];let maxPacket=0,maxResource=0,descriptorText;
 const verify=f=>{const ref=expected.files.find(r=>r.path===f.path);assert.ok(ref,f.path);assert.equal(Buffer.byteLength(f.text),ref.bytes);assert.equal(sha(f.text),ref.sha256,f.path);assert.deepEqual((({text,...r})=>r)(f),ref);seen.push(f.path);maxResource=Math.max(maxResource,f.bytes);};
 const actual=buildCompleteCatalogueReport({onPacket:p=>{maxPacket=Math.max(maxPacket,p.totalBytes);assert.ok(p.totalBytes<=4000000);p.files.forEach(verify);references.push(p.reference);},onDescriptor:d=>{verify(d.file);descriptorText=d.file.text;}});
 assert.deepEqual(actual,expected);assert.deepEqual(seen.sort(),expected.files.map(f=>f.path));assert.ok(maxResource<=2000000);assert.ok(Buffer.byteLength(descriptorText)<=256000);
 const ui=await import('sewer-demons-revival/room-review/catalogue-report-complete'),producer=await import('sewer-demons-revival/room-library/catalogue');
 assert.deepEqual(Object.keys(ui).sort(),['CATALOGUE_REPORT_LIMITS','createCatalogueReportDescriptor','createCatalogueReportPacket']);
 const i=producer.getMeasuredRoomCatalogueInput(),d=producer.createMeasuredRoomCatalogueDescriptor(),l=producer.createMeasuredRoomCatalogueLocal(d.forms[0].archetypeId);
 let childReads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){childReads++;throw Error('prior child');}});
 const prior={reportVersion:1,scope:'development-catalogue-complete-packet',kind:'form',files:child},oldDescriptor={reportVersion:1,scope:'development-catalogue-complete-descriptor',files:child};
 const reject=r=>{assert.equal(r.ok,false);assert.equal(r.packet,prior);};
 reject(ui.createCatalogueReportPacket(null,d,l,{acceptedPacket:prior}));reject(ui.createCatalogueReportPacket(i,{...d,forms:d.forms.slice(1)},l,{acceptedPacket:prior}));reject(ui.createCatalogueReportPacket(i,d,l,{context:{...i.context,libraryId:'foreign'},acceptedPacket:prior}));
 const alternate=producer.createMeasuredRoomCatalogueLocal(l.archetypeId,{pathCheckLimit:8191});const mismatch=ui.createCatalogueReportPacket(i,d,alternate,{acceptedPacket:prior});reject(mismatch);assert.equal(mismatch.error.code,'catalogue_review_artifact_mismatch');
 const bad=structuredClone(references);bad[14].files[0].sha256='a'.repeat(64);const refused=ui.createCatalogueReportDescriptor(i,d,bad,{acceptedDescriptor:oldDescriptor});assert.equal(refused.ok,false);assert.equal(refused.descriptor,oldDescriptor);
 let rawReads=0,current=l;const proxy=new Proxy({}, {ownKeys(){current=++rawReads===1?l:alternate;return Reflect.ownKeys(current);},getOwnPropertyDescriptor(_,k){const r=Object.getOwnPropertyDescriptor(current,k);return r?{...r,configurable:true}:undefined;}});
 const detached=ui.createCatalogueReportPacket(i,d,proxy);assert.equal(detached.ok,true);assert.deepEqual(detached.packet.reference,references[1]);assert.equal(rawReads,1);
 const savedDate=globalThis.Date,savedRandom=Math.random;let quiet,quietDescriptor;
 try{globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};quiet=ui.createCatalogueReportPacket(i,d,l);quietDescriptor=ui.createCatalogueReportDescriptor(i,d,references);}finally{globalThis.Date=savedDate;Math.random=savedRandom;}
 assert.equal(quiet.ok,true);assert.deepEqual(quiet.packet.reference,references[1]);assert.equal(quietDescriptor.ok,true);assert.equal(quietDescriptor.descriptor.file.text,descriptorText);
 assert.equal(childReads,0);assert.equal(Object.isFrozen(prior),false);assert.equal(Object.isFrozen(oldDescriptor),false);assert.equal(Object.isFrozen(child),false);
 const types=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports['./room-review/catalogue-report-complete'].types;assert.equal(types,'./packages/room-review/catalogue-report-complete.d.mts');assert.ok(existsSync(resolve(pkg,types)));
 assert.ok([...resolutions].every(r=>!/(?:nautilus|renderer|phone-ui|hellmouth|node_modules\/three)/i.test(r)));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'Complete fixed-v10 SDK-free headless report; no browser/native/player claim',payloadFiles:input.payload.length,allPayloadHashesVerified:true,actualResolutions:[...resolutions].sort(),receiptSHA256:input.receiptSHA256,receipt:actual,measured:{maximumPacketBytes:maxPacket,maximumResourceBytes:maxResource,descriptorBytes:Buffer.byteLength(descriptorText)},checks:{sequentialPackets:15,all90ResourceBytesReproduced:true,sourceFallback:false,SDKRendererThreeAbsent:true,DOMAbsent:true,priorPreserved:true,priorChildReads:childReads,contextRefused:true,descriptorIncompleteRefused:true,alternateLocalRefused:true,rawLocalSnapshots:rawReads,quietRepeat:true,typesPresent:true,typeCompilerClaim:false}},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,resolutions:resolutions.size,packets:15,resources:90,totalBytes:actual.totalBytes,descriptorId:actual.descriptorId}));
}finally{hook.deregister();}
