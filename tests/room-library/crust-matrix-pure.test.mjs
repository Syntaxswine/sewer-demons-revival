// First batch is SDK-free, including an active resolution barrier.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
let resolutions=0;
const guard=registerHooks({resolve(specifier,context,next){
  assert.ok(!/@nautilus-engine|(^|\/)three($|\/)|renderer/.test(specifier),'SDK/renderer imports are forbidden in the pure tranche');
  resolutions++;return next(specifier,context);
}});
const {createCrustPureCases,crustPureControls,crustPureRef,crustMetrics}=await import('../../tools/room-library/crust-matrix-pure.mjs');
const {auditCrustPureFrame}=await import('../../tools/room-library/crust-matrix-geometry.mjs');
const cases=createCrustPureCases();
const base=new URL('../../source/room-library/evidence/crust-native-matrix/pure/',import.meta.url);
const index=JSON.parse(readFileSync(new URL('index.json',base),'utf8'));
test('pure four-frame inventory retains every local record and exact source/transform identities',()=>{
  assert.ok(resolutions>0);assert.equal(cases.length,4);
  for(let q=0;q<4;q++){
    const value=cases[q],ref=index.artifacts[q],text=JSON.stringify(value,null,2)+'\n';
    assert.equal(readFileSync(new URL(ref.path,base),'utf8'),text);assert.deepEqual(crustPureRef(ref.path,text),{path:ref.path,bytes:ref.bytes,sha256:ref.sha256});
    assert.ok(crustMetrics(value).nodes<=250000);assert.equal(value.affine.boxes,195);assert.equal(value.ordinary.length,20);
    assert.ok(value.ordinary.every(p=>p.clear&&!p.walked));assert.equal(value.stationary.length,5);assert.equal(value.landmarks.length,2);
    assert.equal(value.floorMapping[0].elevationM,2+q);assert.equal(value.floorMapping[0].nativeFloorIndex,0);assert.equal(value.floorMapping[0].localFloorId,'floor.crust.local');
    assert.equal(value.sourcePermissionEvaluated,false);assert.deepEqual(value.sourceEvents,[]);assert.equal(value.sdkMovementExecuted,false);
    assert.deepEqual(value.ports.map(p=>p.sourceExitIds),[['TheCrust:exit:0'],['TheCrust:exit:1']]);
    assert.equal(value.construction.nativeSolidMaxH,.65+2+q);assert.equal(value.construction.queryBoundsAreCeiling,false);
  }
  for(const key of ['contextId','worldId','actorId'])assert.equal(new Set(cases.map(c=>c[key])).size,4);
  assert.deepEqual(crustPureControls(),index.controls);
});
test('full own-side measurements, isolated planes and exact outward support overruns stay distinct',()=>{
  for(const c of cases){assert.equal(c.lanes.length,2);for(const lane of c.lanes){assert.equal(lane.widthM,1);assert.equal(lane.heightM,2.4);assert.ok(lane.directions.every(d=>d.clear));}
    for(const b of c.boundaries){assert.equal(b.atSafe.roundClear,true);assert.equal(b.isolatedPlane.covered,false);assert.ok(b.outside.every(x=>!x.result.covered));assert.equal(b.hostWalkAttempted,false);}
    assert.equal(c.fullWidthInternalPathsProved,false);assert.equal(c.firstStage.allTransformsProved,false);
    assert.equal(c.availability.filter(r=>r.enabled).length,1);
  }
});
test('independent oracle refuses resealed transformed bounds, port normals and source associations',()=>{
  // Definitions are deliberately reconstructed from retained FIRST data, not SDK state.
  const raw=JSON.parse(readFileSync(new URL('../../source/room-library/evidence/bindings-set-first/definition.json',import.meta.url),'utf8'));
  for(const mutate of [d=>d.queryGeometry.supports[0].bounds.min.x+=.01,d=>d.ports[0].normal.y=-1,d=>d.reverseIds[0].contentId='TheGypsumWalk',d=>d.sourceView.sourceContext.ownedEffects=[]]){
    const changed=structuredClone(raw);mutate(changed);assert.throws(()=>auditCrustPureFrame(changed),{code:'ERR_ASSERTION'});
  }
  for(const f of index.first){const b=readFileSync(new URL('../../source/room-library/evidence/bindings-set-first/'+f.path,import.meta.url));assert.deepEqual(crustPureRef(f.path,b),f);}
  guard.deregister();
});
