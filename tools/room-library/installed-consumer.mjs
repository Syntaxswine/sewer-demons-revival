import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=realpathSync('.'),imports=[],hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(readFileSync('proof-input.json','utf8'));
function safePath(base,path){assert.ok(typeof path==='string'&&path.split('/').every(p=>/^[A-Za-z0-9_.@-]+$/.test(p)&&p!=='.'&&p!=='..'));const file=resolve(base,path);assert.ok(file.startsWith(base+sep));assert.equal(realpathSync(file),file);assert.equal(lstatSync(file).isSymbolicLink(),false);return file;}
function files(base){return readdirSync(base,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?files(resolve(base,e.name)):relative(root,resolve(base,e.name)).replaceAll('\\','/');});}
const coreRoot=resolve('node_modules/@nautilus-engine/core'),gameRoot=resolve('node_modules/sewer-demons-revival');
const provenance=JSON.parse(readFileSync(resolve(coreRoot,'package-provenance.json'),'utf8'));
assert.equal(provenance.source.commit,'5d19e6198b25e14ef98caf8dbad04ba739f96506');assert.equal(provenance.source.tree,'4504277cc6576a7c425c1c6668aa82041403c4bc');assert.equal(provenance.source.dirty,false);
assert.equal(provenance.source.payloadSHA256,'16f0c5688a86ac6a84a65db192b0b2b14067df533c54863f18e2589785e77210');assert.equal(provenance.files.length,463);
for(const f of provenance.files){const bytes=readFileSync(safePath(coreRoot,f.path));assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);}
for(const f of manifest.coreMetadata){const bytes=readFileSync(safePath(coreRoot,f.path));assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);}
assert.deepEqual(files(coreRoot).map(p=>p.slice('node_modules/@nautilus-engine/core/'.length)).sort(),[...provenance.files.map(f=>f.path),...manifest.coreMetadata.map(f=>f.path)].sort());
for(const f of manifest.gameFiles){const bytes=readFileSync(safePath(gameRoot,f.path));assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);}
assert.deepEqual(files(gameRoot).map(p=>p.slice('node_modules/sewer-demons-revival/'.length)).sort(),manifest.gameFiles.map(f=>f.path).sort());
registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const file=fileURLToPath(result.url);assert.ok(file.startsWith(root+sep),'Runtime import outside installed consumer: '+specifier);assert.equal(realpathSync(file),file);
  imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,file).replaceAll('\\','/')});}return result;}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const {runNativeRoomScenario}=await import('./native-scenario.mjs');
const evidence=runNativeRoomScenario();writeFileSync('native-evidence.json',JSON.stringify(evidence,null,2)+'\n');
const {compileReviewedRoomNative}=await import('sewer-demons-revival/room-library/nautilus');
writeFileSync('native-definition.json',JSON.stringify(compileReviewedRoomNative({translation:{x:16,y:16,h:2}}),null,2)+'\n');
const {runNativeContactEvidence}=await import('./native-contacts.mjs');
const contactEvidence=runNativeContactEvidence();writeFileSync('native-contact-evidence.json',JSON.stringify(contactEvidence,null,2)+'\n');
const {runJoiningScenario}=await import('./joining-scenario.mjs');
const joined=runJoiningScenario();
const {canonicalRoomData}=await import('sewer-demons-revival/room-library');canonicalRoomData(joined.checkpoints);
writeFileSync('joining-checkpoints.json',JSON.stringify(joined.checkpoints,null,2)+'\n');
writeFileSync('joining-report.json',JSON.stringify(joined.report,null,2)+'\n');
const {runFormNativePilot}=await import('./form-native-scenario.mjs');
const formPilot=runFormNativePilot();
writeFileSync('form-native-checkpoints.json',JSON.stringify(formPilot.checkpoints,null,2)+'\n');
writeFileSync('form-native-pilot.json',JSON.stringify(formPilot.report,null,2)+'\n');
let setExample;
if(process.argv.includes('--set-example')||process.argv.includes('--set-full')){
  const {runSetNativeExample}=await import('./set-native-example.mjs');setExample=runSetNativeExample({stage:'complete-compatible'});
  canonicalRoomData(setExample.checkpoints);
  writeFileSync('set-identity.json',JSON.stringify(setExample.checkpoints.definition.setIdentity,null,2)+'\n');
  writeFileSync('set-example-checkpoints.json',JSON.stringify(setExample.checkpoints,null,2)+'\n');writeFileSync('set-current-report.json',JSON.stringify(setExample.report,null,2)+'\n');
}
let setFull;
if(process.argv.includes('--set-full')){
  const {runSetNativeFull}=await import('./set-native-full.mjs');setFull=runSetNativeFull({onForm(form,i){
    for(const key of ['checkpoints','report']){
      canonicalRoomData(form[key]);const text=JSON.stringify(form[key],null,2)+'\n';assert.ok(Buffer.byteLength(text)<=8_000_000);
      writeFileSync('set-form-'+i+'-'+key+'.json',text);
    }
  }});
  writeFileSync('set-full-report.json',JSON.stringify(setFull.report,null,2)+'\n');
}
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
assert.ok(imports.every(r=>!/(?:three|renderer|player-setup|default-world)/i.test(r.file)));
const engineImports=[...new Set(imports.filter(r=>r.from?.startsWith('node_modules/sewer-demons-revival/')&&r.specifier.startsWith('@nautilus-engine/')).map(r=>r.specifier))].sort();
assert.deepEqual(engineImports,['@nautilus-engine/core/capabilities','@nautilus-engine/core/interactions','@nautilus-engine/core/traversal','@nautilus-engine/core/world']);
const report={schemaVersion:1,profile:'installed-room-native-proof-v1',coreFiles:provenance.files.length,coreMetadata:manifest.coreMetadata,gameFiles:manifest.gameFiles.length,allPayloadHashesVerified:true,privateEngineImportRefused:true,allResolvedFilesInsideConsumer:true,engineImports,imports,actualSdk:evidence.actualSdk,
  contacts:contactEvidence.totals,joining:joined.report.totals,selectedForm:formPilot.report.totals,...(setExample?{setExample:setExample.report.totals}:{}),...(setFull?{setFull:setFull.report.totals}:{}),limitations:[...evidence.limitations,...contactEvidence.limitations,...joined.report.limitations,...formPilot.report.limitations,...(setExample?setExample.report.limitations:[]),...(setFull?setFull.report.limitations:[])]};writeFileSync('installed-report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({coreFiles:report.coreFiles,gameFiles:report.gameFiles,resolutions:imports.length,...report.actualSdk,contacts:report.contacts,joining:report.joining,selectedForm:report.selectedForm,...(setExample?{setExample:report.setExample}:{}),...(setFull?{setFull:report.setFull}:{})}));
