/** Actual fixed-v10/e827 models. All adversarial/bent mutations are labelled below. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdtempSync,mkdirSync,writeFileSync,unlinkSync,rmSync,realpathSync,lstatSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,dirname,join,basename,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import * as p from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import * as api from 'sewer-demons-revival/room-review/catalogue-report-complete';
import {buildCataloguePlan} from '../../packages/room-review/catalogue-complete-plan.mjs';
import {renderCompleteForm} from '../../packages/room-review/catalogue-complete-render.mjs';
import {verifyCompleteResources} from '../../tools/room-review/catalogue-complete-files.mjs';
const base=new URL('../../docs/ui/room-review/catalogue-report-complete-v1/',import.meta.url),root=fileURLToPath(base);
const read=path=>readFileSync(new URL(path,base),'utf8'),json=path=>JSON.parse(read(path));
const input=p.getMeasuredRoomCatalogueInput(),descriptor=p.createMeasuredRoomCatalogueDescriptor();
const complete=json('catalogue.json'),refs=complete.packetReferences,receipt=JSON.parse(readFileSync(new URL('../../docs/ui/room-review/catalogue-report-complete-v1.receipt.json',import.meta.url),'utf8'));
const examples=JSON.parse(readFileSync(new URL('../../docs/ui/room-review/catalogue-model-v1/example.json',import.meta.url),'utf8'));
const sha=x=>createHash('sha256').update(x).digest('hex'),metadata=({text,...r})=>r,yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.packet;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}; SVG roundoff only`);
const overlap=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
const freezeCheck=x=>{if(x&&typeof x==='object'){assert.equal(Object.isFrozen(x),true);Object.values(x).forEach(freezeCheck);}};
function prior(kind='form',isDescriptor=false){let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child');}});return {value:{reportVersion:1,scope:isDescriptor?'development-catalogue-complete-descriptor':'development-catalogue-complete-packet',kind,files:child},child,reads:()=>reads};}
function refused(make,kind='form',isDescriptor=false,code){const old=prior(kind,isDescriptor),r=make(old.value);assert.equal(r.ok,false);assert.equal(r[isDescriptor?'descriptor':'packet'],old.value);assert.equal(old.reads(),0);assert.equal(Object.isFrozen(old.value),false);assert.equal(Object.isFrozen(old.child),false);freezeCheck(r.error);if(code)assert.equal(r.error.code,code);return r;}

test('distinct bounded API and complete portable resource/self-ledger handling',()=>{
 assert.deepEqual(Object.keys(api).sort(),['CATALOGUE_REPORT_LIMITS','createCatalogueReportDescriptor','createCatalogueReportPacket']);
 assert.equal(refs.length,15);assert.equal(receipt.resourceCount,90);assert.equal(complete.resources.length,89);
 assert.ok(receipt.totalBytes<=api.CATALOGUE_REPORT_LIMITS.completeBytes);assert.ok(Buffer.byteLength(read('catalogue.json'))<256000);
 assert.equal(receipt.descriptorId,'catalogue-complete-descriptor:'+sha(read('catalogue.json')));
 const paths=[];const walk=dir=>{for(const x of readdirSync(dir,{withFileTypes:true})){assert.equal(x.isSymbolicLink(),false);const path=resolve(dir,x.name);if(x.isDirectory())walk(path);else paths.push(relative(root,path).replaceAll('\\','/'));}};walk(root);assert.deepEqual(paths.sort(),receipt.files.map(f=>f.path));
 for(const f of receipt.files){const bytes=readFileSync(new URL(f.path,base));assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256);}
 assert.deepEqual(complete.resources,receipt.files.filter(f=>f.path!=='catalogue.json'));assert.ok(complete.self.hashLocation.includes('External'));
 assert.deepEqual(complete.totals,{bodyChecked:202,formPages:14,htmlPages:15,laneChecked:196,laneUnbound:6,peerBytes:receipt.totalBytes-Buffer.byteLength(read('catalogue.json')),peerResources:89});
 assert.equal(complete.claims.visualFilesAdopted,false);assert.equal(complete.claims.nativeMovementProved,false);
});

test('actual overview packet preserves exact accepted source/model and all fourteen page links',()=>{
 const packet=yes(api.createCatalogueReportPacket(input,descriptor));assert.deepEqual(packet.reference,refs[0]);
 for(const f of packet.files)assert.equal(f.text,read(f.path));
 const model=json('models/overview.json');assert.equal(sha(read('models/overview.json')),examples.overview.view.sha256);
 assert.equal(model.forms.length,14);assert.equal(model.levels.length,9);assert.equal(model.sourceCoverage.artReferences,187);assert.equal(model.sourceCoverage.sourceEffects,950);
 const html=read('index.html');for(let i=1;i<=14;i++)assert.ok(html.includes(`href="forms/form-${String(i).padStart(2,'0')}.html"`));
 freezeCheck(packet);
});

for(let index=0;index<descriptor.forms.length;index++)test('actual form '+(index+1)+' '+descriptor.forms[index].archetypeId,()=>{
 const ref=descriptor.forms[index],slot=String(index+1).padStart(2,'0'),local=p.createMeasuredRoomCatalogueLocal(ref.archetypeId),before=canonicalRoomData(local);
 const packet=yes(api.createCatalogueReportPacket(input,descriptor,local));assert.deepEqual(packet.reference,refs[index+1]);assert.equal(canonicalRoomData(local),before);
 assert.ok(packet.totalBytes<=4_000_000&&packet.files.length===6);for(const f of packet.files){assert.equal(f.text,read(f.path));assert.ok(f.bytes<=2_000_000);assert.equal(f.sha256,sha(f.text));}
 const v=json(`models/form-${slot}.json`),layout=json(`layouts/form-${slot}.json`),html=read(`forms/form-${slot}.html`),ledger=json(`ledgers/form-${slot}.json`);
 assert.equal(sha(read(`models/form-${slot}.json`)),examples.forms[index].view.sha256);assert.equal(v.identity.localId,ref.artifactId);assert.deepEqual(ledger.resources,packet.reference.files.filter(f=>f.path!==`ledgers/form-${slot}.json`));
 assert.equal(layout.plans.length,2);assert.equal(v.comparisons.transforms.length,4);assert.equal(v.campaign.instanceCount,0);assert.equal(v.guarantees.nativeProviderProved,false);
 for(const [profile,records] of [['body',v.local.ordinaryPaths],['lane',v.local.fullLanePaths]]){
  const plan=layout.plans.find(p=>p.profile===profile),svg=read(plan.resourcePath);assert.ok(html.includes(svg));
  near(plan.slice.minH,v.query.geometry.floors[0].surfaceH);near(plan.slice.maxH,plan.slice.minH+(profile==='body'?1.75:v.local.laneProfile.heightM));
  assert.equal(plan.supports.length,v.query.geometry.supports.length);assert.equal(plan.blockers.length,v.query.geometry.blockers.length);
  const matrix=plan.projection.matrix,project=q=>({x:plan.projection.originX+(matrix.xx*q.x+matrix.xy*q.y)*plan.projection.pixelsPerMetre,y:plan.projection.originY+(matrix.yx*q.x+matrix.yy*q.y)*plan.projection.pixelsPerMetre});
  for(const c of plan.callouts){const point=project(c.localPoint);near(c.marker.x,point.x);near(c.marker.y,point.y);assert.deepEqual(c.leader[0],c.marker);}
  for(const s of plan.supports){assert.ok(svg.includes('data-support-id="'+esc(s.id)+'"'));const points=[s.bounds.min,s.bounds.max,{x:s.bounds.min.x,y:s.bounds.max.y},{x:s.bounds.max.x,y:s.bounds.min.y}].map(project);near(s.svg.x,Math.min(...points.map(p=>p.x)));near(s.svg.y,Math.min(...points.map(p=>p.y)));near(s.svg.width,Math.max(...points.map(p=>p.x))-s.svg.x);near(s.svg.height,Math.max(...points.map(p=>p.y))-s.svg.y);}
  assert.ok(svg.includes('.extent{fill:none'));assert.equal(plan.canvas.cssScale,1);
  for(let i=0;i<plan.texts.length;i++){const t=plan.texts[i];assert.ok(t.fontPx>=14);assert.ok(svg.includes('data-layout-text-id="'+t.id+'"'));const b=t.extent;assert.ok([b.x,b.y,b.width,b.height].every(Number.isFinite));assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=1000&&b.y+b.height<=660,t.text);for(const other of plan.texts.slice(i+1))assert.equal(overlap(b,other.extent),false,t.text+' / '+other.text);}
  for(let i=0;i<records.length;i++){const r=records[i],rid=(profile==='body'?'B':'F')+String(i+1).padStart(2,'0');assert.ok(html.includes(`data-record-id="${rid}" data-source-index="${i}" data-points="${esc(JSON.stringify(r.points))}"`));}
  if(plan.selectedPath){assert.deepEqual(plan.selectedPath.points,records[plan.selectedPath.index].points);assert.deepEqual(plan.selectedPath.svgPoints,plan.selectedPath.points.map(project));const actual=svg.match(/<polyline class="witness"[^>]*\spoints="([^"]*)"/)[1].split(' ').map(p=>{const [x,y]=p.split(',').map(Number);return {x,y};});assert.deepEqual(actual,plan.selectedPath.svgPoints);}
  assert.ok(html.includes('white-space:nowrap')&&html.includes('min-width:1080px')&&html.includes('tabindex="0"'));
 }
 assert.ok(html.includes(esc(v.identity.archetypeId)));for(const u of v.sourceContext.unresolved)assert.ok(html.includes(esc(u.code)));
 freezeCheck(packet);
});

test('all six unbound wider Drain records and raised/low lane floors remain explicit',()=>{
 let body=0,lane=0,unbound=0,bent=0;const heights=new Set();
 for(let i=1;i<=14;i++){const slot=String(i).padStart(2,'0'),v=json(`models/form-${slot}.json`);body+=v.local.ordinaryPaths.filter(p=>p.status==='checked').length;lane+=v.local.fullLanePaths.filter(p=>p.status==='checked').length;unbound+=v.local.fullLanePaths.filter(p=>p.status==='unbound').length;bent+=v.local.fullLanePaths.filter(p=>p.points.length>2).length;heights.add(v.local.laneProfile.heightM);}
 assert.deepEqual([body,lane,unbound],[202,196,6]);assert.deepEqual([...heights].sort(),[1.9,2,2.4]);
 const sump=json('layouts/form-03.json');near(sump.plans[0].slice.minH,.6);near(sump.plans[0].slice.maxH,2.35);near(sump.plans[1].slice.maxH,2.6);
 const drain=json('models/form-06.json');assert.equal(drain.local.fullLanePaths.filter(r=>r.status==='unbound'&&r.localFloorId===null&&r.points.length===0&&r.diagnosticCodes.includes('LOCAL_PROFILE_PATH_UNBOUND')).length,6);
 assert.ok(read('forms/form-06.html').includes('No supplied points; no verified corridor'));
 assert.equal(bent,36,'Actual three-point wider records, not presentation mutations.');
});

test('the real exporter verifier refuses missing/extra/changed/escaping resources without writes',()=>{
 const temp=realpathSync(tmpdir()),dir=mkdtempSync(join(temp,'sdr-u48-files-'));assert.ok(dir.startsWith(temp+sep));
 try{
  for(const f of receipt.files){const path=resolve(dir,f.path);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,readFileSync(new URL(f.path,base)));}
  assert.equal(verifyCompleteResources(dir,receipt).allHashesVerified,true);
  const path=resolve(dir,'NOTICE.txt'),original=readFileSync(path);writeFileSync(path,'changed');assert.throws(()=>verifyCompleteResources(dir,receipt));assert.equal(readFileSync(path,'utf8'),'changed');writeFileSync(path,original);
  writeFileSync(resolve(dir,'extra.txt'),'extra');assert.throws(()=>verifyCompleteResources(dir,receipt));assert.equal(readFileSync(resolve(dir,'extra.txt'),'utf8'),'extra');unlinkSync(resolve(dir,'extra.txt'));
  unlinkSync(path);assert.throws(()=>verifyCompleteResources(dir,receipt));writeFileSync(path,original);
  const escaped=structuredClone(receipt);escaped.files[0].path='../outside';assert.throws(()=>verifyCompleteResources(dir,escaped));assert.equal(verifyCompleteResources(dir,receipt).writes,false);
 }finally{assert.equal(realpathSync(dir),dir);assert.ok(dir.startsWith(temp+sep)&&basename(dir).startsWith('sdr-u48-files-'));const noLinks=p=>{assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const x of readdirSync(p))noLinks(join(p,x));};noLinks(dir);rmSync(dir,{recursive:true});}
});

test('descriptor validates compact references without collecting absent text',()=>{
 const r=api.createCatalogueReportDescriptor(input,descriptor,refs);assert.equal(r.ok,true,JSON.stringify(r.error));assert.equal(r.descriptor.file.text,read('catalogue.json'));assert.equal(r.descriptor.totalBytes,receipt.totalBytes);freezeCheck(r.descriptor);
 assert.ok(r.descriptor.file.text.includes('References only'));assert.ok(!Object.hasOwn(refs[1].files[0],'text'));
});
test('malformed/incomplete/foreign/reordered/changed reference candidates preserve opaque prior',()=>{
 for(const mutate of [()=>null,r=>r.slice(1),r=>r.reverse(),r=>{r[1].identity.context.libraryId='foreign';return r;},r=>{r[2].files[0].sha256='a'.repeat(64);return r;},r=>{r[3].files[0].path='../escape';return r;},r=>{r[4].coverage.bodyChecked++;return r;},r=>{r[5].files[0].mediaType='application/javascript';return r;}])refused(prior=>api.createCatalogueReportDescriptor(input,descriptor,mutate(structuredClone(refs)),{acceptedDescriptor:prior}),'overview',true);
});
test('reference text budget includes oversized property names and preserves opaque prior',()=>{
 const huge=structuredClone(refs);huge[0]['x'.repeat(256001)]='value';refused(prior=>api.createCatalogueReportDescriptor(input,descriptor,huge,{acceptedDescriptor:prior}),'overview',true,'catalogue_complete_budget');
});
for(const value of [null,[],{},'not data'])test('malformed artifact retains exact prior '+JSON.stringify(value),()=>{
 const l=p.createMeasuredRoomCatalogueLocal(descriptor.forms[0].archetypeId);refused(prior=>api.createCatalogueReportPacket(value,descriptor,l,{acceptedPacket:prior}));
});
test('foreign context, incomplete descriptor and valid alternate local refuse without child reads',()=>{
 const l=p.createMeasuredRoomCatalogueLocal(descriptor.forms[0].archetypeId);
 refused(prior=>api.createCatalogueReportPacket(input,descriptor,l,{context:{...input.context,libraryId:'foreign'},acceptedPacket:prior}));
 refused(prior=>api.createCatalogueReportPacket(input,{...descriptor,forms:descriptor.forms.slice(1)},l,{acceptedPacket:prior}));
 const alternate=p.createMeasuredRoomCatalogueLocal(l.archetypeId,{pathCheckLimit:8191});refused(prior=>api.createCatalogueReportPacket(input,descriptor,alternate,{acceptedPacket:prior}),'form',false,'catalogue_review_artifact_mismatch');
});
test('unsafe options/getters/error objects are bounded and never invoked',()=>{
 let reads=0;const l=p.createMeasuredRoomCatalogueLocal(descriptor.forms[0].archetypeId),bad={};Object.defineProperty(bad,'schemaVersion',{enumerable:true,get(){reads++;throw Error('getter');}});
 refused(prior=>api.createCatalogueReportPacket(bad,descriptor,l,{acceptedPacket:prior}));
 refused(prior=>api.createCatalogueReportPacket(input,descriptor,l,{acceptedPacket:prior,persist(){reads++;}}));
 const hostile=new Proxy({}, {getOwnPropertyDescriptor(){throw Error('formatter');}}),proxy=new Proxy({}, {ownKeys(){throw hostile;}});refused(prior=>api.createCatalogueReportPacket(proxy,descriptor,l,{acceptedPacket:prior}));assert.equal(reads,0);
});
test('raw changing local is snapshotted once before validation/render/ledger',()=>{
 const l=p.createMeasuredRoomCatalogueLocal(descriptor.forms[0].archetypeId),alt=p.createMeasuredRoomCatalogueLocal(l.archetypeId,{pathCheckLimit:8191});let reads=0,current=l;
 const proxy=new Proxy({}, {ownKeys(){current=++reads===1?l:alt;return Reflect.ownKeys(current);},getOwnPropertyDescriptor(_,k){const d=Object.getOwnPropertyDescriptor(current,k);return d?{...d,configurable:true}:undefined;}});
 const packet=yes(api.createCatalogueReportPacket(input,descriptor,proxy));assert.equal(reads,1);assert.deepEqual(packet.reference,refs[1]);
});
test('quiet deterministic packet/descriptor repeats use no clock/RNG/DOM/storage/source dispatch',()=>{
 const l=structuredClone(p.createMeasuredRoomCatalogueLocal(descriptor.forms[1].archetypeId)),before=canonicalRoomData(l),savedDate=globalThis.Date,savedRandom=Math.random,globals=new Map();
 try{globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};for(const k of ['window','document','localStorage','dispatch']){globals.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,get(){throw Error(k);}});}
  assert.deepEqual(yes(api.createCatalogueReportPacket(input,descriptor,l)).reference,refs[2]);assert.equal(api.createCatalogueReportDescriptor(input,descriptor,refs).descriptor.file.text,read('catalogue.json'));assert.equal(canonicalRoomData(l),before);assert.equal(Object.isFrozen(l),false);
 }finally{globalThis.Date=savedDate;Math.random=savedRandom;for(const [k,d] of globals){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});
test('presentation-only escaping and bent/empty point lists; no mutated producer acceptance claim',()=>{
 const v=json('models/form-06.json'),layouts=json('layouts/form-06.json').plans,plans=layouts.map(layout=>({path:layout.resourcePath,layout,svg:read(layout.resourcePath)}));
 const hostile='\"><script>bad()</script><img src=x onerror=bad()> &';v.sourceContext.sourceExits[0].actionLabel=hostile;
 const html=renderCompleteForm(v,'06',plans);assert.ok(html.includes(esc(hostile)));assert.equal(html.includes('<script>bad'),false);assert.equal(html.includes('<img src=x'),false);
 const bent=structuredClone(v);bent.local.ordinaryPaths[0].points.splice(1,0,{x:.55,y:0,h:0});const plan=buildCataloguePlan(bent,'06','body',layouts[0].callouts);assert.equal(plan.layout.selectedPath.points.length,3);assert.equal(plan.layout.selectedPath.svgPoints.length,3);assert.ok(plan.svg.includes('data-local-points="'+esc(JSON.stringify(bent.local.ordinaryPaths[0].points))+'"'));
 const empty=structuredClone(v);empty.local.fullLanePaths=empty.local.fullLanePaths.map(r=>({...r,status:'unbound',points:[],localFloorId:null}));assert.equal(buildCataloguePlan(empty,'06','lane',layouts[0].callouts).layout.selectedPath,null);
});
