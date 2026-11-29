/** Offline public package proof. Foreground only; preserves replay/archive/report. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {loadFixedRoomSetPacket} from './room-set-input.mjs';
import {createRoomSetReportV2} from 'sewer-demons-revival/room-review/room-set-report-v2';
import {createRoomSetReport} from 'sewer-demons-revival/room-review/room-set-report';
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===2&&args[0]==='--commit'&&/^[0-9a-f]{40}$/.test(args[1]),'Use prove-room-set-report-v2.mjs [--commit FULL_SHA].');
const sourceCommit=args[1]??null;
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),sha=x=>createHash('sha256').update(x).digest('hex');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);assert.equal(lstatSync(parent).isSymbolicLink(),false);
const task=mkdtempSync(join(parent,'u45-r3-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const tempRoot=realpathSync(tmpdir()),isolated=mkdtempSync(join(tempRoot,'sdr-room-report-r3-'));
assert.ok(!isolated.startsWith(root+sep)&&isolated.startsWith(tempRoot+sep));
const stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:120_000});
const npm=(args,cwd)=>run([npmCli,...args],cwd);
const git=(args,encoding='utf8')=>execFileSync('git',args,{cwd:root,env:{...env,GIT_OPTIONAL_LOCKS:'0'},encoding,windowsHide:true,maxBuffer:16_000_000,timeout:30_000});
let preserved=false,success=false;
const noLinks=p=>{assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const name of readdirSync(p))noLinks(join(p,name));};
try{
 if(sourceCommit){assert.equal(git(['rev-parse','HEAD']).trim(),sourceCommit,'Fixed proof must use the clean offered worktree.');assert.equal(git(['status','--porcelain']),'','Commit or preserve all task changes before fixed-Git proof.');}
 const list=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
 const payload=list.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path),target=resolve(stage,f.path);assert.ok(source.startsWith(root+sep)&&target.startsWith(stage+sep));assert.equal(realpathSync(source),source);const bytes=sourceCommit?git(['show',sourceCommit+':'+f.path],null):readFileSync(source);assert.ok(Buffer.isBuffer(bytes),'Keep raw Git/binary payload bytes.');mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);return{path:f.path,bytes:bytes.length,sha256:sha(bytes)};});
 const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
 const fixed=loadFixedRoomSetPacket(),current=createRoomSetReportV2(fixed.packet),old=createRoomSetReport(fixed.packet);assert.ok(current.ok&&old.ok);
 const input={packetText:fixed.text,payload,expectedV2:current.pack.files.map(({text,...f})=>f),expectedV1:old.pack.files.map(({text,...f})=>f)};
 writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'room-report-v2-public-proof',private:true,type:'module'}));
 writeFileSync(join(consumer,'proof-input.json'),JSON.stringify(input));
 for(const name of ['room-set-report-v2-installed.mjs','prove-room-set-report-v2.mjs'])copyFileSync(join(root,'tools/room-review',name),join(replay,name));
 for(const name of ['package.json','proof-input.json'])copyFileSync(join(consumer,name),join(replay,name));
 copyFileSync(join(replay,'room-set-report-v2-installed.mjs'),join(consumer,'room-set-report-v2-installed.mjs'));
 writeFileSync(join(replay,'restart.json'),JSON.stringify({automatic:false,node:process.version,sourceCommit,archive:{path:'../archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:sha(readFileSync(archive))},cwd:'Create a fresh disposable consumer outside all source ancestry.',inputs:['package.json','proof-input.json','room-set-report-v2-installed.mjs'],install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps','<verified archive>'],launch:['node','room-set-report-v2-installed.mjs'],endCondition:'Foreground proof exits; preserve report, then remove only the owned consumer/cache. No server.'},null,2)+'\n');preserved=true;
 npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
 console.log(run(['room-set-report-v2-installed.mjs'],consumer).trim());copyFileSync(join(consumer,'public-report.json'),join(task,'public-report.json'));
 writeFileSync(join(task,'archive.json'),JSON.stringify({path:'archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:sha(readFileSync(archive)),sourceCommit,scope:sourceCommit?'Every packaged payload was read from the exact Git object, bypassing checkout EOL conversion.':'Working-payload preflight; repeat with --commit before claiming fixed-Git identity.'},null,2)+'\n');success=true;
}catch(error){writeFileSync(join(task,'failure.txt'),String(error.stderr||error.stack||error));throw error;}
finally{
 if(preserved&&success){assert.equal(realpathSync(isolated),isolated);assert.ok(isolated.startsWith(tempRoot+sep)&&basename(isolated).startsWith('sdr-room-report-r3-'));noLinks(isolated);rmSync(isolated,{recursive:true});assert.equal(existsSync(isolated),false);}
 writeFileSync(join(task,'cleanup.json'),JSON.stringify({success,ownedDisposableDirectory:isolated,removed:!existsSync(isolated),reason:success?'Foreground proof finished; exact replay/archive/report preserved.':'Failed data preserved for investigation; no background helper was launched.',serverOrWatcherCreated:false},null,2)+'\n');
 console.log(JSON.stringify({proofDirectory:task,success,consumerRemoved:!existsSync(isolated)}));
}
