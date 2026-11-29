// SDK-free public bundle proof, always offline and short lived. No server.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const mode=process.argv[2];assert.ok(process.argv.length===3&&['--recipe','--full'].includes(mode),'Use --recipe or --full.');
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'c68-bundle-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-bundle-public-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const hash=b=>createHash('sha256').update(b).digest('hex'),npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:120_000}),npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(p){assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const name of readdirSync(p))noLinks(join(p,name));}
function dispose(p){if(!existsSync(p))return;assert.equal(realpathSync(p),p);assert.ok(p.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(p)));noLinks(p);rmSync(p,{recursive:true});}
try{
  const listed=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const files=listed.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const p=resolve(root,f.path);assert.ok(p.startsWith(root+sep));assert.equal(realpathSync(p),p);const b=readFileSync(p),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);return{path:f.path,bytes:b.length,sha256:hash(b)};});
  assert.ok(!files.some(f=>/^(?:tools|tests|art-source)\/|^assets\/room-archetypes\/|^source\/room-library\/evidence\//.test(f.path)));
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'room-bundle-sdk-free-proof',private:true,type:'module'}));npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
  writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({mode,files}));
  const proofSources=['bundle-package-consumer.mjs','prove-bundle-package.mjs'].map(name=>{const p=join(root,'tools/room-library',name),b=readFileSync(p);copyFileSync(p,join(replay,name));if(name==='bundle-package-consumer.mjs')copyFileSync(p,join(consumer,'proof.mjs'));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const inputs=['package.json','proof-input.json'].map(name=>{const b=readFileSync(join(consumer,name));copyFileSync(join(consumer,name),join(replay,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  writeFileSync(join(replay,'manifest.json'),JSON.stringify({scope:'Owned deliberate restart record; no automatic replay',node:process.version,archive:{path:'../archives/'+packed.filename,sha256:hash(readFileSync(archive))},proofSources,inputs,restart:{workingDirectory:'Fresh task-owned consumer outside source ancestry',install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<retained game archive>'],launch:['node','proof.mjs'],prepare:'Verify all hashes; copy bundle-package-consumer.mjs as proof.mjs plus retained package.json/proof-input.json.',endCondition:'Proof exits; preserve outputs then remove owned consumer/cache.'}},null,2)+'\n');
  console.log(run(['proof.mjs'],consumer).trim());const report=JSON.parse(readFileSync(join(consumer,'proof.json'))),recipe=readFileSync(join(consumer,'recipe.json'));assert.deepEqual(recipe,readFileSync(join(root,'source/room-library/evidence/l3-bundle-interface/recipe.json')));
  if(mode==='--full'){assert.deepEqual(readFileSync(join(consumer,'bundle.json')),readFileSync(join(root,'source/room-library/evidence/l3-bundle-full/bundle.json')));copyFileSync(join(consumer,'bundle.json'),join(task,'bundle.json'));copyFileSync(join(consumer,'transforms.json'),join(task,'transforms.json'));}
  report.archive={path:'archives/'+packed.filename,sha256:hash(readFileSync(archive)),bytes:readFileSync(archive).length};report.gamePayload=files;report.proofSources=proofSources;report.toolchain={node:process.version,npm:npm(['--version'],consumer).trim()};writeFileSync(join(task,'report.json'),JSON.stringify(report,null,2)+'\n');copyFileSync(join(consumer,'recipe.json'),join(task,'recipe.json'));console.log(JSON.stringify({proofDirectory:task,archive:report.archive}));
}finally{for(const p of[consumer,stage,cache])dispose(p);}
