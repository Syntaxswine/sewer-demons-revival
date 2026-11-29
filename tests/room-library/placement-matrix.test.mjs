import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {L3_ROOM_PLACEMENT_STAGE} from '../../packages/room-library/placements.mjs';
import {exactPlacementBoxQuery,PLACEMENT_AUDIT_LIMITS} from '../../tools/room-library/placement-matrix-geometry.mjs';
const root=new URL('../../source/room-library/evidence/l3-placement-matrix/',import.meta.url),bytes=path=>readFileSync(new URL(path,root)),read=path=>JSON.parse(bytes(path)),hash=b=>createHash('sha256').update(b).digest('hex'),report=read('report.json');

test('current matrix is separate from exact historical FIRST coverage and complete save',()=>{
  assert.deepEqual(L3_ROOM_PLACEMENT_STAGE,{stage:'first-actual-world-placement',worldSeed:'placement-world-0',placementSeed:'l3-placement-0',completeExample:true,seedMatrixComplete:false,remainingSeedMatrix:'pending'});assert.deepEqual(report.historicalFirstStage,L3_ROOM_PLACEMENT_STAGE);assert.equal(report.seedMatrixComplete,true);
  const first=readFileSync(new URL('../../source/room-library/evidence/l3-placement-first/placement.json',import.meta.url));assert.equal(first.length,2909651);assert.equal(hash(first),'1b07c7ef8a6bff2661ede5b2ba702ce0fa5910488fbf2c533dcb87903c57f378');
  const current=report.cases.find(c=>c.input.label==='world-0-q3');assert.deepEqual(bytes(current.candidate.path),first);
  for(const flag of ['sourcePermissionEvaluated','sourceEntryBound','storyExecuted','nativeProviderProved','renderedGeometryProved','campaignPlacementProved','internalLayoutVariationProved','internalWiringVariationProved'])assert.equal(report[flag],false);
});

test('every complete candidate/reference/report is independently streamed with exact bounded bytes',()=>{
  function list(url,prefix=''){return readdirSync(url,{withFileTypes:true}).flatMap(e=>{assert.equal(e.isSymbolicLink(),false);return e.isDirectory()?list(new URL(e.name+'/',url),prefix+e.name+'/'):[prefix+e.name];});}
  assert.equal(report.artifacts.length,30);assert.deepEqual(list(root).sort(),['report.json',...report.artifacts.map(f=>f.path)].sort());
  for(const f of report.artifacts){assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const b=bytes(f.path);assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.ok(b.length<8_000_000);}
  assert.equal(report.cases.length,14);assert.equal(report.totals.completeRestores,14);assert.equal(report.totals.distinctContexts,14);
});

test('actual world variation stays distinct from transform variation and finite collisions',()=>{
  assert.deepEqual(report.totals.properTurns,[0,1,2,3]);assert.deepEqual(report.totals.positiveHeights,[3,5,6]);assert.equal(report.totals.distinctTransforms,5);
  assert.deepEqual(report.worldVariation.map(w=>[w.seed,w.routes,w.generatedRoutes]),[['placement-world-0',542,34],['placement-world-1',528,20],['placement-world-27',544,36]]);
  assert.ok(report.worldVariation[1].levels.every(l=>l.changedPlacesFromFirst>0));assert.equal(report.worldVariation[2].levels.find(l=>l.levelId==='L5').changedPlacesFromFirst,0);
  assert.equal(report.comparisons.filter(c=>c.kind==='same-world-different-placement').length,9);assert.equal(report.comparisons.filter(c=>c.kind==='different-world-same-placement').length,8);
  assert.ok(report.comparisons.filter(c=>c.kind==='different-world-same-placement').every(c=>c.samePhysicalGeometry&&c.differentContext&&c.differentActualRoutes&&c.differentGeneratedProvenance));
  assert.equal(report.collision.probes.length,33);assert.deepEqual(report.collision.pair.map(c=>c.placementSeed),['l3-collision-7','l3-collision-32']);const pair=report.cases.filter(c=>c.input.role==='finite-transform-collision');assert.deepEqual(pair[0].transform,pair[1].transform);assert.equal(pair[0].fingerprints.physicalGeometry,pair[1].fingerprints.physicalGeometry);assert.notEqual(pair[0].contextId,pair[1].contextId);
});

test('source route semantics and aliases remain complete while mapped generated connectors stay unbound',()=>{
  const digests=new Set(report.cases.map(c=>c.fingerprints.sourceRouteSemantics));assert.equal(digests.size,1);assert.equal(new Set(report.cases.map(c=>c.fingerprints.internalWiring)).size,1);let mapped=0;
  for(const c of report.cases){const r=read(c.report.path);assert.equal(r.totals.sourceExits,688);assert.equal(r.totals.sourceBackedWorldRoutes,508);assert.equal(r.totals.rootResolutionRecords,187);assert.equal(r.totals.directAliasDeclarations,15);assert.equal(r.totals.physicalRoots,172);assert.equal(r.totals.passages,245);assert.equal(r.totals.witnessedWorldRoutes,6);assert.equal(r.sourceEntryBound,false);assert.equal(r.completeRestore,true);assert.equal(r.exactRepeatedPlacement,true);
    for(const connector of r.mappedGeneratedConnectors){mapped++;assert.ok(connector.fromInstanceId&&connector.toInstanceId);assert.equal(connector.sourceExitId,null);assert.equal(connector.geometry,null);assert.equal(connector.geometryStatus,'unbound');assert.equal(connector.permissionStatus,'not-evaluated');}
    if(r.foreignFirstContextRefused)assert.equal(r.firstContextRefusal.code,'PLACEMENT_CONTEXT');else assert.equal(r.firstContextRefusal,null);
  }
  assert.equal(mapped,8);assert.equal(report.totals.ordinaryBodyPaths,84);assert.equal(report.totals.fullLanePaths,84);assert.equal(report.totals.originalDirectedRouteCandidates,84);
});

