/** Foreground offline proof. Exact archives/replay survive disposable cleanup. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===2&&args[0]==='--commit'&&/^[0-9a-f]{40}$/.test(args[1]),'Use prove-catalogue-complete.mjs [--commit FULL_SHA].');
const sourceCommit=args[1]??null,root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),sha=x=>createHash('sha256').update(x).digest('hex');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'u48-catalogue-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const tempRoot=realpathSync(tmpdir()),isolated=mkdtempSync(join(tempRoot,'sdr-catalogue-complete-'));assert.ok(!isolated.startsWith(root+sep)&&isolated.startsWith(tempRoot+sep));
const stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:120_000});
const npm=(args,cwd)=>run([npmCli,...args],cwd);
const git=(args,encoding='utf8')=>execFileSync('git',args,{cwd:root,env:{...env,GIT_OPTIONAL_LOCKS:'0'},encoding,windowsHide:true,maxBuffer:16_000_000,timeout:30_000});
const source=path=>sourceCommit?git(['show',sourceCommit+':'+path],null):readFileSync(join(root,path));
const noLinks=p=>{assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const name of readdirSync(p))noLinks(join(p,name));};
let preserved=false,success=false;
try{
 if(sourceCommit){assert.equal(git(['rev-parse','HEAD']).trim(),sourceCommit);assert.equal(git(['status','--porcelain']),'','Fixed proof requires a clean task checkout.');}
 const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
 const payload=list.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const original=resolve(root,f.path),target=resolve(stage,f.path);assert.ok(original.startsWith(root+sep)&&target.startsWith(stage+sep));assert.equal(realpathSync(original),original);const bytes=source(f.path);assert.ok(Buffer.isBuffer(bytes));mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);return {path:f.path,bytes:bytes.length,sha256:sha(bytes)};});
 const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
 const receiptPath='docs/ui/room-review/catalogue-report-complete-v1.receipt.json',receiptBytes=source(receiptPath);
 const helpers=['catalogue-complete-build.mjs','catalogue-complete-installed.mjs'];
 for(const name of [...helpers,'prove-catalogue-complete.mjs'])writeFileSync(join(replay,name),source('tools/room-review/'+name));
 const input={payload,expectedReceipt:JSON.parse(receiptBytes.toString('utf8')),receiptSHA256:sha(receiptBytes),helpers:helpers.map(path=>({path,sha256:sha(readFileSync(join(replay,path)))}))};
 writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'catalogue-complete-public-proof',private:true,type:'module'}));writeFileSync(join(consumer,'proof-input.json'),JSON.stringify(input));
 for(const name of ['package.json','proof-input.json'])copyFileSync(join(consumer,name),join(replay,name));for(const name of helpers)copyFileSync(join(replay,name),join(consumer,name));
 const archiveRecord={path:'archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:sha(readFileSync(archive)),sourceCommit,scope:sourceCommit?'All payload/replay inputs from exact Git objects.':'Working-payload preflight; fixed-Git proof still required.'};
 writeFileSync(join(task,'archive.json'),JSON.stringify(archiveRecord,null,2)+'\n');
 writeFileSync(join(replay,'restart.json'),JSON.stringify({automatic:false,node:process.version,sourceCommit,archive:archiveRecord,cwd:'Fresh consumer outside every source ancestor.',inputs:['package.json','proof-input.json',...helpers],install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<verified archive>'],launch:['node','catalogue-complete-installed.mjs'],endCondition:'Foreground proof exits; preserve reports then remove owned consumer/cache/stage. No server.'},null,2)+'\n');preserved=true;
 npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
 console.log(run(['catalogue-complete-installed.mjs'],consumer).trim());copyFileSync(join(consumer,'public-report.json'),join(task,'public-report.json'));success=true;
}catch(error){writeFileSync(join(task,'failure.txt'),String(error.stderr||error.stack||error));throw error;}
finally{
 if(preserved){assert.equal(realpathSync(isolated),isolated);assert.ok(isolated.startsWith(tempRoot+sep)&&basename(isolated).startsWith('sdr-catalogue-complete-'));noLinks(isolated);rmSync(isolated,{recursive:true});assert.equal(existsSync(isolated),false);}
 writeFileSync(join(task,'cleanup.json'),JSON.stringify({success,ownedDisposableDirectory:isolated,removed:!existsSync(isolated),reason:preserved?'Foreground finished; archive/replay/report or failure preserved.':'Preservation failed; inert files retained.',serverOrWatcherCreated:false},null,2)+'\n');
 console.log(JSON.stringify({proofDirectory:task,success,consumerRemoved:!existsSync(isolated)}));
}
