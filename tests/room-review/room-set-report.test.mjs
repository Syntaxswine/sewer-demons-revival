/** Real fixed six-form report checks; no SDK, browser, images or alternate source family. */
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,readdirSync,rmSync,linkSync,symlinkSync,unlinkSync,existsSync} from 'node:fs';
import {join,resolve,relative,isAbsolute,sep,dirname} from 'node:path';import {tmpdir} from 'node:os';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {getReviewedRoomSetInput,createReviewedRoomSetPacket,getReviewedRoomSetExample,digestRoomData} from 'sewer-demons-revival/room-library';
import {createRoomSetReport,renderRoomSetComparison,RoomSetReportError,ROOM_SET_REPORT_SOURCE} from '../../packages/room-review/room-set-report.mjs';
import {loadFixedRoomSetPacket} from '../../tools/room-review/room-set-input.mjs';
import {writeRoomSetReport,verifyPreservedRoomReview,REPORT_FOLDER,REPORT_PATHS} from '../../tools/room-review/room-set-report-files.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),fixed=loadFixedRoomSetPacket(),packet=fixed.packet;
const model=projectRoomSetComparison(packet).view;
const good=(p=packet,options)=>{const r=createRoomSetReport(p,options);assert.equal(r.ok,true,JSON.stringify(r.error));return r.pack;};
const pack=good(),files=new Map(pack.files.map(f=>[f.path,f])),html=files.get('index.html').text;
const sha=x=>createHash('sha256').update(x).digest('hex'),json=path=>JSON.parse(files.get(path).text),clone=()=>structuredClone(model);
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const tags=s=>[...s.matchAll(/<([A-Za-z][\w:-]*)(\s[^<>]*?)?\s*\/?\s*>/g)].map(m=>({name:m[1],attrs:Object.fromEntries([...m[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map(a=>[a[1],decode(a[2])]))}));
const elements=(s,name,cls)=>tags(s).filter(t=>t.name===name&&(!cls||t.attrs.class===cls)).map(t=>t.attrs);
const freezeCheck=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(freezeCheck);}};
const temporary=fn=>{const base=resolve(tmpdir()),folder=mkdtempSync(join(base,'sdr-u44-report-'));try{return fn(folder);}finally{const rel=relative(base,resolve(folder));assert.ok(rel!==''&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep));rmSync(folder,{recursive:true,force:true});assert.equal(existsSync(folder),false);}};
const refuse=(p,options={})=>{const prior=structuredClone(pack),before=JSON.stringify(prior),r=createRoomSetReport(p,{acceptedPack:prior,...options});assert.equal(r.ok,false);assert.equal(r.pack,prior);assert.equal(JSON.stringify(prior),before);assert.equal(Object.isFrozen(prior),false);return r;};

test('one thirteen-file portable pack binds the exact accepted public model/packet',()=>{
 assert.deepEqual(pack.files.map(f=>f.path),REPORT_PATHS);assert.equal(pack.files.length,13);assert.equal(pack.identity.packetId,ROOM_SET_REPORT_SOURCE.packet.packetId);
 assert.equal(sha(fixed.text),ROOM_SET_REPORT_SOURCE.packet.sha256);assert.equal(Buffer.byteLength(fixed.text),ROOM_SET_REPORT_SOURCE.packet.bytes);
 assert.ok(html.length<300000);assert.ok(pack.files.reduce((n,f)=>n+f.bytes,0)<3500000);freezeCheck(pack);
 for(const f of pack.files){assert.equal(f.bytes,Buffer.byteLength(f.text));assert.equal(f.sha256,sha(f.text));assert.ok(f.text.endsWith('\n'));assert.ok(!f.text.includes('\r'));}
});

