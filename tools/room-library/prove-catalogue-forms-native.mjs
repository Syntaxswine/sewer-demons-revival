// Offline, owned, finite public-package proof. No server or source checkout imports.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const args=process.argv.slice(2);assert.ok(args.length===3&&args[0]==='--core-archive'&&args[2]==='--first','Use --core-archive PATH --first.');
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),core=realpathSync(resolve(args[1])),hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(readFileSync(core)),'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'c614-catalogue-forms-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-catalogue-forms-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const children=[];
const run=(args,cwd)=>{const started=new Date().toISOString(),r=spawnSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:120_000});children.push({pid:r.pid,executable:process.execPath,owner:'Coder C6.14',purpose:args[0].endsWith('npm-cli.js')?'Finite offline package command':'Finite actual installed LAF replay',started,ended:new Date().toISOString(),status:r.status,signal:r.signal??null});if(r.error||r.status!==0){writeFileSync(join(task,'failure.txt'),String(r.stderr||r.error?.message));throw r.error??new Error(r.stderr);}return r.stdout;};
const npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(p){assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const n of readdirSync(p))noLinks(join(p,n));}
function dispose(p){if(!existsSync(p))return;assert.equal(realpathSync(p),p);assert.ok(p.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(p)));noLinks(p);rmSync(p,{recursive:true});}
try{
  const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const gameFiles=list.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path);assert.ok(source.startsWith(root+sep));assert.equal(realpathSync(source),source);const b=readFileSync(source),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);return{path:f.path,bytes:b.length,sha256:hash(b)};});
  assert.ok(!gameFiles.some(f=>/^(?:tools|tests|art-source)\/|^assets\/room-archetypes\/|^source\/room-library\/(?:evidence|fixtures)\//.test(f.path)));
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],gameTar=join(archives,packed.filename),coreTar=join(archives,'nautilus-engine-core-0.10.0.tgz');copyFileSync(core,coreTar);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'catalogue-forms-native-public-proof',private:true,type:'module'}));npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',coreTar,gameTar],consumer);
  const coreMetadata=['package.json','package-provenance.json'].map(path=>{const b=execFileSync('tar',['-xOf',coreTar,'package/'+path],{windowsHide:true,maxBuffer:4_000_000,timeout:30000});return{path,bytes:b.length,sha256:hash(b)};});
  writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({gameFiles,coreMetadata}));
  const proofSources=['catalogue-forms-native-consumer.mjs','catalogue-forms-native-first.mjs','catalogue-form-native-audit.mjs','gallery-matrix-geometry.mjs','placement-matrix-geometry.mjs','prove-catalogue-forms-native.mjs'].map(name=>{const source=join(root,'tools/room-library',name),b=readFileSync(source);copyFileSync(source,join(replay,name));if(name!=='prove-catalogue-forms-native.mjs')copyFileSync(source,join(consumer,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const inputs=['package.json','proof-input.json'].map(name=>{const b=readFileSync(join(consumer,name));copyFileSync(join(consumer,name),join(replay,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const archivesManifest=[{path:'../archives/'+basename(coreTar),sha256:hash(readFileSync(coreTar))},{path:'../archives/'+basename(gameTar),sha256:hash(readFileSync(gameTar))}];
  writeFileSync(join(replay,'manifest.json'),JSON.stringify({scope:'Owned deliberate restart record. No automatic replay.',node:process.version,archives:archivesManifest,proofSources,inputs,restart:{workingDirectory:'Fresh owned consumer outside every source ancestry',prepare:'Verify all hashes, copy retained package.json/proof-input.json and every recorded consumer/scenario/fixture script.',install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<retained core archive>','<retained game archive>'],launch:['node','catalogue-forms-native-consumer.mjs'],endCondition:'Process exits; preserve outputs then remove owned consumer/cache.'}},null,2)+'\n');
  console.log(run(['catalogue-forms-native-consumer.mjs'],consumer).trim());
  for(const name of ['definition.json','checkpoint.json','contact-checkpoint.json','report.json']){
    const source=join(consumer,name),out=join(task,name);copyFileSync(source,out);const reference=join(root,'source/room-library/evidence/catalogue-forms-native-laf-first',name);if(existsSync(reference))assert.deepEqual(readFileSync(out),readFileSync(reference),'First native LAF artifact drift: '+name);
  }
  const report=JSON.parse(readFileSync(join(consumer,'public-proof.json')));report.archives={core:{path:'archives/'+basename(coreTar),bytes:readFileSync(coreTar).length,sha256:hash(readFileSync(coreTar))},game:{path:'archives/'+basename(gameTar),bytes:readFileSync(gameTar).length,sha256:hash(readFileSync(gameTar))}};report.gamePayload=gameFiles;report.proofSources=proofSources;report.toolchain={node:process.version,npm:npm(['--version'],consumer).trim()};writeFileSync(join(task,'public-proof.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({proofDirectory:task,archives:report.archives}));
}finally{for(const p of[consumer,stage,cache])dispose(p);writeFileSync(join(task,'cleanup.json'),JSON.stringify({owner:'Coder C6.14',retainedHelpers:0,portsOpened:[],children,disposed:[consumer,stage,cache].map(path=>({path,absent:!existsSync(path)})),endCondition:'Each hidden child exited or timed out; temporary consumer/stage/cache disposed. No server.'},null,2)+'\n');}
