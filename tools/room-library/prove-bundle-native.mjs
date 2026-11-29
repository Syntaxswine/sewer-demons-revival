// Offline, owned, finite public-package proof. No server or source checkout imports.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const args=process.argv.slice(2);assert.ok(args.length===3&&args[0]==='--core-archive'&&['--first','--full'].includes(args[2]),'Use --core-archive PATH --first|--full.');const full=args[2]==='--full';
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),core=realpathSync(resolve(args[1])),hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(readFileSync(core)),'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'c69-bundle-native-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-bundle-native-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>{try{return execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:full?300_000:120_000});}catch(error){writeFileSync(join(task,'failure.txt'),String(error.stderr||error.message));throw error;}};
const npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(p){assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const n of readdirSync(p))noLinks(join(p,n));}
function dispose(p){if(!existsSync(p))return;assert.equal(realpathSync(p),p);assert.ok(p.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(p)));noLinks(p);rmSync(p,{recursive:true});}
try{
  const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const gameFiles=list.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path);assert.ok(source.startsWith(root+sep));assert.equal(realpathSync(source),source);const b=readFileSync(source),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);return{path:f.path,bytes:b.length,sha256:hash(b)};});
  assert.ok(!gameFiles.some(f=>/^(?:tools|tests|art-source)\/|^assets\/room-archetypes\/|^source\/room-library\/(?:evidence|fixtures)\//.test(f.path)));
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],gameTar=join(archives,packed.filename),coreTar=join(archives,'nautilus-engine-core-0.10.0.tgz');copyFileSync(core,coreTar);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'l3-bundle-native-public-proof',private:true,type:'module'}));npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',coreTar,gameTar],consumer);
  const coreMetadata=['package.json','package-provenance.json'].map(path=>{const b=execFileSync('tar',['-xOf',coreTar,'package/'+path],{windowsHide:true,maxBuffer:4_000_000,timeout:30000});return{path,bytes:b.length,sha256:hash(b)};});
  writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({gameFiles,coreMetadata}));
  const proofSources=['bundle-native-consumer.mjs','bundle-native-first.mjs','prove-bundle-native.mjs',...(full?['bundle-native-matrix.mjs','bundle-native-tolerances.mjs','bundle-test-fixtures.mjs']:[])].map(name=>{const source=join(root,'tools/room-library',name),b=readFileSync(source);copyFileSync(source,join(replay,name));if(name!=='prove-bundle-native.mjs')copyFileSync(source,join(consumer,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const inputs=['package.json','proof-input.json'].map(name=>{const b=readFileSync(join(consumer,name));copyFileSync(join(consumer,name),join(replay,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const archivesManifest=[{path:'../archives/'+basename(coreTar),sha256:hash(readFileSync(coreTar))},{path:'../archives/'+basename(gameTar),sha256:hash(readFileSync(gameTar))}];
  writeFileSync(join(replay,'manifest.json'),JSON.stringify({scope:'Owned deliberate restart record. No automatic replay.',node:process.version,archives:archivesManifest,proofSources,inputs,restart:{workingDirectory:'Fresh owned consumer outside every source ancestry',prepare:'Verify all hashes, copy retained package.json/proof-input.json and every recorded consumer/scenario/fixture script.',install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<retained core archive>','<retained game archive>'],launch:['node','bundle-native-consumer.mjs',...(full?['--full']:[])],endCondition:'Process exits; preserve outputs then remove owned consumer/cache.'}},null,2)+'\n');
  console.log(run(['bundle-native-consumer.mjs',...(full?['--full']:[])],consumer).trim());
  for(const name of ['definition.json','checkpoint.json','report.json']){
    const source=join(consumer,name),out=join(task,name);copyFileSync(source,out);const reference=join(root,'source/room-library/evidence/l3-bundle-native-first',name);if(existsSync(reference))assert.deepEqual(readFileSync(out),readFileSync(reference),'First native bundle artifact drift: '+name);
  }
  if(full){
    function preserve(directory,relative=''){for(const e of readdirSync(directory,{withFileTypes:true})){assert.equal(e.isSymbolicLink(),false);const name=(relative?relative+'/':'')+e.name,source=join(directory,e.name);if(e.isDirectory())preserve(source,name);else{const out=join(task,'matrix',name);mkdirSync(dirname(out),{recursive:true});copyFileSync(source,out);const reference=join(root,'source/room-library/evidence/l3-bundle-native-matrix',name);if(existsSync(reference))assert.deepEqual(readFileSync(out),readFileSync(reference),'Full native bundle artifact drift: '+name);}}}
    preserve(join(consumer,'matrix'));
  }
  const report=JSON.parse(readFileSync(join(consumer,'public-proof.json')));report.archives={core:{path:'archives/'+basename(coreTar),bytes:readFileSync(coreTar).length,sha256:hash(readFileSync(coreTar))},game:{path:'archives/'+basename(gameTar),bytes:readFileSync(gameTar).length,sha256:hash(readFileSync(gameTar))}};report.gamePayload=gameFiles;report.proofSources=proofSources;report.toolchain={node:process.version,npm:npm(['--version'],consumer).trim()};writeFileSync(join(task,'public-proof.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({proofDirectory:task,archives:report.archives}));
}finally{for(const p of[consumer,stage,cache])dispose(p);}