test('main page embeds six query plans with unique IDs and no script/network/player surface',()=>{
 const all=tags(html);assert.equal(all.filter(t=>t.name==='svg').length,6);assert.equal(all.filter(t=>['script','iframe','object','embed','form','button','input','img','video','audio'].includes(t.name)).length,0);
 assert.ok(html.includes("default-src 'none'"));assert.ok(!/@import/.test(html));for(const t of all)for(const key of ['href','src'])if(t.attrs[key])assert.ok(!/^[a-z]+:/i.test(t.attrs[key]));assert.ok(!html.includes('javascript:'));
 const ids=all.filter(t=>t.attrs.id).map(t=>t.attrs.id);assert.equal(new Set(ids).size,ids.length);
 for(const t of all)for(const [k,value] of Object.entries(t.attrs)){assert.ok(!/^on/i.test(k));for(const m of value.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]));}
 assert.equal(all.filter(t=>t.name==='section'&&t.attrs.class==='form-card').length,6);assert.ok(html.includes('browser layout remains a later review'));
});

test('all exact finite support panels are drawn without filling bounds or unsupported gaps',()=>{
 for(let i=0;i<model.forms.length;i++){const f=model.forms[i],svg=files.get(`plans/form-${String(i+1).padStart(2,'0')}.svg`).text,rects=elements(svg,'rect','qp-support');
  assert.equal(rects.length,f.local.geometry.supports.length);assert.ok(svg.includes('.qp-bounds{fill:none;'));assert.ok(!svg.includes('<polygon'));
  for(const r of rects){const s=f.local.geometry.supports.find(s=>s.id===r['data-support-id']);assert.deepEqual(JSON.parse(r['data-local-bounds']),s.bounds);}
 }
 const d=model.forms[5];assert.equal(d.local.geometry.supports.length,1);assert.equal(d.local.geometry.supports[0].bounds.max.x,1.5);assert.equal(d.local.geometry.bounds.max.x,6);
 const doc=json('geometry.json');assert.deepEqual(doc.forms.map(f=>f.geometry),model.forms.map(f=>f.local.geometry));
});

test('body slice uses each local floor and positive overlap, separate from declared headroom',()=>{
 const receipt=json('provenance.json');assert.deepEqual(receipt.bodySlice.forms.map(f=>f.sliceBlockers),[42,21,17,56,42,64]);
 assert.equal(receipt.bodySlice.forms[2].minH,.6);assert.equal(receipt.bodySlice.forms[2].maxH,2.35);
 for(let i=0;i<6;i++){const f=model.forms[i],h=f.local.geometry.floors[0].surfaceH,svg=files.get(`plans/form-${String(i+1).padStart(2,'0')}.svg`).text;
  const rows=elements(svg,'rect','qp-blocker'),expected=f.local.geometry.blockers.filter(b=>b.bounds.max.h>h&&b.bounds.min.h<h+1.75);assert.deepEqual(rows.map(r=>r['data-blocker-id']),expected.map(b=>b.id));
  for(const r of rows){const b=expected.find(b=>b.id===r['data-blocker-id']);assert.deepEqual(JSON.parse(r['data-local-bounds']),b.bounds);assert.equal(Number(r['data-slice-min-h']),Math.max(h,b.bounds.min.h));assert.equal(Number(r['data-slice-max-h']),Math.min(h+1.75,b.bounds.max.h));}
  assert.ok(svg.includes('Top view does not test full headroom.'));assert.ok(svg.includes(i===1||i===2?'Lane headroom: 2.0 m':'Lane headroom: 2.4 m'));
 }
});

test('touching slice limits are omitted but tiny positive overlap and support gaps survive',()=>{
 const v=clone(),f=v.forms[0],g=f.local.geometry,box=(id,min,max)=>({id,bounds:{min:{x:-.1,y:-.1,h:min},max:{x:.1,y:.1,h:max}},sourceIds:['presentation-probe']});
 g.blockers.push(box('probe.touch-top',1.75,2),box('probe.overlap-top',1.75-1e-9,2),box('probe.touch-floor',-.1,0),box('probe.overlap-floor',-.1,1e-9));
 const s=g.supports.find(s=>s.id==='support.central');s.bounds.max.x=.8-1e-8;
 const rendered=renderRoomSetComparison(v),svg=rendered.plans[0].svg,ids=elements(svg,'rect','qp-blocker').map(r=>r['data-blocker-id']);
 assert.ok(!ids.includes('probe.touch-top'));assert.ok(!ids.includes('probe.touch-floor'));assert.ok(ids.includes('probe.overlap-top'));assert.ok(ids.includes('probe.overlap-floor'));
 const panel=elements(svg,'rect','qp-support').find(r=>r['data-support-id']==='support.central');assert.equal(JSON.parse(panel['data-local-bounds']).max.x,.8-1e-8);
});

