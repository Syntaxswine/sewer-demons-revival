import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ROOM_SET_NATIVE_FORM_IDS} from 'sewer-demons-revival/room-library/set';
import {roomSetNativeSpec} from '../../packages/room-library/set-native-spec.mjs';

test('all six pure specs retain distinct physical contexts, actual local floors and full lane heights across proper turns',()=>{
  const contexts=new Set(),ports=new Set();
  for(const id of ROOM_SET_NATIVE_FORM_IDS)for(const quarterTurn of [0,1,2,3]){
    const d=roomSetNativeSpec({archetypeId:id,quarterTurn,translation:{x:16,y:16,h:2}});
    contexts.add(d.contextId);assert.equal(d.source.archetypeId,id);assert.equal(d.source.visualScope,'reference-only');
    assert.equal(d.floorMapping[0].localSurfaceH,id==='dry-service-cell.sump-vaulted'?.6:0);
    assert.equal(d.floorMapping[0].elevationM,2+d.floorMapping[0].localSurfaceH);assert.equal(d.floorMapping[0].index,0);
    assert.equal(d.body.heightM,1.75);assert.equal(d.body.radiusM,.25);assert.equal(d.body.speedMps,2.4);
    for(const p of d.ports){ports.add(p.nativeId);assert.equal(p.clearHeightM,id.startsWith('dry-service-cell')?2:2.4);assert.equal(p.clearWidthM,1);assert.equal(p.sourceEntryBound,false);}
    assert.ok(d.reverseIds.every(r=>r.nativeId.length<=96&&r.archetypeId===id));assert.equal(d.guarantees.storyExecuted,false);
  }
  assert.equal(contexts.size,24);assert.equal(ports.size,40);
});

test('native per-form data preserves unavailable hatch/choke/inlet routes without inventing standing ports or locks',()=>{
  const gauge=roomSetNativeSpec({archetypeId:'dry-service-cell.gauge-flat'}),choke=roomSetNativeSpec({archetypeId:'old-drain.choked-approach'}),drain=roomSetNativeSpec({archetypeId:'old-drain.dead-letter-terminal'});
  assert.deepEqual(gauge.ports.flatMap(p=>p.sourceExitIds),['TheGaugeHouse:exit:1']);
  assert.deepEqual(gauge.sourceContext.sourceExits.find(e=>e.exitId==='TheGaugeHouse:exit:0').conditions,[]);
  assert.ok(gauge.sourceContext.unresolved.some(u=>u.sourceExitIds.includes('TheGaugeHouse:exit:0')));
  assert.deepEqual(choke.ports.flatMap(p=>p.sourceExitIds),['TheChokedArch:exit:1','TheChokedArch:exit:3','TheChokedArch:exit:4']);
  assert.deepEqual(choke.sourceContext.sourceExits.find(e=>e.exitId==='TheChokedArch:exit:0').conditions,['$archCleared']);
  assert.deepEqual(choke.sourceContext.sourceExits.find(e=>e.exitId==='TheChokedArch:exit:2').conditions,['not ($archCleared)']);
  assert.ok(choke.sourceContext.unresolved.some(u=>u.sourceExitIds.includes('TheChokedArch:exit:2')));
  assert.deepEqual(drain.ports.map(p=>p.portId),['port.lime-far','port.cistern']);
  assert.ok(drain.sourceContext.sourceExits.some(e=>e.exitId==='TheCrawlCleared:exit:0'));
  assert.ok(drain.sourceContext.unresolved.some(u=>u.contentIds.includes('TheCrawl')));
  assert.equal(drain.queryGeometry.supports.length,1);assert.ok(drain.sourceForm.reservedZones.every(z=>z.contents.length===0));
});

test('all three historical first artifacts stay exact and Counterweight pure fields still match its complete positive definition',()=>{
  const expected=[['set-identity.json','33dd653055aeecdfdd5e6f30c06c7c706cda5651a7b3bb1ee8c523b0e67e5a57'],['checkpoints.json','9700ed22ee5d888f02f2b23be0cf743ad6827e45da793feae71e5d0d6164534f'],['report.json','82abb3044b9921b0e6f1ed040ea2050577dab83c7c1f7b92460ce102074ad5b6']];
  for(const [path,hash]of expected){const bytes=readFileSync(new URL('../../source/room-library/evidence/native-set-interface/'+path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);}
  const {definition}=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/native-set-interface/checkpoints.json',import.meta.url),'utf8'));
  const spec=roomSetNativeSpec(definition.request);for(const [key,value]of Object.entries(spec))assert.deepEqual(value,definition[key],key);
});
