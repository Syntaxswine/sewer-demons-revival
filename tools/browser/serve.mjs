// Loopback-only static preview. GET/HEAD, finite lifetime, graceful owned stop.
import http from 'node:http';
import {writeFileSync,mkdirSync,existsSync,lstatSync} from 'node:fs';
import {resolve,join,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ownedPath,disjointPaths,readPacket} from './packets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const folder=resolve(root,option('--root')||'dist/hellmouth-playtest'),ttl=Number(option('--ttl-seconds')||900),port=Number(option('--port')??4174),basePath=option('--base-path')||'/';
const qa=option('--qa-root')?resolve(root,option('--qa-root')):null;
const stopFile=option('--stop-file')?resolve(root,option('--stop-file')):null,recordFile=resolve(root,option('--record')||'tmp/c5-preview-helper.json');
if(!Number.isFinite(ttl)||ttl<1||ttl>86400||!Number.isInteger(port)||port<0||port>65535||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(basePath)||!recordFile.startsWith(join(root,'tmp')+sep)||stopFile&&(!stopFile.startsWith(join(root,'tmp')+sep)||existsSync(stopFile)))throw Error('PREVIEW_CONFIGURATION');
const production=readPacket(root,folder,'sdr-phone-build'),audit=production.audit,mounts=[{prefix:basePath,...production}];
if(qa){const packet=readPacket(root,qa,'sdr-phone-qa');for(const a of [folder,production.auditFile])for(const b of [qa,packet.auditFile])if(!disjointPaths(a,b))throw Error('QA_PACKET_OVERLAP');if(packet.audit.productionPacketSHA256!==audit.siteSHA256)throw Error('QA_PACKET_IDENTITY');mounts.unshift({prefix:basePath+'__qa/',...packet});}
// Private lifecycle files must never alias an audited packet or each other.
for(const path of [recordFile,stopFile].filter(Boolean)) {
  ownedPath(root,path);
  if(existsSync(path)&&!lstatSync(path).isFile())throw Error('PREVIEW_RECORD_FILE');
  for(const mount of mounts)for(const input of [mount.folder,mount.auditFile])if(!disjointPaths(path,input))throw Error('PREVIEW_RECORD_OVERLAP');
}
if(stopFile&&!disjointPaths(recordFile,stopFile))throw Error('PREVIEW_RECORD_OVERLAP');
const startedAt=new Date().toISOString(),expiresAt=new Date(Date.now()+ttl*1000).toISOString(),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.css':'text/css; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
let stopping=false,timer,killTimer,stopPoll;
const server=http.createServer((request,response)=>{
  response.setHeader('Cache-Control','no-store');response.setHeader('X-Content-Type-Options','nosniff');
  try {
    if(!['GET','HEAD'].includes(request.method)){response.writeHead(405);response.end();return;}
    const url=new URL(request.url,'http://127.0.0.1');
    if(url.pathname==='/__health'){response.setHeader('Content-Type','application/json');response.end(JSON.stringify({kind:'sdr-phone-preview',pid:process.pid,startedAt,expiresAt}));return;}
    const mount=mounts.find(item=>url.pathname.startsWith(item.prefix));if(!mount){response.writeHead(404);response.end('Not found');return;}
    const path=decodeURIComponent(url.pathname.slice(mount.prefix.length))||'index.html',bytes=mount.files.get(path);
    if(!bytes){response.writeHead(404);response.end('Not found');return;}
    response.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');response.setHeader('Content-Length',bytes.length);response.writeHead(200);response.end(request.method==='HEAD'?undefined:bytes);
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
