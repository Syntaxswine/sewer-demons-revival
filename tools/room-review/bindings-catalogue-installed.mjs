/** Full pure replay only in a Git-external offline consumer. No source checkout fallback. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync,readdirSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
const installed=[];function walk(path,base=''){for(const name of readdirSync(path)){const full=join(path,name),local=base+name,s=lstatSync(full);assert.equal(s.isSymbolicLink(),false);assert.equal(realpathSync(full),full);if(s.isDirectory())walk(full,local+'/');else{assert.ok(s.isFile());installed.push(local);}}}walk(pkg);
assert.deepEqual(installed.sort(),input.payload.map(r=>r.path).sort());
for(const ref of input.payload){const path=resolve(pkg,ref.path);assert.ok(path.startsWith(pkg+sep));assert.equal(realpathSync(path),path);const bytes=readFileSync(path);assert.equal(bytes.length,ref.bytes);assert.equal(sha(bytes),ref.sha256,ref.path);}
const helpers=new Set();for(const ref of input.helpers){const path=resolve(root,ref.path);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);assert.equal(sha(readFileSync(path)),ref.sha256);helpers.add(path);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){assert.equal(existsSync(join(root,'node_modules',name)),false);assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});}
for(const name of ['window','document','HTMLElement'])assert.equal(typeof globalThis[name],'undefined');
const resolutions=new Set(),payloadPaths=new Set(input.payload.map(r=>r.path));
const hooks=registerHooks({resolve(specifier,context,next){const r=next(specifier,context);if(r.url.startsWith('file:')){const path=fileURLToPath(r.url);assert.equal(realpathSync(path),path);if(!helpers.has(path)){assert.ok(path.startsWith(pkg+sep),'Source fallback: '+specifier);const local=path.slice(pkg.length+1).replaceAll('\\','/');assert.ok(payloadPaths.has(local),'Unverified resolution: '+local);resolutions.add(local);}}else assert.ok(r.url.startsWith('node:'));return r;}});
try{
 const ui=await import('sewer-demons-revival/room-review/bindings/catalogue'),p=await import('sewer-demons-revival/room-library/bindings/catalogue'),first=await import('sewer-demons-revival/room-library/bindings'),common=await import('sewer-demons-revival/room-library');
 const {runBindingCatalogueExample}=await import('./bindings-catalogue-example.mjs'),e=input.expectedExample;
 const refs=[e.overview.view,...e.templates.map(t=>t.view),...e.sourceRoots.map(s=>s.view),e.descriptor],actual=[];
 const i=first.getRoomTemplateBindingInput(),d=p.getRoomBindingCatalogue();let validated=0;
 const example=runBindingCatalogueExample({onView(path,s){
  const ref=refs.find(r=>r.path===path);assert.ok(ref,path);assert.equal(Buffer.byteLength(s),ref.bytes,path);assert.equal(sha(s),ref.sha256,path);actual.push({path,bytes:ref.bytes,sha256:ref.sha256});
  const selection=ref.kind==='template'?{kind:'template',archetypeId:e.templates.find(t=>t.view.path===path).archetypeId}:ref.kind==='source-root'?{kind:'source-root',contentId:e.sourceRoots.find(r=>r.view.path===path).contentId}:{kind:ref.kind};
  const restored=ui.validateBindingCatalogueReview(i,d,selection,s);assert.equal(restored.ok,true,JSON.stringify(restored.error));assert.equal(common.canonicalRoomData(restored.view),s);validated++;
 }});
 assert.deepEqual(example,e);assert.deepEqual(actual.map(r=>r.path),refs.map(r=>r.path));assert.equal(validated,35);
 const {runBindingsModelExample}=await import('./bindings-model-example.mjs'),old=input.expectedFirstExample;
 const oldRefs=[old.overview.view,old.template.view,...old.roots.map(r=>r.view)],oldActual=[];
 const historical=runBindingsModelExample({onView(path,s){const r=oldRefs.find(r=>r.path===path);assert.ok(r,path);assert.equal(Buffer.byteLength(s),r.bytes,path);assert.equal(sha(s),r.sha256,path);oldActual.push({path,bytes:r.bytes,sha256:r.sha256});}});
 assert.deepEqual(historical,old);assert.equal(input.firstExampleSHA256,'6bee751c9d1c98332af32fe8b93f2cfe2f862306b76b3085d88c9167a0f72536');assert.equal(historical.overview.counts.readySourceRootModels,2);assert.equal(historical.overview.counts.pendingSourceRootModels,15);
 let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child');}});
 const prior=kind=>({reviewVersion:1,scope:'development-complete-binding-catalogue',kind,child}),oldOverview=prior('overview'),oldRoot=prior('source-root'),oldDescriptor=prior('descriptor');
 for(const r of [ui.projectBindingCatalogueOverview(null,d,{acceptedView:oldOverview}),ui.projectBindingCatalogueOverview(i,{...d,roots:d.roots.slice(1)},{acceptedView:oldOverview}),ui.projectBindingCatalogueOverview(i,d,{context:{...d.context,contextId:'foreign'},acceptedView:oldOverview})]){assert.equal(r.ok,false);assert.equal(r.view,oldOverview);}
 const c=p.createRoomBindingSourceView('TheCooling'),t=p.createRoomBindingSourceView('TheTallowStore');
 const swapped=ui.projectBindingCatalogueSource(i,d,'TheCooling',t,{acceptedView:oldRoot});assert.equal(swapped.error.code,'binding_catalogue_review_artifact_mismatch');assert.equal(swapped.view,oldRoot);
 const changed=JSON.parse(common.canonicalRoomData(ui.projectBindingCatalogueDescriptor(i,d).view));changed.sourceRoots.reverse();const {modelId,...body}=changed;changed.modelId='binding-review-descriptor:'+common.digestRoomData(body);
 const resealed=ui.validateBindingCatalogueReview(i,d,{kind:'descriptor'},changed,{acceptedView:oldDescriptor});assert.equal(resealed.error.code,'binding_catalogue_review_identity');assert.equal(resealed.view,oldDescriptor);
 const mutable=structuredClone(c),before=common.canonicalRoomData(mutable);assert.equal(ui.projectBindingCatalogueSource(i,d,'TheCooling',mutable).ok,true);assert.equal(common.canonicalRoomData(mutable),before);assert.ok(!Object.isFrozen(mutable)&&!Object.isFrozen(mutable.sourceContext));
 const date=Date.now,random=Math.random;try{Date.now=()=>{throw Error('clock');};Math.random=()=>{throw Error('RNG');};const r=ui.projectBindingCatalogueDescriptor(i,d);assert.equal(r.ok,true);assert.equal(sha(common.canonicalRoomData(r.view)),e.descriptor.sha256);}finally{Date.now=date;Math.random=random;}
 assert.equal(reads,0);assert.ok(!Object.isFrozen(child)&&!Object.isFrozen(oldOverview)&&!Object.isFrozen(oldRoot)&&!Object.isFrozen(oldDescriptor));
 assert.ok([...resolutions].every(r=>!/(?:nautilus|renderer|phone-ui|hellmouth|node_modules\/three)/i.test(r)));
 const entry=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports['./room-review/bindings/catalogue'];assert.equal(entry.types,'./packages/room-review/bindings-catalogue.d.mts');assert.ok(existsSync(resolve(pkg,entry.types)));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'Complete fixed-v13 pure UI models only; no report/browser/native/campaign claim',payloadFiles:input.payload.length,allPayloadHashesVerified:true,
  actualResolutions:[...resolutions].sort(),exampleSHA256:input.exampleSHA256,models:actual,validatedModelCount:validated,firstExampleSHA256:input.firstExampleSHA256,historicalFirstModels:oldActual,
  identity:e.identity,counts:e.overview.counts,sourceCoverage:e.overview.sourceCoverage,outputMeasurements:e.outputMeasurements,
  checks:{priorPreserved:true,priorChildReads:reads,swappedRootRefused:true,resealedDescriptorRefused:true,contextRefused:true,repeatQuiet:true,callerMutable:true,
   historicalFirstEntryExact:true,SDKRendererThreeAbsent:true,DOMAbsent:true,sourceFallback:false,typeEntryPresent:true,typeCompilerClaim:false},queryUTF8Duplicated:false,collectionConcatenated:false},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,resolutions:resolutions.size,models:35,validated:validated,historicalFirstModels:4}));
}finally{hooks.deregister();}
