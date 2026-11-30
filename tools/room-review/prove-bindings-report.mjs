/** Foreground offline public proof; archives/replay survive disposable-consumer cleanup. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===2&&args[0]==='--commit'&&/^[0-9a-f]{40}$/.test(args[1]),'Use prove-bindings-report.mjs [--commit FULL_SHA].');
const sourceCommit=args[1]??null,root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),sha=x=>createHash('sha256').update(x).digest('hex');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'u411-bindings-report-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const tempRoot=realpathSync(tmpdir()),isolated=mkdtempSync(join(tempRoot,'sdr-bindings-report-'));
assert.ok(!isolated.startsWith(root+sep)&&isolated.startsWith(tempRoot+sep));
const stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false'};
const run=(args,cwd)=>execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:300_000});
const npm=(args,cwd)=>run([npmCli,...args],cwd);
const git=(args,encoding='utf8')=>execFileSync('git',args,{cwd:root,env:{...env,GIT_OPTIONAL_LOCKS:'0'},encoding,windowsHide:true,maxBuffer:16_000_000,timeout:30_000});
const noLinks=p=>{assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const name of readdirSync(p))noLinks(join(p,name));};
let preserved=false,success=false;
try{
 let inSourceAncestry=false;try{inSourceAncestry=execFileSync('git',['rev-parse','--is-inside-work-tree'],{cwd:consumer,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:10_000}).trim()==='true';}catch(error){assert.equal(error.status,128,'Only a confirmed non-repository consumer is allowed.');}
 assert.equal(inSourceAncestry,false,'Offline consumer must be outside all Git source ancestry.');
 if(sourceCommit){assert.equal(git(['rev-parse','HEAD']).trim(),sourceCommit,'Use the clean offered worktree.');assert.equal(git(['status','--porcelain']),'','Preserve/commit all task changes before the fixed proof.');}
 const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
 const payload=list.map(f=>{
  assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));
  const source=resolve(root,f.path),target=resolve(stage,f.path);assert.ok(source.startsWith(root+sep)&&target.startsWith(stage+sep));assert.equal(realpathSync(source),source);
  const bytes=sourceCommit?git(['show',sourceCommit+':'+f.path],null):readFileSync(source);assert.ok(Buffer.isBuffer(bytes));
  mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);return {path:f.path,bytes:bytes.length,sha256:sha(bytes)};
 });
 const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
 const examplePath='docs/ui/room-review/bindings-report-first-v1.receipt.json';
 const exampleBytes=sourceCommit?git(['show',sourceCommit+':'+examplePath],null):readFileSync(join(root,examplePath));
 const reportReceipt=JSON.parse(exampleBytes.toString('utf8'));
 for(const ref of reportReceipt.resources){const path='docs/ui/room-review/bindings-report-first-v1/'+ref.path,bytes=sourceCommit?git(['show',sourceCommit+':'+path],null):readFileSync(join(root,path));assert.equal(bytes.length,ref.bytes);assert.equal(sha(bytes),ref.sha256,path);}
 const completeExamplePath='docs/ui/room-review/bindings-catalogue-model-v1/example.json';
 const completeExampleBytes=sourceCommit?git(['show',sourceCommit+':'+completeExamplePath],null):readFileSync(join(root,completeExamplePath));
 const firstExamplePath='docs/ui/room-review/bindings-model-v1/example.json';
 const firstExampleBytes=sourceCommit?git(['show',sourceCommit+':'+firstExamplePath],null):readFileSync(join(root,firstExamplePath));
 const helpers=['capture-bindings-report.mjs','bindings-report-installed.mjs','bindings-catalogue-example.mjs','bindings-model-example.mjs'];
 for(const name of [...helpers,'prove-bindings-report.mjs']){
  const path='tools/room-review/'+name,bytes=sourceCommit?git(['show',sourceCommit+':'+path],null):readFileSync(join(root,path));writeFileSync(join(replay,name),bytes);
 }
 const input={payload,expectedReport:reportReceipt,receiptSHA256:sha(exampleBytes),expectedCompleteExample:JSON.parse(completeExampleBytes.toString('utf8')),completeExampleSHA256:sha(completeExampleBytes),expectedFirstExample:JSON.parse(firstExampleBytes.toString('utf8')),firstExampleSHA256:sha(firstExampleBytes),
  helpers:helpers.map(path=>({path,sha256:sha(readFileSync(join(replay,path)))}))};
 writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'bindings-report-public-proof',private:true,type:'module'}));
 writeFileSync(join(consumer,'proof-input.json'),JSON.stringify(input));
 for(const name of ['package.json','proof-input.json'])copyFileSync(join(consumer,name),join(replay,name));
 for(const name of helpers)copyFileSync(join(replay,name),join(consumer,name));
 const archiveRecord={path:'archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:sha(readFileSync(archive)),sourceCommit,
  scope:sourceCommit?'Every packaged payload and replay input came from the exact Git object.':'Working-payload preflight; fixed-Git proof still required.'};
 writeFileSync(join(task,'archive.json'),JSON.stringify(archiveRecord,null,2)+'\n');
 writeFileSync(join(replay,'restart.json'),JSON.stringify({automatic:false,node:process.version,sourceCommit,archive:archiveRecord,
  cwd:'Create a fresh consumer outside every source ancestor.',inputs:['package.json','proof-input.json',...helpers],
  install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<verified archive>'],
  launch:['node','bindings-report-installed.mjs'],endCondition:'Foreground proof exits; preserve result then remove only owned consumer/cache/stage. No server.'},null,2)+'\n');preserved=true;
 npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
 console.log(run(['bindings-report-installed.mjs'],consumer).trim());copyFileSync(join(consumer,'public-report.json'),join(task,'public-report.json'));success=true;
}catch(error){writeFileSync(join(task,'failure.txt'),String(error.stderr||error.stack||error));throw error;}
finally{
 if(preserved){assert.equal(realpathSync(isolated),isolated);assert.ok(isolated.startsWith(tempRoot+sep)&&basename(isolated).startsWith('sdr-bindings-report-'));noLinks(isolated);rmSync(isolated,{recursive:true});assert.equal(existsSync(isolated),false);}
 writeFileSync(join(task,'cleanup.json'),JSON.stringify({success,ownedDisposableDirectory:isolated,removed:!existsSync(isolated),
  reason:preserved?'Foreground process finished; archive/replay/report or failure preserved.':'Preservation failed; inert files retained for diagnosis.',serverOrWatcherCreated:false},null,2)+'\n');
 console.log(JSON.stringify({proofDirectory:task,success,consumerRemoved:!existsSync(isolated)}));
}