test('independent placed-frame audits preserve all finite body/lane paths, mates and unavailable boundaries',()=>{
  let segments=0,cells=0,coordinates=0;
  for(const c of report.cases){const r=read(c.report.path),audit=r.geometryAudit;assert.ok(audit.maxCoordinateDifferenceM<=1e-12);assert.equal(audit.limits.coordinateComparisonM,1e-12);assert.ok(audit.polylineComparisons.every(p=>p.sameTransformedReferencePolyline));
    for(const q of audit.queries){if(['paths','seams','ordinary-standing-pad','full-seam-pad'].includes(q.kind)){assert.equal(q.clear,true);assert.equal(q.covered,true);assert.deepEqual(q.obstructionIds,[]);}else{assert.equal(q.clear,false);if(q.kind==='unmatched-port-remains-unbuilt'||q.capabilityId==='drain-water')assert.equal(q.covered,false);}}
    assert.ok(audit.polylineComparisons.filter(p=>p.kind==='paths'&&p.profileId==='declared-lane-square-100-240-v1'&&p.mateId==='lime-far-drain').every(p=>p.points>=6));
    segments+=audit.work.segmentChecks;cells+=audit.work.partitionCells;coordinates+=audit.work.coordinateComparisons;
  }
  assert.equal(segments,1428);assert.equal(cells,2618);assert.equal(coordinates,61698);assert.equal(segments,report.totals.independentSegmentChecks);
});

test('TEST-ONLY partition probes refuse1nm gaps/thin walls/headroom without using coordinate tolerance',()=>{
  const floorId='test-only.floor',panel=(id,minX,maxX)=>({id,floorId,surfaceH:0,bounds:{min:{x:minX,y:-1,h:0},max:{x:maxX,y:1,h:0}}}),g={floors:[{floorId,surfaceH:0}],supports:[panel('test-only.left',-1,0),panel('test-only.right',0,1)],blockers:[]},p={x:0,y:0,h:0};
  assert.equal(exactPlacementBoxQuery(g,p,p,floorId,.5,2.4).clear,true);const gap=structuredClone(g);gap.supports[1].bounds.min.x=1e-9;assert.equal(exactPlacementBoxQuery(gap,p,p,floorId,.5,2.4).covered,false);
  const thin=structuredClone(g);thin.blockers.push({id:'test-only.thin',bounds:{min:{x:5e-10,y:-1,h:0},max:{x:1e-9,y:1,h:3}}});assert.deepEqual(exactPlacementBoxQuery(thin,{x:-.75,y:0,h:0},{x:.75,y:0,h:0},floorId,.25,1.75).obstructionIds,['test-only.thin']);
  const roof=structuredClone(g);roof.blockers.push({id:'test-only.roof',bounds:{min:{x:-1,y:-1,h:2.4-1e-9},max:{x:1,y:1,h:3}}});assert.equal(exactPlacementBoxQuery(roof,p,p,floorId,.25,1.75).clear,true);assert.equal(exactPlacementBoxQuery(roof,p,p,floorId,.5,2.4).clear,false);roof.blockers[0].bounds.min.h=2.4;assert.equal(exactPlacementBoxQuery(roof,p,p,floorId,.5,2.4).clear,true);
  assert.throws(()=>exactPlacementBoxQuery(g,p,p,floorId,.25,1.75,{segmentChecks:PLACEMENT_AUDIT_LIMITS.segmentChecks,partitionCells:0}));assert.throws(()=>exactPlacementBoxQuery(g,p,p,floorId,.25,1.75,{segmentChecks:0,partitionCells:PLACEMENT_AUDIT_LIMITS.partitionCells}));
});

test('shared literal refusals preserve accepted bytes across resealing/source/context/work/data boundaries',()=>{
  const shared=read(report.sharedRefusals.path);assert.equal(shared.cases.length,39);assert.ok(shared.cases.every(c=>c.acceptedUnchanged));assert.equal(shared.cases.filter(c=>c.kind.startsWith('resealed-')).length,27);
  assert.ok(shared.cases.filter(c=>c.kind.startsWith('structural-but')).every(c=>c.structuralValidationAccepted&&c.literal.code.startsWith('PLACEMENT_CAMPAIGN_')));
  const budget=shared.cases.find(c=>c.kind==='exact-text-budget-constructor-load-parity');assert.equal(budget.acceptedBytes,8_000_000);assert.equal(budget.refusedBytes,8_000_001);assert.equal(budget.constructor.code,'DATA_BUDGET');assert.equal(budget.load.code,'DATA_BUDGET');assert.equal(shared.cases.find(c=>c.kind==='getter-not-called').calls,0);assert.equal(shared.acceptedSaveUnchanged,true);
});
