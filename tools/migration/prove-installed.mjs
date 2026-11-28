import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,existsSync,readFileSync,writeFileSync,copyFileSync,realpathSync,rmSync} from 'node:fs';
import {resolve,join,dirname,sep,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root = resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const evidenceOption=process.argv.indexOf('--evidence-dir');
const evidenceRoot=evidenceOption<0?join(root,'source/evidence'):resolve(process.argv[evidenceOption+1]);
mkdirSync(evidenceRoot,{recursive:true});
const option = process.argv.indexOf('--engine-repo');
const reuseOption = process.argv.indexOf('--core-archive');
if ((option < 0 || !process.argv[option+1]) && reuseOption < 0) throw Error('Supply --engine-repo PATH or --core-archive PATH for a previously verified exact archive.');
const donor = option < 0 ? null : resolve(process.argv[option+1]), pin = '5d19e6198b25e14ef98caf8dbad04ba739f96506', tree = '4504277cc6576a7c425c1c6668aa82041403c4bc';
const npmCli = [process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(path => path && basename(path) === 'npm-cli.js' && existsSync(path));
if (!npmCli) throw Error('Run the proof through npm or a Node installation with npm.');
// Keep npm/cache paths short on Windows, including when this project itself
// lives in a nested clean-archive review folder. This is a task-owned temp dir.
const task = mkdtempSync(join(tmpdir(),'sdr-proof-')), snapshot = join(task,'engine-source'), consumer = join(task,'consumer');
const env = {...process.env,npm_config_offline:'true',npm_config_cache:join(task,'npm-cache'),npm_config_audit:'false',npm_config_fund:'false'};
const run = (exe,args,cwd=root) => execFileSync(exe,args,{cwd,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,env});
const npm = (args,cwd) => run(process.execPath,[npmCli,...args],cwd);
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
function dispose(path) {
  const target = realpathSync(path), checkedBase = realpathSync(task);
  if (!target.startsWith(checkedBase+sep) || target === checkedBase || donor && target === realpathSync(donor)) throw Error('Refusing cleanup outside the task-owned proof directory.');
  rmSync(target,{recursive:true,force:true});
}
try {
let packed, stage;
if (reuseOption >= 0) {
  const archive = resolve(process.argv[reuseOption+1]), previous = JSON.parse(readFileSync(join(root,'source/nautilus-selection.json'),'utf8'));
  if (hash(archive) !== previous.archiveSHA256 || previous.commit !== pin || previous.tree !== tree) throw Error('Cached archive identity mismatch.');
  const unpacked = join(task,'unpacked-core'); mkdirSync(unpacked);
  run('tar',['-xf',archive,'-C',unpacked]); stage = join(unpacked,'package'); packed = {file:archive};
  console.log('Reusing the byte-verified reviewed core archive.');
} else {
console.log('Preparing a task-owned exact-pin snapshot; donor checkout remains read-only.');
if (run('git',['-C',donor,'rev-parse',`${pin}^{tree}`]).trim() !== tree) throw Error('Reviewed engine tree mismatch.');
run('git',['clone','--shared','--no-checkout','--local','--no-tags',donor,snapshot]);
run('git',['-C',snapshot,'config','core.autocrlf','false']);
run('git',['-C',snapshot,'config','core.longpaths','true']);
run('git',['-C',snapshot,'-c','core.autocrlf=false','-c','core.longpaths=true','checkout','--detach',pin]);
if (run('git',['-C',snapshot,'status','--porcelain']).trim()) throw Error('Task-owned engine snapshot is dirty before packing.');
console.log('Packing the reviewed public headless core profile.');
run(process.execPath,['tools/distribution.mjs','--profile','core'],snapshot);
packed = JSON.parse(readFileSync(join(snapshot,'artifacts/distribution/core-report.json'),'utf8'));
stage = join(snapshot,'artifacts/distribution/stage-core');
}
const manifest = JSON.parse(readFileSync(join(stage,'package.json'),'utf8'));
const provenance = JSON.parse(readFileSync(join(stage,'package-provenance.json'),'utf8'));
if (manifest.name !== '@nautilus-engine/core' || provenance.source.commit !== pin || provenance.source.tree !== tree || provenance.source.dirty) throw Error('Packed profile/source identity mismatch.');
const archives = join(task,'archives'); mkdirSync(archives);
const coreTar = join(archives,basename(packed.file)); copyFileSync(packed.file,coreTar);
const selection = {schemaVersion:1,repository:'https://github.com/Syntaxswine/nautilus-engine',commit:pin,tree,profile:'core',packageName:manifest.name,packageVersion:manifest.version,archiveSHA256:hash(coreTar),payloadSHA256:provenance.source.payloadSHA256,
  publicImports:['@nautilus-engine/core/world','@nautilus-engine/core/interactions','@nautilus-engine/core/capabilities','@nautilus-engine/core/traversal'],authority:'Revival retains story, overmap, life/profile state, RNG, clock, transactions and complete saves. C3 is a separate semantic conformance fixture. Selected native Hellmouth bindings use accepted authored data and their separately recorded installed proofs.'};
writeFileSync(join(root,'source/nautilus-selection.json'),JSON.stringify(selection,null,2)+'\n');
const own = JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],root))[0], ownTar = join(archives,own.filename);
mkdirSync(consumer);
writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'revival-installed-proof',private:true,type:'module'}));
npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund',coreTar,ownTar],consumer);
copyFileSync(join(root,'tools/migration/installed-consumer.mjs'),join(consumer,'proof.mjs'));
console.log(run(process.execPath,['proof.mjs'],consumer).trim());
copyFileSync(join(root,'tools/migration/installed-regressions.mjs'),join(consumer,'regressions.mjs'));
try {console.log(run(process.execPath,['regressions.mjs'],consumer).trim());}
finally {if(existsSync(join(consumer,'regression-report.json')))copyFileSync(join(consumer,'regression-report.json'),join(evidenceRoot,'c3-regressions.json'));}
const hasHellmouth=JSON.parse(readFileSync(join(root,'source/hellmouth-selection.json'),'utf8')).productionGeometry!==null;
if(hasHellmouth) {
  copyFileSync(join(root,'tools/migration/hellmouth-scenario.mjs'),join(consumer,'hellmouth-scenario.mjs'));
  copyFileSync(join(root,'tools/migration/installed-hellmouth.mjs'),join(consumer,'installed-hellmouth.mjs'));
  const finalGeometry=JSON.parse(readFileSync(join(root,'source/hellmouth-selection.json'),'utf8')).productionGeometry.enableStairs;
  if(finalGeometry)copyFileSync(join(root,'source/evidence/c4-flat-save.json'),join(consumer,'previous-flat-save.json'));
  console.log(run(process.execPath,['installed-hellmouth.mjs',...(finalGeometry?['--previous-flat-save','previous-flat-save.json']:[])],consumer).trim());
  const report=JSON.parse(readFileSync(join(consumer,'hellmouth-report.json'),'utf8'));
  const prefix=report.scope==='flat-and-authored-stairs'?'c4-final':'c4-flat';
  report.archives={core:{sha256:hash(coreTar),bytes:readFileSync(coreTar).length},revival:{sha256:hash(ownTar),bytes:readFileSync(ownTar).length}};
  writeFileSync(join(evidenceRoot,`${prefix}-installed.json`),JSON.stringify(report,null,2)+'\n');
  for(const [from,suffix] of [['hellmouth-snapshots.json','snapshots'],['hellmouth-scenario-save.json','save'],['hellmouth-commands.json','commands']])
    copyFileSync(join(consumer,from),join(evidenceRoot,`${prefix}-${suffix}.json`));
  if(existsSync(join(consumer,'hellmouth-stair-save.json')))copyFileSync(join(consumer,'hellmouth-stair-save.json'),join(evidenceRoot,`${prefix}-stair-save.json`));
  if(finalGeometry) {
    copyFileSync(join(root,'tools/migration/sliding-scenario.mjs'),join(consumer,'sliding-scenario.mjs'));
    copyFileSync(join(root,'source/evidence/c4-final-commands.json'),join(consumer,'c4-final-commands.json'));
    console.log(run(process.execPath,['installed-hellmouth.mjs','--sliding','--recipe','c4-final-commands.json','--reference-snapshots','hellmouth-snapshots.json'],consumer).trim());
    const slidingReport=JSON.parse(readFileSync(join(consumer,'c5-sliding-report.json'),'utf8'));
    slidingReport.archives=report.archives;
    writeFileSync(join(evidenceRoot,'c5-sliding-installed.json'),JSON.stringify(slidingReport,null,2)+'\n');
    copyFileSync(join(consumer,'c5-sliding-snapshots.json'),join(evidenceRoot,'c5-sliding-snapshots.json'));
    copyFileSync(join(consumer,'c5-phone-producer.json'),join(evidenceRoot,'c5-phone-producer.json'));
    copyFileSync(join(consumer,'c5-sliding-final-save.json'),join(evidenceRoot,'c5-sliding-final-save.json'));
  }
}
const proof = JSON.parse(readFileSync(join(consumer,'proof-report.json'),'utf8'));
const evidence = {...proof,toolchain:{node:process.version,npm:npm(['--version'],root).trim()},archives:{core:{sha256:hash(coreTar),bytes:readFileSync(coreTar).length},revival:{sha256:hash(ownTar),bytes:readFileSync(ownTar).length}},
  regressions:JSON.parse(readFileSync(join(consumer,'regression-report.json'),'utf8')),
  provenance:{source:provenance.source,fileCount:provenance.files.length,manifestExports:Object.keys(manifest.exports)},sourceMutation:'Donor Git objects read only; packing used a separate task-owned clone.',limitations:['Semantic fixture, not accepted production geometry/art.', 'Selected first-slice/no-ambient story profile only.', 'No complete campaign combat/resource/clock proof or persistent disk store.']};
writeFileSync(join(evidenceRoot,'c3-installed.json'),JSON.stringify(evidence,null,2)+'\n');
copyFileSync(join(stage,'package.json'),join(evidenceRoot,'nautilus-core-manifest.json'));
copyFileSync(join(stage,'package-provenance.json'),join(evidenceRoot,'nautilus-core-provenance.json'));
const retainedArchives = join(root,'tmp',`installed-archives-${basename(task)}`);
mkdirSync(retainedArchives,{recursive:true});
copyFileSync(coreTar,join(retainedArchives,basename(coreTar)));
copyFileSync(ownTar,join(retainedArchives,basename(ownTar)));
// Keep the small exact archives in ignored task output for deliberate replay;
// remove disposable installed packages and the large source materialization.
for (const path of [consumer,snapshot,join(task,'npm-cache'),join(task,'unpacked-core')]) if (existsSync(path)) dispose(path);
console.log(`Recorded installed-package hashes/import evidence. Exact archives retained at ${retainedArchives}. No helper process or server remains.`);
} finally {
  for (const path of [consumer,snapshot,join(task,'npm-cache'),join(task,'unpacked-core')]) if (existsSync(path)) dispose(path);
}
