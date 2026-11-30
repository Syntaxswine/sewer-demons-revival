/** Strict offline consumer: every payload and actual public resolution is verified. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync,readdirSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
const installedFiles=[];function walk(path,base=''){for(const name of readdirSync(path)){const full=join(path,name),local=base+name,s=lstatSync(full);assert.equal(s.isSymbolicLink(),false);assert.equal(realpathSync(full),full);if(s.isDirectory())walk(full,local+'/');else{assert.ok(s.isFile());installedFiles.push(local);}}}walk(pkg);
assert.deepEqual(installedFiles.sort(),input.payload.map(r=>r.path).sort(),'Installed package must contain exactly the verified payload.');
for(const ref of input.payload){const path=resolve(pkg,ref.path);assert.ok(path.startsWith(pkg+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const bytes=readFileSync(path);assert.equal(bytes.length,ref.bytes);assert.equal(sha(bytes),ref.sha256,ref.path);}
const helpers=new Set();for(const ref of input.helpers){const path=resolve(root,ref.path);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);assert.equal(sha(readFileSync(path)),ref.sha256);helpers.add(path);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){assert.equal(existsSync(join(root,'node_modules',name)),false);assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});}
for(const name of ['window','document','HTMLElement'])assert.equal(typeof globalThis[name],'undefined');
const resolutions=new Set(),payloadPaths=new Set(input.payload.map(r=>r.path));
const hooks=registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const path=fileURLToPath(result.url);assert.equal(realpathSync(path),path);if(!helpers.has(path)){assert.ok(path.startsWith(pkg+sep),'Source fallback: '+specifier);const local=path.slice(pkg.length+1).replaceAll('\\','/');assert.ok(payloadPaths.has(local),'Unverified resolution: '+local);resolutions.add(local);}}else assert.ok(result.url.startsWith('node:'));return result;}});
try{
 const {runBindingsModelExample}=await import('./bindings-model-example.mjs'),e=input.expectedExample;
 const expected=[e.overview.view,e.template.view,...e.roots.map(r=>r.view)],actual=[];
 const example=runBindingsModelExample({onView(path,s){const ref=expected.find(r=>r.path===path);assert.ok(ref,path);assert.equal(Buffer.byteLength(s),ref.bytes,path);assert.equal(sha(s),ref.sha256,path);actual.push({path,bytes:ref.bytes,sha256:ref.sha256});}});
 assert.deepEqual(example,e);assert.deepEqual(actual.map(r=>r.path),expected.map(r=>r.path));
 const ui=await import('sewer-demons-revival/room-review/bindings'),p=await import('sewer-demons-revival/room-library/bindings/catalogue'),first=await import('sewer-demons-revival/room-library/bindings'),common=await import('sewer-demons-revival/room-library');
 const i=first.getRoomTemplateBindingInput(),d=p.getRoomBindingCatalogue(),c=p.createRoomBindingSourceView('TheCooling'),t=p.createRoomBindingSourceView('TheTallowStore');
 assert.deepEqual(Object.keys(ui).sort(),['BINDING_REVIEW_LIMITS','projectBindingOverview','projectBindingSource','projectBindingTemplate']);
 let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child');}});
 const prior=kind=>({reviewVersion:1,scope:'development-shared-template-bindings',kind,child}),old=prior('overview'),oldRoot=prior('source-root'),oldTemplate=prior('template');
 for(const r of [ui.projectBindingOverview(null,d,{acceptedView:old}),ui.projectBindingOverview(i,{...d,roots:d.roots.slice(1)},{acceptedView:old}),ui.projectBindingOverview(i,d,{context:{...d.context,contextId:'foreign'},acceptedView:old})]){assert.equal(r.ok,false);assert.equal(r.view,old);}
 const swapped=ui.projectBindingSource(i,d,'TheCooling',t,{acceptedView:oldRoot});assert.equal(swapped.ok,false);assert.equal(swapped.error.code,'binding_review_artifact_mismatch');assert.equal(swapped.view,oldRoot);
 const pending=ui.projectBindingSource(i,d,d.roots[0].contentId,null,{acceptedView:oldRoot});assert.equal(pending.error.code,'binding_review_model_pending');assert.equal(pending.view,oldRoot);
 const changed=structuredClone(c);changed.scopedPortAssociations[0].sourceExitId='TheTallowStore:exit:0';const {artifactId,...body}=changed;changed.artifactId='room-binding-source-view:'+common.digestRoomData(body);
 const resealed=ui.projectBindingSource(i,d,'TheCooling',changed,{acceptedView:oldRoot});assert.equal(resealed.ok,false);assert.equal(resealed.view,oldRoot);
 const wrongTemplate=ui.projectBindingTemplate(i,d,d,{acceptedView:oldTemplate});assert.equal(wrongTemplate.error.code,'binding_review_template_required');assert.equal(wrongTemplate.view,oldTemplate);
 assert.equal(reads,0);assert.equal(Object.isFrozen(child),false);assert.equal(Object.isFrozen(old),false);assert.equal(Object.isFrozen(oldRoot),false);
 const mutable=structuredClone(c),before=common.canonicalRoomData(mutable),view=ui.projectBindingSource(i,d,'TheCooling',mutable);assert.equal(view.ok,true);assert.equal(common.canonicalRoomData(mutable),before);assert.equal(Object.isFrozen(mutable),false);assert.equal(Object.isFrozen(mutable.sourceContext),false);
 const date=Date.now,random=Math.random;try{Date.now=()=>{throw Error('clock');};Math.random=()=>{throw Error('RNG');};assert.deepEqual(ui.projectBindingSource(i,d,'TheCooling',c).view,view.view);}finally{Date.now=date;Math.random=random;}
 assert.ok([...resolutions].every(r=>!/(?:nautilus|renderer|phone-ui|hellmouth|node_modules\/three)/i.test(r)));
 const types=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports['./room-review/bindings'].types;assert.equal(types,'./packages/room-review/bindings.d.mts');assert.ok(existsSync(resolve(pkg,types)));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'Fixed-v13 first shared-template source-root models; no HTML/browser/native/player claim',
  payloadFiles:input.payload.length,allPayloadHashesVerified:true,actualResolutions:[...resolutions].sort(),exampleSHA256:input.exampleSHA256,models:actual,
  identity:example.identity,counts:example.overview.counts,sourceCoverage:example.overview.sourceCoverage,
  checks:{priorPreserved:true,priorChildReads:reads,swappedRootRefused:true,resealedSourceRefused:true,pendingModelRefused:true,contextRefused:true,
   repeatQuiet:true,callerMutable:true,SDKRendererThreeAbsent:true,DOMAbsent:true,sourceFallback:false,typeEntryPresent:true,typeCompilerClaim:false},
  completeInputBytes:d.input.bytes,queryUTF8Duplicated:false,collectionConcatenated:false},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,resolutions:resolutions.size,overview:1,template:1,sourceRoots:2,otherSourceRootModelsPending:15}));
}finally{hooks.deregister();}
