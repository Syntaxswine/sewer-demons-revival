/** Replayed only in an isolated offline consumer; no source checkout fallback. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
for(const f of input.payload){const path=resolve(pkg,f.path);assert.ok(path.startsWith(pkg+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const bytes=readFileSync(path);assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256,f.path);}
const helpers=new Set();for(const f of input.helpers){const path=resolve(root,f.path);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);assert.equal(sha(readFileSync(path)),f.sha256);helpers.add(path);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){assert.equal(existsSync(join(root,'node_modules',name)),false);assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});}
assert.equal(typeof window,'undefined');assert.equal(typeof document,'undefined');assert.equal(typeof HTMLElement,'undefined');
const resolutions=new Set();
const hooks=registerHooks({resolve(specifier,context,next){
 const result=next(specifier,context);
 if(result.url.startsWith('file:')){
  const path=fileURLToPath(result.url);assert.equal(realpathSync(path),path);
  if(!helpers.has(path)){assert.ok(path.startsWith(pkg+sep),'Source fallback: '+specifier);resolutions.add(path.slice(pkg.length+1).replaceAll('\\','/'));}
 }else assert.ok(result.url.startsWith('node:'));
 return result;
}});
try{
 const {runCatalogueModelExample}=await import('./catalogue-model-example.mjs');
 const expected=[input.expectedExample.overview.view,...input.expectedExample.forms.map(f=>f.view)],actual=[];
 const example=runCatalogueModelExample({onView(path,text){const ref=expected.find(r=>r.path===path);assert.ok(ref,path);assert.equal(Buffer.byteLength(text),ref.bytes,path);assert.equal(sha(text),ref.sha256,path);actual.push({path,bytes:ref.bytes,sha256:ref.sha256});}});
 assert.deepEqual(example,input.expectedExample);assert.deepEqual(actual.map(r=>r.path),expected.map(r=>r.path));
 const ui=await import('sewer-demons-revival/room-review/catalogue'),p=await import('sewer-demons-revival/room-library/catalogue'),common=await import('sewer-demons-revival/room-library');
 assert.deepEqual(Object.keys(ui).sort(),['projectCatalogueForm','projectCatalogueOverview']);
 const i=p.getMeasuredRoomCatalogueInput(),d=p.createMeasuredRoomCatalogueDescriptor(),local=p.createMeasuredRoomCatalogueLocal(d.forms[0].archetypeId);
 let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child read');}});
 const prior=kind=>({reviewVersion:1,scope:'development-measured-catalogue',kind,resources:child});
 const old=prior('overview'),oldForm=prior('selected-form');
 for(const result of [ui.projectCatalogueOverview(null,d,{acceptedView:old}),ui.projectCatalogueOverview(i,{...d,forms:d.forms.slice(1)},{acceptedView:old}),ui.projectCatalogueOverview(i,d,{context:{...i.context,libraryId:'foreign'},acceptedView:old})]){assert.equal(result.ok,false);assert.equal(result.view,old);}
 const alternate=p.createMeasuredRoomCatalogueLocal(local.archetypeId,{pathCheckLimit:8191});assert.notEqual(alternate.artifactId,local.artifactId);
 const mismatch=ui.projectCatalogueForm(i,d,alternate,{acceptedView:oldForm});assert.equal(mismatch.ok,false);assert.equal(mismatch.error.code,'catalogue_review_artifact_mismatch');assert.equal(mismatch.view,oldForm);
 assert.equal(reads,0);assert.equal(Object.isFrozen(child),false);assert.equal(Object.isFrozen(old),false);
 const a=ui.projectCatalogueOverview(i,d),saved=common.canonicalRoomData(a.view);const date=Date.now,random=Math.random;
 try{Date.now=()=>{throw Error('clock');};Math.random=()=>{throw Error('RNG');};const b=ui.projectCatalogueOverview(i,d);assert.equal(b.ok,true);assert.equal(common.canonicalRoomData(b.view),saved);}finally{Date.now=date;Math.random=random;}
 const collectionBytes=d.input.bytes+d.forms.reduce((n,f)=>n+f.bytes,0)+Buffer.byteLength(common.canonicalRoomData(d));assert.ok(collectionBytes>8_000_000);
 assert.ok(input.expectedExample.forms.every(f=>f.localArtifact.bytes<8_000_000&&f.view.bytes<8_000_000));assert.ok(d.input.bytes<8_000_000);
 assert.ok([...resolutions].every(r=>!/(?:nautilus|renderer|phone-ui|hellmouth|node_modules\/three)/i.test(r)));
 const types=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports['./room-review/catalogue'].types;assert.equal(types,'./packages/room-review/catalogue.d.mts');assert.ok(existsSync(resolve(pkg,types)));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'Fixed-v10 pure catalogue model, no HTML/browser/native/player claim',
  payloadFiles:input.payload.length,allPayloadHashesVerified:true,actualResolutions:[...resolutions].sort(),exampleSHA256:input.exampleSHA256,models:actual,
  identity:example.identity,sourceCoverage:example.overview.sourceCoverage,counts:example.overview.counts,
  artifactCollectionBytes:collectionBytes,collectionConcatenated:false,
  checks:{priorPreserved:true,priorChildReads:reads,completeDescriptor:true,contextRefusal:true,validAlternateLocalRefused:true,repeatQuiet:true,
   SDKRendererThreeAbsent:true,DOMAbsent:true,sourceFallback:false,typeEntryPresent:true,typeCompilerClaim:false}},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,resolutions:resolutions.size,overview:1,selectedForms:14,collectionConcatenated:false}));
}finally{hooks.deregister();}
