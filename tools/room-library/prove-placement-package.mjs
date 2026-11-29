// Offline pure public-package proof. Finite owned children, no server/SDK.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
assert.deepEqual(process.argv.slice(2),['--first'],'Use --first; the broader seed matrix is not implemented here.');
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'c610-placement-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-placement-public-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const hash=b=>createHash('sha256').update(b).digest('hex'),npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>{try{return execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:120_000});}catch(error){writeFileSync(join(task,'failure.txt'),String(error.stderr||error.message));throw error;}},npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(path){assert.equal(lstatSync(path).isSymbolicLink(),false);if(lstatSync(path).isDirectory())for(const n of readdirSync(path))noLinks(join(path,n));}
function dispose(path){if(!existsSync(path))return;assert.equal(realpathSync(path),path);assert.ok(path.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(path)));noLinks(path);rmSync(path,{recursive:true});}
try{
  const listed=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const files=listed.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path);assert.ok(source.startsWith(root+sep));assert.equal(realpathSync(source),source);const b=readFileSync(source),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);return{path:f.path,bytes:b.length,sha256:hash(b)};});
  assert.ok(!files.some(f=>/^(?:tools|tests|art-source)\/|^assets\/room-archetypes\/|^assets\/illustrations\/|^source\/room-library\/(?:evidence|fixtures)\//.test(f.path)));
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'l3-placement-sdk-free-proof',private:true,type:'module'}));npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
  writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({files}));
  const proofSources=['placement-package-consumer.mjs','placement-first.mjs','prove-placement-package.mjs'].map(name=>{const path=join(root,'tools/room-library',name),b=readFileSync(path);copyFileSync(path,join(replay,name));if(name!=='prove-placement-package.mjs')copyFileSync(path,join(consumer,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  const inputs=['package.json','proof-input.json'].map(name=>{const b=readFileSync(join(consumer,name));copyFileSync(join(consumer,name),join(replay,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
  writeFileSync(join(replay,'manifest.json'),JSON.stringify({scope:'Owned deliberate restart record; no automatic replay.',node:process.version,archive:{path:'../archives/'+packed.filename,sha256:hash(readFileSync(archive))},proofSources,inputs,restart:{workingDirectory:'Fresh owned consumer outside source ancestry',prepare:'Verify hashes; copy retained package.json/proof-input.json, placement-package-consumer.mjs and placement-first.mjs.',install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<retained game archive>'],launch:['node','placement-package-consumer.mjs'],endCondition:'Finite process exits; preserve outputs then remove owned consumer/cache.'}},null,2)+'\n');
  console.log(run(['placement-package-consumer.mjs'],consumer).trim());
  for(const name of ['placement.json','example-report.json']){copyFileSync(join(consumer,name),join(task,name));const reference=join(root,'source/room-library/evidence/l3-placement-first',name);if(existsSync(reference))assert.deepEqual(readFileSync(join(task,name)),readFileSync(reference),'First placement artifact drift: '+name);}
  const report=JSON.parse(readFileSync(join(consumer,'proof.json')));report.archive={path:'archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:hash(readFileSync(archive))};report.gamePayload=files;report.proofSources=proofSources;report.toolchain={node:process.version,npm:npm(['--version'],consumer).trim()};writeFileSync(join(task,'proof.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({proofDirectory:task,archive:report.archive}));
}finally{for(const path of[consumer,stage,cache])dispose(path);}
