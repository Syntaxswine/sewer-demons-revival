/** Frozen v1 findings reproduced from actual producer output, without a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadFixedRoomSetPacket} from '../../tools/room-review/room-set-input.mjs';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {renderRoomSetComparison} from '../../packages/room-review/room-set-report.mjs';
const packet=loadFixedRoomSetPacket().packet;
const model=projectRoomSetComparison(packet).view;
const v1=renderRoomSetComparison(model);
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],decode(m[2])]));
const elements=(s,name)=>[...s.matchAll(new RegExp('<'+name+'\\b[^>]*>','g'))].map(m=>attrs(m[0]));

test('frozen v1 scales 13-unit diagram labels below12px at both recorded phone container widths',()=>{
 // Fixed CSS container sizes from the bounded audit, not a DOM-layout simulation.
 for(const width of [321,291])for(const p of v1.plans){
  assert.ok(p.svg.includes('viewBox="0 0 1000 580"'));
  assert.ok(p.svg.includes('.qp-small{font:13px'));
  assert.ok(13*width/1000<12);
 }
 assert.match(v1.html,/figure svg\{width:100%;height:auto/);
});

test('frozen v1 preserves the five known coincident anchor text pairs',()=>{
 const observed=[];
 for(let i=0;i<v1.plans.length;i++){
  const buckets=new Map();
  for(const m of v1.plans[i].svg.matchAll(/<g data-anchor-id="([^"]+)"[^>]*>[\s\S]*?<text\b([^>]*)>(A[0-9]+)<\/text><\/g>/g)){
   const a=attrs(m[2]),key=a.x+','+a.y;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(m[3]);
  }
  for(const labels of buckets.values())if(labels.length>1)observed.push([i+1,labels]);
 }
 assert.deepEqual(observed,[[2,['A5','A6']],[3,['A3','A4']],[4,['A5','A7']],[5,['A3','A4']],[6,['A4','A5']]]);
});

import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,existsSync,rmSync,linkSync,unlinkSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join,resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRoomSetReport} from '../../packages/room-review/room-set-report.mjs';
import {createRoomSetReportV2,renderRoomSetComparisonV2,ROOM_SET_REPORT_V2_PRESENTATION,RoomSetReportError} from '../../packages/room-review/room-set-report-v2.mjs';
import {getReviewedRoomSetInput,createReviewedRoomSetPacket,getReviewedRoomSetExample} from 'sewer-demons-revival/room-library';
import {REPORT_V2_PATHS,REPORT_V2_FOLDER,writeRoomSetReportV2,verifyFrozenRoomSetReportV1,verifyArchivedRoomSetReportV2} from '../../tools/room-review/room-set-report-v2-files.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const sha=x=>createHash('sha256').update(x).digest('hex');
const success=(p=packet,opts)=>{const r=createRoomSetReportV2(p,opts);assert.equal(r.ok,true,JSON.stringify(r.error));return r.pack;};
const pack=success(),v2=renderRoomSetComparisonV2(model),files=new Map(pack.files.map(f=>[f.path,f]));
const json=path=>JSON.parse(files.get(path).text),clone=()=>structuredClone(model);
const frozen=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}};
const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const temporary=fn=>{const base=resolve(tmpdir()),folder=mkdtempSync(join(base,'sdr-u45-v2-'));try{return fn(folder);}finally{const r=relative(base,resolve(folder));assert.ok(r!==''&&!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));rmSync(folder,{recursive:true,force:true});assert.equal(existsSync(folder),false);}};

test('v2 is an explicit14-resource pack and all v1/default/earlier packet bytes remain exact',()=>{
 assert.equal(pack.reportVersion,2);assert.deepEqual(pack.files.map(f=>f.path),REPORT_V2_PATHS);frozen(pack);frozen(v2);
 const old=createRoomSetReport(packet);assert.equal(old.ok,true);
 for(const f of old.pack.files)assert.ok(readFileSync(join(root,'docs/ui/room-review/six-form-comparison',f.path)).equals(Buffer.from(f.text)),f.path);
 const receipt=verifyFrozenRoomSetReportV1(root);assert.equal(receipt.v1Files,13);assert.equal(receipt.earlierPacket.files,14);assert.equal(verifyArchivedRoomSetReportV2(root).files,14);
 for(const name of ['geometry.json','local-evidence.json','source-ledger.json','.gitattributes'])assert.equal(files.get(name).text,old.pack.files.find(f=>f.path===name).text);
 const p=json('provenance.json');assert.equal(p.source.producer,'836e27e87bcb3ac9e178188db8ec8b65cedabb42');assert.equal(p.source.packet.sha256,'7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8');
 assert.deepEqual(p.preservedV1.files,old.pack.files.map(({text,...f})=>f));
});

for(const [width,height,container] of [[360,800,291],[390,844,321]])test(`fixed CSS scale preserves14px plotted/ordinary text at ${width}x${height}`,()=>{
 // Structural CSS/scale proof for the frozen presentation, not browser glyph or interaction evidence.
 assert.match(v2.html,/\.query-plan-scroll\{[^}]*max-width:100%;overflow-x:auto/);
 assert.match(v2.html,/\.query-plan-scroll>svg\{[^}]*width:1000px;min-width:1000px;max-width:none;height:580px/);
 assert.match(v2.html,/code,figcaption,\.small\{font-size:14px\}/);
 assert.equal(elements(v2.html,'div').filter(a=>a.class==='query-plan-scroll'&&a.tabindex==='0'&&a.role==='region'&&a['aria-describedby']).length,6);
 for(const [i,p] of v2.plans.entries()){
  const svg=elements(p.svg,'svg')[0];assert.equal(svg.width,'1000');assert.equal(svg.height,'580');assert.equal(svg.viewBox,'0 0 1000 580');
  const cssWidth=ROOM_SET_REPORT_V2_PRESENTATION.canvas.width;
  assert.ok(cssWidth>container);assert.equal(14*cssWidth/1000,14);assert.ok(14*cssWidth/1000>=12);
  for(const font of p.svg.matchAll(/font:(?:600 )?([0-9]+)px/g))assert.ok(Number(font[1])>=14,`form${i+1}`);
  assert.equal(v2.layouts[i].cssScale,1);assert.equal(v2.layouts[i].plottedFontPx,14);
 }
});

test('all42 deterministic callouts have disjoint boxes outside exact markers and an adjacent complete key',()=>{
 let amount=0;
 for(let i=0;i<6;i++){
  const l=v2.layouts[i],f=model.forms[i],expected=[...f.local.anchors.map((a,j)=>['A'+(j+1),'anchor',a.anchorId,a.position]),...f.local.ports.map((p,j)=>['P'+(j+1),'port',p.portId,p.position])];
  assert.equal(l.callouts.length,expected.length);amount+=expected.length;
  assert.deepEqual(l.callouts.map(c=>c.order).slice().sort((a,b)=>a-b),Array.from({length:expected.length},(_,i)=>i));
  for(const c of l.callouts){
   const [key,kind,id,point]=expected[c.order];assert.equal(c.key,key);assert.equal(c.kind,kind);assert.equal(c.sourceId,id);assert.deepEqual(c.localPoint,point);
   assert.equal(c.marker.x,l.projection.originX+point.x*l.projection.pixelsPerMetre);assert.equal(c.marker.y,l.projection.originY-point.y*l.projection.pixelsPerMetre);
   assert.deepEqual(c.leader[0],c.marker);assert.deepEqual(c.leader.at(-1),{x:c.box.x,y:c.box.y+c.box.height/2});
   assert.ok(c.key.length<=3);assert.ok(c.text.x>=c.box.x&&c.text.x+3*14<=c.box.x+c.box.width);assert.ok(c.text.y-14>=c.box.y&&c.text.y+4<=c.box.y+c.box.height);
   for(const marker of l.callouts)assert.equal(overlap(c.box,{x:marker.marker.x-4,y:marker.marker.y-4,width:8,height:8}),false);
   for(const other of l.callouts)if(other!==c)assert.equal(overlap(c.box,other.box),false);
   assert.ok(v2.html.includes(`data-legend-key="${c.key}"`));
  }
  const groups=elements(v2.plans[i].svg,'g').filter(g=>g['data-label-key']);assert.equal(groups.length,expected.length);
  assert.deepEqual(groups.map(g=>g['data-label-key']),l.callouts.map(c=>c.key));
  for(let j=1;j<l.callouts.length;j++)assert.ok(l.callouts[j].marker.y>=l.callouts[j-1].marker.y);
 }
 assert.equal(amount,42);assert.equal(elements(v2.html,'li').filter(a=>a['data-legend-key']).length,42);
});

test('five coincident anchor pairs retain exact circles and get separate label slots/leader identities',()=>{
 for(const [i,a,b] of [[1,'A5','A6'],[2,'A3','A4'],[3,'A5','A7'],[4,'A3','A4'],[5,'A4','A5']]){
  const c=v2.layouts[i].callouts.find(c=>c.key===a),d=v2.layouts[i].callouts.find(c=>c.key===b);
  assert.deepEqual(c.marker,d.marker);assert.deepEqual(c.localPoint,d.localPoint);assert.notEqual(c.text.y,d.text.y);assert.equal(overlap(c.box,d.box),false);
  assert.ok(c.sameProjectedPointKeys.includes(b)&&d.sameProjectedPointKeys.includes(a));assert.notEqual(c.sourceId,d.sourceId);
 }
 assert.ok(v2.html.includes('Same top-view point as'));
});

for(let i=0;i<6;i++)test(`form${i+1}: finite support/blocker/reservation geometry, body slice and ports retain exact v1 projection`,()=>{
 const f=model.forms[i],a=v1.plans[i].svg,b=v2.plans[i].svg,old=elements(a,'svg')[0],now=elements(b,'svg')[0];
 for(const k of ['data-origin-x','data-origin-y','data-pixels-per-metre','data-local-floor-h'])assert.equal(now[k],old[k]);
 for(const cls of ['qp-support','qp-blocker','qp-reserved','qp-bounds'])assert.deepEqual(elements(b,'rect').filter(r=>r.class===cls),elements(a,'rect').filter(r=>r.class===cls));
 assert.deepEqual(elements(b,'circle').map(c=>[c.cx,c.cy,c.r]),elements(a,'circle').map(c=>[c.cx,c.cy,c.r]));
 assert.deepEqual(elements(b,'line').filter(l=>l['data-role']),elements(a,'line').filter(l=>l['data-role']).map(l=>({...l,...(l['marker-end']?{'marker-end':l['marker-end'].replace('six-plan-','readable-plan-')}:{})})));
 const before=elements(a,'polyline').find(p=>p['data-role']==='ordered-query-example'),after=elements(b,'polyline').find(p=>p['data-role']==='ordered-query-example');
 assert.equal(after.points,before.points);assert.equal(after['data-local-points'],before['data-local-points']);
 for(const name of ['rect','circle','line','text'])for(const el of elements(b,name))for(const key of ['x','y','x1','x2','y1','y2','width','height','cx','cy','r'])if(key in el)assert.ok(Number.isFinite(Number(el[key])));
 const h=f.local.geometry.floors[0].surfaceH;assert.deepEqual(v2.layouts[i].bodySlice,{minH:h,maxH:h+1.75});
 assert.deepEqual(v2.layouts[i].declaredPortHeightsM,[i===1||i===2?2:2.4]);assert.ok(b.includes('+x local metres')&&b.includes('+y'));
 assert.ok(b.includes('No full-headroom proof.'));assert.match(v2.layouts[i].boundsScope,/no world-query tolerance/);
});

test('all source/ordered records, unsupported boundaries and false claims remain complete',()=>{
 const p=json('provenance.json'),local=json('local-evidence.json'),source=json('source-ledger.json');
 assert.deepEqual(p.guarantees,model.guarantees);assert.equal(p.presentation.browserLayoutReviewed,false);assert.equal(p.presentation.geometryPositionsChanged,false);
 assert.equal(p.presentation.worldQueryTolerancesChanged,false);assert.deepEqual(p.visualResources,[]);
 assert.equal(local.counts.localPaths,72);assert.equal(local.counts.comparisonPlacements,24);assert.equal(local.counts.comparisonPaths,288);assert.equal(local.counts.declaredLaneChecks,40);
 assert.equal(source.sourceLedger.artReferences.length,187);assert.equal(source.sourceLedger.passageDispositions.length,245);assert.equal(source.sourceRoutes.length,688);assert.equal(source.relations.length,42);
 assert.equal(source.campaign.instanceCount,0);assert.equal(source.campaign.sourceRouteBindingCount,0);assert.equal(source.levels.length,9);
 for(const word of ['UNSUPPORTED_STANDING_HATCH','UNSUPPORTED_LOW_SOURCE_BOUNDARY','UNBUILT_RAISED_DRY_APPROACH','UNPLACED_CRAWL_INLET','UNBUILT_CISTERN_ENDPOINT','no water floor, crossing or Crawl endpoint','no exterior/flood support'])assert.ok(v2.html.includes(word),word);
 assert.ok(local.forms.every(f=>f.local.reservedZones.every(z=>z.contents.length===0)));
});

test('portable HTML/SVG/JSON closure has exact files, unique IDs and no executable/external resource',()=>{
 for(const f of pack.files){assert.equal(f.bytes,Buffer.byteLength(f.text));assert.equal(f.sha256,sha(f.text));assert.ok(f.text.endsWith('\n')&&!f.text.includes('\r'));}
 assert.deepEqual(json('layout.json').forms,v2.layouts);
 const p=json('provenance.json');assert.equal(p.portableClosure.fileCount,14);assert.deepEqual([...p.portableClosure.outputs.map(f=>f.path),p.portableClosure.self].sort(),REPORT_V2_PATHS);
 for(const f of p.portableClosure.outputs)assert.deepEqual(f,(({text,...rest})=>rest)(files.get(f.path)));
 const ids=[...v2.html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const match of v2.html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const url=decode(match[1]);assert.ok(!/^[a-z]+:|^\/\//i.test(url));
  if(url.startsWith('#'))assert.ok(ids.includes(url.slice(1)));else assert.ok(files.has(url),url);
 }
 assert.ok(!/<(?:script|iframe|object|embed|img|form|input)\b/i.test(v2.html));assert.ok(!/\son[a-z]+=/i.test(v2.html));
 for(const plan of v2.plans){const ids=[...plan.svg.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);for(const m of plan.svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]));assert.ok(!/<(?:script|foreignObject|use|image)\b/.test(plan.svg));}
});

test('direct presentation escapes labels/source IDs without authorizing an altered packet',()=>{
 const v=clone(),payload='<img onerror="x">&';v.forms[0].archetypeId=payload;v.forms[0].local.ports[0].portId=payload;v.forms[0].local.anchors[0].role=payload;
 const r=renderRoomSetComparisonV2(v);assert.ok(!r.html.includes(payload));assert.ok(!r.html.includes('<img'));assert.ok(r.html.includes('&lt;img'));assert.ok(r.plans[0].svg.includes('&lt;img'));
 assert.equal(r.layouts[0].callouts.find(c=>c.kind==='port'&&c.order===6).sourceId,payload);
});

for(const [name,edit] of [
 ['null form',v=>{v.forms[0]=null;}],['null support',v=>{v.forms[0].local.geometry.supports[0]=null;}],
 ['nonfinite marker',v=>{v.forms[0].local.anchors[0].position.x=NaN;}],['changed floor',v=>{v.forms[2].local.geometry.floors[0].surfaceH=0;}],
 ['foreign scope',v=>{v.scope='player-map';}],['source authority',v=>{v.guarantees.sourceEntryBound=true;}],
 ['oversized key',v=>{v.identity['x'.repeat(4000001)]='value';}],
 ['callout capacity',v=>{const f=v.forms[0];while(f.local.anchors.length<17)f.local.anchors.push({...structuredClone(f.local.anchors[0]),anchorId:'extra.'+f.local.anchors.length});}],
])test(`malformed v2 presentation refuses with coded error: ${name}`,()=>{
 const v=clone();edit(v);assert.throws(()=>renderRoomSetComparisonV2(v),{code:'invalid_report_view'});assert.equal(Object.isFrozen(v),false);
});

test('v2 renderer never executes presentation accessors or traverses the large resource ledger',()=>{
 const v=clone();let reads=0;Object.defineProperty(v.forms[0].local.geometry.supports[0],'bounds',{enumerable:true,get(){reads++;throw Error('getter executed');}});
 assert.throws(()=>renderRoomSetComparisonV2(v),{code:'invalid_report_view'});assert.equal(reads,0);
 const quiet=clone();Object.defineProperty(quiet,'resources',{enumerable:true,get(){reads++;throw Error('resources read');}});
 assert.equal(renderRoomSetComparisonV2(quiet).plans.length,6);assert.equal(reads,0);
});

test('malformed, changed-context and alternate valid artifacts preserve the exact mutable prior',()=>{
 const prior=structuredClone(pack);let reads=0;Object.defineProperty(prior.files[0],'probe',{enumerable:true,get(){reads++;throw Error('prior traversed');}});
 for(const [candidate,options,code] of [[null,{},undefined],[getReviewedRoomSetExample(),{},'ROOM_SET_PACKET_PROFILE'],[packet,{context:{selectionId:model.identity.selectionId,libraryId:'foreign'}},'ROOM_SET_CONTEXT'],[createReviewedRoomSetPacket(getReviewedRoomSetInput(),{pathCheckLimit:508}),{},'report_artifact_mismatch']]){
  const r=createRoomSetReportV2(candidate,{acceptedPack:prior,...options});assert.equal(r.ok,false);assert.equal(r.pack,prior);if(code)assert.equal(r.error.code,code);assert.equal(reads,0);assert.equal(Object.isFrozen(prior),false);
 }
 const options={acceptedPack:prior};Object.defineProperty(options,'context',{enumerable:true,get(){reads++;throw Error('options getter');}});
 assert.equal(createRoomSetReportV2(packet,options).pack,prior);assert.equal(reads,0);
 assert.equal(createRoomSetReportV2(packet,{acceptedPack:prior,unknown:true}).pack,prior);
 assert.equal(createRoomSetReportV2(packet,null).ok,false);assert.equal(createRoomSetReportV2(packet,{acceptedPack:createRoomSetReport(packet).pack}).error.code,'invalid_report_options');
});

test('repeat inspection/build is detached, immutable and quiet under clock/RNG traps',()=>{
 const input=structuredClone(packet),before=sha(JSON.stringify(input)),prior=structuredClone(pack),old=sha(JSON.stringify(prior)),DateClass=globalThis.Date,random=Math.random;
 try{globalThis.Date=new Proxy(DateClass,{get(){throw Error('clock');},construct(){throw Error('clock');},apply(){throw Error('clock');}});Math.random=()=>{throw Error('RNG');};
  const a=success(input,{acceptedPack:prior});assert.notEqual(a,prior);assert.deepEqual(a,pack);frozen(a);
  assert.deepEqual(renderRoomSetComparisonV2(model),v2);
 }finally{globalThis.Date=DateClass;Math.random=random;}
 assert.equal(sha(JSON.stringify(input)),before);assert.equal(sha(JSON.stringify(prior)),old);assert.equal(Object.isFrozen(input),false);assert.equal(Object.isFrozen(prior),false);
});

test('bounded writer/check roundtrip writes only v2 and preserves differing named resources',()=>temporary(folder=>{
 writeRoomSetReportV2(pack,{root:folder});writeRoomSetReportV2(pack,{root:folder,check:true});
 const target=join(folder,REPORT_V2_FOLDER);assert.equal(existsSync(join(folder,'docs/ui/room-review/six-form-comparison')),false);
 writeFileSync(join(target,'index.html'),'preserved mismatch');assert.throws(()=>writeRoomSetReportV2(pack,{root:folder}),/differs; preserved/);
 assert.equal(readFileSync(join(target,'index.html'),'utf8'),'preserved mismatch');
 const bad=structuredClone(pack);bad.files[0].path='../outside';assert.throws(()=>writeRoomSetReportV2(bad,{root:folder}),/fourteen/);
}));

test('writer refuses unknown closure paths/hardlinks before writing any missing candidate file',()=>temporary(folder=>{
 const out=join(folder,REPORT_V2_FOLDER);mkdirSync(out,{recursive:true});writeFileSync(join(out,'unexpected.txt'),'keep');
 assert.throws(()=>writeRoomSetReportV2(pack,{root:folder}),/Unexpected/);assert.deepEqual(readdirSync(out),['unexpected.txt']);
 unlinkSync(join(out,'unexpected.txt'));const external=join(folder,'retained.txt');writeFileSync(external,files.get('index.html').text);linkSync(external,join(out,'index.html'));
 assert.throws(()=>writeRoomSetReportV2(pack,{root:folder}),/linked/);assert.equal(readFileSync(external,'utf8'),files.get('index.html').text);assert.equal(existsSync(join(out,'plans')),false);
}));

test('captured v2 folder matches the pure factory and remains a bounded fourteen-file closure',()=>{
 for(const f of pack.files)assert.ok(readFileSync(join(root,REPORT_V2_FOLDER,f.path)).equals(Buffer.from(f.text)),f.path);
 writeRoomSetReportV2(pack,{root,check:true});
});
