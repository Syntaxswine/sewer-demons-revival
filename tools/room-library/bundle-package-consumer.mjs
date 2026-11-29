// Executed only in the disposable offline-installed public GAME consumer.
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),gameRoot=resolve('node_modules/sewer-demons-revival'),hash=b=>createHash('sha256').update(b).digest('hex'),manifest=JSON.parse(readFileSync('proof-input.json'));
const require=createRequire(import.meta.url);
for(const name of ['@nautilus-engine/core/world','@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name),e=>e.code==='MODULE_NOT_FOUND');
assert.equal(existsSync(resolve('node_modules/@nautilus-engine/core')),false);assert.equal(existsSync(resolve('node_modules/@nautilus-engine/renderer')),false);
function walk(path){return readdirSync(path,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?walk(resolve(path,e.name)):relative(gameRoot,resolve(path,e.name)).replaceAll('\\','/');});}
for(const f of manifest.files){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const p=resolve(gameRoot,f.path);assert.ok(p.startsWith(gameRoot+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);const b=readFileSync(p);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);}
assert.deepEqual(walk(gameRoot).sort(),manifest.files.map(f=>f.path).sort());
const imports=[];registerHooks({resolve(specifier,context,next){assert.ok(!specifier.startsWith('@nautilus-engine/')&&specifier!=='three','Unexpected SDK/renderer import');const r=next(specifier,context);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url);assert.ok(p.startsWith(root+sep));assert.equal(realpathSync(p),p);imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,p).replaceAll('\\','/')});}return r;}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const api=await import('sewer-demons-revival/room-library/bundles'),r=api.createL3BundleRecipe(),saved=api.encodeL3BundleRecipe(r);
assert.equal(api.encodeL3BundleRecipe(api.decodeL3BundleRecipe(saved,r.recipeId)),saved);assert.ok(Object.isFrozen(r.instances[0].floorMap[0]));assert.equal(r.guarantees.geometryProved,false);assert.equal(r.guarantees.sourceEntryBound,false);
const source=api.getL3BundleEvidence();for(const f of source.files)assert.equal(hash(Buffer.from(f.utf8)),f.source.sha256);
assert.ok(imports.every(r=>!/(?:@nautilus-engine|node_modules\/three|\/set-nautilus|\/form-nautilus|\/nautilus-binding|\/player-setup|\/default-world)/i.test(r.file)));
const report={schemaVersion:1,profile:'l3-bundle-recipe-public-proof-v1',scope:'selected-recipe-only',payloadFiles:manifest.files.length,allPayloadHashesVerified:true,coreInstalled:false,rendererInstalled:false,threeInstalled:false,allResolvedFilesInsideConsumer:true,imports,recipeId:r.recipeId,selectionId:r.selection.selectionId,instances:r.instances.length,mates:r.mates.length,sourceExits:r.sourceAssociations.length,sourceEffects:r.sourceLedger.sourceEffects.length,exactRestore:true,saved:{bytes:Buffer.byteLength(saved),sha256:hash(saved)},originals:source.files.map(f=>({role:f.role,source:f.source,bytes:f.bytes})),geometryProved:false,nativeProviderProved:false,sourceEntryBound:false,renderedGeometryProved:false};
writeFileSync('recipe.json',saved);writeFileSync('proof.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({payloadFiles:report.payloadFiles,resolutions:imports.length,recipeId:r.recipeId,exactRestore:true,coreInstalled:false,geometryProved:false}));
