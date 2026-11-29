/** Regressions from the fixed a30 review: annotation identity and snapshot consistency. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadFixedRoomSetPacket} from '../../tools/room-review/room-set-input.mjs';
import {projectRoomSetComparison} from 'sewer-demons-revival/room-review/room-set';
import {getReviewedRoomSetInput,createReviewedRoomSetPacket} from 'sewer-demons-revival/room-library';
import {createRoomSetReportV2,renderRoomSetComparisonV2} from '../../packages/room-review/room-set-report-v2.mjs';
const fixed=loadFixedRoomSetPacket().packet,view=projectRoomSetComparison(fixed).view;
const alternate=createReviewedRoomSetPacket(getReviewedRoomSetInput(),{pathCheckLimit:508});
const rendered=renderRoomSetComparisonV2(view);
function pointSegment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;if(!d)return Math.hypot(p.x-a.x,p.y-a.y);const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
const segments=points=>points.slice(1).map((p,i)=>[points[i],p]);

test('different second authenticated snapshot refuses with exact mutable prior and zero child reads',()=>{
 let copies=0,active=fixed,reads=0;
 const input=new Proxy({}, {getPrototypeOf:()=>Object.prototype,
  ownKeys(){active=++copies===1?fixed:alternate;return Reflect.ownKeys(active);},
  getOwnPropertyDescriptor(_target,key){return {value:active[key],enumerable:true,configurable:true,writable:true};},
 });
 const child={};Object.defineProperty(child,'probe',{enumerable:true,get(){reads++;throw Error('prior child read');}});
 const prior={reportVersion:2,scope:'development-six-form-offline-report-v2',identity:{packetId:fixed.packetId},files:[child]};
 const r=createRoomSetReportV2(input,{acceptedPack:prior});
 assert.equal(r.ok,false);assert.equal(r.error.code,'report_artifact_mismatch');assert.equal(r.pack,prior);assert.equal(reads,0);assert.equal(Object.isFrozen(prior),false);assert.equal(Object.isFrozen(child),false);
 assert.equal(copies,2);
});

test('Lime same-y A3/A5/A4 leaders avoid every other distinct marker',()=>{
 const layout=rendered.layouts[0];const keys=['A3','A5','A4'];
 assert.deepEqual(keys.map(k=>layout.callouts.find(c=>c.key===k).marker),[{x:257.8125,y:285},{x:315,y:285},{x:372.1875,y:285}]);
 for(const key of keys){const c=layout.callouts.find(c=>c.key===key);
  for(const other of layout.callouts)if(!c.sameProjectedPointKeys.includes(other.key))
   for(const [a,b] of segments(c.leader))assert.ok(pointSegment(other.marker,a,b)>=6,`${key} crosses/obscures ${other.key}`);
 }
});

test('Gauge back-hatch malformed support identity refuses through invalid_report_view without mutation',()=>{
 const v=structuredClone(view),anchor=v.forms.find(f=>f.archetypeId==='dry-service-cell.gauge-flat').local.anchors.find(a=>a.anchorId==='landmark.back-hatch');
 assert.ok(anchor);anchor.supportId={toString:null};const before=JSON.stringify(v);
 assert.throws(()=>renderRoomSetComparisonV2(v),{code:'invalid_report_view'});
 assert.equal(JSON.stringify(v),before);assert.equal(Object.isFrozen(v),false);assert.equal(Object.isFrozen(anchor.supportId),false);
});

function trimFrom(a,b,d){const l=Math.hypot(b.x-a.x,b.y-a.y);return l<=d?b:{x:a.x+(b.x-a.x)*d/l,y:a.y+(b.y-a.y)*d/l};}
function segmentDistance(a,b,c,d){
 const turn=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 const o=[turn(a,b,c),turn(a,b,d),turn(c,d,a),turn(c,d,b)];
 if(o[0]*o[1]<0&&o[2]*o[3]<0)return 0;
 return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
const equalPoint=(a,b)=>a.x===b.x&&a.y===b.y;
for(let form=0;form<6;form++)test(`form${form+1}: routed leaders have no foreign marker contact, shared trunks or crossings`,()=>{
 const layout=rendered.layouts[form];
 for(const c of layout.callouts){const edges=segments(c.leader);
  assert.deepEqual(c.leader[0],c.marker);assert.deepEqual(c.leader.at(-1),{x:c.box.x,y:c.box.y+c.box.height/2});
  assert.ok(Number.isSafeInteger(c.routingExpandedNodes)&&c.routingExpandedNodes>0&&c.routingExpandedNodes<=65536);
  for(const other of layout.callouts)if(!equalPoint(c.marker,other.marker))for(const [a,b] of edges)
   assert.ok(pointSegment(other.marker,a,b)>=6-1e-7,`${c.key} obscures ${other.key}`);
  for(let i=0;i<edges.length;i++)for(let j=i+2;j<edges.length;j++)assert.ok(segmentDistance(...edges[i],...edges[j])>1e-7,`${c.key} intersects itself`);
 }
 for(let i=0;i<layout.callouts.length;i++)for(let j=i+1;j<layout.callouts.length;j++){
  const c=layout.callouts[i],d=layout.callouts[j],a=segments(c.leader),b=segments(d.leader);
  for(let u=0;u<a.length;u++)for(let v=0;v<b.length;v++){
   let [p,q]=a[u],[r,s]=b[v];
   if(u===0&&v===0&&equalPoint(c.marker,d.marker)){p=trimFrom(p,q,6);r=trimFrom(r,s,6);}
   assert.ok(segmentDistance(p,q,r,s)>=3-1e-7,`${c.key}/${d.key} ambiguous segments ${u}/${v}`);
  }
 }
});

test('stable descriptor-snapshot proxy still builds one internally consistent fixed pack',()=>{
 let copies=0;
 const input=new Proxy({}, {getPrototypeOf:()=>Object.prototype,ownKeys(){copies++;return Reflect.ownKeys(fixed);},getOwnPropertyDescriptor(_target,key){return {value:fixed[key],enumerable:true,configurable:true,writable:true};}});
 const r=createRoomSetReportV2(input);assert.equal(r.ok,true,JSON.stringify(r.error));assert.equal(copies,2);
 assert.equal(r.pack.identity.packetId,fixed.packetId);
 for(const name of ['layout.json','geometry.json','local-evidence.json','source-ledger.json','provenance.json'])assert.equal(JSON.parse(r.pack.files.find(f=>f.path===name).text).identity.packetId,fixed.packetId);
 assert.ok(r.pack.files.find(f=>f.path==='index.html').text.includes(fixed.packetId));
 assert.ok(!r.pack.files.find(f=>f.path==='index.html').text.includes(alternate.packetId));
});

test('alternate first snapshot cannot pass the retained fixed-artifact gate',()=>{
 let copies=0,active=alternate;
 const input=new Proxy({}, {getPrototypeOf:()=>Object.prototype,ownKeys(){active=++copies===1?alternate:fixed;return Reflect.ownKeys(active);},getOwnPropertyDescriptor(_target,key){return {value:active[key],enumerable:true,configurable:true,writable:true};}});
 const prior={reportVersion:2,scope:'development-six-form-offline-report-v2',identity:{packetId:fixed.packetId},files:[]};
 const r=createRoomSetReportV2(input,{acceptedPack:prior});assert.equal(r.ok,false);assert.equal(r.error.code,'report_artifact_mismatch');assert.equal(r.pack,prior);assert.equal(copies,1);
});
