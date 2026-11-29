import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {L3_BUNDLE_NATIVE_FULL_COVERAGE as coverage} from '../../packages/room-library/bundle-native-coverage.mjs';
import {L3_BUNDLE_NATIVE_STAGE} from '../../packages/room-library/bundle-native-spec.mjs';
const root=new URL('../../source/room-library/evidence/l3-bundle-native-matrix/',import.meta.url),bytes=path=>readFileSync(new URL(path,root)),read=path=>JSON.parse(bytes(path)),hash=b=>createHash('sha256').update(b).digest('hex'),report=read('report.json');

test('complete coverage metadata pins a separate full report and leaves historical scope exact',()=>{
  assert.equal(hash(bytes('report.json')),coverage.report.sha256);assert.equal(bytes('report.json').length,coverage.report.bytes);assert.deepEqual(coverage.totals,report.totals);assert.ok(Object.isFrozen(coverage.totals));
  assert.deepEqual(L3_BUNDLE_NATIVE_STAGE,{stage:'first-installed-seam-example',exampleMateId:'hub-lime-return',nativeMatrixComplete:false,remainingNativeMatrix:'pending'});
  assert.equal(coverage.nativeMatrixComplete,true);for(const name of ['sourcePermissionEvaluated','sourceEntryBound','storyExecuted','campaignPlacementProved','renderedGeometryProved'])assert.equal(coverage[name],false);
  const first=readFileSync(new URL('../../source/room-library/evidence/l3-bundle-native-first/definition.json',import.meta.url));assert.equal(hash(first),'4506021c1bac31e07f8c0f52ca84c0d1820f154b46e9d65b991a40716b25f3b2');
});

test('streamed complete worlds and saves have an exact bounded file manifest',()=>{
  function list(directory,path=''){return readdirSync(directory,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(new URL(e.name+'/',directory),path+e.name+'/'):[path+e.name]);}
  assert.equal(report.artifacts.length,20);assert.deepEqual(list(root).sort(),['report.json',...report.artifacts.map(f=>f.path)].sort());
  for(const f of report.artifacts){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const b=bytes(f.path);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.ok(b.length<=8_000_000);}
  for(const turn of report.turns){const definition=read(turn.definition.path);assert.equal(definition.world.surfaces.length,681);assert.equal(definition.queryGeometry.supports.length,20);assert.equal(definition.queryGeometry.blockers.length,661);assert.equal(definition.reverseIds.length,1442);assert.equal(definition.floorMapping.length,4);assert.ok(definition.floorMapping.every(f=>f.localSurfaceH===0&&f.bundleSurfaceH===5&&f.elevationM===5&&f.nativeFloorIndex===0));
    assert.equal(definition.bundle.sourceAssociations.length,15);assert.equal(definition.bundle.recipe.sourceLedger.sourceEffects.length,950);assert.equal(definition.bundle.recipe.protectedRelations.length,42);assert.ok(definition.bundle.sourceAssociations.every(s=>s.permissionStatus==='not-evaluated'&&!s.sourceEntryBound&&!s.effectsExecuted));
  }
});

test('each actual mate has both admitted seam histories and complete common-decoder continuations',()=>{
  assert.equal(report.totals.ordinarySeamDirections,24);assert.equal(report.totals.completeSeamRestores,24);assert.equal(report.totals.completeSeamCheckpoints,12);
  for(const turn of report.turns){const r=read(turn.report.path),d=read(turn.definition.path);assert.equal(r.seams.length,6);
    for(const mate of d.mates){const pair=r.seams.filter(s=>s.mateId===mate.mateId);assert.deepEqual(pair.map(s=>s.direction),[1,-1]);assert.equal(pair[0].checkpoint.path,pair[1].checkpoint.path);const cp=read(pair[0].checkpoint.path);assert.deepEqual(cp.definition,d);assert.deepEqual(cp.actor.position,mate.position);
      for(const seam of pair){assert.deepEqual(seam.seam,cp.actor);assert.equal(seam.completeDefinitionAndActorRestored,true);assert.equal(seam.start.revision,0);assert.equal(seam.seam.revision,1);assert.equal(seam.continued.revision,2);assert.equal(cp.contextId,r.contextId);assert.equal(cp.bindingId,r.bindingId);}
    }
    assert.equal(r.paths.length,6);assert.equal(r.lanes.length,6);for(const lane of r.lanes){assert.equal(lane.widthM,1);assert.equal(lane.heightM,2.4);assert.ok(lane.trace.length>0);assert.ok(lane.trace.every(t=>t.result.ok&&t.exactCandidate.clear));}
    assert.ok(r.lanes.some(l=>l.toAnchorId.includes('dead-letter')&&l.points.length>=6),'Drain has retained own-side approach/elbow points.');
  }
});

test('current trace evidence keeps actual bent segments, literal SDK parity and semantic refusals distinct',()=>{
  let bends=0,inputs=0,segments=0;
  for(const turn of report.turns){const r=read(turn.report.path);
    for(const trace of r.traces){inputs++;const result=trace.result;assert.deepEqual(result.events,[]);if(!result.ok){assert.equal(result.motion,undefined);continue;}
      assert.deepEqual(result.actor,trace.literalPublicSdk.actor);assert.deepEqual(result.motion.segments,trace.literalPublicSdk.query.directPublicSolver.absoluteSegments);assert.deepEqual(result.movement.contacts,trace.literalPublicSdk.query.directPublicSolver.contacts);segments+=result.motion.segments.length;
      if(result.motion.segments.length>1)bends++;for(let i=1;i<result.motion.segments.length;i++)assert.deepEqual(result.motion.segments[i-1].to,result.motion.segments[i].from);
    }
    assert.equal(r.boundaries.filter(b=>b.kind==='whole-step-unmatched-port').length,6);assert.equal(r.boundaries.filter(b=>b.kind==='exact-finite-dry-water-margin').length,3);
    assert.equal(r.contacts.filter(c=>c.kind.includes('contact-only')).length,2);const low=r.contacts.find(c=>c.kind.startsWith('low-choke'));assert.equal(low.destinationMeasurementOnly.admitted,false);assert.equal(low.destinationMeasurementOnly.raw.code,'BLOCKED');assert.ok(low.movement.contacts.length>0);
    assert.equal(r.negative.filter(n=>n.kind==='unbuilt-or-unsupported-original-source-association').length,9);
  }
  assert.equal(inputs,report.totals.bodyInputs);assert.equal(segments,report.totals.actualSolverSegments);assert.equal(bends,8);
  const fixtures=report.sharedNegative.filter(n=>n.kind.startsWith('test-only-one-nanometre'));assert.equal(fixtures.length,4);assert.ok(fixtures.every(f=>!f.nativeDefinitionAdopted&&!f.exactPureCandidate.clear));
  assert.ok(report.sharedNegative.some(n=>n.kind==='actual-sdk-exact-byte-boundary'&&n.acceptedBytes===8_000_000&&n.code==='BYTE_LIMIT'));
});
