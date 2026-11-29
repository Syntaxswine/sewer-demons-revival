import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createL3BundleRecipe,encodeL3BundleRecipe,decodeL3BundleRecipe} from 'sewer-demons-revival/room-library/bundles';
const recipe=createL3BundleRecipe(),saved=encodeL3BundleRecipe(recipe);assert.equal(encodeL3BundleRecipe(decodeL3BundleRecipe(saved,recipe.recipeId)),saved);
const folder='source/room-library/evidence/l3-bundle-interface',summary={schemaVersion:1,profile:'l3-bundle-recipe-example-v1',scope:'concrete-recipe-interface-only',recipeId:recipe.recipeId,selectionId:recipe.selection.selectionId,inputId:recipe.inputId,
  instances:recipe.instances.map(i=>({instanceId:i.instanceId,contentId:i.contentId,archetypeId:i.archetypeId,quarterTurn:i.quarterTurn,translation:i.translation,floorMap:i.floorMap,geometryRef:i.geometryRef})),floors:recipe.floors,mates:recipe.mates,
  sourceAssociations:recipe.sourceAssociations.map(a=>({sourceExitId:a.sourceExitId,conditions:a.originalExit.conditions,mateId:a.mateId,geometryStatus:a.geometryStatus,permissionStatus:a.permissionStatus,sourceEntryBound:a.sourceEntryBound})),
  coverage:{globalEffects:recipe.sourceLedger.sourceEffects.length,globalExits:recipe.sourceLedger.sourceExits.length,passages:recipe.sourceLedger.passageDispositions.length,artReferences:recipe.sourceLedger.artReferences.length,scopedPassages:recipe.sourceContext.passages.length,scopedEffects:recipe.sourceContext.effects.length},
  saved:{bytes:Buffer.byteLength(saved),sha256:createHash('sha256').update(saved).digest('hex')},guarantees:recipe.guarantees,limitations:['Recipe/plane relationships only. Continuous assembled support/clearance/join/path proof is a separate forthcoming bundle artifact.','Source permission and effects remain unevaluated, including both low-choke branches and external arrivals.','No SDK, renderer, native floor, campaign placement or source-entry authority.']};
const outputs=[['recipe.json',saved],['summary.json',JSON.stringify(summary,null,2)+'\n']];
if(process.argv.includes('--check'))for(const[name,text]of outputs)assert.equal(readFileSync(folder+'/'+name,'utf8'),text);
else{assert.equal(process.argv.length,2);mkdirSync(folder,{recursive:true});for(const[name,text]of outputs)writeFileSync(folder+'/'+name,text);}
console.log(JSON.stringify({recipeId:recipe.recipeId,...summary.saved,geometryProved:false}));
