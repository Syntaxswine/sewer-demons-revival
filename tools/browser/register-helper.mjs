// Register only a live, matching task-owned preview. No daemon or restart runs.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join,dirname,sep,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const recordFile=resolve(root,option('--record')||'tmp/c5-2-helper/record.json'),owner=option('--owner');
if(!recordFile.startsWith(join(root,'tmp')+sep)||!owner||!/^[a-f0-9-]{36}$/.test(owner))throw Error('HELPER_REGISTRATION_INPUT');
const record=JSON.parse(readFileSync(recordFile)),restart=record.restart;
const health=await (await fetch(`http://127.0.0.1:${record.port}/__health`,{signal:AbortSignal.timeout(3000)})).json();
if(health.kind!=='sdr-phone-preview'||health.pid!==record.pid||health.startedAt!==record.startTime||health.expiresAt!==record.expiresAt||!restart.stopFile)throw Error('HELPER_LIVE_IDENTITY');
const audit=JSON.parse(readFileSync(restart.root+'.audit.json')),qa=restart.qaRoot?JSON.parse(readFileSync(restart.qaRoot+'.qa.json')):null;
const sources=[recordFile,'package.json','tools/browser/serve.mjs','tools/browser/packets.mjs','tools/browser/register-helper.mjs','tools/browser/build.mjs','tools/browser/build-qa.mjs','tools/browser/qa-main.mjs','tools/browser/qa.html','tests/phone-ui/browser-live.mjs',restart.root+'.audit.json',...audit.files.map(f=>join(restart.root,f.path)),...(qa?[restart.qaRoot+'.qa.json',...qa.files.map(f=>join(restart.qaRoot,f.path))]:[])].map(p=>resolve(root,p));
// CPython's Windows file APIs need extended notation for the two long license
// paths. This changes path spelling only; preserve still hashes original bytes.
const sourceFiles=[...new Set(sources)].map(p=>process.platform==='win32'&&p.length>=250&&!p.startsWith('\\\\?\\')?'\\\\?\\'+p:p);
const args=['tools/browser/serve.mjs','--port',String(record.port),'--ttl-seconds',String(restart.ttlSeconds),'--base-path',restart.basePath,'--root',relative(root,restart.root),'--record',relative(root,recordFile),'--stop-file',relative(root,restart.stopFile),...(restart.qaRoot?['--qa-root',relative(root,restart.qaRoot)]:[])];
const spec={pid:record.pid,kind:'task_owned',purpose:record.purpose,ownershipEvidence:'Live loopback health PID/start/expiry matched this task-created record immediately before registration.',owners:[owner],state:'stateless',sourceFiles,ports:[record.port],expiresAt:record.expiresAt,helperDirectory:dirname(restart.stopFile),stop:{method:'stop_file',path:restart.stopFile},
  restart:{cwd:root,executable:record.executable,args,dependencies:['Node24.15.0 (built-in modules); Python helper lifecycle utility'],inputs:[{productionPacketSHA256:audit.siteSHA256},...(qa?[{qaPacketSHA256:qa.packetSHA256}]:[])],outputs:[recordFile],pendingWork:'Bounded local actual-browser QA; stop afterward. Browser memory is separate from this stateless file server.',secretReferences:[]}};
const specFile=join(dirname(recordFile),'spec.json');writeFileSync(specFile,JSON.stringify(spec,null,2)+'\n');
const utility=option('--utility');if(!utility)throw Error('Supply --utility PATH to the configured helper lifecycle cleanup.py.');
const raw=execFileSync(option('--python')||'python',[utility,'register',specFile],{windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024}),entry=JSON.parse(raw);
// Windows FILETIME exceeds Number.MAX_SAFE_INTEGER. Preserve the utility's
// exact JSON bytes and print that identity as a decimal string, never a float.
writeFileSync(join(dirname(recordFile),'registration.json'),raw);
const creationFiletime=raw.match(/"creationFiletime"\s*:\s*(\d+)/)?.[1];if(!creationFiletime)throw Error('HELPER_CREATION_IDENTITY');
console.log(JSON.stringify({id:entry.id,process:{pid:entry.process.pid,creationFiletime,executable:entry.process.executable},ports:entry.ports,expiresAt:entry.expiresAt,restartRecord:entry.restartRecord},null,2));
