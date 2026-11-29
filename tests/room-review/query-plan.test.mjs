/** U4.3 tests over the fixed accepted first-vault view, not new room geometry. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,mkdirSync,copyFileSync,readdirSync,rmSync} from 'node:fs';
import {join,dirname,resolve,basename,posix} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {loadFixedVault,sha256} from '../../tools/room-review/vault-input.mjs';
import {projectVaultReview} from '../../packages/room-review/vault.mjs';
import {projectLocalQueryPlan,renderLocalQueryPlanSvg,renderLocalQueryPlanPage} from '../../packages/room-review/query-plan.mjs';
const packet=loadFixedVault().packet,vault=projectVaultReview(packet).view;
const root=fileURLToPath(new URL('../../',import.meta.url)),combined=join(root,'docs/ui/room-review');
const good=(v=vault,options)=>{const r=projectLocalQueryPlan(v,options);assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const plan=good(),clone=()=>structuredClone(vault),plain=x=>JSON.parse(JSON.stringify(x));
const decode=x=>x.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const elements=(svg,name)=>[...svg.matchAll(new RegExp(`<${name}\\b([^>]*?)(?:/?>)`,'g'))].map(m=>Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map(a=>[a[1],decode(a[2])])));
const frozen=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);

test('actual projection uses five source panels and the explicit local floor/body profile',()=>{
 assert.equal(plan.frame,'archetype-local-x-y-horizontal-h-up-metres');assert.equal(plan.supports.length,5);assert.equal(plan.floor.floorId,'floor.dry-bay');assert.equal(plan.floor.surfaceH,0);
 assert.equal(plan.body.heightM,1.75);assert.equal(plan.body.radiusM,.25);assert.equal(plan.body.footprintWidthM,.5);
 assert.deepEqual(plan.supports.map(s=>s.id),[...vault.form.geometryDetails.supports.map(s=>s.id)].sort());
 assert.equal(plan.identity.geometryRef.sha256,'221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215');
 assert.equal(Object.hasOwn(plan,'campaignPositions'),false);assert.equal(Object.hasOwn(plan,'travelIntent'),false);
});
test('blocker slice is positive vertical overlap at 1.75 m, not the 2.4 m headroom band',()=>{
 const expected=vault.form.geometryDetails.blockers.filter(b=>b.bounds.max.h>0&&b.bounds.min.h<1.75).map(b=>b.id).sort();
 assert.deepEqual(plan.blockerSlice.map(b=>b.id),expected);assert.equal(expected.length,42);assert.equal(plan.totalBlockers,178);assert.equal(plan.excludedBlockers,136);
 assert.ok(plan.blockerSlice.every(b=>b.sliceMinH===0&&b.sliceMaxH===1.75));assert.ok(plan.ports.every(p=>p.clearHeightM===2.4));
});
test('touching height boundaries are excluded while arbitrarily small positive overlap remains',()=>{
 // Deliberately altered presentation input only; not a C6-accepted geometry claim.
 const v=clone(),probe=(id,min,max)=>({id,bounds:{min:{x:-.1,y:-.1,h:min},max:{x:.1,y:.1,h:max}},sourceIds:['presentation-probe']});
 v.form.geometryDetails.blockers.push(probe('probe.top-touch',1.75,2),probe('probe.top-positive',1.75-1e-9,2),probe('probe.floor-touch',-.1,0),probe('probe.floor-positive',-.1,1e-9),probe('probe.port-band',2.2,2.4));
 const p=good(v),ids=p.blockerSlice.map(b=>b.id);assert.ok(ids.includes('probe.top-positive'));assert.ok(ids.includes('probe.floor-positive'));assert.ok(!ids.includes('probe.top-touch'));assert.ok(!ids.includes('probe.floor-touch'));assert.ok(!ids.includes('probe.port-band'));
 assert.equal(p.blockerSlice.length,44);assert.equal(p.excludedBlockers,139);assert.equal(p.blockerSlice.find(b=>b.id==='probe.top-positive').sliceMinH,1.75-1e-9);
});
test('each SVG support rectangle maps its literal metre bounds with no room AABB fill',()=>{
 const svg=renderLocalQueryPlanSvg(plan),rects=elements(svg,'rect').filter(r=>r.class==='support'),{originX:ox,originY:oy,pixelsPerMetre:s}=plan.projection;
 assert.equal(rects.length,5);
 for(const rect of rects){const source=plan.supports.find(p=>p.id===rect['data-support-id']),b=source.bounds;assert.deepEqual(JSON.parse(rect['data-local-bounds']),plain(b));
  close(Number(rect.x),ox+b.min.x*s);close(Number(rect.y),oy-b.max.y*s);close(Number(rect.width),(b.max.x-b.min.x)*s);close(Number(rect.height),(b.max.y-b.min.y)*s);
 }
 assert.ok(!svg.includes('room-aabb'));assert.ok(!svg.includes('<polygon'));assert.ok(svg.includes('Blank corners/gaps stay unsupplied'));
});
test('finite unsupported corners and a tiny supplied-panel gap are never bridged or rounded away',()=>{
 const svg=renderLocalQueryPlanSvg(plan),panels=elements(svg,'rect').filter(r=>r.class==='support').map(r=>JSON.parse(r['data-local-bounds']));
 const contains=(b,x,y)=>x>b.min.x&&x<b.max.x&&y>b.min.y&&y<b.max.y;
 assert.ok(!panels.some(b=>contains(b,1.5,3.5)));assert.ok(!panels.some(b=>contains(b,-1.5,-3.5)));
 const v=clone(),central=v.form.geometryDetails.supports.find(s=>s.id==='support.central');central.bounds.max.x=.8-1e-8;
 const changed=good(v),derived=elements(renderLocalQueryPlanSvg(changed),'rect').filter(r=>r.class==='support').map(r=>JSON.parse(r['data-local-bounds']));
 assert.ok(!derived.some(b=>contains(b,.8-5e-9,0)));assert.equal(changed.supports.find(s=>s.id==='support.central').bounds.max.x,.8-1e-8);
});
test('all source blockers retain original xy bounds and explicit clipped vertical intervals',()=>{
 const rects=elements(renderLocalQueryPlanSvg(plan),'rect').filter(r=>r.class==='blocker');assert.equal(rects.length,42);
 for(const r of rects){const b=plan.blockerSlice.find(b=>b.id===r['data-blocker-id']);assert.deepEqual(JSON.parse(r['data-local-bounds']),plain(b.bounds));assert.equal(Number(r['data-slice-min-h']),b.sliceMinH);assert.equal(Number(r['data-slice-max-h']),b.sliceMaxH);}
});
test('outer planes use declared lane width; normal annotations and inward approaches remain distinct',()=>{
 const svg=renderLocalQueryPlanSvg(plan),lines=elements(svg,'line'),planes=lines.filter(x=>x['data-role']==='outer-port-plane'),normals=lines.filter(x=>x['data-role']==='outward-normal-annotation'),approaches=lines.filter(x=>x['data-role']==='approach-reference-only');
 assert.equal(planes.length,2);assert.equal(normals.length,2);assert.equal(approaches.length,2);
 const far=plan.ports.find(p=>p.portId==='port.far'),ret=plan.ports.find(p=>p.portId==='port.return');assert.equal(far.position.y,4);assert.equal(ret.position.y,-4);
 assert.ok(Number(normals[0].y2)<Number(normals[0].y1));assert.ok(Number(normals[1].y2)>Number(normals[1].y1));
 assert.ok(plan.ports.every(p=>p.sourceEntryBound===false&&p.isolatedPlaneBodyReady===false));
 for(const line of planes)close(Math.hypot(Number(line.x2)-Number(line.x1),Number(line.y2)-Number(line.y1)),plan.projection.pixelsPerMetre);
});
test('empty reserved anchors/zones remain outlined annotations without populated content',()=>{
 const svg=renderLocalQueryPlanSvg(plan),zones=elements(svg,'rect').filter(x=>x.class==='reserved'),anchors=elements(svg,'circle').filter(x=>x.class==='empty-anchor');
 assert.equal(zones.length,2);assert.equal(anchors.length,2);assert.ok(zones.every(z=>z['data-contents']==='[]'));assert.ok(plan.reservedZones.every(z=>z.contents.length===0));
 assert.ok(svg.includes('.reserved{fill:none;'));assert.ok(renderLocalQueryPlanPage(plan).includes('No shelf content, item, rest, encounter or source effect is created'));
});
test('P04 keeps exact ordered local endpoints; reverse example remains its own record',()=>{
 assert.equal(plan.selectedPath.label,'P04');assert.equal(plan.selectedPath.recordNumber,4);assert.equal(plan.selectedPath.fromAnchorId,'approach.return');assert.equal(plan.selectedPath.toAnchorId,'approach.far');
 assert.deepEqual(plan.selectedPath.points,vault.paths[3].points);const line=elements(renderLocalQueryPlanSvg(plan),'polyline')[0];assert.deepEqual(JSON.parse(line['data-local-points']),plain(vault.paths[3].points));
 assert.equal(line.points,'410,788.75 410,271.25');const reverse=good(vault,{fromAnchorId:'approach.far',toAnchorId:'approach.return'});assert.equal(reverse.selectedPath.label,'P01');assert.deepEqual(reverse.selectedPath.points,[...plan.selectedPath.points].reverse());
});
test('local axes preserve positive x right and positive y up without compass inference',()=>{
 const svg=renderLocalQueryPlanSvg(plan);assert.equal(plan.projection.screenXSign,1);assert.equal(plan.projection.screenYSign,-1);assert.ok(svg.includes('+x · local metres'));assert.ok(svg.includes('+y · local metres'));assert.ok(!/\b(north|south|east|west)\b/i.test(svg));
 const anchors=elements(svg,'g').filter(g=>g['data-anchor-id']);for(const a of anchors){const q=JSON.parse(a['data-local-point']);assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.h===0);}
});
test('SVG numerical attributes remain finite and source regions fit the local viewport',()=>{
 const svg=renderLocalQueryPlanSvg(plan);for(const name of ['rect','line','circle','text','polyline'])for(const element of elements(svg,name)){
  for(const key of ['x','y','x1','y1','x2','y2','cx','cy','r','width','height'])if(element[key]!==undefined){assert.ok(Number.isFinite(Number(element[key])),key);if(['r','width','height'].includes(key))assert.ok(Number(element[key])>0);}
 }
 for(const rect of elements(svg,'rect'))if(['support','blocker','reserved','body-footprint'].includes(rect.class)){assert.ok(Number(rect.x)>=0&&Number(rect.y)>=0);assert.ok(Number(rect.x)+Number(rect.width)<=1120);assert.ok(Number(rect.y)+Number(rect.height)<=1040);}
});
test('independent identity collection order is deterministic and original inputs are detached/frozen',()=>{
 const v=clone(),before=JSON.stringify(v),p=good(v);assert.equal(JSON.stringify(v),before);assert.equal(Object.isFrozen(v),false);frozen(p);
 const ordered=clone();ordered.form.geometryDetails.supports.reverse();ordered.form.geometryDetails.blockers.reverse();ordered.anchors.reverse();ordered.ports.reverse();ordered.form.reservedZones.reverse();assert.deepEqual(good(ordered),p);assert.equal(renderLocalQueryPlanSvg(good(ordered)),renderLocalQueryPlanSvg(p));
 v.form.geometryDetails.supports[0].bounds.min.x=-1;assert.notEqual(p.supports.find(s=>s.id==='support.central').bounds.min.x,-1);
});
const bad=[
 ['foreign scope',v=>{v.scope='player-overmap';},'plan_context_mismatch'],
 ['nonfinite region',v=>{v.form.geometryDetails.supports[0].bounds.min.x=Infinity;},'invalid_plan_input'],
 ['inverted region',v=>{v.form.geometryDetails.supports[0].bounds.max.x=-2;},'invalid_plan_input'],
 ['out-of-bounds region',v=>{v.form.geometryDetails.supports[0].bounds.max.x=5;},'invalid_plan_input'],
 ['unknown support floor',v=>{v.form.geometryDetails.supports[0].floorId='absent';},'invalid_plan_input'],
 ['populated reservation',v=>{v.form.reservedZones[0].contents=['unimplemented'];},'invalid_plan_input'],
 ['noncardinal normal',v=>{v.ports[0].normal={x:1,y:1};},'invalid_plan_input'],
 ['oversized plane width',v=>{v.ports[0].clearWidthM=16;},'invalid_plan_input'],
 ['oversized headroom',v=>{v.ports[0].clearHeightM=16;},'invalid_plan_input'],
 ['missing approach',v=>{v.ports[0].approachAnchorId='absent';},'invalid_plan_input'],
 ['bound source-entry claim',v=>{v.ports[0].sourceEntryBound=true;},'invalid_plan_input'],
 ['reversed endpoint points',v=>{v.paths[3].points.reverse();},'plan_context_mismatch'],
 ['unbound selected path',v=>{v.paths[3].status='unbound';},'path_unavailable'],
];
for(const [name,edit,code] of bad)test(`${name} preserves the exact mutable prior without partial replacement`,()=>{const v=clone(),prior=structuredClone(plan);edit(v);const before=JSON.stringify(v),old=JSON.stringify(prior),r=projectLocalQueryPlan(v,{acceptedView:prior});assert.equal(r.ok,false);assert.equal(r.error.code,code);assert.strictEqual(r.view,prior);assert.equal(JSON.stringify(prior),old);assert.equal(Object.isFrozen(prior),false);assert.equal(JSON.stringify(v),before);});
test('malformed consumed collections refuse without throwing or evaluating accessors',()=>{
 for(const field of ['anchors','ports','paths'])for(const value of [null,{},[null]]){const v=clone();v[field]=value;let r;assert.doesNotThrow(()=>{r=projectLocalQueryPlan(v,{acceptedView:plan});});assert.equal(r.ok,false);assert.strictEqual(r.view,plan);}
 for(const key of ['floors','supports','blockers']){const v=clone();v.form.geometryDetails[key]=[null];const r=projectLocalQueryPlan(v,{acceptedView:plan});assert.equal(r.ok,false);assert.strictEqual(r.view,plan);}
 const v=clone();let calls=0;Object.defineProperty(v,'form',{get(){calls++;throw Error('accessor');}});assert.equal(projectLocalQueryPlan(v).ok,false);assert.equal(calls,0);
 const unused=clone();Object.defineProperty(unused,'sourceLedger',{get(){calls++;throw Error('large ledger was consumed');}});assert.equal(projectLocalQueryPlan(unused).ok,true);assert.equal(calls,0);
});
test('option accessors and invalid prior envelopes refuse without invoking callbacks',()=>{
 const prior=structuredClone(plan),options={acceptedView:prior};let calls=0;Object.defineProperty(options,'fromAnchorId',{get(){calls++;throw Error('option callback');}});
 const r=projectLocalQueryPlan(vault,options);assert.equal(r.ok,false);assert.equal(r.error.code,'invalid_options');assert.strictEqual(r.view,prior);assert.equal(Object.isFrozen(prior),false);assert.equal(calls,0);
 const fake={};Object.defineProperty(fake,'planVersion',{get(){calls++;throw Error('prior callback');}});const bad=projectLocalQueryPlan(vault,{acceptedView:fake});assert.equal(bad.ok,false);assert.equal(bad.view,null);assert.equal(calls,0);
});
test('quiet repeated presentation uses no clock/RNG and unavailable example selection is a refusal',()=>{
 const before=JSON.stringify(vault),random=Math.random,date=globalThis.Date;try{Math.random=()=>{throw Error('RNG');};globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};
  const a=good(),b=good();assert.deepEqual(a,b);assert.equal(renderLocalQueryPlanSvg(a),renderLocalQueryPlanSvg(b));assert.equal(renderLocalQueryPlanPage(a),renderLocalQueryPlanPage(b));
 }finally{Math.random=random;globalThis.Date=date;}assert.equal(JSON.stringify(vault),before);
 const r=projectLocalQueryPlan(vault,{fromAnchorId:'item-reserved.left-shelf',toAnchorId:'standing.centre',acceptedView:plan});assert.equal(r.ok,false);assert.equal(r.error.code,'path_unavailable');assert.strictEqual(r.view,plan);
});
test('labels and IDs are escaped in SVG/XML and HTML without external/active SVG content',()=>{
 const v=clone(),attack='\"><script>alert("x")</script><image href="https://invalid/">';v.identity.inputId=attack;v.anchors.find(a=>a.role==='item-reserved').anchorId=attack;v.form.reservedZones[0].zoneId=attack;
 const p=good(v),svg=renderLocalQueryPlanSvg(p),html=renderLocalQueryPlanPage(p);assert.ok(svg.includes('&lt;script&gt;'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!/<(?:script|image|foreignObject|iframe)\b/i.test(svg));const attributes=elements(svg,'[A-Za-z][\\w:.-]*');assert.ok(attributes.every(a=>Object.keys(a).every(k=>!/^on/i.test(k)&&!['href','src','xlink:href'].includes(k))));
 assert.ok([...svg.matchAll(/url\(([^)]+)\)/g)].every(m=>m[1].startsWith('#')));assert.ok(!/<(?:script|form|button|iframe)\b/i.test(html));
 assert.throws(()=>renderLocalQueryPlanSvg({planVersion:1,scope:'native-map'}),TypeError);
});
test('packet remains small and explicitly reuses the nine fixed files in a fourteen-file closure',()=>{
 const receipt=JSON.parse(readFileSync(join(combined,'query-plan/provenance.json'),'utf8')),c=receipt.combinedClosure;
 assert.equal(c.fileCount,14);assert.equal(c.unchangedSourceFiles.length,9);assert.equal(c.derivedFiles.length,4);assert.equal(c.sharedImageCopies,1);
 const names=[...c.unchangedSourceFiles,...c.derivedFiles].map(f=>f.path).concat(c.self);assert.equal(new Set(names).size,14);assert.equal(names.filter(n=>n.endsWith('.png')).length,1);
 for(const f of [...c.unchangedSourceFiles,...c.derivedFiles]){assert.ok(/^(first-vault|query-plan)\//.test(f.path)&&!f.path.split('/').includes('..'));const bytes=readFileSync(join(combined,f.path));assert.equal(bytes.length,f.bytes);assert.equal(sha256(bytes),f.sha256);}
 assert.equal(sha256(readFileSync(join(combined,'first-vault/provenance.json'))),'d70e3d3b004a41cbeac16bdee7f1c9bf0a38f216aa31b183a25ae9433b175c8a');
 assert.ok(readFileSync(join(combined,'query-plan/index.html')).length<16384);assert.ok(readFileSync(join(combined,'query-plan/local-query-plan.svg')).length<65536);assert.ok(!readdirSync(join(combined,'query-plan')).some(n=>n.endsWith('.png')));
});
test('relocated combined closure resolves all HTML/SVG resources inside its two-folder boundary',()=>{
 const folder=mkdtempSync(join(tmpdir(),'sdr-u43-plan-'));try{
  const c=JSON.parse(readFileSync(join(combined,'query-plan/provenance.json'),'utf8')).combinedClosure,names=[...c.unchangedSourceFiles,...c.derivedFiles].map(f=>f.path).concat(c.self);
  for(const name of names){mkdirSync(dirname(join(folder,name)),{recursive:true});copyFileSync(join(combined,name),join(folder,name));}
  for(const name of ['query-plan/index.html','first-vault/index.html']){const html=readFileSync(join(folder,name),'utf8');for(const [,ref]of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){assert.ok(!ref.includes(':')&&!ref.startsWith('/'));const target=posix.normalize(posix.join(posix.dirname(name),ref));assert.ok(names.includes(target),target);assert.ok(existsSync(join(folder,target)));}}
  const svg=readFileSync(join(folder,'query-plan/local-query-plan.svg'),'utf8');assert.ok(!/\b(?:href|src)\s*=/i.test(svg));assert.ok([...svg.matchAll(/url\(([^)]+)\)/g)].every(m=>m[1].startsWith('#')));
 }finally{assert.equal(dirname(resolve(folder)),resolve(tmpdir()));assert.ok(basename(folder).startsWith('sdr-u43-plan-'));rmSync(folder,{recursive:true});}
});
test('foreground capture reproduces only the new packet and verifies unchanged source bytes',()=>{
 const child=spawnSync(process.execPath,['tools/room-review/capture-query-plan.mjs','--check'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(child.status,0,child.stderr);const r=JSON.parse(child.stdout);assert.equal(r.check,true);assert.equal(r.reusedFiles,9);assert.equal(r.combinedFiles,14);
});
