// Loopback-only static preview. GET/HEAD, finite lifetime, graceful owned stop.
import http from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,realpathSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const folder=realpathSync(resolve(root,option('--root')||'dist/hellmouth-playtest')),ttl=Number(option('--ttl-seconds')||900),port=Number(option('--port')??4174),basePath=option('--base-path')||'/';
const audit=JSON.parse(readFileSync(folder+'.audit.json')),qa=option('--qa-root')?realpathSync(resolve(root,option('--qa-root'))):null;
const stopFile=option('--stop-file')?resolve(root,option('--stop-file')):null,recordFile=resolve(root,option('--record')||'tmp/c5-preview-helper.json');
if(!folder.startsWith(realpathSync(root)+sep)||audit.kind!=='sdr-phone-build'||!Number.isFinite(ttl)||ttl<1||ttl>86400||!Number.isInteger(port)||port<0||port>65535||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(basePath)||!recordFile.startsWith(join(root,'tmp')+sep)||stopFile&&(!stopFile.startsWith(join(root,'tmp')+sep)||existsSync(stopFile)))throw Error('PREVIEW_CONFIGURATION');
const mounts=[{prefix:basePath,folder,files:new Set()}];
if(qa){const report=JSON.parse(readFileSync(qa+'.qa.json'));if(!qa.startsWith(realpathSync(root)+sep)||qa===folder||report.kind!=='sdr-phone-qa'||report.productionPacketSHA256!==audit.siteSHA256)throw Error('QA_PACKET_IDENTITY');for(const file of report.files){const bytes=readFileSync(join(qa,file.path));if(bytes.length!==file.bytes||createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('QA_PAYLOAD_IDENTITY');}mounts.unshift({prefix:basePath+'__qa/',folder:qa,files:new Set()});}
for(const mount of mounts){const walk=path=>{for(const entry of readdirSync(path,{withFileTypes:true})){const file=join(path,entry.name);if(entry.isSymbolicLink())throw Error('PREVIEW_SYMLINK');if(entry.isDirectory())walk(file);else mount.files.add(realpathSync(file));}};walk(mount.folder);}
const startedAt=new Date().toISOString(),expiresAt=new Date(Date.now()+ttl*1000).toISOString(),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.css':'text/css; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
let stopping=false,timer,killTimer,stopPoll;
const server=http.createServer((request,response)=>{
  response.setHeader('Cache-Control','no-store');response.setHeader('X-Content-Type-Options','nosniff');
  try {
    if(!['GET','HEAD'].includes(request.method)){response.writeHead(405);response.end();return;}
    const url=new URL(request.url,'http://127.0.0.1');
    if(url.pathname==='/__health'){response.setHeader('Content-Type','application/json');response.end(JSON.stringify({kind:'sdr-phone-preview',pid:process.pid,startedAt,expiresAt}));return;}
    const mount=mounts.find(item=>url.pathname.startsWith(item.prefix));if(!mount){response.writeHead(404);response.end('Not found');return;}
    const path='/'+decodeURIComponent(url.pathname.slice(mount.prefix.length)),file=resolve(mount.folder,'.'+(path==='/'?'/index.html':path));
    if(!file.startsWith(mount.folder+sep)||!mount.files.has(file)){response.writeHead(404);response.end('Not found');return;}
    response.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');const bytes=readFileSync(file);response.setHeader('Content-Length',bytes.length);response.writeHead(200);response.end(request.method==='HEAD'?undefined:bytes);
  }catch{response.writeHead(400);response.end('Invalid request');}
});
function stop(reason) {
  if(stopping)return;stopping=true;clearTimeout(timer);clearInterval(stopPoll);server.close(()=>{clearTimeout(killTimer);console.log(JSON.stringify({stopped:true,reason,pid:process.pid}));});server.closeIdleConnections();killTimer=setTimeout(()=>server.closeAllConnections(),2000);killTimer.unref();
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>stop(signal));
server.listen(port,'127.0.0.1',()=>{
  const address=server.address(),record={owner:'Sewer Demons Revival Coder C5',purpose:'loopback phone renderer/playtest review',pid:process.pid,executable:process.execPath,workingDirectory:root,port:address.port,startTime:startedAt,expiresAt,stopMethod:stopFile?'stop-file, SIGINT/SIGTERM or automatic deadline':'SIGINT/SIGTERM or automatic deadline',restart:{script:'tools/browser/serve.mjs',root:folder,qaRoot:qa,ttlSeconds:ttl,port:address.port,basePath,stopFile,recordFile}};
  mkdirSync(dirname(recordFile),{recursive:true});writeFileSync(recordFile,JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify({url:`http://127.0.0.1:${address.port}${basePath}`,qaURL:qa?`http://127.0.0.1:${address.port}${basePath}__qa/`:null,pid:process.pid,expiresAt,root:folder}));timer=setTimeout(()=>stop('automatic deadline'),ttl*1000);if(stopFile)stopPoll=setInterval(()=>{if(existsSync(stopFile))stop('registered stop file');},500);
});
