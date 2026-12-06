// Crust matrix, executed only inside the independently installed game + exact core.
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

const args=process.argv.slice(2),out=resolve(root,'out');mkdirSync(out,{recursive:true});
function output(name,text){assert.ok(name.split('/').every(s=>s&&s!=='.'&&s!=='..'&&/^[A-Za-z0-9_.-]+$/.test(s)));assert.ok(Buffer.byteLength(text)<=8_000_000);const p=resolve(out,name);assert.ok(p.startsWith(out+sep));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,text);}
let result;
if(args.length===3&&args[0]==='--case'){
 assert.equal(args[1],'TheCrust');const {runCrustMatrixCase}=await import('./crust-native-matrix.mjs');result=runCrustMatrixCase(Number(args[2]),output);writeFileSync(resolve(out,result.caseId,'summary.private.json'),JSON.stringify(result,null,2)+'\n');
}else if(args.length===1&&args[0]==='--controls'){
 const {runCrustMatrixControls}=await import('./crust-matrix-controls.mjs');result=runCrustMatrixControls(name=>readFileSync(resolve(out,name),'utf8'));output('controls.json',JSON.stringify(result,null,2)+'\n');
}else assert.fail('Use --case ROOT TURN or --controls');
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
assert.ok(imports.every(r=>!/(?:three|renderer|player-setup|default-world)/i.test(r.file)));
const engineImports=[...new Set(imports.filter(r=>r.from?.startsWith('node_modules/sewer-demons-revival/')&&r.specifier.startsWith('@nautilus-engine/')).map(r=>r.specifier))].sort();assert.deepEqual(engineImports,['@nautilus-engine/core/capabilities','@nautilus-engine/core/interactions','@nautilus-engine/core/traversal','@nautilus-engine/core/world']);
const report={schemaVersion:1,profile:'crust-native-matrix-public-chunk-v1',args,allPayloadHashesVerified:true,allResolvedFilesInsideConsumer:true,coreFiles:463,gameFiles:manifest.gameFiles.length,rendererInstalled:false,threeInstalled:false,privateEngineImportRefused:true,engineImports,imports,sourceEvents:[]};const name=args[0]==='--case'?result.caseId.replace('.','-'):'controls';writeFileSync('public-proof-'+name+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({chunk:name,coreFiles:463,gameFiles:manifest.gameFiles.length,resolutions:imports.length,totals:result.totals??{controls:result.cases.length}}));
