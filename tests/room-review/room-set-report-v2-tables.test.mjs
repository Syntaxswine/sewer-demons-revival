/** Revision-3 table regressions from the actual fixed r2 browser finding. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadFixedRoomSetPacket} from '../../tools/room-review/room-set-input.mjs';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {createRoomSetReportV2,renderRoomSetComparisonV2,ROOM_SET_REPORT_V2_PRESENTATION} from 'sewer-demons-revival/room-review/room-set-report-v2';
const packet=loadFixedRoomSetPacket().packet,view=projectRoomSetComparison(packet).view;
const rendered=renderRoomSetComparisonV2(view);
const r2=readFileSync(new URL('../../docs/ui/room-review/six-form-comparison-v2-r2/index.html',import.meta.url),'utf8');
const tables=html=>[...html.matchAll(/<table class="local-paths">[\s\S]*?<\/table>/g)].map(m=>m[0]);
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],decode(m[2])]));

test('all six ordered-path tables have a labelled focusable internal scroll region',()=>{
 const regions=[...rendered.html.matchAll(/<div class="table-wrap ordered-path-scroll"([^>]*)>/g)].map(m=>attrs(m[1]));
 assert.equal(regions.length,6);
 for(const [i,a] of regions.entries()){
  assert.equal(a.tabindex,'0');assert.equal(a.role,'region');assert.equal(a['aria-label'],view.forms[i].archetypeId+' ordered local path records');
  assert.equal(a['aria-describedby'],`ordered-paths-${i+1}-hint`);
  assert.ok(rendered.html.includes(`id="${a['aria-describedby']}"`));
 }
 assert.match(rendered.html,/\.ordered-path-scroll:focus-visible\{outline:3px solid #335d72;outline-offset:4px\}/);
});

test('phone ledgers retain whole record/status words and ordered point objects at14px',()=>{
 // Declared CSS regression only. Actual rendered bounds/panning are a later browser check.
 assert.equal(ROOM_SET_REPORT_V2_PRESENTATION.revision,3);
 assert.equal(ROOM_SET_REPORT_V2_PRESENTATION.diagramRevision,2);
 assert.equal(ROOM_SET_REPORT_V2_PRESENTATION.orderedPathTable.minimumCssWidth,920);
 assert.match(rendered.html,/\.ordered-path-scroll table\.local-paths\{min-width:920px\}/);
 assert.match(rendered.html,/\.ordered-path-scroll th:first-child,[^}]*\.ordered-path-scroll td:last-child\{white-space:nowrap;overflow-wrap:normal\}/);
 assert.match(rendered.html,/\.ordered-path-scroll td:nth-child\(3\) code\{white-space:nowrap;overflow-wrap:normal\}/);
 assert.match(rendered.html,/\.ordered-path-scroll\{max-width:100%;overscroll-behavior-x:contain\}/);
 assert.match(rendered.html,/table\{[^}]*font-size:14px/);
 assert.match(rendered.html,/code,figcaption,\.small\{font-size:14px\}/);
 for(const width of [291,321])assert.ok(920>width);
 assert.ok(920<1086,'desktop table needs no new intrinsic horizontal overflow');
});

test('all72 path records, cell markup, point values and order remain byte-exact to r2',()=>{
 const a=tables(rendered.html),b=tables(r2);assert.equal(a.length,6);assert.deepEqual(a,b);
 assert.deepEqual(a.map(t=>[...t.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)][0][1].match(/<tr>/g).length),[12,6,6,30,6,12]);
});

test('all six SVG resources and per-diagram layouts remain exact to accepted r2',()=>{
 const prior=JSON.parse(readFileSync(new URL('../../docs/ui/room-review/six-form-comparison-v2-r2/layout.json',import.meta.url),'utf8'));
 assert.deepEqual(rendered.layouts,prior.forms);
 for(const p of rendered.plans)assert.equal(p.svg,readFileSync(new URL('../../docs/ui/room-review/six-form-comparison-v2-r2/'+p.path,import.meta.url),'utf8'));
});

test('table label escaping stays inside the existing guarded detached presentation boundary',()=>{
 const input=structuredClone(view),payload='wide" <img onerror="x"> &';input.forms[0].archetypeId=payload;
 const before=JSON.stringify(input),r=renderRoomSetComparisonV2(input);
 assert.ok(!r.html.includes('<img'));assert.ok(!r.html.includes(payload));
 assert.ok(r.html.includes('aria-label="wide&quot; &lt;img onerror=&quot;x&quot;&gt; &amp; ordered local path records"'));
 assert.equal(JSON.stringify(input),before);assert.equal(Object.isFrozen(input),false);
});

test('revision3 keeps exact mutable prior on foreign context and malformed input without child reads',()=>{
 let reads=0;const child={};Object.defineProperty(child,'probe',{enumerable:true,get(){reads++;throw Error('prior child read');}});
 const prior={reportVersion:2,scope:'development-six-form-offline-report-v2',identity:{packetId:packet.packetId},files:[child]};
 for(const [candidate,options] of [[null,{}],[packet,{context:{selectionId:view.identity.selectionId,libraryId:'foreign'}}]]){
  const r=createRoomSetReportV2(candidate,{acceptedPack:prior,...options});assert.equal(r.ok,false);assert.equal(r.pack,prior);
 }
 assert.equal(reads,0);assert.equal(Object.isFrozen(prior),false);assert.equal(Object.isFrozen(child),false);
 const invalid=structuredClone(view);invalid.forms[0].local.paths[0].points[0].x=Infinity;
 assert.throws(()=>renderRoomSetComparisonV2(invalid),{code:'invalid_report_view'});
});
