// Actual public import in a disposable offline install outside source ancestry.
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),game=resolve('node_modules/sewer-demons-revival'),manifest=JSON.parse(readFileSync('proof-input.json')),hash=b=>createHash('sha256').update(b).digest('hex'),require=createRequire(import.meta.url);
for(const name of ['@nautilus-engine/core/world','@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name),e=>e.code==='MODULE_NOT_FOUND');
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three'])assert.equal(existsSync(resolve('node_modules',name)),false);
function walk(path){assert.equal(lstatSync(path).isSymbolicLink(),false);return readdirSync(path,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(path,e.name)):relative(game,resolve(path,e.name)).replaceAll('\\','/'));}
assert.deepEqual(walk(game).sort(),manifest.files.map(f=>f.path).sort());
for(const f of manifest.files){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const p=resolve(game,f.path);assert.ok(p.startsWith(game+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);const b=readFileSync(p);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);}
const imports=[];registerHooks({resolve(specifier,context,next){assert.ok(!specifier.startsWith('@nautilus-engine/')&&specifier!=='three');const r=next(specifier,context);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url);assert.ok(p.startsWith(root+sep));assert.equal(realpathSync(p),p);imports.push({specifier,file:relative(root,p).replaceAll('\\','/')});}else assert.ok(r.url.startsWith('node:'));return r;}});
assert.equal(typeof window,'undefined');assert.equal(typeof document,'undefined');
const api=await import('sewer-demons-revival/room-library/catalogue');
const example=api.getMeasuredRoomCatalogueExample();assert.equal(example.archetype.ports.length,2);assert.ok(example.archetype.ports.every(p=>p.clearHeightM===1.9));assert.equal(example.guarantees.completeCatalogueValidated,false);
const canonical=value=>value===null||typeof value!=='object'?JSON.stringify(value):Array.isArray(value)?'['+value.map(canonical).join(',')+']':'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
writeFileSync('example.json',canonical(example));assert.equal(hash(canonical(example)),'c6a1873ff448d8ccc6373a5eec7f891af68dda5ff0b9080fd36d0d42065a996b');
let complete=null;if(process.argv.includes('--full')){const {runMeasuredCatalogue}=await import('./catalogue-scenario.mjs');complete=runMeasuredCatalogue({onArtifact(path,text){assert.ok(path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&/^[a-z0-9_.-]+$/.test(s)));const out=resolve('catalogue',path);assert.ok(out.startsWith(resolve('catalogue')+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,text);}});}
assert.ok(imports.every(r=>!/(?:nautilus|native-spec|default-world|player-setup|phone|renderer|node_modules\/three)/i.test(r.file)));
const report={schemaVersion:1,profile:'measured-catalogue-public-proof-v1',stage:complete?'full':'example',payloadFiles:manifest.files.length,allPayloadHashesVerified:true,coreInstalled:false,rendererInstalled:false,threeInstalled:false,domAvailable:false,selectionId:api.measuredRoomCatalogueSelection.selectionId,example:{bytes:Buffer.byteLength(canonical(example)),sha256:hash(canonical(example))},imports,current:complete?{input:complete.input,descriptor:complete.descriptor,totals:complete.totals,guarantees:complete.guarantees}:null,sourceExecution:false,nativeProviderProved:false,renderedGeometryProved:false};
writeFileSync('proof.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({payloadFiles:report.payloadFiles,resolutions:imports.length,stage:report.stage,example:report.example}));
