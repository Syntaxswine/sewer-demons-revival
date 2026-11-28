// Installs no hook/server outside this short-lived proof process.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {relative,resolve,sep} from 'node:path';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const root=resolve('.'),imports=[];
registerHooks({resolve(specifier,context,next) {
  const result=next(specifier,context);
  if(result.url.startsWith('file:')) {
    const file=fileURLToPath(result.url);assert.ok(file.startsWith(root+sep),`Import escaped installed consumer: ${specifier}`);
    imports.push({specifier,from:context.parentURL?.startsWith('file:')?relative(root,fileURLToPath(context.parentURL)).replaceAll('\\','/'):null,file:relative(root,file).replaceAll('\\','/')});
  }
  return result;
}});
assert.equal(typeof globalThis.window,'undefined');assert.equal(typeof globalThis.document,'undefined');
const sliding=process.argv.includes('--sliding');
await import(sliding?'./sliding-scenario.mjs':'./hellmouth-scenario.mjs');
await assert.rejects(import('@nautilus-engine/core/packages/interactions/index.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
const coreRoot=resolve('node_modules/@nautilus-engine/core'),gameRoot=resolve('node_modules/sewer-demons-revival');
const core=JSON.parse(readFileSync(resolve(coreRoot,'package.json'),'utf8')),provenance=JSON.parse(readFileSync(resolve(coreRoot,'package-provenance.json'),'utf8'));
assert.equal(core.name,'@nautilus-engine/core');assert.equal(core.version,'0.10.0');
assert.equal(provenance.source.commit,'5d19e6198b25e14ef98caf8dbad04ba739f96506');assert.equal(provenance.source.tree,'4504277cc6576a7c425c1c6668aa82041403c4bc');assert.equal(provenance.source.dirty,false);
for(const record of provenance.files) {
  const file=resolve(coreRoot,record.path);assert.ok(file.startsWith(coreRoot+sep));assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),record.sha256);
}
assert.equal(existsSync(resolve(gameRoot,'tests/hellmouth/runtime-fixture.mjs')),false);
assert.ok(imports.every(record=>!record.file.includes('three.module')&&!record.file.includes('three.core')));
const engineImports=imports.filter(record=>record.from?.startsWith('node_modules/sewer-demons-revival/')&&record.specifier.startsWith('@nautilus-engine/'));
assert.deepEqual([...new Set(engineImports.map(record=>record.specifier))].sort(),['@nautilus-engine/core/interactions','@nautilus-engine/core/traversal','@nautilus-engine/core/world']);
const reportFile=sliding?'c5-sliding-report.json':'hellmouth-report.json';
const report=JSON.parse(readFileSync(reportFile,'utf8'));
report.installedProof={allResolvedFilesInsideConsumer:true,installedCoreFileHashesVerified:provenance.files.length,privateEngineImportRefused:true,testFixturesExcluded:true,dom:false,renderer:false,imports};
writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(`Installed actual-map closure: ${imports.length} local resolutions audited; ${provenance.files.length} core hashes verified.`);
