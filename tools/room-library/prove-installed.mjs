// Offline, short-lived proof. No server. Pack from an owned snapshot, then install
// outside source ancestry. The unchanged exact core archive is the only input.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const supplied=process.argv.slice(2),setFull=supplied.includes('--set-full'),setExample=setFull||supplied.includes('--set-example'),flags=supplied.filter(a=>['--set-example','--set-full'].includes(a)),args=supplied.filter(a=>!flags.includes(a));assert.ok(flags.length<=1&&args.length===2&&args[0]==='--core-archive','Supply --core-archive PATH, optionally --set-example (current positive compatibility) or --set-full.');
const stageArgs=setFull?['--set-full']:setExample?['--set-example']:[];
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),core=realpathSync(resolve(args[1]));
const hash=b=>createHash('sha256').update(b).digest('hex');assert.equal(hash(readFileSync(core)),'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(lstatSync(parent).isSymbolicLink(),false);assert.equal(realpathSync(parent),parent);
const task=mkdtempSync(join(parent,'c6-native-proof-')),archives=join(task,'archives');mkdirSync(archives);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-room-native-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');
assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>{try{return execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:setFull&&args[0]==='installed-consumer.mjs'?300_000:120_000});}
  catch(error){const detail=String(error.stderr||error.message);writeFileSync(join(task,'failure.txt'),detail);throw new Error('Proof child failed (exit '+error.status+'): '+detail.slice(0,3500));}};
const npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(p){assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const name of readdirSync(p))noLinks(join(p,name));}
function dispose(p){if(!existsSync(p))return;assert.equal(realpathSync(p),p);assert.ok(p.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(p)));noLinks(p);rmSync(p,{recursive:true});}
try{
  const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const gameFiles=list.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path);assert.ok(source.startsWith(root+sep));assert.equal(realpathSync(source),source);const bytes=readFileSync(source),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,bytes);return {path:f.path,bytes:bytes.length,sha256:hash(bytes)};});
  assert.ok(!gameFiles.some(f=>/^(?:tests|tools|art-source)\/|^assets\/room-archetypes\/|^source\/room-library\/(?:evidence|fixtures)\//.test(f.path)));
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],gameTar=join(archives,packed.filename),coreTar=join(archives,'nautilus-engine-core-0.10.0.tgz');copyFileSync(core,coreTar);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'room-native-installed-proof',private:true,type:'module'}));
  npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',coreTar,gameTar],consumer);
  const coreMetadata=['package.json','package-provenance.json'].map(path=>{const bytes=execFileSync('tar',['-xOf',coreTar,'package/'+path],{windowsHide:true,maxBuffer:4_000_000,timeout:30_000});return {path,bytes:bytes.length,sha256:hash(bytes)};});
  writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({gameFiles,coreMetadata}));
  const replay=join(task,'replay');mkdirSync(replay);
  const proofSources=['installed-consumer.mjs','native-scenario.mjs','native-contacts.mjs','joining-fixture.mjs','joining-scenario.mjs','form-native-scenario.mjs',...(setExample?['set-native-example.mjs']:[]),...(setFull?['set-native-full.mjs']:[]),'prove-installed.mjs'].map(name=>{
    const source=join(root,'tools/room-library',name),bytes=readFileSync(source);copyFileSync(source,join(replay,name));
    if(name!=='prove-installed.mjs')copyFileSync(source,join(consumer,name));return {path:'replay/'+name,sha256:hash(bytes),bytes:bytes.length};
  });
  const consumerInputs=['package.json','proof-input.json'].map(name=>{const source=join(consumer,name),bytes=readFileSync(source);copyFileSync(source,join(replay,name));return {path:'replay/'+name,sha256:hash(bytes),bytes:bytes.length};});
  writeFileSync(join(replay,'manifest.json'),JSON.stringify({scope:'Task-owned proof source/restart record; not game payload.',node:process.version,
    archives:[{path:'../archives/nautilus-engine-core-0.10.0.tgz',sha256:hash(readFileSync(coreTar))},{path:'../archives/'+packed.filename,sha256:hash(readFileSync(gameTar))}],proofSources,consumerInputs,
    restart:{automatic:false,workingDirectory:'Create a fresh task-owned consumer outside every source ancestry.',
      verify:'Verify retained archive, proof-source and consumer-input hashes before use.',
      prepare:'Copy package.json, proof-input.json and all replay scripts except prove-installed.mjs into that fresh consumer.',
      install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<absolute retained core archive>','<absolute retained game archive>'],
      launch:['node','installed-consumer.mjs',...stageArgs],endCondition:'Proof exits; preserve outputs, then remove the owned consumer/cache.',
      sourceRerun:{workingDirectory:'Exact offered source checkout, not this replay folder.',launch:['node','tools/room-library/prove-installed.mjs','--core-archive','<absolute retained core archive>',...stageArgs]}}
  },null,2)+'\n');
  console.log(run(['installed-consumer.mjs',...stageArgs],consumer).trim());
  for(const name of ['native-evidence.json','native-definition.json','native-contact-evidence.json','joining-checkpoints.json','joining-report.json','form-native-checkpoints.json','form-native-pilot.json','installed-report.json'])copyFileSync(join(consumer,name),join(task,name));
  if(setExample)for(const name of ['set-identity.json','set-example-checkpoints.json','set-current-report.json'])copyFileSync(join(consumer,name),join(task,name));
  const fullFiles=setFull?['set-full-report.json',...Array.from({length:6},(_,i)=>['set-form-'+i+'-checkpoints.json','set-form-'+i+'-report.json']).flat()]:[];
  for(const name of fullFiles)copyFileSync(join(consumer,name),join(task,name));
  for(const [produced,saved]of [['native-evidence.json','early-query.json'],['native-definition.json','early-definition.json'],['native-contact-evidence.json','contacts.json']]){
    const reference=join(root,'source/room-library/evidence/a5-native',saved);
    if(existsSync(reference))assert.equal(hash(readFileSync(join(task,produced))),hash(readFileSync(reference)),'Committed native checkpoint drift: '+saved);
  }
  for(const [produced,saved]of [['joining-checkpoints.json','checkpoints.json'],['joining-report.json','report.json']]){
    const reference=join(root,'source/room-library/evidence/a5-join-fixture',saved);
    if(existsSync(reference))assert.equal(hash(readFileSync(join(task,produced))),hash(readFileSync(reference)),'Committed TEST ONLY joining fixture drift: '+saved);
  }
  for(const [produced,saved]of [['form-native-checkpoints.json','checkpoints.json'],['form-native-pilot.json','report.json']]){
    const reference=join(root,'source/room-library/evidence/a5-sump-native',saved);
    if(existsSync(reference))assert.equal(hash(readFileSync(join(task,produced))),hash(readFileSync(reference)),'Committed Sump pilot drift: '+saved);
  }
  // Only the two positive first-stage artifacts can replay against this stage.
  // Its historical pending-form report belongs to the retained early archive.
  if(setExample)for(const [produced,saved]of [['set-identity.json','set-identity.json'],['set-example-checkpoints.json','checkpoints.json']]){
    const reference=join(root,'source/room-library/evidence/native-set-interface',saved);
    if(existsSync(reference))assert.equal(hash(readFileSync(join(task,produced))),hash(readFileSync(reference)),'Committed first native-set example drift: '+saved);
  }
  for(const name of [...fullFiles,...(setFull?['set-current-report.json']:[])]){
    const reference=join(root,'source/room-library/evidence/native-set-full',name);
    if(existsSync(reference))assert.equal(hash(readFileSync(join(task,name))),hash(readFileSync(reference)),'Committed complete per-form native evidence drift: '+name);
  }
  const report=JSON.parse(readFileSync(join(task,'installed-report.json'),'utf8'));
  report.archives={core:{path:'archives/'+basename(coreTar),sha256:hash(readFileSync(coreTar)),bytes:readFileSync(coreTar).length},game:{path:'archives/'+basename(gameTar),sha256:hash(readFileSync(gameTar)),bytes:readFileSync(gameTar).length}};
  report.gamePayload=gameFiles;report.proofSources=proofSources;report.toolchain={node:process.version,npm:npm(['--version'],consumer).trim()};
  writeFileSync(join(task,'installed-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({proofDirectory:task,archives:report.archives}));
}finally{for(const p of [consumer,stage,cache])dispose(p);}
