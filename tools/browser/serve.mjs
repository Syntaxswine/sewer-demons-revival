// Loopback-only static preview. GET/HEAD, finite lifetime, graceful owned stop.
import http from 'node:http';
import {readFileSync,writeFileSync,mkdirSync,realpathSync,readdirSync} from 'node:fs';
import {resolve,join,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const folder=realpathSync(resolve(root,option('--root')||'dist/hellmouth-playtest')),ttl=Number(option('--ttl-seconds')||900),port=Number(option('--port')??4174),basePath=option('--base-path')||'/';
if(!folder.startsWith(realpathSync(root)+sep)||JSON.parse(readFileSync(folder+'.audit.json')).kind!=='sdr-phone-build'||!Number.isFinite(ttl)||ttl<1||ttl>86400||!Number.isInteger(port)||port<0||port>65535||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(basePath))throw Error('PREVIEW_CONFIGURATION');
const files=new Set(),walk=path=>{for(const entry of readdirSync(path,{withFileTypes:true})){const file=join(path,entry.name);if(entry.isSymbolicLink())throw Error('PREVIEW_SYMLINK');if(entry.isDirectory())walk(file);else files.add(realpathSync(file));}};walk(folder);
const startedAt=new Date().toISOString(),expiresAt=new Date(Date.now()+ttl*1000).toISOString(),types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.css':'text/css; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
let stopping=false,timer,killTimer;
const server=http.createServer((request,response)=>{
  response.setHeader('Cache-Control','no-store');response.setHeader('X-Content-Type-Options','nosniff');
  try {
    if(!['GET','HEAD'].includes(request.method)){response.writeHead(405);response.end();return;}
    const url=new URL(request.url,'http://127.0.0.1');
    if(url.pathname==='/__health'){response.setHeader('Content-Type','application/json');response.end(JSON.stringify({kind:'sdr-phone-preview',pid:process.pid,startedAt,expiresAt}));return;}
    if(!url.pathname.startsWith(basePath)){response.writeHead(404);response.end('Not found');return;}
    const path='/'+decodeURIComponent(url.pathname.slice(basePath.length)),file=resolve(folder,'.'+(path==='/'?'/index.html':path));
    if(!file.startsWith(folder+sep)||!files.has(file)){response.writeHead(404);response.end('Not found');return;}
    response.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');const bytes=readFileSync(file);response.setHeader('Content-Length',bytes.length);response.writeHead(200);response.end(request.method==='HEAD'?undefined:bytes);
  }catch{response.writeHead(400);response.end('Invalid request');}
});
function stop(reason) {
  if(stopping)return;stopping=true;clearTimeout(timer);server.close(()=>{clearTimeout(killTimer);console.log(JSON.stringify({stopped:true,reason,pid:process.pid}));});server.closeIdleConnections();killTimer=setTimeout(()=>server.closeAllConnections(),2000);killTimer.unref();
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>stop(signal));
server.listen(port,'127.0.0.1',()=>{
  const address=server.address(),record={owner:'Sewer Demons Revival Coder C5',purpose:'loopback phone renderer/playtest review',pid:process.pid,executable:process.execPath,workingDirectory:root,port:address.port,startTime:startedAt,expiresAt,stopMethod:'SIGINT/SIGTERM or automatic server deadline',restart:{script:'tools/browser/serve.mjs',root:folder,ttlSeconds:ttl,port:address.port,basePath}};
  mkdirSync(join(root,'tmp'),{recursive:true});writeFileSync(join(root,'tmp/c5-preview-helper.json'),JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify({url:`http://127.0.0.1:${address.port}${basePath}`,pid:process.pid,expiresAt,root:folder}));timer=setTimeout(()=>stop('automatic deadline'),ttl*1000);
});
