/** Runs only in a fresh offline consumer outside source ancestry. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
for(const f of input.payload){const p=resolve(pkg,f.path);assert.ok(p.startsWith(pkg+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);const bytes=readFileSync(p);assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256,f.path);}
const helpers=new Set();for(const f of input.helpers){const p=resolve(root,f.path);assert.ok(p.startsWith(root+sep));assert.equal(realpathSync(p),p);assert.equal(sha(readFileSync(p)),f.sha256);helpers.add(p);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){assert.equal(existsSync(join(root,'node_modules',name)),false);assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});}
for(const name of ['window','document','HTMLElement'])assert.equal(typeof globalThis[name],'undefined');
const resolutions=new Set();
const hooks=registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const p=fileURLToPath(result.url);assert.equal(realpathSync(p),p);if(!helpers.has(p)){assert.ok(p.startsWith(pkg+sep),'Source fallback: '+specifier);resolutions.add(p.slice(pkg.length+1).replaceAll('\\','/'));}}else assert.ok(result.url.startsWith('node:'));return result;}});
try{
 const {buildCatalogueReport,reportReceipt}=await import('./capture-catalogue-report.mjs');
 const pack=buildCatalogueReport();assert.deepEqual(reportReceipt(pack),input.expectedReport);
 for(const f of pack.files){assert.equal(Buffer.byteLength(f.text),f.bytes);assert.equal(sha(f.text),f.sha256);assert.equal(f.sha256,input.expectedReport.files.find(r=>r.path===f.path).sha256);}
 const ui=await import('sewer-demons-revival/room-review/catalogue-report'),p=await import('sewer-demons-revival/room-library/catalogue');assert.deepEqual(Object.keys(ui),['createCatalogueReport']);
 const i=p.getMeasuredRoomCatalogueInput(),d=p.createMeasuredRoomCatalogueDescriptor(),local=p.createMeasuredRoomCatalogueLocal('frontage.open-lost-found-counter');
 let childReads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){childReads++;throw Error('prior child');}});
 const prior={reportVersion:1,scope:pack.scope,files:child};
 const reject=r=>{assert.equal(r.ok,false);assert.equal(r.pack,prior);};
 reject(ui.createCatalogueReport(null,d,local,{acceptedPack:prior}));
 reject(ui.createCatalogueReport(i,{...d,forms:d.forms.slice(1)},local,{acceptedPack:prior}));
 reject(ui.createCatalogueReport(i,d,local,{context:{...i.context,libraryId:'foreign'},acceptedPack:prior}));
 const alternate=p.createMeasuredRoomCatalogueLocal(local.archetypeId,{pathCheckLimit:8191});
 const mismatch=ui.createCatalogueReport(i,d,alternate,{acceptedPack:prior});reject(mismatch);assert.equal(mismatch.error.code,'catalogue_review_artifact_mismatch');
 let rawReads=0,snapshot=local;
 const proxy=new Proxy({}, {ownKeys(){snapshot=++rawReads===1?local:alternate;return Reflect.ownKeys(snapshot);},getOwnPropertyDescriptor(_,key){const desc=Object.getOwnPropertyDescriptor(snapshot,key);return desc?{...desc,configurable:true}:undefined;}});
 const detached=ui.createCatalogueReport(i,d,proxy);assert.equal(detached.ok,true);assert.equal(detached.pack.packId,pack.packId);assert.equal(rawReads,1);
 assert.equal(childReads,0);assert.equal(Object.isFrozen(child),false);assert.equal(Object.isFrozen(prior),false);
 const saved={Date:globalThis.Date,random:Math.random};let quiet;
 try{globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};quiet=ui.createCatalogueReport(i,d,local);}finally{globalThis.Date=saved.Date;Math.random=saved.random;}
 assert.equal(quiet.ok,true);assert.deepEqual(reportReceipt(quiet.pack),input.expectedReport);
 const types=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports['./room-review/catalogue-report'].types;assert.equal(types,'./packages/room-review/catalogue-report.d.mts');assert.ok(existsSync(resolve(pkg,types)));
 assert.ok([...resolutions].every(r=>!/(?:nautilus|renderer|phone-ui|hellmouth|node_modules\/three)/i.test(r)));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'Offline overview plus one actual LAF page; headless only',payloadFiles:input.payload.length,allPayloadHashesVerified:true,actualResolutions:[...resolutions].sort(),report:input.expectedReport,
  checks:{sourceFallback:false,SDKRendererThreeAbsent:true,DOMAbsent:true,priorPreserved:true,priorChildReads:childReads,contextRefusal:true,incompleteDescriptorRefused:true,alternateLocalRefused:true,rawLocalSnapshots:rawReads,repeatQuiet:true,typeEntryPresent:true,typeCompilerClaim:false}},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,resolutions:resolutions.size,files:pack.files.length,packId:pack.packId}));
}finally{hooks.deregister();}
