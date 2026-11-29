// Executed only inside the independently installed game + exact-core consumer.
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,sep,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),gameRoot=resolve('node_modules/sewer-demons-revival'),coreRoot=resolve('node_modules/@nautilus-engine/core'),hash=b=>createHash('sha256').update(b).digest('hex'),manifest=JSON.parse(readFileSync('proof-input.json'));
function safe(base,path){assert.ok(path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&/^[A-Za-z0-9_.@-]+$/.test(s)));const p=resolve(base,path);assert.ok(p.startsWith(base+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);return p;}
function walk(base,path=base){return readdirSync(path,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?walk(base,resolve(path,e.name)):relative(base,resolve(path,e.name)).replaceAll('\\','/');});}
const provenance=JSON.parse(readFileSync(safe(coreRoot,'package-provenance.json')));
assert.deepEqual(provenance.source,{...provenance.source,commit:'5d19e6198b25e14ef98caf8dbad04ba739f96506',tree:'4504277cc6576a7c425c1c6668aa82041403c4bc',dirty:false,payloadSHA256:'16f0c5688a86ac6a84a65db192b0b2b14067df533c54863f18e2589785e77210'});assert.equal(provenance.files.length,463);
for(const[base,files]of[[coreRoot,[...provenance.files,...manifest.coreMetadata]],[gameRoot,manifest.gameFiles]]){
  for(const f of files){const b=readFileSync(safe(base,f.path));assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);}assert.deepEqual(walk(base).sort(),files.map(f=>f.path).sort());
}
const require=createRequire(import.meta.url);for(const name of ['@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name),e=>e.code==='MODULE_NOT_FOUND');
const imports=[];registerHooks({resolve(specifier,context,next){const r=next(specifier,context);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url);assert.ok(p.startsWith(root+sep),'Import outside installed consumer: '+specifier);assert.equal(realpathSync(p),p);imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,p).replaceAll('\\','/')});}return r;}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const mode=process.argv[2],name=process.argv[3];let result;
const emit=(path,text)=>{assert.ok(path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&/^[A-Za-z0-9_.-]+$/.test(s)));const p=resolve('out',path);assert.ok(p.startsWith(resolve('out')+sep));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,text);};
if(mode==='--form'){const {runCatalogueFormMatrix}=await import('./catalogue-forms-native-matrix.mjs');result=runCatalogueFormMatrix(name,emit);emit(name+'/form.json',JSON.stringify(result,null,2)+'\n');}
else if(mode==='--compat'){const {runCatalogueFormsPositiveCompatibility}=await import('./catalogue-forms-native-compat.mjs');result=runCatalogueFormsPositiveCompatibility();for(const[n,text]of[['definition.json',result.definition],['checkpoint.json',result.checkpoint],['contact-checkpoint.json',result.contactCheckpoint],['report.json',JSON.stringify(result.report,null,2)+'\n']])emit('compat/'+n,text);}
else if(mode==='--shared'){const {runCatalogueFormsShared}=await import('./catalogue-forms-native-shared.mjs');result=runCatalogueFormsShared('out');emit('shared.json',JSON.stringify(result,null,2)+'\n');}
else assert.fail('Explicit finite proof mode required');
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});assert.ok(imports.every(r=>!/(?:three|renderer|player-setup|default-world)/i.test(r.file)));const engineImports=[...new Set(imports.filter(r=>r.from?.startsWith('node_modules/sewer-demons-revival/')&&r.specifier.startsWith('@nautilus-engine/')).map(r=>r.specifier))].sort();assert.deepEqual(engineImports,['@nautilus-engine/core/capabilities','@nautilus-engine/core/interactions','@nautilus-engine/core/traversal','@nautilus-engine/core/world']);
mkdirSync('checks',{recursive:true});const report={schemaVersion:1,mode,name:name??null,coreFiles:463,gameFiles:manifest.gameFiles.length,allPayloadHashesVerified:true,allResolvedFilesInsideConsumer:true,privateEngineImportRefused:true,rendererInstalled:false,threeInstalled:false,engineImports,imports,totals:result.totals??null,sourcePermissionEvaluated:false,sourceEntryBound:false};writeFileSync('checks/'+(name??mode.slice(2))+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({mode,name:name??null,resolutions:imports.length,totals:result.totals??null}));
