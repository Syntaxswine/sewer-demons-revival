// Outside-ancestry consumer. All complete outputs are actually regenerated.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,mkdirSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire,registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
const root=realpathSync(process.cwd()),input=JSON.parse(readFileSync('proof-input.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex'),game=join(root,'node_modules/sewer-demons-revival');
function files(dir,p=''){return readdirSync(join(dir,p),{withFileTypes:true}).flatMap(e=>{const path=p?p+'/'+e.name:e.name;assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?files(dir,path):[path];});}
assert.deepEqual(files(game).sort(),input.gameFiles.map(f=>f.path).sort());
for(const f of input.gameFiles){const b=readFileSync(join(game,f.path));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
const require=createRequire(import.meta.url);
for(const name of['@nautilus-engine/core','@nautilus-engine/renderer','three'])assert.throws(()=>require.resolve(name));
assert.equal(globalThis.document,undefined);assert.equal(globalThis.window,undefined);
const resolutions=new Set();registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const path=realpathSync(fileURLToPath(result.url));assert.ok(path.startsWith(root+sep));if(path.startsWith(game+sep))assert.ok(path.startsWith(join(game,'packages/mesh-repair')+sep));resolutions.add(relative(root,path).replaceAll('\\','/'));}return result;}});
const api=await import('sewer-demons-revival/mesh-repair');
const {loadFullInputs}=await import('./full-inputs.mjs'),{fullPacket}=await import('./full-packet.mjs');
const fixtures=loadFullInputs(join(root,'evidence')),refs=new Map(input.references.map(f=>[f.path,f]));
mkdirSync('outputs');const start=performance.now(),cpu=process.cpuUsage(),written=[];
const index=await fullPacket(fixtures,async(path,text)=>{
 const ref=refs.get(path);assert.ok(ref,path);assert.equal(Buffer.byteLength(text),ref.bytes);assert.equal(sha(text),ref.sha256,path);
 writeFileSync(join('outputs',path),text,{flag:'wx'});written.push(path);
});
const text=api.encodeRepairValue(index)+'\n',indexRef=refs.get('index.json');assert.equal(sha(text),indexRef.sha256);assert.equal(Buffer.byteLength(text),indexRef.bytes);writeFileSync('outputs/index.json',text,{flag:'wx'});written.push('index.json');assert.deepEqual(written.sort(),[...refs.keys()].sort());
const report={schemaVersion:1,profile:'mesh-repair-full-public-consumer-v1',strictAllReferences:true,summary:index.summary,outputs:input.references,gamePayloads:input.gameFiles.length,resolutions:[...resolutions].sort(),sdkRendererThreeAbsent:true,measurement:{node:process.version,hardware:cpus()[0]?.model??'unknown',elapsedMs:performance.now()-start,cpuMicroseconds:process.cpuUsage(cpu),rssAtEndBytes:process.memoryUsage().rss,scope:'One complete14-case numerical/replay/rounded-construction run plus reference hashes and output writes; no runtime FPS or memory-benefit claim.'}};
writeFileSync('consumer-report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({summary:index.summary,gamePayloads:report.gamePayloads,resolutions:report.resolutions.length,sdkRendererThreeAbsent:true}));
