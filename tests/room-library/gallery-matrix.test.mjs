import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createMeasuredRoomCatalogueLocal} from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {GALLERY_MATRIX_FRAMES,galleryPoint,auditGalleryTransform,auditGallerySegment} from '../../tools/room-library/gallery-matrix-geometry.mjs';
const point=(x,y,h=0)=>({x,y,h}),box=(x0,y0,h0,x1,y1,h1)=>({min:point(x0,y0,h0),max:point(x1,y1,h1)});
const geometry=()=>({floors:[{floorId:'f',surfaceH:0}],supports:[{id:'left',floorId:'f',surfaceH:0,bounds:box(-2,-2,0,0,2,0)},{id:'right',floorId:'f',surfaceH:0,bounds:box(0,-2,0,2,2,0)}],blockers:[]});
test('Gallery audit preserves exact full-foot seams, finite edges and nanometre gaps',()=>{
 const g=geometry(),a=point(0,0),end=point(1.75,0);assert.equal(auditGallerySegment(g,a,end,'f',.25,1.75).roundClear,true);
 assert.equal(auditGallerySegment(g,a,point(1.750000001,0),'f',.25,1.75).covered,false);
 g.supports[1].bounds.min.x=1e-9;assert.equal(auditGallerySegment(g,a,a,'f',.25,1.75).covered,false);
 assert.equal(auditGallerySegment(geometry(),a,a,'other',.25,1.75).floorMatches,false);
});
test('independent disc audit distinguishes round corner, thin obstruction and exact roof contact',()=>{
 const g=geometry();g.blockers.push({id:'corner',bounds:box(.2,.2,0,.4,.4,2)});const at=point(0,0),safe=auditGallerySegment(g,at,at,'f',.25,1.75);assert.equal(safe.clear,false);assert.equal(safe.roundClear,true);
 assert.equal(auditGallerySegment(g,at,point(.1,.1),'f',.25,1.75).roundClear,false);
 g.blockers=[{id:'thin',bounds:box(.3,-1,0,.300000001,1,2)}];assert.equal(auditGallerySegment(g,point(-1,0),point(1,0),'f',.25,1.75).roundClear,false);
 g.blockers=[{id:'roof',bounds:box(-1,-1,1.9,1,1,2)}];assert.equal(auditGallerySegment(g,at,at,'f',.5,1.9).clear,true);assert.equal(auditGallerySegment(g,at,at,'f',.5,1.900000001).roundClear,false);
});
test('independent proper transforms and reverse IDs reproduce actual frozen first geometry',()=>{
 const local=createMeasuredRoomCatalogueLocal('service-run.daylight-grate-gallery'),d=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/catalogue-native-gallery-first/definition.json',import.meta.url),'utf8'));
 const result=auditGalleryTransform(local,d);assert.equal(result.checks.boxes,127);assert.equal(result.acceptanceToleranceM,0);
 for(const frame of GALLERY_MATRIX_FRAMES){const o=galleryPoint(point(0,0),frame),a=galleryPoint(point(1,0),frame),b=galleryPoint(point(0,1),frame);assert.equal((a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),1);assert.ok(o.x>0&&o.y>0&&o.h>0);}
 const changed=structuredClone(d);changed.ports[0].normal.x+=1;assert.throws(()=>auditGalleryTransform(local,changed));
});
test('FIRST Gallery three artifacts stay exact and historical flags remain limited',()=>{
 const hashes={'definition.json':'b65d37e9e7f088eb146448455bf3fc7bfe78cf3f0ebccd83f500c2255489108a','checkpoint.json':'9e9538731b41226db72d3f6cbdbb6795433fcf62ede15b5d6f6916722bb42adb','report.json':'7fbfad7083064a9a21abbd79dd5c9d777f2b3107644bb4b8a6d54ae9a43561c1'};
 for(const[name,hash]of Object.entries(hashes))assert.equal(createHash('sha256').update(readFileSync(new URL('../../source/room-library/evidence/catalogue-native-gallery-first/'+name,import.meta.url))).digest('hex'),hash);
 const report=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/catalogue-native-gallery-first/report.json',import.meta.url)));assert.equal(report.nativeMatrixComplete,false);assert.equal(report.totals.deferredForms,13);
});
test('current streamed matrix binds every complete artifact and retains actual parity and source boundaries',()=>{
 const root=new URL('../../source/room-library/evidence/gallery-native-matrix/',import.meta.url),matrix=JSON.parse(readFileSync(new URL('matrix.json',root))),sha=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(matrix.coverage.galleryMatrixComplete,true);assert.equal(matrix.coverage.fourteenFormNativeComplete,false);assert.equal(matrix.historicalStage.nativeMatrixComplete,false);assert.equal(matrix.totals.deferredForms,13);
 const walk=(dir,p='')=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(new URL(e.name+'/',dir),p+e.name+'/'):[p+e.name]);
 assert.deepEqual(walk(root).sort(),['matrix.json',...matrix.artifacts.map(a=>a.path)].sort());assert.equal(matrix.artifacts.length,33);
 for(const f of matrix.artifacts){const b=readFileSync(new URL(f.path,root));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);canonicalRoomData(b.toString());}
 let body=0,segments=0,sourceEvents=0;
 for(const f of matrix.reports){const report=JSON.parse(readFileSync(new URL(f.path,root))),definition=JSON.parse(readFileSync(new URL(report.definition.path,root)));assert.equal(report.contextId,definition.contextId);assert.equal(report.bindingId,definition.bindingId);assert.deepEqual(report.floorMapping,definition.floorMapping);assert.equal(report.totals.completeCheckpoints,6);assert.equal(report.paths.filter(p=>p.restored).length,4);
  assert.deepEqual(definition.localArtifact.sourceContext.contentBindings.map(b=>b.contentId),['TheAreaGrate','TheGalleryOfGrates']);
  for(const t of report.traces){sourceEvents+=t.result.events.length;if(!t.result.ok){assert.equal(t.result.motion,undefined);continue;}body++;const ss=t.result.motion.segments;segments+=ss.length;assert.deepEqual(ss,t.directPublicMove.publicSolver.absoluteSegments);assert.deepEqual(t.result.actor,t.literalPublicWalk.actor);assert.deepEqual(t.result.movement,t.literalPublicWalk.movement);assert.deepEqual(ss[0].from,t.actor.position);assert.deepEqual(ss.at(-1).to,t.result.actor.position);for(let i=1;i<ss.length;i++)assert.deepEqual(ss[i-1].to,ss[i].from);for(const s of ss)assert.equal(auditGallerySegment(definition.queryGeometry,s.from,s.to,t.actor.floorId,.25,1.75).roundClear,true);}
  for(const lane of report.lanes){assert.equal(lane.heightM,1.9);assert.equal(lane.padExact.clear,true);assert.equal(lane.measurements.length,2);assert.deepEqual(lane.measurements.at(-1).result.actor.position,lane.from);}
  for(const s of report.checkpoints){const v=JSON.parse(readFileSync(new URL(s.path,root)));assert.deepEqual(v.definition,definition);assert.equal(v.contextId,report.contextId);assert.equal(v.actor.revision>0,true);assert.deepEqual(v.actor,s.actor);}
 }
 assert.deepEqual({body,segments,sourceEvents},{body:768,segments:780,sourceEvents:0});assert.equal(matrix.totals.completeCheckpoints,24);assert.equal(matrix.totals.checkpointRestores,24);
 const shared=JSON.parse(readFileSync(new URL(matrix.shared.path,root)));assert.equal(shared.cases.filter(c=>c.kind==='pending-form').length,13);assert.ok(shared.diagnostic.every(d=>d.admitted===false&&d.exact.clear===false));
});
