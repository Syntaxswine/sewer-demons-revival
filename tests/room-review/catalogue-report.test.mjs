/** Actual fixed-v10 models; mutations below are labelled presentation/adversarial cases only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative} from 'node:path';
import * as p from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {projectCatalogueForm} from 'sewer-demons-revival/room-review/catalogue';
import * as api from 'sewer-demons-revival/room-review/catalogue-report';
import {buildLostAndFoundPlan} from '../../packages/room-review/catalogue-report-plan.mjs';
import {renderCatalogueOverviewPage,renderLostAndFoundPage} from '../../packages/room-review/catalogue-report-render.mjs';
const input=p.getMeasuredRoomCatalogueInput(),descriptor=p.createMeasuredRoomCatalogueDescriptor(),local=p.createMeasuredRoomCatalogueLocal('frontage.open-lost-found-counter');
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.pack;};
const pack=yes(api.createCatalogueReport(input,descriptor,local)),files=new Map(pack.files.map(f=>[f.path,f]));
const json=path=>JSON.parse(files.get(path).text),overview=json('data/overview.json'),form=json('data/lost-and-found.json'),layout=json('layout.json');
const sha=x=>createHash('sha256').update(x).digest('hex'),ref=({text,...r})=>r;
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b} SVG pixels`);
const unescape=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const freezeCheck=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(freezeCheck);}};
function prior(){let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior child read');}});return {pack:{reportVersion:1,scope:pack.scope,files:[child]},child,reads:()=>reads};}
function refusal(make,code){const old=prior(),r=make(old.pack);assert.equal(r.ok,false);assert.equal(r.pack,old.pack);assert.equal(old.reads(),0);assert.equal(Object.isFrozen(old.pack),false);assert.equal(Object.isFrozen(old.child),false);freezeCheck(r.error);if(code)assert.equal(r.error.code,code);return r;}

test('only implemented report factory; one overview and one actual LAF page',()=>{
 assert.deepEqual(Object.keys(api),['createCatalogueReport']);assert.equal(pack.reportVersion,1);assert.equal(pack.scope,'development-catalogue-first-laf-report');
 assert.equal(pack.identity.archetypeId,'frontage.open-lost-found-counter');assert.equal(pack.files.length,10);
 assert.deepEqual(pack.files.filter(f=>f.mediaType==='text/html').map(f=>f.path),['forms/lost-and-found.html','index.html']);
 assert.equal(overview.forms.length,14);assert.equal(overview.counts.checkedBodyPaths,202);assert.equal(overview.counts.checkedFullLanePaths,196);
 assert.equal(files.get('data/overview.json').sha256,'025296ff086b47bccf762bbc6b1403780434e744251e508229661fd69e828489');
 assert.equal(files.get('data/lost-and-found.json').sha256,'4b108e661ee253accd3d571c1e379b33be5806d4172759c47ade8c12e085c302');
});
test('implemented resource ledger, its explicit self rule and complete API file hashes',()=>{
 const ledger=json('provenance.json');assert.deepEqual(ledger.resources,pack.files.filter(f=>f.path!=='provenance.json').map(ref));
 assert.equal(ledger.ledgerSelf.path,'provenance.json');assert.ok(ledger.ledgerSelf.hashLocation.includes('API pack.files'));
 const names=new Set();for(const f of pack.files){assert.equal(names.has(f.path),false);names.add(f.path);assert.ok(f.path.split('/').every(p=>p&&p!=='.'&&p!=='..'));assert.equal(f.bytes,Buffer.byteLength(f.text));assert.equal(f.sha256,sha(f.text));}
 assert.equal(pack.totalBytes,pack.files.reduce((n,f)=>n+f.bytes,0));assert.ok(pack.totalBytes<4_000_000);
 assert.equal(pack.packId,'catalogue-report:'+sha(canonicalRoomData({reportVersion:1,scope:pack.scope,identity:pack.identity,files:pack.files.map(ref)})));
 freezeCheck(pack);assert.throws(()=>{pack.files[0].text='changed';},TypeError);
 assert.deepEqual(ledger.coverage.includedFormIds,['frontage.open-lost-found-counter']);assert.equal(ledger.coverage.formPages,1);
 assert.equal(ledger.claims.browserReadabilityObserved,false);assert.equal(ledger.visualFilesAdopted,false);assert.equal(ledger.campaign.instanceCount,0);
});

test('captured portable closure and complete external receipt equal the public factory bytes',()=>{
 const root=fileURLToPath(new URL('../../docs/ui/room-review/catalogue-report-first-laf-v1/',import.meta.url)),names=[];
 const walk=dir=>{for(const entry of readdirSync(dir,{withFileTypes:true})){const path=resolve(dir,entry.name);assert.equal(entry.isSymbolicLink(),false);if(entry.isDirectory())walk(path);else names.push(relative(root,path).replaceAll('\\','/'));}};walk(root);
 assert.deepEqual(names.sort(),pack.files.map(f=>f.path));
 for(const f of pack.files)assert.equal(readFileSync(resolve(root,f.path),'utf8'),f.text,f.path);
 const receipt=JSON.parse(readFileSync(new URL('../../docs/ui/room-review/catalogue-report-first-laf-v1.receipt.json',import.meta.url),'utf8'));
 assert.deepEqual(receipt,{reportVersion:pack.reportVersion,scope:pack.scope,packId:pack.packId,totalBytes:pack.totalBytes,identity:pack.identity,files:pack.files.map(ref)});
});
test('two original exit identities stay on one unmatched source seam',()=>{
 const v=json('data/lost-and-found.json'),html=files.get('forms/lost-and-found.html').text;
 assert.equal(v.local.ports.length,1);assert.deepEqual(v.local.ports[0].sourceExitIds,['TheLostAndFound:exit:0','TheLostAndFound:exit:1']);
 assert.equal(v.local.ports[0].portId,'port.public-front');assert.equal(v.local.ports[0].isolatedPlaneBodyReady,false);assert.equal(v.local.ports[0].sourceEntryBound,false);
 for(const id of v.local.ports[0].sourceExitIds)assert.ok(html.includes(id));
 assert.ok(html.includes('TheTill'));assert.ok(html.includes('TheWheel'));assert.ok(html.includes('not action buttons'));
 assert.equal(v.sourceContext.sourceEffects[0].source,'$keeperTalked to true');assert.equal(v.guarantees.sourceEffectsExecuted,false);
 assert.equal(v.sourceForm.reservedZones[0].contents.length,0);assert.ok(html.includes('Staff/exterior support'));
});
test('all body/full-lane table records, points, status and raw floors retain producer order',()=>{
 const html=files.get('forms/lost-and-found.html').text;
 const rows=[...html.matchAll(/<tr data-record-id="([BF]\d+)" data-source-index="(\d+)" data-points="([^"]*)"/g)].map(m=>({id:m[1],index:Number(m[2]),points:JSON.parse(unescape(m[3]))}));
 assert.equal(rows.length,40);
 for(const [group,records] of [['B',local.local.ordinaryPaths],['F',local.local.fullLanePaths]]){
  const actual=rows.filter(r=>r.id.startsWith(group));assert.equal(actual.length,records.length);
  actual.forEach((r,i)=>{assert.equal(r.id,group+String(i+1).padStart(2,'0'));assert.equal(r.index,i);assert.deepEqual(r.points,records[i].points);assert.ok(html.includes(records[i].localFloorId));});
 }
 assert.ok(html.includes('table class="ordered-paths"'));assert.ok(html.includes('min-width:1080px'));
 assert.ok(html.includes('.point-record{white-space:nowrap}'));assert.ok(html.includes('th{background:'));
 assert.ok(html.includes('white-space:nowrap;overflow-wrap:normal'));
 assert.equal((html.match(/role="region"/g)||[]).length,(html.match(/tabindex="0"/g)||[]).length);
});
test('both exact slices retain higher obstruction data and no filled query AABB',()=>{
 assert.deepEqual(layout.plans.map(p=>p.slice),[{minH:0,maxH:1.75},{minH:0,maxH:2.4}]);
 for(const plan of layout.plans){
  assert.equal(plan.supports.length,1);assert.deepEqual(plan.supports[0].bounds,form.query.geometry.supports[0].bounds);
  assert.equal(plan.blockers.length,367);assert.deepEqual(plan.higherBand,{minH:2.47,maxH:3.1});
  for(const b of plan.blockers){const source=form.query.geometry.blockers.find(s=>s.id===b.id);assert.deepEqual(b.bounds,source.bounds);assert.equal(b.positiveSliceOverlap,source.bounds.min.h<plan.slice.maxH&&source.bounds.max.h>plan.slice.minH);}
  assert.equal(plan.blockers.filter(b=>b.counter).length,2);
  const svg=files.get(plan.resourcePath).text;assert.ok(svg.includes('.cp-extent{fill:none;'));assert.equal((svg.match(/class="cp-support"/g)||[]).length,1);
  assert.ok(svg.includes('data-role="unfilled-query-extent"'));assert.equal(svg.includes('<image'),false);
 }
 const upper=files.get('plans/lost-and-found-full-lane.svg').text;
 assert.equal((upper.match(/data-above-slice="true"/g)||[]).length,layout.plans[1].blockers.filter(b=>b.aboveSlice).length);
});
test('finite metre projection exactly maps supports/blockers and every preserved path point',()=>{
 for(const plan of layout.plans){const {originX,originY,pixelsPerMetre:s}=plan.projection;
  for(const b of [...plan.supports,...plan.blockers,...plan.reservedZones]){const r=b.svg,q=b.bounds;almost(r.x,originX+q.min.x*s);almost(r.y,originY-q.max.y*s);almost(r.width,(q.max.x-q.min.x)*s);almost(r.height,(q.max.y-q.min.y)*s);}
  plan.selectedPath.points.forEach((p,i)=>{almost(plan.selectedPath.svgPoints[i].x,originX+p.x*s);almost(plan.selectedPath.svgPoints[i].y,originY-p.y*s);});
  const first=plan.profile==='body'?form.local.ordinaryPaths[0]:form.local.fullLanePaths[0];assert.deepEqual(plan.selectedPath.points,first.points);
  assert.equal(plan.projection.localFloorId,'floor.lost-found-customer-pad');assert.equal(plan.projection.localFloorH,0);
 }
});
test('outer mating plane, normal and distinct inward pad preserve actual measured positions',()=>{
 for(const plan of layout.plans){const p=plan.ports[0],s=plan.projection.pixelsPerMetre,origin=plan.projection;assert.deepEqual(p.localPoint,local.local.ports[0].position);assert.deepEqual(p.normal,{x:0,y:-1});
  assert.deepEqual(p.inwardApproach.localPoint,{h:0,x:0,y:-.85});assert.notEqual(p.localPoint.y,p.inwardApproach.localPoint.y);
  almost(p.plane[1].x-p.plane[0].x,s);almost(p.plane[1].y,p.plane[0].y);
  almost(p.normalArrow[0].y,origin.originY+1.4*s);almost(p.normalArrow[1].y-p.normalArrow[0].y,.4*s);
 }
 assert.equal(form.local.anchors.find(a=>a.anchorId==='landmark.deferred-staff-space').supportId,null);
 assert.equal(form.local.anchors.find(a=>a.anchorId==='item-reserved.deferred-content').ordinaryBodyReady,false);
});
test('stable callouts keep measured markers, coincidence disclosure and separated leaders',()=>{
 const distance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/den)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
 for(const plan of layout.plans){assert.equal(plan.callouts.length,9);const q=plan.projection;
  for(const c of plan.callouts){almost(c.marker.x,q.originX+c.localPoint.x*q.pixelsPerMetre);almost(c.marker.y,q.originY-c.localPoint.y*q.pixelsPerMetre);assert.deepEqual(c.leader[0],c.marker);
   for(const other of plan.callouts){if(c.marker.x===other.marker.x&&c.marker.y===other.marker.y)continue;
    for(let i=1;i<c.leader.length;i++)assert.ok(distance(other.marker,c.leader[i-1],c.leader[i])>=6-1e-7,`${c.key} passes ${other.key}`);
   }
  }
  const a=plan.callouts.find(c=>c.key==='A1'),b=plan.callouts.find(c=>c.key==='A2');assert.deepEqual(a.marker,b.marker);assert.deepEqual(a.samePlanPointKeys,['A1','A2']);assert.notDeepEqual(a.leader,b.leader);
 }
});
test('declared SVG text extents are finite, contained, separated and keyed to real SVG nodes',()=>{
 for(const plan of layout.plans){assert.equal(plan.texts.length,30);assert.equal(plan.canvas.cssScale,1);assert.equal(plan.canvas.minimumFontPx,14);
  const svg=files.get(plan.resourcePath).text;
  for(const [i,t] of plan.texts.entries()){const b=t.extent;assert.ok(t.fontPx>=14);assert.ok(Object.values(b).every(Number.isFinite));assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=1000&&b.y+b.height<=660,t.text);assert.ok(svg.includes(`data-layout-text-id="${t.id}"`));
   for(const old of plan.texts.slice(0,i)){const q=old.extent;assert.ok(!(Math.min(b.x+b.width,q.x+q.width)>Math.max(b.x,q.x)&&Math.min(b.y+b.height,q.y+q.height)>Math.max(b.y,q.y)),`${t.text} overlaps ${old.text}`);}
  }
 }
 assert.ok(files.get('forms/lost-and-found.html').text.includes('width:1000px;min-width:1000px;max-width:none;height:660px'));
});
test('independent transform floors, exact raw context and immutable models remain unchanged',()=>{
 assert.deepEqual(form,projectCatalogueForm(input,descriptor,local).view);
 assert.deepEqual(form.comparisons.transforms.map(p=>p.quarterTurn),[0,1,2,3]);
 assert.deepEqual(form.comparisons.transforms.map(p=>p.floorMapping[0].querySurfaceH),[2,3,4,5]);
 assert.ok(form.comparisons.transforms.every(p=>p.floorMapping[0].localSurfaceH===0));
 assert.equal(overview.sourceCoverage.physicalRoots,172);assert.equal(overview.resources.sourceLedger.sourceEffects.length,950);
});
test('presentation-only malicious strings are escaped; altered producer data refuses',()=>{
 const o=structuredClone(overview),f=structuredClone(form);o.resources.relations[0].evidence='<script>bad()</script>';f.sourceContext.sourceEffects[0].source='<img src=x onerror="bad()">';f.sourceContext.sourceExits[1].actionLabel='" onclick="bad()';
 const plans=layout.plans.map(p=>({path:p.resourcePath,svg:files.get(p.resourcePath).text,layout:p}));
 const html=renderCatalogueOverviewPage(o)+renderLostAndFoundPage(f,plans);
 assert.equal(html.includes('<script>'),false);assert.equal(html.includes('<img '),false);assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('&lt;img'));
 const changed=structuredClone(local);changed.sourceContext.sourceEffects[0].source='<script>bad()</script>';const {artifactId,...body}=changed;changed.artifactId='measured-catalogue-local:'+digestRoomData(body);
 refusal(prior=>api.createCatalogueReport(input,descriptor,changed,{acceptedPack:prior}),'CATALOGUE_ARTIFACT_IDENTITY');
});
test('presentation-only elbow mutation keeps every point; not accepted producer evidence',()=>{
 const v=structuredClone(form),path=v.local.ordinaryPaths[0];path.points.splice(1,0,{x:.12,y:-.8,h:0});
 const p=buildLostAndFoundPlan(v,'body',layout.plans[0].callouts);assert.equal(p.layout.selectedPath.points.length,3);assert.equal(p.layout.selectedPath.svgPoints.length,3);
 assert.ok(p.svg.includes('data-local-points="'+JSON.stringify(path.points).replaceAll('"','&quot;')+'"'));
});
for(const value of [null,[],{},'not json'])test('malformed raw input refuses '+JSON.stringify(value),()=>{
 refusal(prior=>api.createCatalogueReport(value,descriptor,local,{acceptedPack:prior}));
});
test('foreign context and incomplete descriptor preserve exact opaque prior',()=>{
 refusal(prior=>api.createCatalogueReport(input,descriptor,local,{context:{...input.context,libraryId:'foreign'},acceptedPack:prior}),'CATALOGUE_CONTEXT');
 refusal(prior=>api.createCatalogueReport(input,{...descriptor,forms:descriptor.forms.slice(1)},local,{acceptedPack:prior}),'CATALOGUE_ARTIFACT_IDENTITY');
});
test('another valid form and a valid alternative LAF work identity are outside this report',()=>{
 refusal(prior=>api.createCatalogueReport(input,descriptor,p.createMeasuredRoomCatalogueLocal(descriptor.forms[0].archetypeId),{acceptedPack:prior}),'catalogue_report_form_scope');
 const altered=p.createMeasuredRoomCatalogueLocal(local.archetypeId,{pathCheckLimit:8191});
 refusal(prior=>api.createCatalogueReport(input,descriptor,altered,{acceptedPack:prior}),'catalogue_review_artifact_mismatch');
});
test('accessor/unknown options and hostile thrown objects never execute callbacks or escape',()=>{
 let calls=0;const bad={};Object.defineProperty(bad,'schemaVersion',{enumerable:true,get(){calls++;throw Error();}});
 refusal(prior=>api.createCatalogueReport(bad,descriptor,local,{acceptedPack:prior}));assert.equal(calls,0);
 refusal(prior=>api.createCatalogueReport(input,descriptor,local,{acceptedPack:prior,persist(){calls++;}}),'invalid_catalogue_report_options');assert.equal(calls,0);
 const error=new Proxy({}, {getOwnPropertyDescriptor(){throw Error('format');}}),proxy=new Proxy({}, {ownKeys(){throw error;}});
 refusal(prior=>api.createCatalogueReport(proxy,descriptor,local,{acceptedPack:prior}),'catalogue_report_refused');
});
test('raw changing proxy is snapshotted once before both model/ledger/render phases',()=>{
 const alternate=p.createMeasuredRoomCatalogueLocal(local.archetypeId,{pathCheckLimit:8191});let reads=0,snapshot=local;
 const proxy=new Proxy({}, {ownKeys(){snapshot=++reads===1?local:alternate;return Reflect.ownKeys(snapshot);},getOwnPropertyDescriptor(_,key){const d=Object.getOwnPropertyDescriptor(snapshot,key);return d?{...d,configurable:true}:undefined;}});
 const result=yes(api.createCatalogueReport(input,descriptor,proxy));assert.equal(reads,1);assert.equal(result.packId,pack.packId);assert.deepEqual(result.files,pack.files);
});
test('quiet deterministic repeat consumes no clock/RNG/DOM/storage/dispatch and freezes no caller',()=>{
 const mutable=structuredClone(local),before=canonicalRoomData(mutable),saved={Date:globalThis.Date,random:Math.random},globals=new Map();
 try{
  globalThis.Date=class {constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};
  for(const key of ['window','document','localStorage','dispatch']){globals.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,get(){throw Error(key);}});}
  assert.equal(yes(api.createCatalogueReport(input,descriptor,mutable)).packId,pack.packId);assert.equal(canonicalRoomData(mutable),before);assert.equal(Object.isFrozen(mutable),false);
 }finally{globalThis.Date=saved.Date;Math.random=saved.random;for(const [key,d] of globals){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}}
});