test('every generated SVG coordinate is finite and panels preserve literal metre scaling',()=>{
 for(let i=0;i<6;i++){const svg=files.get(`plans/form-${String(i+1).padStart(2,'0')}.svg`).text,rootTag=elements(svg,'svg')[0],ox=Number(rootTag['data-origin-x']),oy=Number(rootTag['data-origin-y']),scale=Number(rootTag['data-pixels-per-metre']);
  assert.ok(scale>0&&Number.isFinite(scale));for(const t of tags(svg))for(const [k,v] of Object.entries(t.attrs))if(['x','y','x1','x2','y1','y2','width','height','cx','cy','r'].includes(k))assert.ok(Number.isFinite(Number(v)),`${t.name}.${k}`);
  for(const r of elements(svg,'rect','qp-support')){const b=JSON.parse(r['data-local-bounds']);assert.ok(Math.abs(Number(r.x)-(ox+b.min.x*scale))<1e-9);assert.ok(Math.abs(Number(r.y)-(oy-b.max.y*scale))<1e-9);assert.ok(Math.abs(Number(r.width)-(b.max.x-b.min.x)*scale)<1e-9);assert.ok(Number(r.width)>0&&Number(r.height)>0);}
  assert.ok(svg.includes('+x local metres'));assert.ok(svg.includes('+y'));const labels=[...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m=>decode(m[1])).join(' ');assert.ok(!/\b(north|south|east|west)\b/i.test(labels));
 }
});

test('ten outer port planes/normals retain distinct inward pads without claiming outboard support',()=>{
 let count=0;for(let i=0;i<6;i++){const f=model.forms[i],svg=files.get(`plans/form-${String(i+1).padStart(2,'0')}.svg`).text,lines=elements(svg,'line');
  for(const role of ['outer-plane','outward-normal','inward-approach'])assert.equal(lines.filter(l=>l['data-role']===role).length,f.local.ports.length);
  assert.equal(elements(svg,'g').filter(g=>g['data-port-id']).length,f.local.ports.length);count+=f.local.ports.length;
 }assert.equal(count,10);assert.ok(html.includes('isolated plane: false; source entry: false'));assert.ok(html.includes('no standing port'));
});

test('all72 local paths keep exact record/endpoints/point order, including coincident story identities',()=>{
 const local=json('local-evidence.json');assert.equal(local.forms.reduce((n,f)=>n+f.local.paths.length,0),72);
 for(let i=0;i<6;i++){const f=model.forms[i],svg=files.get(`plans/form-${String(i+1).padStart(2,'0')}.svg`).text,p=elements(svg,'polyline','qp-path')[0];assert.equal(Number(p['data-record-number']),1);assert.deepEqual(JSON.parse(p['data-local-points']),f.local.paths[0].points);assert.deepEqual(local.forms[i].local.paths,f.local.paths);}
 const rows=[...html.matchAll(/<table class="local-paths">([\s\S]*?)<\/table>/g)];assert.equal(rows.length,6);assert.equal(rows.reduce((n,m)=>n+[...m[1].matchAll(/<tr>/g)].length-1,0),72);
 const c=local.forms[4].local.anchors;assert.deepEqual(c.find(a=>a.anchorId==='story.centre').position,c.find(a=>a.anchorId==='standing.centre').position);
});

