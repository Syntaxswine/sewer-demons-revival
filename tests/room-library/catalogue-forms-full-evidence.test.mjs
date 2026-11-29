import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {CATALOGUE_FORMS_NATIVE_COVERAGE,getRoomCatalogueFormsNativeIdentity} from '../../packages/room-library/catalogue-form-native-spec.mjs';
const root=new URL('../../source/room-library/evidence/catalogue-forms-native-full/',import.meta.url);
const bytes=p=>readFileSync(new URL(p,root)),read=p=>JSON.parse(bytes(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const index=read('index.json');
function files(url,p=''){return readdirSync(new URL(p,url),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(url,p+e.name+'/'):[p+e.name]);}

test('current installed packet has an exact bounded file inventory and all fourteen independent forms',()=>{
 assert.deepEqual(files(root).sort(),['index.json',...index.artifacts.map(f=>f.path)].sort());
 for(const f of index.artifacts){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const b=bytes(f.path);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.ok(b.length<=8_000_000);}
 assert.equal(index.forms.length,14);assert.deepEqual(index.forms.map(f=>f.archetypeId),getRoomCatalogueFormsNativeIdentity().forms.map(f=>f.archetypeId));assert.equal(index.totals.properTransforms,CATALOGUE_FORMS_NATIVE_COVERAGE.properTransforms);
 assert.equal(index.sourcePermissionEvaluated,false);assert.equal(index.sourceEntryBound,false);assert.equal(index.storyExecuted,false);assert.equal(index.campaignPlacementProved,false);assert.equal(index.renderedGeometryProved,false);
});

test('all proper-turn traces retain actual SDK actors, contiguous admitted segments and distinct full-lane measurements',()=>{
 let ordinary=0,full=0,unbound=0,pads=0,restores=0,bent=0;
 for(const form of index.forms)for(const [q,ref]of form.turns.entries()){
  const r=read(ref.path);assert.equal(r.frame.quarterTurn,q);assert.ok(r.frame.translation.h>0);assert.equal(r.floorMapping[0].nativeFloorIndex,0);assert.equal(r.floorMapping[0].elevationM,r.frame.translation.h+(form.archetypeId==='dry-service-cell.sump-vaulted'?.6:0));
  ordinary+=r.ordinaryPaths.length;full+=r.fullLanePaths.filter(p=>p.nativeStatus==='proved').length;unbound+=r.fullLanePaths.filter(p=>p.nativeStatus==='unbound').length;pads+=r.ownSideLanes.length;restores+=r.restores.length;
  for(const p of r.fullLanePaths.filter(p=>p.nativeStatus==='unbound'))assert.equal(form.archetypeId,'old-drain.dead-letter-terminal');
  for(const t of r.traces){assert.deepEqual(t.result.events,[]);if(!t.result.ok){assert.equal(t.result.motion,undefined);continue;}assert.deepEqual(t.result.actor,t.literalPublicWalk.actor);assert.deepEqual(t.result.movement,t.literalPublicWalk.movement);
   const segments=t.result.motion?.segments;if(segments){assert.deepEqual(segments,t.directPublicMove.publicSolver.absoluteSegments);assert.deepEqual(segments[0].from,t.actor.position);assert.deepEqual(segments.at(-1).to,t.result.actor.position);for(let i=1;i<segments.length;i++)assert.deepEqual(segments[i-1].to,segments[i].from);assert.ok(t.independent.every(s=>s.roundClear));if(segments.length>1)bent++;}else{assert.equal(t.result.actor.revision,t.actor.revision);assert.deepEqual(t.result.actor.position,t.actor.position);}
  }
  const expectedHeight=form.archetypeId==='service-run.daylight-grate-gallery'?1.9:form.archetypeId.startsWith('dry-service-cell.')?2:2.4;
  for(const lane of r.ownSideLanes){assert.equal(lane.widthM,1);assert.equal(lane.heightM,expectedHeight);assert.equal(lane.exact.clear,true);assert.deepEqual(lane.final.position,lane.from);assert.ok(lane.traceRange[1]>lane.traceRange[0]);}
  for(const t of r.laneTraces){assert.equal(t.actor.radiusM,.5);assert.equal(t.actor.heightM,expectedHeight);assert.equal(t.exact.clear,true);assert.deepEqual(t.result.events,[]);}
  assert.equal(r.restores[0].completeDefinitionAndActorRestored,true);assert.ok(r.traces.length>r.restores[0].traceAfter);
 }
 assert.deepEqual({ordinary,full,unbound,pads,restores},{ordinary:808,full:784,unbound:24,pads:88,restores:56});assert.ok(bent>=56);
});

test('complete retained saves select q0 while all other complete objects have explicit regenerated hashes',()=>{
 for(const form of index.forms){const d=read(form.archetypeId+'/definition.json'),c=read(form.archetypeId+'/checkpoint.json');canonicalRoomData(c);assert.deepEqual(c.definition,d);assert.equal(c.actor.revision>0,true);
  for(const [q,ref]of form.turns.entries()){const r=read(ref.path);assert.equal(r.definition.retained,q===0);assert.equal(r.restores[0].retained,q===0);assert.match(r.definition.sha256,/^[a-f0-9]{64}$/);assert.match(r.restores[0].sha256,/^[a-f0-9]{64}$/);assert.ok(r.definition.bytes<8_000_000);assert.ok(r.restores[0].bytes<8_000_000);if(q===0){assert.deepEqual(c.actor,r.restores[0].actor);assert.equal(hash(bytes(form.archetypeId+'/checkpoint.json')),r.restores[0].sha256);}else{assert.equal(Object.hasOwn(r.definition,'path'),false);assert.equal(Object.hasOwn(r.restores[0],'path'),false);}}
 }
});

test('recorded no-bump command keeps exact SDK actor/revision and normal motion ends at its committed actor',()=>{
 const r=read('shared.json').noBump,input=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/catalogue-forms-native-regressions/no-bump.input.json',import.meta.url)));
 assert.equal(r.prefix.length,12);assert.deepEqual(r.prefix.map(p=>p.options),input.prefix.map(p=>p.options));assert.deepEqual(r.prefix.at(-1).result.actor,input.before);assert.equal(r.attempts.length,3);
 for(const a of r.attempts){assert.deepEqual(a.result.actor,input.before);assert.deepEqual(a.result.actor,a.literal.actor);assert.equal(a.result.motion,undefined);assert.ok(a.result.movement.distanceM>0);assert.notDeepEqual(a.directPublicMove.position,input.before.position);assert.deepEqual(a.result.events,[]);}
 assert.equal(r.checkpoint.regeneratedAndDecoded,true);assert.notDeepEqual(r.control.result.actor.position,r.control.actor.position);assert.deepEqual(r.control.result.motion.segments.at(-1).to,r.control.result.actor.position);
});

test('selected tested frames do not hide the deterministic Surgery default-frame support refusal',()=>{
 const r=read('shared.json').diagnostics.find(d=>d.kind==='literal-decimal-frame-support-representation');assert.deepEqual(r.intendedDecimalCoordinates,{planeY:'15.76',laneCentreY:'16.26',recoveredFootY:'15.76'});assert.equal(r.laneCentre,16.259999999999998);assert.equal(r.recoveredFoot,15.759999999999998);assert.ok(r.representationGapM<0);assert.deepEqual(r.result,{code:'CATALOGUE_FORMS_NATIVE_LANE',path:'/ports/port.meat-row-return'});assert.deepEqual(r.defaultFormCall.result,r.result);assert.equal(r.admitted,false);
});

test('historical pending report remains separate from current positive compatibility and scoped source ledgers',()=>{
 const h=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/catalogue-forms-native-history/manifest.json',import.meta.url))),r=read('compat/report.json'),shared=read('shared.json');assert.equal(r.currentAvailability.filter(f=>f.enabled).length,14);assert.equal(r.historicalFirstStage.otherForms,'pending-first-review');
 for(const name of['definition','checkpoint','contactCheckpoint']){const path=name==='contactCheckpoint'?'contact-checkpoint.json':name+'.json',old=h.artifacts.find(f=>f.path.endsWith('/'+path));assert.deepEqual(r[name],{bytes:old.bytes,sha256:old.sha256});}
 assert.equal(shared.contexts.length,14);const sump=shared.contexts.find(c=>c.archetypeId==='dry-service-cell.sump-vaulted');assert.deepEqual(sump.sourceContext.sourceEffects.filter(e=>e.passageId==='TheSluiceFork').map(e=>e.effectId),['TheSluiceFork:effect:1','TheSluiceFork:effect:3']);
 const gallery=shared.contexts.find(c=>c.archetypeId==='service-run.daylight-grate-gallery');assert.deepEqual(gallery.sourceContext.contentBindings.map(b=>b.contentId),['TheAreaGrate','TheGalleryOfGrates']);
 assert.equal(shared.sourcePermissionEvaluated,false);assert.equal(shared.sourceEvents,0);assert.ok(shared.cases.some(c=>c.kind==='8MB+1-constructor'&&c.code==='DATA_BUDGET'));assert.ok(shared.diagnostics.every(d=>d.admitted===false));
});
