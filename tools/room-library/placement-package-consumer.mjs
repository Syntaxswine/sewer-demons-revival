// Runs only in the disposable offline installed GAME consumer.
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),gameRoot=resolve('node_modules/sewer-demons-revival'),manifest=JSON.parse(readFileSync('proof-input.json')),hash=b=>createHash('sha256').update(b).digest('hex'),require=createRequire(import.meta.url);
for(const name of ['@nautilus-engine/core/world','@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name),e=>e.code==='MODULE_NOT_FOUND');
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three'])assert.equal(existsSync(resolve('node_modules',name)),false);
function walk(directory){return readdirSync(directory,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?walk(resolve(directory,e.name)):relative(gameRoot,resolve(directory,e.name)).replaceAll('\\','/');});}
for(const f of manifest.files){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const path=resolve(gameRoot,f.path);assert.ok(path.startsWith(gameRoot+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const b=readFileSync(path);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);}assert.deepEqual(walk(gameRoot).sort(),manifest.files.map(f=>f.path).sort());
const imports=[];registerHooks({resolve(specifier,context,next){assert.ok(!specifier.startsWith('@nautilus-engine/')&&specifier!=='three','Unexpected SDK import');const result=next(specifier,context);if(result.url.startsWith('file:')){const path=fileURLToPath(result.url);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,path).replaceAll('\\','/')});}return result;}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const {runL3PlacementFirst}=await import('./placement-first.mjs'),result=runL3PlacementFirst();assert.ok(Buffer.byteLength(result.saved)<8_000_000);writeFileSync('placement.json',result.saved);writeFileSync('example-report.json',result.savedReport);
assert.ok(imports.every(r=>!/(?:@nautilus-engine|node_modules\/three|\/set-nautilus|\/form-nautilus|\/bundle-nautilus|\/nautilus-binding|\/player-setup|\/default-world)/i.test(r.file)));
const report={schemaVersion:1,profile:'l3-room-placement-first-public-proof-v1',scope:result.report.scope,payloadFiles:manifest.files.length,allPayloadHashesVerified:true,allResolvedFilesInsideConsumer:true,coreInstalled:false,rendererInstalled:false,threeInstalled:false,domAvailable:false,imports,
  placementId:result.report.placementId,contextId:result.report.contextId,world:result.report.world,bundle:result.report.bundle,saved:result.report.saved,totals:result.report.totals,negative:result.report.negative,completeRestore:true,failedCandidatePreserved:true,seedMatrixComplete:false,sourceEntryBound:false,limitations:result.report.limitations};
writeFileSync('proof.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({payloadFiles:report.payloadFiles,resolutions:imports.length,placementId:report.placementId,worldRoutes:report.totals.worldRoutes,sourceExits:report.totals.sourceExits,measuredRoutes:report.totals.witnessedWorldRoutes,completeRestore:true,coreInstalled:false,seedMatrixComplete:false}));