test('all24 turns/288 witnesses/40 lanes retain comparison frames and explicit local/evidence floors',()=>{
 const local=json('local-evidence.json');assert.deepEqual(local.forms.map(f=>f.comparison),model.forms.map(f=>f.comparison));
 assert.equal(local.forms.reduce((n,f)=>n+f.comparison.placements.length,0),24);
 assert.equal(local.forms.reduce((n,f)=>n+f.comparison.placements.reduce((s,p)=>s+p.paths.length,0),0),288);
 assert.equal(local.forms.reduce((n,f)=>n+f.comparison.placements.reduce((s,p)=>s+p.lanes.length,0),0),40);
 assert.ok(local.forms[2].comparison.placements.every(p=>p.floorMapping[0].localSurfaceH===.6&&p.floorMapping[0].surfaceH===2.6));
 assert.ok(html.includes('no connected assembly, campaign placement or seed variation'));
});

test('source/aliases/conditions/effects/protected identities remain complete and separate',()=>{
 const source=json('source-ledger.json');assert.deepEqual(source.sourceLedger,model.resources.sourceLedger);assert.deepEqual(source.aliases,model.resources.aliases);
 assert.deepEqual(source.relations,model.resources.relations);assert.deepEqual(source.contentBindings,model.resources.contentBindings);assert.deepEqual(source.unresolved,model.resources.unresolved);
 assert.equal(source.sourceLedger.artReferences.length,187);assert.equal(source.sourceLedger.passageDispositions.length,245);assert.equal(source.aliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,15);
 assert.equal(source.relations.length,42);assert.equal(source.sourceRoutes.length,688);assert.equal(source.sourceLedger.sourceEffects.length,950);assert.equal(source.sourceLedger.dynamicExits.length,42);assert.equal(source.levels.length,9);
 assert.ok(source.sourceRoutes.every(r=>r.sourceEntryBound===false));assert.deepEqual(source.sourceRouteCounts,{'story-only':9,'co-located':54,unbound:625});
 assert.equal(source.campaign.instanceCount,0);assert.equal(source.campaign.sourceRouteBindingCount,0);
});

test('unsupported hatch/low choke/Sump exterior/Drain water/Crawl and empty reservations stay explicit',()=>{
 for(const word of ['UNSUPPORTED_STANDING_HATCH','UNSUPPORTED_LOW_SOURCE_BOUNDARY','UNBUILT_RAISED_DRY_APPROACH','UNPLACED_CRAWL_INLET','UNBUILT_CISTERN_ENDPOINT'])assert.ok(html.includes(word));
 assert.ok(html.includes('no water floor, crossing or Crawl endpoint'));assert.ok(html.includes('no exterior/flood support'));
 const local=json('local-evidence.json');assert.ok(local.forms.every(f=>f.local.reservedZones.every(z=>z.contents.length===0)));assert.equal(local.forms.reduce((n,f)=>n+f.local.reservedZones.length,0),7);
 const p=json('provenance.json');assert.deepEqual(p.guarantees,model.guarantees);assert.deepEqual(p.visualResources,[]);assert.equal(p.visualManifestReferences.length,6);assert.ok(p.visualManifestReferences.every(r=>r.visualFilesAdopted===false));
});

test('untrusted presentation text is escaped in HTML/SVG with fixed resource URLs',()=>{
 // Deliberately altered presentation specimen; never accepted producer evidence.
 const v=clone(),payload='</title><script src="evil">&\'"<img onerror="oops">';v.forms[0].archetypeId=payload;v.forms[0].unresolved[0].reason=payload;v.forms[0].geometryRef.path=payload;v.identity.inputId=payload;
 const r=renderRoomSetComparison(v);assert.ok(!r.html.includes(payload));assert.ok(r.html.includes('&lt;script'));assert.ok(r.plans[0].svg.includes('&lt;script'));assert.ok(!r.html.includes('<script'));assert.ok(!r.html.includes('<img'));
 for(const t of tags(r.html))for(const k of Object.keys(t.attrs))assert.ok(!/^on/i.test(k));assert.deepEqual(r.plans.map(p=>p.path),Array.from({length:6},(_,i)=>`plans/form-${String(i+1).padStart(2,'0')}.svg`));
});

