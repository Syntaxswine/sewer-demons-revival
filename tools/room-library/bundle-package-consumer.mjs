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
if(manifest.mode==='--full'){
  const bundle=api.createL3RoomBundle(),encoded=api.encodeL3RoomBundle(bundle),store=api.createL3RoomBundleStore({saved:encoded,persist:()=>false});
  assert.equal(api.encodeL3RoomBundle(api.decodeL3RoomBundle(encoded,bundle.context.contextId)),encoded);
  assert.equal(store.load(encoded).code,'PERSISTENCE_REFUSED');assert.equal(store.save(),encoded);
  assert.ok(Object.isFrozen(bundle.candidate.geometry.blockers[0].bounds.min));assert.equal(bundle.candidate.geometry.supports.length,20);assert.equal(bundle.candidate.geometry.blockers.length,661);
  assert.equal(bundle.evidence.paths.length,12);assert.equal(bundle.evidence.seams.length,12);assert.equal(bundle.sourceAssociations.filter(a=>a.geometryStatus==='proved').length,6);
  assert.ok(bundle.sourceAssociations.every(a=>a.permissionStatus==='not-evaluated'&&!a.sourceEntryBound&&!a.effectsExecuted));
  const transforms=[0,1,2,3].map(quarterTurn=>{const b=api.createL3RoomBundle({quarterTurn,translation:{x:32,y:32,h:5}}),s=api.encodeL3RoomBundle(b);assert.equal(api.encodeL3RoomBundle(api.decodeL3RoomBundle(s,b.context.contextId)),s);assert.equal(b.candidate.geometry.floors[0].surfaceH,5);return{quarterTurn,contextId:b.context.contextId,bundleId:b.bundleId,bytes:Buffer.byteLength(s),sha256:hash(s),seams:b.evidence.seams.length,paths:b.evidence.paths.length,work:b.work};});
  assert.throws(()=>api.decodeL3RoomBundle(encoded,transforms[1].contextId),e=>e.code==='BUNDLE_CONTEXT');
  const altered=JSON.parse(encoded);altered.guarantees.sourcePermissionEvaluated=true;const{bundleId,...body}=altered;
  function canonical(v){return v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
  altered.bundleId='room-bundle:'+hash(canonical(body));assert.throws(()=>api.validateL3RoomBundle(altered),e=>e.code==='BUNDLE_IDENTITY');assert.equal(store.save(),encoded);
  report.profile='l3-bundle-full-public-proof-v1';report.scope='fixed-selected-pure-geometry-only';report.bundleId=bundle.bundleId;report.contextId=bundle.context.contextId;report.bundleSave={bytes:Buffer.byteLength(encoded),sha256:hash(encoded)};report.transforms=transforms;report.geometryProved=true;report.sourcePermissionEvaluated=false;report.work=bundle.work;report.refusals=['wrong-context','resealed-authority','declined-write'];
  writeFileSync('bundle.json',encoded);writeFileSync('transforms.json',JSON.stringify(transforms,null,2)+'\n');
}
writeFileSync('recipe.json',saved);writeFileSync('proof.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({payloadFiles:report.payloadFiles,resolutions:imports.length,recipeId:r.recipeId,bundleId:report.bundleId??null,exactRestore:true,coreInstalled:false,geometryProved:report.geometryProved}));
