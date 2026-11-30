/** Actual shared report, expected-byte authentication and portable first closure. No browser claim. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonicalRoomData,digestRoomData,ROOM_LIMITS} from 'sewer-demons-revival/room-library';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import * as v from 'sewer-demons-revival/room-review/bindings/catalogue';
import * as r from 'sewer-demons-revival/room-review/bindings/report';
const input=getRoomTemplateBindingInput(),catalogue=p.getRoomBindingCatalogue(),tid='industrial.dry-cooling-store';
const yes=x=>{assert.equal(x.ok,true,JSON.stringify(x.error));return x.view??x.report;};
const models={overview:yes(v.projectBindingCatalogueOverview(input,catalogue)),template:yes(v.projectBindingCatalogueTemplate(input,catalogue,tid,p.createRoomBindingTemplateEvidence(tid))),
 cooling:yes(v.projectBindingCatalogueSource(input,catalogue,'TheCooling',p.createRoomBindingSourceView('TheCooling'))),tallow:yes(v.projectBindingCatalogueSource(input,catalogue,'TheTallowStore',p.createRoomBindingSourceView('TheTallowStore')))};
const made=r.createSharedBindingReport(input,catalogue,models),bundle=yes(made),reference=bundle.reference,file=path=>bundle.resources.find(f=>f.path===path),layout=JSON.parse(file('layout.json').utf8);
const hash=s=>createHash('sha256').update(s).digest('hex');
const frozen=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}};
function prior(kind){let reads=0;const child={};Object.defineProperty(child,'trap',{enumerable:true,get(){reads++;throw Error('prior read');}});return {report:{reportVersion:1,scope:'development-shared-binding-report-first',kind,child},child,reads:()=>reads};}
function refused(kind,make,code){const old=prior(kind),result=make(old.report);assert.equal(result.ok,false);assert.equal(result.report,old.report);assert.equal(old.reads(),0);assert.ok(!Object.isFrozen(old.report)&&!Object.isFrozen(old.child));frozen(result.error);assert.ok(Object.isFrozen(result));if(code)assert.equal(result.error.code,code);return result;}
function reseal(value,id='reportId'){const old=value[id],prefix=old.slice(0,old.lastIndexOf(':')+1),body={...value};delete body[id];value[id]=prefix+digestRoomData(body);return value;}
function altered(path,edit){const b=structuredClone(bundle),f=b.resources.find(f=>f.path===path);f.utf8=edit(f.utf8);f.bytes=Buffer.byteLength(f.utf8);f.sha256=hash(f.utf8);return b;}
const intersects=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
const dist=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};

test('only the concrete first constructors/validators and separate limits are exported',()=>{
 assert.deepEqual(Object.keys(r).sort(),['SHARED_BINDING_REPORT_LIMITS','createSharedBindingReport','validateSharedBindingReportBundle','validateSharedBindingReportReference']);
 assert.equal(bundle.resources.length,12);assert.equal(reference.resources.length,11);assert.equal(reference.referenceFile,'report.json');assert.equal(reference.baseline,'c2e31ce1d35f1e3de57ea81cee50c2336e4a09b4');
 assert.deepEqual(r.SHARED_BINDING_REPORT_LIMITS,{artifactBytes:4_000_000,referenceBytes:32_000,resourceBytes:2_000_000,totalResourceBytes:2_500_000,maximumResources:12,titleBytes:256,contextBytes:16_000});
 assert.deepEqual(reference.identity,models.overview.identity);assert.equal(ROOM_LIMITS.bytes,8_000_000);assert.equal(ROOM_LIMITS.nodes,250_000);assert.equal(ROOM_LIMITS.depth,28);
});
test('coverage distinguishes complete models, pending report pages and geometry counted once',()=>{
 const c=reference.coverage;assert.equal(c.modelTemplates,16);assert.equal(c.modelSourceRoots,17);assert.equal(c.reportTemplatePages,1);assert.equal(c.reportSourcePages,2);
 assert.deepEqual(c.includedTemplateIds,[tid]);assert.deepEqual(c.includedSourceRootIds,['TheCooling','TheTallowStore']);assert.equal(c.pendingTemplatePageIds.length,15);assert.equal(c.pendingSourcePageIds.length,15);
 assert.equal(c.globalOrdinaryTemplatePaths,252);assert.equal(c.globalOwnSideTemplateLanes,27);assert.equal(c.globalSourcePortAssociations,30);assert.equal(c.sharedOrdinaryTemplatePaths,20);assert.equal(c.sharedFullOwnSideLanes,2);assert.equal(c.fullInternalLanePaths,'not-measured');
 assert.equal(bundle.resources.filter(f=>f.mediaType==='image/svg+xml').length,1);assert.equal(bundle.resources.filter(f=>f.mediaType==='text/html').length,4);
 assert.ok(file('index.html').utf8.includes('Report page pending'));assert.ok(file('index.html').utf8.includes('40 unique paths'));
 for(const path of ['cooling.html','tallow.html']){assert.ok(file(path).utf8.includes('href="template.html"'));assert.equal(file(path).utf8.includes('<svg'),false);assert.equal(file(path).utf8.includes('<img'),false);}
});
test('all four exact accepted complete models are included without changing their identities or UTF8',()=>{
 for(const key of Object.keys(models)){const expected=canonicalRoomData(models[key]);assert.equal(file('data/'+key+'.json').utf8,expected);assert.deepEqual(reference.models[key],{modelId:models[key].modelId,bytes:Buffer.byteLength(expected),sha256:hash(expected)});}
 assert.deepEqual(reference.sourceCoverage,models.overview.sourceCoverage);assert.equal(reference.sourceCoverage.sourceEffects,950);assert.equal(reference.sourceCoverage.sourceExits,688);assert.equal(reference.sourceCoverage.artReferences,187);
 assert.equal(reference.sourceContexts.cooling.contentId,'TheCooling');assert.equal(reference.sourceContexts.tallow.contentId,'TheTallowStore');assert.notEqual(reference.sourceContexts.cooling.contextId,reference.sourceContexts.tallow.contextId);
});
test('portable resource ledger authenticates actual bytes including its own externally hashed file',()=>{
 assert.deepEqual(bundle.resources.map(f=>f.path),[...bundle.resources.map(f=>f.path)].sort());assert.equal(new Set(bundle.resources.map(f=>f.path)).size,12);
 for(const f of bundle.resources){assert.equal(Buffer.byteLength(f.utf8),f.bytes);assert.equal(hash(f.utf8),f.sha256);assert.equal(Buffer.from(f.utf8).toString('utf8'),f.utf8);assert.ok(f.bytes<=r.SHARED_BINDING_REPORT_LIMITS.resourceBytes);if(f.path!=='report.json')assert.deepEqual(reference.resources.find(q=>q.path===f.path),(({utf8,...m})=>m)(f));}
 assert.equal(file('report.json').utf8,canonicalRoomData(reference));assert.equal(bundle.totalResourceBytes,bundle.resources.reduce((n,f)=>n+f.bytes,0));assert.ok(bundle.totalResourceBytes<=r.SHARED_BINDING_REPORT_LIMITS.totalResourceBytes);
 assert.ok(Buffer.byteLength(canonicalRoomData(reference))<=r.SHARED_BINDING_REPORT_LIMITS.referenceBytes);assert.ok(Buffer.byteLength(canonicalRoomData(bundle))<=r.SHARED_BINDING_REPORT_LIMITS.artifactBytes);
 frozen(bundle);frozen(made.verification);
});
test('reference-only validation explicitly does not certify absent files; full validation requires all twelve',()=>{
 const result=r.validateSharedBindingReportReference(input,catalogue,reference);assert.deepEqual(yes(result),reference);assert.deepEqual(result.verification,{scope:'reference-metadata-only',resourceBytesChecked:false,localLinkClosureChecked:false,suppliedResourceBytesChecked:false});
 const incomplete=structuredClone(bundle);incomplete.resources.pop();refused('bundle',old=>r.validateSharedBindingReportBundle(input,catalogue,incomplete,{acceptedReport:old}),'shared_binding_report_bundle');
 const complete=r.validateSharedBindingReportBundle(input,catalogue,canonicalRoomData(bundle));assert.deepEqual(yes(complete),bundle);assert.deepEqual(complete.verification,{scope:'supplied-resource-bundle',resourceBytesChecked:true,localLinkClosureChecked:true,suppliedResourceBytesChecked:true});
});
test('finite query supports/body-height slice/empty reserves are exact and do not fill an AABB',()=>{
 const t=models.template,g=t.query.geometry;assert.equal(layout.modelId,t.modelId);assert.equal(layout.supports.length,3);assert.equal(layout.totalQueryBlockers,702);assert.equal(layout.blockers.length,82);
 assert.deepEqual(layout.supports.map(s=>({id:s.id,bounds:s.bounds,floorId:s.floorId,surfaceH:s.surfaceH})),g.supports.map(s=>({id:s.id,bounds:s.bounds,floorId:s.floorId,surfaceH:s.surfaceH})));
 assert.deepEqual(layout.blockers.map(b=>b.id),g.blockers.filter(b=>b.bounds.min.h<1.75&&b.bounds.max.h>0).map(b=>b.id));assert.deepEqual(layout.slice.interval,[0,1.75]);assert.equal(layout.slice.bodyRadiusM,.25);assert.equal(layout.slice.localFloorId,'floor.cooling.local');
 assert.deepEqual(layout.reservedZones.map(z=>({id:z.id,bounds:z.bounds,contents:z.contents})),t.sourceForm.reservedZones.map(z=>({id:z.zoneId,bounds:z.bounds,contents:z.contents})));assert.ok(layout.reservedZones.every(z=>z.contents.length===0));
 const svg=file('shared-template.svg').utf8;assert.equal((svg.match(/class="support"/g)||[]).length,3);assert.equal((svg.match(/class="blocker"/g)||[]).length,82);assert.equal((svg.match(/class="reserve"/g)||[]).length,2);
 assert.ok(!svg.includes('data-filled-room'));assert.equal(layout.projection.roundingMeaning.includes('not a world/query tolerance'),true);
});
test('all marker coordinates/labels and two outward normals/inward approaches stay distinct',()=>{
 const t=models.template,project=p=>({x:360+p.x*70,y:680-p.y*70});assert.equal(layout.glyphs.length,8);
 for(const g of layout.glyphs){const record=g.kind==='anchor'?t.sourceForm.anchors.find(a=>a.anchorId===g.id):t.sourceForm.ports.find(p=>p.portId===g.id);assert.deepEqual(g.position,record.position);assert.deepEqual(g.screen,project(record.position));if(g.kind==='port'){assert.deepEqual(g.normal,record.normal);assert.equal(g.approachAnchorId,record.approachAnchorId);assert.notDeepEqual(g.position,t.sourceForm.anchors.find(a=>a.anchorId===g.approachAnchorId).position);}}
 const roof=layout.glyphs.find(g=>g.id==='landmark.roof-tie');assert.equal(roof.position.h,3);assert.equal(roof.bodyReady,false);
 for(let i=0;i<layout.glyphs.length;i++)for(let j=i+1;j<layout.glyphs.length;j++)assert.equal(intersects(layout.glyphs[i].labelRect,layout.glyphs[j].labelRect),false);
 for(const g of layout.glyphs)for(const other of layout.glyphs){if(g.id===other.id)continue;assert.equal(intersects(g.labelRect,{x:other.screen.x-5,y:other.screen.y-5,width:10,height:10}),false);if(g.leader)assert.ok(dist(other.screen,g.leader[0],g.leader[1])>5);}
 assert.equal(layout.cssScale,1);assert.equal(layout.minimumLabelCssPx,14);assert.equal(layout.width,1040);assert.equal(layout.height,880);
});
test('ordered example and all twenty table/JSON point lists preserve producer order and local h',()=>{
 const paths=models.template.ordinaryTemplateEvidence.paths;assert.equal(paths.length,20);assert.deepEqual(layout.example.points,paths[0].points);assert.equal(layout.example.fromAnchorId,paths[0].fromAnchorId);assert.equal(layout.example.toAnchorId,paths[0].toAnchorId);
 const html=file('template.html').utf8;assert.equal((html.match(/data-path-record=/g)||[]).length,20);
 let cursor=0;for(const [n,p] of paths.entries()){const label='L'+String(n+1).padStart(2,'0');const start=html.indexOf('data-path-record="'+label+'"',cursor);assert.ok(start>=cursor);const end=html.indexOf('</tr>',start),row=html.slice(start,end);let pointCursor=0;for(const [index,q] of p.points.entries()){const needle=`${index+1}: (${q.x}, ${q.y}, ${q.h})`,at=row.indexOf(needle,pointCursor);assert.ok(at>=pointCursor,needle);pointCursor=at+needle.length;}cursor=end;}
 assert.deepEqual(layout.declaredOwnSideLanes,models.template.fullOwnSideLanes);assert.ok(layout.declaredOwnSideLanes.every(l=>l.widthM===1&&l.heightM===2.4&&l.isolatedPlaneBodyReady===false));assert.ok(html.includes('2.4 m'));
});
test('Cooling/Tallow source destinations, floor metadata, rest and CORE evidence remain separate inert data',()=>{
 const c=file('cooling.html').utf8,t=file('tallow.html').utf8;
 for(const id of ['TheCooling:exit:0','TheCooling:exit:1','TheTallowStore','TheKillingFloor','REST_TIME','maxhp'])assert.ok(c.includes(id),id);
 for(const id of ['TheTallowStore:exit:0','TheTallowStore:exit:1','TheCandleWorks','TheCooling','7..12','fresh:true','eligibleFinds','pickFind','takeFind','goodfind','tallowStoreLooted'])assert.ok(t.includes(id),id);
 assert.ok(!c.includes('setup.takeFind'));assert.ok(!t.includes('REST_TIME'));assert.ok(c.includes('&lt;&lt;'));assert.ok(t.includes('&lt;&lt;'));
 for(const key of ['cooling','tallow']){assert.deepEqual(models[key].floorContext.localFloors,[{floorId:'floor.cooling.local',surfaceH:0}]);assert.deepEqual(models[key].floorContext.assemblyFloorMappings,[]);assert.deepEqual(models[key].floorContext.nativeFloorMappings,[]);}
 for(const f of bundle.resources.filter(f=>['text/html','image/svg+xml'].includes(f.mediaType))){assert.ok(!/<script\b|<iframe\b|<foreignobject\b/i.test(f.utf8));assert.ok(!/\b(?:href|src)="(?:https?:|javascript:|data:|\/\/)/i.test(f.utf8));}
 assert.equal(reference.claims.browserLayoutObserved,false);assert.equal(reference.guarantees.sourceEffectsExecuted,false);assert.equal(reference.guarantees.nativeProviderProved,false);
});
for(const title of ['</title><script>globalThis.bad=1</script><img src=x onerror=bad>',`'" onload="bad & <tag>`,`javascript:alert(1)`,`<svg><a xlink:href="data:text/html,bad">`])test('hostile plain title escapes HTML/SVG/attribute sinks '+JSON.stringify(title),()=>{
 const result=yes(r.createSharedBindingReport(input,catalogue,models,{title})),html=result.resources.find(f=>f.path==='index.html').utf8,svg=result.resources.find(f=>f.path==='shared-template.svg').utf8;
 const escaped=title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');assert.ok(html.includes(escaped));assert.ok(svg.includes(escaped));assert.equal(result.reference.presentation.title,title);
 for(const f of result.resources.filter(f=>['text/html','image/svg+xml'].includes(f.mediaType)))assert.ok(!/<script\b|<iframe\b|<foreignObject\b/.test(f.utf8));
 assert.deepEqual(yes(r.validateSharedBindingReportBundle(input,catalogue,result)),result);
});
for(const title of [null,'',' '.repeat(4),'x'.repeat(257),'\u0000','\ud800','first\nsecond','first\tsecond'])test('invalid bounded title refuses '+JSON.stringify(title),()=>refused('bundle',old=>r.createSharedBindingReport(input,catalogue,models,{title,acceptedReport:old}),'invalid_shared_binding_report_title'));
for(const path of ['../escape.html','/absolute.html','javascript:bad','https://example.invalid/x','data:text/html,bad','data\\escape.json','data/%2e%2e/x','data//x','CON'])test('hostile resource path refuses '+path,()=>{
 const b=structuredClone(bundle);b.resources[0].path=path;refused('bundle',old=>r.validateSharedBindingReportBundle(input,catalogue,b,{acceptedReport:old}),'unsafe_shared_binding_report_path');
 const q=structuredClone(reference);q.resources[0].path=path;refused('reference',old=>r.validateSharedBindingReportReference(input,catalogue,q,{acceptedReport:old}),'unsafe_shared_binding_report_path');
});
test('changed resources remain refused even after their byte/hash metadata is resealed',()=>{
 for(const [path,change] of [['index.html',s=>s.replace('href="template.html"','href="javascript:bad"')],['shared-template.svg',s=>s.replace('<svg ','<svg onload="bad" ')],['data/cooling.json',s=>s.replace('TheKillingFloor','TheCandleWorks')],['template.html',s=>s.replace('1: (0, 0.31, 0)','1: (0, 5.69, 0)')]])refused('bundle',old=>r.validateSharedBindingReportBundle(input,catalogue,altered(path,change),{acceptedReport:old}),'shared_binding_report_resource_mismatch');
});
test('reference/ledger reseals cannot conceal missing/sorted/changed model/source identities',()=>{
 for(const change of [q=>q.resources.reverse(),q=>q.models.cooling=q.models.tallow,q=>q.sourceContexts.cooling=q.sourceContexts.tallow,q=>q.coverage.sharedOrdinaryTemplatePaths=40]){const q=structuredClone(reference);change(q);reseal(q);refused('reference',old=>r.validateSharedBindingReportReference(input,catalogue,q,{acceptedReport:old}),'shared_binding_report_identity');}
 const b=structuredClone(bundle);b.resources[0].bytes++;refused('bundle',old=>r.validateSharedBindingReportBundle(input,catalogue,b,{acceptedReport:old}),'shared_binding_report_resource');
});
test('swapped/resealed accepted-model candidates refuse before rendering and preserve exact prior',()=>{
 refused('bundle',old=>r.createSharedBindingReport(input,catalogue,{...models,cooling:models.tallow},{acceptedReport:old}),'binding_catalogue_review_identity');
 const changed=structuredClone(models.template);changed.ordinaryTemplateEvidence.paths[0].points.reverse();reseal(changed,'modelId');refused('bundle',old=>r.createSharedBindingReport(input,catalogue,{...models,template:changed},{acceptedReport:old}),'binding_catalogue_review_identity');
 const source=structuredClone(models.tallow);source.authoringSourceRecord.coreFindBehavior.records[0].min=1;reseal(source,'modelId');refused('bundle',old=>r.createSharedBindingReport(input,catalogue,{...models,tallow:source},{acceptedReport:old}),'binding_catalogue_review_identity');
});
test('foreign context and malformed input/catalogue/model containers preserve compatible prior resources',()=>{
 const context={...catalogue.context,contextId:'foreign'};refused('bundle',old=>r.createSharedBindingReport(input,catalogue,models,{acceptedReport:old,context}),'binding_catalogue_review_context_mismatch');
 refused('reference',old=>r.validateSharedBindingReportReference(input,catalogue,reference,{acceptedReport:old,context}),'binding_catalogue_review_context_mismatch');
 for(const bad of [null,[],{},'bad JSON'])refused('bundle',old=>r.createSharedBindingReport(bad,catalogue,models,{acceptedReport:old}));
 refused('bundle',old=>r.createSharedBindingReport(input,{...catalogue,roots:[]},models,{acceptedReport:old}));
 for(const bad of [null,[],{}, {...models,callback(){}}])refused('bundle',old=>r.createSharedBindingReport(input,catalogue,bad,{acceptedReport:old}),'shared_binding_report_models');
});
test('raw input/catalogue/models and reference/bundle candidates each have one snapshot',()=>{
 const counts=[];function once(x){let reads=0;counts.push(()=>reads);return new Proxy({}, {ownKeys(){assert.equal(++reads,1);return Reflect.ownKeys(x);},getOwnPropertyDescriptor(_,k){const d=Object.getOwnPropertyDescriptor(x,k);return d?{...d,configurable:true}:undefined;}});}
 const made=yes(r.createSharedBindingReport(once(input),once(catalogue),Object.fromEntries(Object.keys(models).map(k=>[k,once(models[k])]))));assert.deepEqual(made,bundle);
 assert.deepEqual(yes(r.validateSharedBindingReportReference(input,catalogue,once(reference))),reference);assert.deepEqual(yes(r.validateSharedBindingReportBundle(input,catalogue,once(bundle))),bundle);assert.ok(counts.every(f=>f()===1));
});
test('mutable callers/children remain unchanged and unfrozen while output is detached readonly',()=>{
 const m=structuredClone(models),i=structuredClone(input),d=structuredClone(catalogue),before=[m,i,d].map(canonicalRoomData);const result=yes(r.createSharedBindingReport(i,d,m));
 assert.deepEqual([m,i,d].map(canonicalRoomData),before);assert.ok(!Object.isFrozen(m.template.query.geometry)&&!Object.isFrozen(i.library)&&!Object.isFrozen(d.roots));assert.notEqual(result.reference.identity,m.overview.identity);frozen(result);
 const b=structuredClone(bundle),text=canonicalRoomData(b);yes(r.validateSharedBindingReportBundle(input,catalogue,b));assert.equal(canonicalRoomData(b),text);assert.ok(!Object.isFrozen(b.resources)&&!Object.isFrozen(b.reference));
});
test('unsafe options/outer proxies/getters and hostile thrown errors never invoke caller handlers',()=>{
 let reads=0;const proxy=new Proxy({}, {getPrototypeOf(){reads++;throw Error('trap');},ownKeys(){reads++;throw Error('trap');}});assert.equal(r.createSharedBindingReport(input,catalogue,models,proxy).error.code,'invalid_shared_binding_report_options');assert.equal(reads,0);
 refused('bundle',old=>r.createSharedBindingReport(input,catalogue,models,{acceptedReport:old,persist(){throw Error('callback');}}),'invalid_shared_binding_report_options');
 const old=prior('bundle'),options={acceptedReport:old.report};Object.defineProperty(options,'title',{enumerable:true,get(){reads++;throw Error('getter');}});assert.equal(r.createSharedBindingReport(input,catalogue,models,options).report,old.report);assert.equal(reads,0);assert.equal(old.reads(),0);
 const bad={...models};Object.defineProperty(bad,'cooling',{enumerable:true,get(){reads++;throw Error('getter');}});refused('bundle',old=>r.createSharedBindingReport(input,catalogue,bad,{acceptedReport:old}));assert.equal(reads,0);
 const opaque=new Proxy({}, {get(){reads++;throw Error('format');},getPrototypeOf(){reads++;throw Error('prototype');}}),raw=new Proxy({}, {ownKeys(){throw opaque;}});refused('bundle',old=>r.createSharedBindingReport(raw,catalogue,models,{acceptedReport:old}));assert.equal(reads,0);
});
test('quiet repeated creation and inspection consume no game clock/RNG/DOM/network/storage/timer',()=>{
 const date=globalThis.Date,random=Math.random,saved=new Map(),reads=[];try{globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};Math.random=()=>{throw Error('RNG');};
  for(const key of ['document','window','localStorage','fetch','dispatch','setTimeout']){saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,get(){reads.push(key);throw Error(key);}});}
  assert.deepEqual(yes(r.createSharedBindingReport(input,catalogue,models)),bundle);assert.deepEqual(yes(r.validateSharedBindingReportReference(input,catalogue,reference)),reference);assert.deepEqual(yes(r.validateSharedBindingReportBundle(input,catalogue,bundle)),bundle);assert.deepEqual(reads,[]);
 }finally{globalThis.Date=date;Math.random=random;for(const [key,d] of saved){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}}
});
test('independent artifact/context/reference budgets count key text, with exact prior preserved',()=>{
 refused('reference',old=>r.validateSharedBindingReportReference(input,catalogue,{['x'.repeat(32_001)]:'v'},{acceptedReport:old}),'shared_binding_report_budget');
 refused('bundle',old=>r.createSharedBindingReport(input,catalogue,models,{context:{['x'.repeat(16_001)]:'v'},acceptedReport:old}),'shared_binding_report_budget');
 refused('bundle',old=>r.validateSharedBindingReportBundle(input,catalogue,' '.repeat(4_000_001),{acceptedReport:old}),'shared_binding_report_budget');
 const saved=canonicalRoomData(reference),padded=' '.repeat(32_000-Buffer.byteLength(saved))+saved;assert.deepEqual(yes(r.validateSharedBindingReportReference(input,catalogue,padded)),reference);
 refused('reference',old=>r.validateSharedBindingReportReference(input,catalogue,' '+padded,{acceptedReport:old}),'shared_binding_report_budget');
});