for(const [name,change] of [
 ['nonfinite support',v=>{v.forms[0].local.geometry.supports[0].bounds.max.x=NaN;}],
 ['inverted bounds',v=>{v.forms[0].local.geometry.bounds.max.x=-99;}],
 ['foreign scope',v=>{v.scope='player-map';}],
 ['wrong floor',v=>{v.forms[2].local.geometry.floors[0].surfaceH=0;}],
 ['invented source entry',v=>{v.guarantees.sourceEntryBound=true;}],
 ['changed ordered record',v=>{v.forms[0].local.paths[0].recordNumber=9;}],
 ['changed proper turn',v=>{v.forms[0].comparison.placements[0].determinant=-1;}],
])test(`malformed presentation is refused before rendering: ${name}`,()=>{const v=clone();change(v);assert.throws(()=>renderRoomSetComparison(v),{code:'invalid_report_view'});});

test('presentation accessors refuse without execution; large source ledger is not read by main renderer',()=>{
 const v=clone();let reads=0;Object.defineProperty(v.forms[0].local.geometry.supports[0],'bounds',{enumerable:true,get(){reads++;throw Error('getter executed');}});
 assert.throws(()=>renderRoomSetComparison(v),{code:'invalid_report_view'});assert.equal(reads,0);
 const quiet=clone();Object.defineProperty(quiet,'resources',{enumerable:true,get(){reads++;throw Error('large ledger read');}});assert.equal(renderRoomSetComparison(quiet).plans.length,6);assert.equal(reads,0);
});

test('candidate refusal preserves exact mutable prior pack without traversing file children',()=>{
 const prior=structuredClone(pack);let reads=0;Object.defineProperty(prior.files[0],'probe',{enumerable:true,get(){reads++;throw Error('prior traversed');}});
 const r=createRoomSetReport(null,{acceptedPack:prior});assert.equal(r.ok,false);assert.equal(r.pack,prior);assert.equal(reads,0);assert.equal(Object.isFrozen(prior),false);
 assert.equal(refuse(getReviewedRoomSetExample()).error.code,'ROOM_SET_PACKET_PROFILE');
 const changed=structuredClone(packet);changed.sourceRoutes[0].sourceEntryBound=true;const {packetId,...body}=changed;changed.packetId='room-set-packet:'+digestRoomData(body);assert.equal(refuse(changed).error.code,'ROOM_SET_PACKET_IDENTITY');
 assert.equal(refuse(packet,{context:{selectionId:model.identity.selectionId,libraryId:'foreign'}}).error.code,'ROOM_SET_CONTEXT');
});

test('another valid path-budget artifact cannot inherit the fixed packet byte provenance',()=>{
 const other=createReviewedRoomSetPacket(getReviewedRoomSetInput(),{pathCheckLimit:508});assert.notEqual(other.packetId,packet.packetId);
 assert.equal(projectRoomSetComparison(other).ok,true);assert.equal(refuse(other).error.code,'report_artifact_mismatch');
});

test('malformed report options/accessors retain prior and never execute supplied callbacks',()=>{
 const prior=structuredClone(pack);let calls=0;const options={acceptedPack:prior};Object.defineProperty(options,'context',{enumerable:true,get(){calls++;throw Error('getter executed');}});
 const r=createRoomSetReport(packet,options);assert.equal(r.ok,false);assert.equal(r.pack,prior);assert.equal(calls,0);
 assert.equal(createRoomSetReport(packet,null).ok,false);assert.equal(createRoomSetReport(packet,{acceptedPack:prior,unknown:1}).pack,prior);assert.equal(createRoomSetReport(packet,{acceptedPack:{}}).ok,false);
});

