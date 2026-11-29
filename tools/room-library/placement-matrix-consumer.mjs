// Executed only in the disposable offline-installed public GAME consumer.
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),gameRoot=resolve('node_modules/sewer-demons-revival'),manifest=JSON.parse(readFileSync('proof-input.json')),hash=b=>createHash('sha256').update(b).digest('hex'),require=createRequire(import.meta.url);
for(const name of ['@nautilus-engine/core/world','@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name),e=>e.code==='MODULE_NOT_FOUND');
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three'])assert.equal(existsSync(resolve('node_modules',name)),false);
function walk(directory){return readdirSync(directory,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?walk(resolve(directory,e.name)):relative(gameRoot,resolve(directory,e.name)).replaceAll('\\','/');});}
for(const f of manifest.files){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const path=resolve(gameRoot,f.path);assert.ok(path.startsWith(gameRoot+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const b=readFileSync(path);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);}assert.deepEqual(walk(gameRoot).sort(),manifest.files.map(f=>f.path).sort());
const imports=[];registerHooks({resolve(specifier,context,next){assert.ok(!specifier.startsWith('@nautilus-engine/')&&specifier!=='three','Unexpected SDK import');const result=next(specifier,context);if(result.url.startsWith('file:')){const path=fileURLToPath(result.url);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,path).replaceAll('\\','/')});}return result;}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const {runL3PlacementFirst}=await import('./placement-first.mjs'),first=runL3PlacementFirst();writeFileSync('first-placement.json',first.saved);writeFileSync('first-example-report.json',first.savedReport);
const {runPlacementMatrix}=await import('./placement-matrix.mjs'),{canonicalRoomData}=await import('sewer-demons-revival/room-library');
const matrix=runPlacementMatrix({firstSaved:first.saved,onArtifact(path,text){assert.ok(path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&/^[a-z0-9_.-]+$/.test(s)));const out=resolve('matrix',path);assert.ok(out.startsWith(resolve('matrix')+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,text);}});writeFileSync('matrix/report.json',canonicalRoomData(matrix.report));
assert.ok(imports.every(r=>!/(?:@nautilus-engine|node_modules\/three|\/set-nautilus|\/form-nautilus|\/bundle-nautilus|\/nautilus-binding|\/player-setup|\/default-world)/i.test(r.file)));
const report={schemaVersion:1,profile:'pure-l3-placement-matrix-public-proof-v1',payloadFiles:manifest.files.length,allPayloadHashesVerified:true,allResolvedFilesInsideConsumer:true,coreInstalled:false,rendererInstalled:false,threeInstalled:false,domAvailable:false,imports,
  historicalFirst:{placementId:first.report.placementId,contextId:first.report.contextId,saved:first.report.saved,report:{bytes:Buffer.byteLength(first.savedReport),sha256:hash(first.savedReport)},seedMatrixComplete:false},
  currentMatrix:{path:'matrix/report.json',bytes:readFileSync('matrix/report.json').length,sha256:hash(readFileSync('matrix/report.json')),totals:matrix.report.totals,seedMatrixComplete:true},
  sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false,campaignPlacementProved:false,limitations:matrix.report.limitations};
writeFileSync('proof.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({payloadFiles:report.payloadFiles,resolutions:imports.length,...matrix.report.totals,coreInstalled:false,seedMatrixComplete:true}));
