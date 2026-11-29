/** Copied into a disposable outside-ancestry consumer by the public proof. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=realpathSync(process.cwd()),pkg=realpathSync(join(root,'node_modules/sewer-demons-revival'));
const input=JSON.parse(readFileSync('proof-input.json','utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.ok(pkg.startsWith(root+sep));
assert.equal(sha(input.packetText),'7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8');
for(const f of input.payload){const p=resolve(pkg,f.path);assert.ok(p.startsWith(pkg+sep));assert.equal(realpathSync(p),p);assert.equal(lstatSync(p).isSymbolicLink(),false);const b=readFileSync(p);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.path);}
for(const name of ['@nautilus-engine/core','@nautilus-engine/renderer','three']){
 assert.equal(existsSync(join(root,'node_modules',name)),false);
 assert.throws(()=>import.meta.resolve(name),{code:'ERR_MODULE_NOT_FOUND'});
}
const resolutions=new Set();
const hooks=registerHooks({resolve(specifier,context,next){const result=next(specifier,context);if(result.url.startsWith('file:')){const p=realpathSync(fileURLToPath(result.url));assert.ok(p.startsWith(pkg+sep),'Source fallback: '+specifier);resolutions.add(p.slice(pkg.length+1).replaceAll('\\','/'));}return result;}});
try{
 const api=await import('sewer-demons-revival/room-review/room-set-report-v2');
 const v1=await import('sewer-demons-revival/room-review/room-set-report');
 const model=await import('sewer-demons-revival/room-review/room-set');
 const producer=await import('sewer-demons-revival/room-library');
 const packet=JSON.parse(input.packetText),result=api.createRoomSetReportV2(packet),old=v1.createRoomSetReport(packet);
 assert.equal(result.ok,true,JSON.stringify(result.error));assert.equal(old.ok,true);
 for(const [pack,expected] of [[result.pack,input.expectedV2],[old.pack,input.expectedV1]]){
  assert.deepEqual(pack.files.map(f=>f.path),expected.map(f=>f.path));
  for(const f of expected){const actual=pack.files.find(g=>g.path===f.path);assert.equal(actual.bytes,f.bytes,f.path);assert.equal(actual.sha256,f.sha256,f.path);assert.equal(sha(actual.text),f.sha256,f.path);}
 }
 const html=result.pack.files.find(f=>f.path==='index.html').text;
 assert.equal((html.match(/class="table-wrap ordered-path-scroll"/g)||[]).length,6);
 assert.ok(html.includes('min-width:920px'));assert.equal(api.ROOM_SET_REPORT_V2_PRESENTATION.revision,3);
 assert.equal(api.ROOM_SET_REPORT_V2_PRESENTATION.diagramRevision,2);
 let reads=0;const child={};Object.defineProperty(child,'probe',{enumerable:true,get(){reads++;throw Error('prior child read');}});
 const prior={reportVersion:2,scope:'development-six-form-offline-report-v2',identity:{packetId:packet.packetId},files:[child]};
 for(const [candidate,options] of [[null,{}],[packet,{context:{selectionId:packet.selectionId,libraryId:'foreign'}}]]){const r=api.createRoomSetReportV2(candidate,{acceptedPack:prior,...options});assert.equal(r.ok,false);assert.equal(r.pack,prior);}
 const alternate=producer.createReviewedRoomSetPacket(producer.getReviewedRoomSetInput(),{pathCheckLimit:508});
 const mismatch=api.createRoomSetReportV2(alternate,{acceptedPack:prior});assert.equal(mismatch.ok,false);assert.equal(mismatch.error.code,'report_artifact_mismatch');assert.equal(mismatch.pack,prior);assert.equal(reads,0);assert.equal(Object.isFrozen(child),false);
 const view=model.projectRoomSetComparison(packet).view,malformed=structuredClone(view);
 malformed.forms[1].local.anchors.find(a=>a.anchorId==='landmark.back-hatch').supportId={toString:null};
 assert.throws(()=>api.renderRoomSetComparisonV2(malformed),{code:'invalid_report_view'});assert.equal(Object.isFrozen(malformed),false);
 const escaped=structuredClone(view);escaped.forms[0].archetypeId='wide" <img onerror="x">';const rendering=api.renderRoomSetComparisonV2(escaped);
 assert.ok(!rendering.html.includes('<img'));assert.ok(rendering.html.includes('aria-label="wide&quot; &lt;img onerror=&quot;x&quot;&gt; ordered local path records"'));
 writeFileSync('public-report.json',JSON.stringify({ok:true,scope:'SDK-free public package presentation proof; no browser/native claim',payloadFiles:input.payload.length,actualResolutions:[...resolutions].sort(),v2Files:result.pack.files.map(({text,...f})=>f),v1Files:old.pack.files.map(({text,...f})=>f),checks:{allGeneratedBytes:true,priorPreserved:true,priorChildReads:reads,artifactGate:true,GaugeRefusal:true,tableEscaping:true,SDKRendererThreeAbsent:true,sourceFallback:false}},null,2)+'\n');
 console.log(JSON.stringify({ok:true,payloadFiles:input.payload.length,actualResolutions:resolutions.size,revision3Files:14,unchangedV1Files:13}));
}finally{hooks.deregister();}