test('quiet repeated pack creation is deterministic, detached and consumes no clock/RNG or prior',()=>{
 const p=structuredClone(packet),prior=structuredClone(pack),before=sha(JSON.stringify(p)),old=sha(JSON.stringify(prior)),DateClass=globalThis.Date,random=Math.random;
 try{globalThis.Date=new Proxy(DateClass,{get(){throw Error('clock consumed');},construct(){throw Error('clock consumed');},apply(){throw Error('clock consumed');}});Math.random=()=>{throw Error('RNG consumed');};
  const a=good(p,{acceptedPack:prior}),b=good(p);assert.deepEqual(a.files,b.files);assert.deepEqual(a.files,pack.files);assert.notEqual(a,prior);freezeCheck(a);
 }finally{globalThis.Date=DateClass;Math.random=random;}
 assert.equal(sha(JSON.stringify(p)),before);assert.equal(sha(JSON.stringify(prior)),old);assert.equal(Object.isFrozen(p),false);assert.equal(Object.isFrozen(prior),false);
});

test('portable closure resolves every HTML/SVG/JSON resource after relocation and verifies all hashes',()=>temporary(folder=>{
 writeRoomSetReport(pack,{root:folder});const out=join(folder,REPORT_FOLDER),page=readFileSync(join(out,'index.html'),'utf8');
 const ids=tags(page).filter(t=>t.attrs.id).map(t=>t.attrs.id);let links=0;
 for(const t of tags(page))for(const key of ['href','src'])if(t.attrs[key]){const value=t.attrs[key];if(value.startsWith('#'))assert.ok(ids.includes(value.slice(1)));else{assert.ok(!value.includes('..')&&!/^[a-z]+:|^[\/\\]/i.test(value));assert.ok(existsSync(join(out,value)));links++;}}
 assert.ok(links>=13);for(const f of pack.files){const bytes=readFileSync(join(out,f.path));assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256);}
 const p=JSON.parse(readFileSync(join(out,'provenance.json'),'utf8'));assert.equal(p.portableClosure.fileCount,13);assert.equal(p.portableClosure.outputs.length,12);assert.equal(p.portableClosure.self,'provenance.json');
 for(const f of p.portableClosure.outputs)assert.equal(sha(readFileSync(join(out,f.path))),f.sha256);
 assert.equal(writeRoomSetReport(pack,{root:folder,check:true}).files.length,13);
}));

test('bounded capture refuses unexpected output files without altering accepted output or sentinel',()=>temporary(folder=>{
 writeRoomSetReport(pack,{root:folder});const out=join(folder,REPORT_FOLDER),before=readFileSync(join(out,'index.html')),sentinel=join(out,'unowned.txt');writeFileSync(sentinel,'keep');
 assert.throws(()=>writeRoomSetReport(pack,{root:folder}),/Unexpected report file/);assert.deepEqual(readFileSync(join(out,'index.html')),before);assert.equal(readFileSync(sentinel,'utf8'),'keep');
}));

test('bounded capture refuses a hard-linked target before changing either name',()=>temporary(folder=>{
 const out=join(folder,REPORT_FOLDER);mkdirSync(out,{recursive:true});const sentinel=join(folder,'sentinel.html');writeFileSync(sentinel,'keep');linkSync(sentinel,join(out,'index.html'));
 assert.throws(()=>writeRoomSetReport(pack,{root:folder}),/Linked\/non-file/);assert.equal(readFileSync(sentinel,'utf8'),'keep');assert.equal(readFileSync(join(out,'index.html'),'utf8'),'keep');
}));

test('bounded capture refuses a directory junction/symlink and preserves its target',()=>temporary(folder=>{
 const parent=join(folder,'docs/ui/room-review');mkdirSync(parent,{recursive:true});const target=join(folder,'elsewhere');mkdirSync(target);writeFileSync(join(target,'sentinel.txt'),'keep');const link=join(parent,'six-form-comparison');
 symlinkSync(target,link,process.platform==='win32'?'junction':'dir');try{assert.throws(()=>writeRoomSetReport(pack,{root:folder}),/Linked\/non-directory/);assert.equal(readFileSync(join(target,'sentinel.txt'),'utf8'),'keep');assert.deepEqual(readdirSync(target),['sentinel.txt']);}finally{unlinkSync(link);}
}));

