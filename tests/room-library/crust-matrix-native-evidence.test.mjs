// Reads actual retained SDK evidence; ordinary tests themselves remain headless/SDK-free.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
const base=new URL('../../source/room-library/evidence/crust-native-matrix/native/',import.meta.url);
const read=p=>readFileSync(new URL(p,base),'utf8'),parse=p=>JSON.parse(read(p));
const index=parse('index.json'),cases=index.cases.map(c=>parse(c.caseId+'/case.json'));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('current Crust matrix accounts for all twenty ordinary records in four independent frames',()=>{
  assert.equal(cases.length,4);assert.equal(index.totals.ordinaryDirectedPaths,80);assert.equal(index.totals.completeRestores,8);assert.equal(index.totals.laneDirections,16);
  assert.equal(index.first.allSixReplayedWithCurrentPackage,true);assert.equal(index.pureCheckpoint.frameAuditsRecomputedFromInstalledDefinitions,4);
  assert.equal(read('Crust.q0/definition.json'),readFileSync(new URL('../../source/room-library/evidence/bindings-set-first/definition.json',import.meta.url),'utf8'));
  for(let q=0;q<4;q++){const c=cases[q];assert.equal(c.contentId,'TheCrust');assert.equal(c.frame.quarterTurn,q);assert.equal(c.floorMapping[0].elevationM,2+q);assert.equal(c.floorMapping[0].nativeFloorIndex,0);
    assert.equal(c.ordinaryPaths.length,20);assert.ok(c.ordinaryPaths.every(p=>p.walked&&!p.stationary&&p.arrivalErrorM<=1e-12));assert.equal(c.stationaryViews.length,5);
    assert.equal(c.source.authoringSourceRecord,null);assert.deepEqual(c.source.ownedEffects.map(e=>e.effectId),['TheCrust:effect:0','TheCrust:effect:1']);
    assert.equal(c.fullOwnSideLanes.length,2);assert.ok(c.fullOwnSideLanes.every(l=>l.widthM===1&&l.heightM===2.4&&l.directions===2));
    assert.deepEqual(c.boundaries.filter(b=>b.portId).map(b=>b.sourceExitIds),[['TheCrust:exit:0'],['TheCrust:exit:1']]);
    assert.ok(c.boundaries.filter(b=>b.portId).every(b=>b.outcomes.length===3&&b.outcomes.every(o=>o.code==='ROOM_BINDING_PORT_UNBOUND')));
  }
  for(const key of ['contextId','bindingId','worldId','actorId'])assert.equal(new Set(cases.map(c=>c[key])).size,4);
});
test('actual segments end at committed actors, and complete reached restores continue separately',()=>{
  for(const c of cases){
    for(const t of c.traces){assert.deepEqual(t.result.events,[]);if(!t.result.ok){assert.equal(t.result.motion,undefined);continue;}
      assert.deepEqual(t.result.actor,t.literalPublicWalk.actor);assert.deepEqual(t.result.movement,t.literalPublicWalk.movement);
      if(t.result.motion){const s=t.result.motion.segments;assert.deepEqual(s[0].from,t.actor.position);assert.deepEqual(s.at(-1).to,t.result.actor.position);
        assert.equal(t.result.motion.actorRevision,t.result.actor.revision);assert.ok(t.independent.every(x=>x.roundClear));for(let i=1;i<s.length;i++)assert.deepEqual(s[i-1].to,s[i].from);
      }else assert.deepEqual(t.result.actor,t.actor);
    }
    assert.ok(c.laneTraces.every(t=>t.actor.radiusM===.5&&t.actor.heightM===2.4&&t.exact.clear));
    const mid=parse(c.id+'/mid-walk.json'),contact=parse(c.id+'/contact.json');
    assert.deepEqual(c.restores[0].actor,mid.actor);const next=c.traces[c.restores[0].continuedTraceIndex];assert.deepEqual(next.actor,mid.actor);assert.deepEqual(next.result.actor,c.restores[0].continuedActor);assert.equal(next.solverCandidateCommitted,true);
    assert.deepEqual(c.restores[1].actor,contact.actor);const r=c.contacts[0],check=value=>assert.deepEqual(value.final,c.traces.slice(...value.traceRange).filter(t=>t.result.ok).at(-1).result.actor);
    check(r);assert.deepEqual(r.final,contact.actor);assert.deepEqual(c.traces[r.traceRange[1]].result.actor,c.restores[1].continuedActor);
    assert.throws(()=>check({...r,traceRange:[r.traceRange[0],r.traceRange[1]+1]}),{code:'ERR_ASSERTION'});
    assert.ok(c.traces.slice(...r.traceRange).some(t=>t.result.motion?.segments.length>1&&t.result.movement.contacts.length));
  }
});
test('all bounded artifacts, current guards and historical references stay explicit and hash-linked',()=>{
  for(const f of index.artifacts){const b=readFileSync(new URL(f.path,base));assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.ok(b.length<=8_000_000);}
  const controls=parse('controls.json');assert.equal(controls.cases.filter(c=>c.kind==='foreign-frame-pinned-load').length,12);assert.ok(controls.cases.filter(c=>c.priorPreserved).every(c=>c.priorPreserved));
  assert.equal(controls.availability.filter(c=>c.enabled).length,1);assert.equal(controls.availability.filter(c=>!c.enabled).length,16);
  assert.deepEqual(controls.sourceEvents,[]);assert.deepEqual(index.sourceEvents,[]);assert.equal(index.coverage.fullWidthInternalPaths,false);
  for(const f of index.first.files){const b=readFileSync(new URL('../../source/room-library/evidence/bindings-set-first/'+f.path,import.meta.url));assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);}
  assert.deepEqual(readdirSync(base).sort(),['Crust.q0','Crust.q1','Crust.q2','Crust.q3','controls.json','index.json'].sort());
});
