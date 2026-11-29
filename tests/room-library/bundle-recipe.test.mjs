import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {getL3BundleEvidence,createL3BundleRecipe,encodeL3BundleRecipe,decodeL3BundleRecipe,validateL3BundleRecipe} from 'sewer-demons-revival/room-library/bundles';
import {canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
const recipe=createL3BundleRecipe(),saved=encodeL3BundleRecipe(recipe);

test('selected bundle evidence retains exact039 arrangement/proposal and complete fixed-v3 source identities',()=>{
  const evidence=getL3BundleEvidence();assert.equal(evidence.files.length,2);
  for(const f of evidence.files){const b=Buffer.from(f.utf8);assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.source.sha256);assert.equal(f.source.commit,'039e34279b46198ccece42509cb9c270e1414afe');}
  assert.equal(recipe.instances.length,4);assert.equal(recipe.mates.length,3);assert.equal(recipe.sourceAssociations.length,15);
  assert.equal(recipe.sourceLedger.sourceEffects.length,950);assert.equal(recipe.sourceLedger.passageDispositions.length,245);assert.equal(recipe.sourceLedger.artReferences.length,187);assert.equal(recipe.protectedRelations.length,42);
  assert.equal(recipe.sourceContext.passages.length,9);assert.equal(recipe.physicalAliases.filter(a=>a.contentId!==a.declaredPhysicalLocationId).length,15);
});

test('proper whole-recipe turns keep opposed planes and explicit local-to-common positive floor maps',()=>{
  const ids=new Set();for(const quarterTurn of [0,1,2,3]){
    const r=createL3BundleRecipe({quarterTurn,translation:{x:32,y:32,h:5}});ids.add(r.recipeId);assert.equal(r.floors[0].surfaceH,5);
    for(const i of r.instances){assert.equal(i.floorMap[0].localSurfaceH,0);assert.equal(i.floorMap[0].bundleSurfaceH,5);assert.equal(i.floorMap[0].bundleFloorId,r.floors[0].bundleFloorId);}
    for(const m of r.mates){assert.deepEqual(m.a.position,m.b.position);assert.equal(m.a.normal.x,-m.b.normal.x||0);assert.equal(m.a.normal.y,-m.b.normal.y||0);assert.equal(m.a.heightM,2.4);assert.equal(m.a.widthM,1);assert.equal(m.seamSupportProved,false);}
    assert.equal(r.guarantees.geometryProved,false);assert.equal(r.guarantees.sourcePermissionEvaluated,false);
  }assert.equal(ids.size,4);
});

test('Counterweight gate/return, Lime near/far and all unsupported external source directions stay distinct',()=>{
  const at=id=>recipe.sourceAssociations.find(a=>a.sourceExitId===id);
  assert.deepEqual(at('TheChokedArch:exit:1').originalExit.conditions,['not ($archCleared)']);assert.deepEqual(at('TheCounterweight:exit:0').originalExit.conditions,[]);
  assert.equal(at('TheLimeVault:exit:1').mateId,'hub-lime-return');assert.equal(at('TheLimeVault:exit:0').mateId,'lime-far-drain');
  for(const id of ['TheChokedArch:exit:0','TheChokedArch:exit:2','TheCorkscrew:exit:1'])assert.equal(at(id).geometryStatus,'unsupported');
  assert.notDeepEqual(at('TheChokedArch:exit:0').originalExit.conditions,at('TheChokedArch:exit:2').originalExit.conditions);
  for(const id of ['TheCrawl:exit:0','TheCrawlCleared:exit:0']){assert.equal(at(id).geometryStatus,'unbuilt');assert.equal(at(id).mateId,null);}
  assert.ok(recipe.sourceContext.effects.some(e=>e.macro==='corrupt'&&e.source==='"head" "filth" 12'));
  assert.ok(recipe.sourceAssociations.every(a=>a.permissionStatus==='not-evaluated'&&!a.effectsExecuted&&!a.sourceEntryBound));
});

test('recipe decoder reconstructs complete immutable data and rejects resealed source/mapping/authority changes',()=>{
  assert.equal(encodeL3BundleRecipe(decodeL3BundleRecipe(saved,recipe.recipeId)),saved);assert.ok(Object.isFrozen(recipe.instances[0].floorMap[0]));
  for(const edit of [r=>r.sourceAssociations[0].originalExit.conditions.push('invented'),r=>r.instances[0].floorMap[0].bundleSurfaceH=0,r=>r.mates[0].a.portId='other',r=>r.guarantees.geometryProved=true,r=>r.limits.pathChecks*=2]){
    const r=structuredClone(recipe);edit(r);const{recipeId,...body}=r;r.recipeId='room-bundle-recipe:'+digestRoomData(body);assert.throws(()=>validateL3BundleRecipe(r),e=>e.code==='BUNDLE_RECIPE_IDENTITY');assert.equal(encodeL3BundleRecipe(recipe),saved);
  }
  assert.throws(()=>decodeL3BundleRecipe(saved,'other'),e=>e.code==='BUNDLE_RECIPE_CONTEXT');
});

test('untrusted options/accessors/budget refuse without altering an accepted recipe',()=>{
  let reads=0;assert.throws(()=>createL3BundleRecipe({get quarterTurn(){reads++;return 0;}}));assert.equal(reads,0);
  for(const options of [{quarterTurn:4},{quarterTurn:null},{translation:null},{scale:2},{mirror:true}])assert.throws(()=>createL3BundleRecipe(options));
  assert.throws(()=>decodeL3BundleRecipe(' '.repeat(8_000_001)),e=>e.code==='DATA_BUDGET');assert.equal(canonicalRoomData(recipe),canonicalRoomData(decodeL3BundleRecipe(saved)));
});