test('fixed checked-in pack reproduces in foreground, preserving all fourteen previous outputs',()=>{
 assert.equal(verifyPreservedRoomReview(root).files,14);for(const f of pack.files)assert.equal(sha(readFileSync(join(root,REPORT_FOLDER,f.path))),f.sha256,f.path);
 const child=spawnSync(process.execPath,['tools/room-review/capture-room-set-report.mjs','--check'],{cwd:root,encoding:'utf8',timeout:30000});assert.equal(child.status,0,child.stderr);const r=JSON.parse(child.stdout);assert.equal(r.files.length,13);assert.equal(r.preserved.files,14);
});

test('selected original notice is embedded byte-for-byte with its fixed source hash',()=>{
 const notice=ROOM_SET_REPORT_SOURCE.notice,bytes=Buffer.from(files.get(notice.embeddedIn).text,'utf8').subarray(notice.byteOffset,notice.byteOffset+notice.bytes);
 assert.equal(bytes.length,1709);assert.equal(sha(bytes),'ebc22b296e8437cc85369484fd28ca07aed859fce623fbde26d5a093fe989ea6');
 assert.deepEqual(json('provenance.json').source.notice,notice);
});

test('bounded capture rejects a dangling output link without creating its target',()=>temporary(folder=>{
 const parent=join(folder,'docs/ui/room-review');mkdirSync(parent,{recursive:true});const target=join(folder,'missing-target'),link=join(parent,'six-form-comparison');
 symlinkSync(target,link,process.platform==='win32'?'junction':'dir');try{assert.throws(()=>writeRoomSetReport(pack,{root:folder}),/Linked\/non-directory/);assert.equal(existsSync(target),false);}finally{unlinkSync(link);}
}));

test('malformed consumed page containers refuse with the presentation error before partial render',()=>{
 for(const change of [v=>{v.counts=null;},v=>{v.sourceCoverage=null;},v=>{v.levels=null;},v=>{v.forms[0].contentBindings[0].portBindings=null;},v=>{v.forms[0].references[0].image=null;},v=>{v.forms[0].relations=null;},v=>{v.forms[0].unresolved[0].sourceExitIds=null;}]){const v=clone();change(v);assert.throws(()=>renderRoomSetComparison(v),{code:'invalid_report_view'});}
});

// Direct-renderer presentation probes; complete-packet authentication stays in
// createRoomSetReport/the public model. All valid pack files remain unchanged.
const budgetRefusal=fn=>assert.throws(fn,error=>error instanceof RoomSetReportError&&error.code==='invalid_report_view'&&error.message==='Presentation text budget exceeded.');

test('direct renderer counts one oversized property name before copying/rendering it',()=>{
 const v=clone();v.identity['x'.repeat(4000001)]='value';
 budgetRefusal(()=>renderRoomSetComparison(v));
 assert.equal(Object.isFrozen(v),false);assert.equal(Object.keys(v.identity).at(-1).length,4000001);
});

test('direct renderer accumulates property-name text across several individually bounded keys',()=>{
 const v=clone();for(let i=0;i<3;i++)v.identity['key'+i+'x'.repeat(1400000)]=null;
 assert.ok(Object.keys(v.identity).every(k=>k.length<4000000));
 budgetRefusal(()=>renderRoomSetComparison(v));
});

test('property names and string values share one presentation text budget',()=>{
 const v=clone();v.identity['x'.repeat(2000000)]='y'.repeat(2000000);
 budgetRefusal(()=>renderRoomSetComparison(v));
});

test('oversized-key refusal neither evaluates its getter nor reads ignored resources',()=>{
 const v=clone();let reads=0;Object.defineProperty(v.identity,'x'.repeat(4000001),{enumerable:true,get(){reads++;throw Error('key getter executed');}});
 Object.defineProperty(v,'resources',{enumerable:true,get(){reads++;throw Error('ignored resources read');}});
 budgetRefusal(()=>renderRoomSetComparison(v));assert.equal(reads,0);
});

test('every null form slot refuses with the coded presentation error before ID access',()=>{
 for(let i=0;i<6;i++){const v=clone();v.forms[i]=null;assert.throws(()=>renderRoomSetComparison(v),error=>error instanceof RoomSetReportError&&error.code==='invalid_report_view');}
});
