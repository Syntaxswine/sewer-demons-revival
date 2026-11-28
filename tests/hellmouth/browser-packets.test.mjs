import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createConnection} from 'node:net';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,existsSync,symlinkSync,unlinkSync,linkSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
mkdirSync(join(root,'tmp'),{recursive:true});
function fixture() {return mkdtempSync(join(root,'tmp/browser-packets-test-'));}
function write(path,bytes) {mkdirSync(dirname(path),{recursive:true});writeFileSync(path,bytes);}
function packet(folder,qa=false,productionPacketSHA256=null) {
  const content={'index.html':qa?'<!doctype html>QA':'<!doctype html>Game','main.mjs':'export const value=1;\n'};
  for(const [path,bytes] of Object.entries(content))write(join(folder,path),bytes);
  const files=Object.entries(content).map(([path,bytes])=>({path,bytes:Buffer.byteLength(bytes),sha256:sha(bytes)}));
  const audit={schemaVersion:1,kind:qa?'sdr-phone-qa':'sdr-phone-build',scope:'phone-playtest',files,totalBytes:files.reduce((n,f)=>n+f.bytes,0),[qa?'packetSHA256':'siteSHA256']:sha(JSON.stringify(files)),...(qa?{productionPacketSHA256}:{imports:{}})};
  const marker=folder+(qa?'.qa.json':'.audit.json');write(marker,JSON.stringify(audit));return {folder,marker,audit,content};
}
function amend(p,change) {change(p.audit);p.audit.totalBytes=p.audit.files.reduce((n,f)=>n+f.bytes,0);p.audit[p.audit.kind==='sdr-phone-qa'?'packetSHA256':'siteSHA256']=sha(JSON.stringify(p.audit.files));write(p.marker,JSON.stringify(p.audit));}
function refused(script,args,pattern) {
  const result=spawnSync(process.execPath,[script,...args],{cwd:root,windowsHide:true,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);assert.notEqual(result.status,0);assert.match(result.stderr,pattern);return result;
}
function linkDirectory(target,path) {symlinkSync(target,path,process.platform==='win32'?'junction':'dir');}
function serveArgs(site,qa,dir) {return ['--root',site,'--qa-root',qa,'--port','0','--ttl-seconds','15','--base-path','/sewer-demons-revival/','--record',join(dir,'helper/record.json'),'--stop-file',join(dir,'helper/stop')];}
function pair(dir) {const site=packet(join(dir,'site')),qa=packet(join(dir,'qa'),true,site.audit.siteSHA256);return {site,qa};}

test('QA CLI refuses output junctions and aliased ancestors without deleting its input or sentinel',()=>{
  const dir=fixture(),holder=join(dir,'holder'),site=packet(join(holder,'site')),sentinel=join(holder,'sentinel.txt'),out=join(dir,'out');
  write(sentinel,'keep me');write(out+'.qa.json',JSON.stringify({kind:'sdr-phone-qa'}));linkDirectory(holder,out);
  try {
    for(const target of [out,join(out,'new-qa')]) {
      refused('tools/browser/build-qa.mjs',['--site',site.folder,'--out',target],/PACKET_PATH_ALIAS/);
      assert.equal(readFileSync(sentinel,'utf8'),'keep me');assert.equal(readFileSync(join(site.folder,'index.html'),'utf8'),site.content['index.html']);
      assert.equal(existsSync(join(holder,'new-qa')),false);
    }
  }finally {unlinkSync(out);}
});

test('QA CLI refuses equal, parent and child output overlap before writing',()=>{
  const dir=fixture(),site=packet(join(dir,'site')),sentinel=join(dir,'sentinel.txt');write(sentinel,'unchanged');
  for(const out of [site.folder,dir,join(site.folder,'new-qa'),site.marker]) {
    refused('tools/browser/build-qa.mjs',['--site',site.folder,'--out',out],/BROWSER_OUTPUT_OVERLAP|BROWSER_OUTPUT_DIRECTORY/);
    assert.equal(readFileSync(sentinel,'utf8'),'unchanged');assert.equal(readFileSync(join(site.folder,'index.html'),'utf8'),site.content['index.html']);
  }
  assert.equal(existsSync(join(site.folder,'new-qa')),false);
});

test('QA and production sibling markers cannot be hard-link aliases or directory junctions',()=>{
  for(const qa of [false,true]) {
    const dir=fixture(),site=packet(join(dir,'site')),out=join(dir,'new-output'),suffix=qa?'.qa.json':'.audit.json',marker=out+suffix,sentinel=join(dir,'sentinel.json'),script=qa?'tools/browser/build-qa.mjs':'tools/browser/build.mjs',args=qa?['--site',site.folder,'--out',out]:['--out',out];
    const original=JSON.stringify({kind:qa?'sdr-phone-qa':'sdr-phone-build',sentinel:true});write(sentinel,original);linkSync(sentinel,marker);
    try {refused(script,args,/PACKET_PATH_ALIAS/);assert.equal(readFileSync(sentinel,'utf8'),original);assert.equal(existsSync(out),false);}finally {unlinkSync(marker);}
    linkDirectory(site.folder,marker);
    try {refused(script,args,/PACKET_PATH_ALIAS/);assert.equal(readFileSync(join(site.folder,'index.html'),'utf8'),site.content['index.html']);assert.equal(existsSync(out),false);}finally {unlinkSync(marker);}
  }
});

test('production CLI refuses output junctions, aliased ancestors and archive-parent overlap',()=>{
  const dir=fixture(),holder=join(dir,'holder'),out=join(dir,'out'),sentinel=join(holder,'sentinel.txt');write(sentinel,'production input survives');write(out+'.audit.json',JSON.stringify({kind:'sdr-phone-build'}));linkDirectory(holder,out);
  try {
    for(const target of [out,join(out,'new-output')])refused('tools/browser/build.mjs',['--out',target],/PACKET_PATH_ALIAS/);
    assert.equal(readFileSync(sentinel,'utf8'),'production input survives');assert.equal(existsSync(join(holder,'new-output')),false);
  }finally {unlinkSync(out);}
  const archive=join(holder,'core.tgz');write(archive,'toy archive');
  refused('tools/browser/build.mjs',['--out',holder,'--core-archive',archive],/BROWSER_OUTPUT_OVERLAP/);
  assert.equal(readFileSync(archive,'utf8'),'toy archive');assert.equal(readFileSync(sentinel,'utf8'),'production input survives');
});

test('both builders refuse nested output aliases and unowned sibling markers before retiring output',()=>{
  for(const qa of [false,true]) {
    const dir=fixture(),site=packet(join(dir,'site')),out=join(dir,'old-output'),marker=out+(qa?'.qa.json':'.audit.json'),script=qa?'tools/browser/build-qa.mjs':'tools/browser/build.mjs',args=qa?['--site',site.folder,'--out',out]:['--out',out],nested=join(out,'nested');
    write(join(out,'keep.txt'),'old output stays');write(marker,JSON.stringify({kind:qa?'sdr-phone-qa':'sdr-phone-build'}));linkDirectory(site.folder,nested);
    try {refused(script,args,/PACKET_PATH_ALIAS/);assert.equal(readFileSync(join(out,'keep.txt'),'utf8'),'old output stays');assert.equal(readFileSync(join(site.folder,'index.html'),'utf8'),site.content['index.html']);}finally {unlinkSync(nested);}
    write(marker,JSON.stringify({kind:'unrelated'}));refused(script,args,/UNOWNED_BROWSER_MARKER/);assert.equal(readFileSync(join(out,'keep.txt'),'utf8'),'old output stays');
  }
});

test('server CLI refuses extra, missing and changed payloads on either mount before listening',()=>{
  for(const qaMount of [false,true])for(const mode of ['extra','missing','hash']) {
    const dir=fixture(),{site,qa}=pair(dir),target=qaMount?qa:site;
    if(mode==='extra')write(join(target.folder,'unlisted.txt'),'never serve me');
    if(mode==='missing')unlinkSync(join(target.folder,'main.mjs'));
    if(mode==='hash')write(join(target.folder,'main.mjs'),'export const value=2;\n');
    refused('tools/browser/serve.mjs',serveArgs(site.folder,qa.folder,dir),mode==='hash'?/PACKET_PAYLOAD_IDENTITY/:/PACKET_FILE_SET/);
    assert.equal(existsSync(join(dir,'helper/record.json')),false);
  }
});

test('server CLI refuses unsafe and duplicate portable audit paths on either mount',()=>{
  for(const qaMount of [false,true])for(const path of ['../escape.txt','/absolute','C:/absolute','a\\b','a//b','./index.html','NUL.txt','trailing.','MAIN.mjs']) {
    const dir=fixture(),{site,qa}=pair(dir),target=qaMount?qa:site;
    amend(target,audit=>audit.files.push({path,bytes:0,sha256:sha('')}));
    refused('tools/browser/serve.mjs',serveArgs(site.folder,qa.folder,dir),path==='MAIN.mjs'?/PACKET_ENTRY/:/PACKET_ENTRY_PATH/);
    assert.equal(existsSync(join(dir,'helper/record.json')),false);
  }
});

test('server CLI refuses packet-root, nested and audit aliases without serving an escape',()=>{
  for(const qaMount of [false,true]) {
    const dir=fixture(),{site,qa}=pair(dir),target=qaMount?qa:site,alias=join(dir,'alias');linkDirectory(target.folder,alias);
    try {refused('tools/browser/serve.mjs',serveArgs(qaMount?site.folder:alias,qaMount?alias:qa.folder,dir),/PACKET_PATH_ALIAS/);}finally {unlinkSync(alias);}
    const nested=join(target.folder,'escape');linkDirectory(dir,nested);
    try {refused('tools/browser/serve.mjs',serveArgs(site.folder,qa.folder,dir),/PACKET_PATH_ALIAS/);}finally {unlinkSync(nested);}
    const auditAlias=join(dir,'audit-copy.json');linkSync(target.marker,auditAlias);
    try {refused('tools/browser/serve.mjs',serveArgs(site.folder,qa.folder,dir),/PACKET_PATH_ALIAS/);}finally {unlinkSync(auditAlias);}
    assert.equal(existsSync(join(dir,'helper/record.json')),false);
  }
});

function bounded(promise,ms,label) {let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),ms);})]).finally(()=>clearTimeout(timer));}
async function released(port) {
  await new Promise((accept,reject)=>{const socket=createConnection({host:'127.0.0.1',port});socket.setTimeout(1000);socket.once('error',error=>error.code==='ECONNREFUSED'?accept():reject(error));socket.once('connect',()=>{socket.destroy();reject(Error('TEST_HELPER_PORT_RETAINED'));});socket.once('timeout',()=>{socket.destroy();reject(Error('TEST_HELPER_PORT_TIMEOUT'));});});
}
test('owned bounded server serves only the verified snapshot with real prefix, MIME, GET and HEAD',async()=>{
  const dir=fixture(),{site,qa}=pair(dir),args=serveArgs(site.folder,qa.folder,dir),recordFile=join(dir,'helper/record.json'),stopFile=join(dir,'helper/stop');
  // The parent owns this exact ChildProcess handle. It runs only this test,
  // has a 15-second automatic deadline and always receives its private stop file.
  const child=spawn(process.execPath,['tools/browser/serve.mjs',...args],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let stdout='',stderr='',record,exit;child.stderr.on('data',data=>stderr+=data);const done=once(child,'exit');
  try {
    await bounded(new Promise((accept,reject)=>{child.once('error',reject);child.once('exit',()=>reject(Error('TEST_HELPER_START: '+stderr)));child.stdout.on('data',data=>{stdout+=data;if(stdout.includes('\n'))accept();});}),5000,'TEST_HELPER_START_TIMEOUT');
    record=JSON.parse(readFileSync(recordFile));assert.equal(record.pid,child.pid);assert.equal(record.executable,process.execPath);assert.equal(record.restart.basePath,'/sewer-demons-revival/');
    const base=`http://127.0.0.1:${record.port}`,get=path=>fetch(base+path,{signal:AbortSignal.timeout(3000)});
    const health=await (await get('/__health')).json();assert.equal(health.pid,child.pid);assert.equal(health.startedAt,record.startTime);assert.equal(health.expiresAt,record.expiresAt);
    for(const [prefix,p] of [['/sewer-demons-revival/',site],['/sewer-demons-revival/__qa/',qa]]) {
      const page=await get(prefix);assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/^text\/html/);assert.equal(await page.text(),p.content['index.html']);
      const module=await get(prefix+'main.mjs');assert.match(module.headers.get('content-type'),/^text\/javascript/);assert.equal(await module.text(),p.content['main.mjs']);
      const head=await fetch(base+prefix+'main.mjs',{method:'HEAD',signal:AbortSignal.timeout(3000)});assert.equal(head.status,200);assert.equal(head.headers.get('content-length'),String(Buffer.byteLength(p.content['main.mjs'])));assert.equal(await head.text(),'');
      write(join(p.folder,'main.mjs'),'changed after startup');write(join(p.folder,'unlisted.txt'),'extra after startup');
      assert.equal(await (await get(prefix+'main.mjs')).text(),p.content['main.mjs']);assert.equal((await get(prefix+'unlisted.txt')).status,404);
    }
    for(const path of ['/','/wrong/main.mjs','/sewer-demons-revival/%2e%2e%2fsite.audit.json','/sewer-demons-revival/%5cmain.mjs'])assert.equal((await get(path)).status,404);
    assert.equal((await fetch(base+'/sewer-demons-revival/',{method:'POST',signal:AbortSignal.timeout(3000)})).status,405);
  }finally {
    write(stopFile,'test complete\n');exit=await bounded(done,20000,'TEST_HELPER_EXIT_TIMEOUT');
    let releaseError;try {if(record)await released(record.port);}catch(error){releaseError=error;}
    write(join(dir,'helper/receipt.json'),JSON.stringify({owner:'browser-packets.test.mjs',purpose:'toy packet HTTP regression',pid:child.pid,startTime:record?.startTime,expiresAt:record?.expiresAt,executable:process.execPath,args,exit,port:record?.port,portReleased:!!record&&!releaseError,portCheckError:releaseError?.code,stdout,stderr},null,2)+'\n');
    if(releaseError)throw releaseError;
  }
  assert.deepEqual(exit,[0,null]);assert.match(stdout,/"stopped":true/);
});
