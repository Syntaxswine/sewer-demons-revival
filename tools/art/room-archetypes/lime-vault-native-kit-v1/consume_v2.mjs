// Small public-only complete kit consumer. No game runtime or workshop implementation.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createWorld} from '@nautilus-engine/core/world';
import {openPartDefinition,openPartsDocument,createPartsDocument,serializePartsDocument,discoverPartDefinitions,compileParts,PARTS_LIMITS} from '@nautilus-engine/core/parts';
import {verifyVisualClosure} from './visual-closure.mjs';
const [kitArg,manifestArg,outArg,only]=process.argv.slice(2);
assert.ok(kitArg&&manifestArg&&outArg,'node consume_v2.mjs KIT_ROOT MANIFEST_RELATIVE OUT [ARRANGEMENT]');
const kit=resolve(kitArg),out=resolve(outArg);mkdirSync(out,{recursive:true});rmSync(join(out,'report.json'),{force:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
function bound(path){const p=resolve(kit,path);assert.ok(p.startsWith(kit+sep));return p;}
function resource(ref){const b=readFileSync(bound(ref.path));assert.equal(b.length,ref.bytes);assert.equal(hash(b),ref.sha256,'Exact package-relative resource '+ref.path);return b;}
const manifest=read(bound(manifestArg)),closure=read(bound(manifestArg.replace(/\.manifest\.json$/,'.visual-closure.json')));
const projection={scene:manifest.arrangements[0].scene,components:[...manifest.components.flatMap(c=>c.visualVariants.map(v=>({visual:v.visual}))),...manifest.arrangements.slice(1).map(a=>({visual:a.scene}))]};
const visualClosure=verifyVisualClosure(kit,projection,closure);
const definitions=manifest.components.map(c=>{const d=openPartDefinition(JSON.parse(resource(c.definition)));assert.equal(d.id,c.id);assert.equal(d.contentVersion,c.contentVersion);return d;});
resource(manifest.sourceData); // inert provenance data, never source dispatch
for(const p of manifest.materialOrigins)resource(p.copy);
assert.equal(definitions.length,12);assert.equal(new Set(definitions.map(d=>d.id)).size,12);
const limits={bytes:8000000,definitions:64,partsPerDefinition:128,instances:256,depth:8,parameters:32,openings:32,holes:32,connections:1024,renderBindings:49152,runtimeActors:128,journal:4096,hostBytes:1000000};assert.deepEqual(PARTS_LIMITS,limits);
const before=JSON.stringify(definitions),rows=[],refusals=[];
const write=(name,data)=>writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n');
const selected=only?manifest.arrangements.filter(a=>a.id===only):manifest.arrangements;assert.ok(selected.length);
for(const a of selected){
 const recipe=JSON.parse(resource(a.recipe));assert.equal(recipe.sourceEffectsImplemented,false);assert.equal(recipe.exteriorSupport,null);
 if(only==='neutral-storage-v2'){assert.equal(recipe.sourceContentId,null);assert.deepEqual(recipe.sourceAssociations,[]);assert.equal(recipe.ordinaryRestRoute,null);}
 const document=createPartsDocument({world:createWorld(recipe.world),instances:recipe.instances,connections:recipe.connections});
 const wire=serializePartsDocument(document),reopened=openPartsDocument(wire),original=compileParts(reopened,{definitions,bodyProfile:recipe.bodyProfile});
 assert.equal(original.ok,true,JSON.stringify(original.diagnostics));assert.equal(original.scene.world.floors.length,1);assert.equal(document.instances.length<=256,true);
 assert.equal(original.scene.bodyProfile.heightM,1.75);assert.equal(original.scene.bodyProfile.radiusM,.25);assert.equal(JSON.stringify(definitions),before);
 const edited=JSON.parse(wire);edited.revision++;const tile=edited.instances.find(i=>i.definition.id==='lime-kit:floor'),oldTransform={...tile.transform};tile.transform.x++;tile.transform.quarterTurns=1;
 const editedOpened=openPartsDocument(edited),saved=serializePartsDocument(editedOpened),restored=openPartsDocument(saved),moved=compileParts(editedOpened,{definitions,bodyProfile:recipe.bodyProfile}),restoredScene=compileParts(restored,{definitions,bodyProfile:recipe.bodyProfile});
 assert.equal(moved.ok,true,JSON.stringify(moved.diagnostics));assert.equal(restoredScene.ok,true);assert.equal(moved.scene.id,restoredScene.scene.id);assert.equal(serializePartsDocument(restored),saved);
 assert.deepEqual(original.scene.definitionLocks,moved.scene.definitionLocks);assert.deepEqual(original.scene.world.floors,moved.scene.world.floors);assert.deepEqual(restored.instances.find(i=>i.id===tile.id).transform,tile.transform);
 const mats=s=>[...new Set(s.renderBindings.map(b=>b.material))].sort();assert.deepEqual(mats(original.scene),mats(moved.scene));
 for(const [suffix,data] of [['parts',document],['edited.parts',editedOpened],['reopened.parts',restored],['compiled',original.scene],['edited.compiled',moved.scene]])write(a.id+'.'+suffix+'.json',data);
 rows.push({id:a.id,sourceContentId:recipe.sourceContentId,instances:document.instances.length,definitionLocks:original.scene.definitionLocks,originalSceneId:original.scene.id,editedSceneId:moved.scene.id,onlyOneExplicitFloor:true,materialIds:mats(original.scene),supportedEdit:{instanceId:tile.id,from:oldTransform,to:tile.transform,operation:'Supported plain document translation + proper quarter turn; unchanged unit tile footprint'},serializeReopenByteIdentical:true,sourceEffectsExecuted:false});
 if(rows.length===1){
  function refuse(name,fn){let error;try{fn();}catch(e){error=e;}assert.ok(error,'Must refuse '+name);refusals.push({case:name,code:error.code||error.name,path:error.path||null});}
  refuse('gltf-is-not-a-strict-native-field',()=>openPartDefinition({...definitions[0],gltf:'floor.gltf'}));
  refuse('source-rest-not-generic-kit-behavior',()=>openPartDefinition({...definitions[0],restHp:true}));
  const scaled=JSON.parse(wire);scaled.instances[0].transform.scale=1;refuse('scaled-native-instance',()=>openPartsDocument(scaled));
  const mirrored=JSON.parse(wire);mirrored.instances[0].transform.quarterTurns=-1;refuse('negative-quarter-turn',()=>openPartsDocument(mirrored));
  const excess=JSON.parse(wire);while(excess.instances.length<=256)excess.instances.push({...structuredClone(excess.instances[0]),id:'extra-'+excess.instances.length});refuse('257-instances',()=>openPartsDocument(excess));
  const lift=JSON.parse(wire),prop=lift.instances.find(i=>i.parameters.mountH!==undefined);prop.transform.h=1.1;prop.parameters.mountH=0;const bad=compileParts(lift,{definitions,bodyProfile:recipe.bodyProfile});assert.equal(bad.ok,false);assert.ok(bad.diagnostics.some(d=>d.code==='MISSING_PART_FLOOR'));refusals.push({case:'prop-height-does-not-invent-upper-standing-floor',code:'MISSING_PART_FLOOR'});
 }
}
if(rows.length===2){assert.notEqual(rows[0].originalSceneId,rows[1].originalSceneId);assert.deepEqual(rows[0].definitionLocks,rows[1].definitionLocks);}
const report={result:'pass',scope:'Isolated public headless definitions/document workflow; independent neutral fixture loaded from the exact same kit',coreCommit:manifest.coreCommit,coreArchiveSha256:manifest.coreArchiveSha256,definitions:discoverPartDefinitions(definitions),definitionCount:definitions.length,arrangements:rows,originalSceneId:rows[0].originalSceneId,definitionLocks:rows[0].definitionLocks,resourceHashesVerified:true,visualClosure,sourceDataExecuted:false,neutralFixtureHasNoSourceIdentityOrRest:rows.some(r=>r.id==='neutral-storage-v2'),ordinaryBody:manifest.bodyProfile,separateFullLane:manifest.laneProfile,negativeCases:refusals,unchangedLimits:PARTS_LIMITS,workshopRegistered:false,liveEditorProved:false,engineMeshPresenterProved:false,playerOrCampaignProved:false,performanceMeasured:false,intakeGap:{unsupportedInput:{definitionExtraField:'gltf',refusal:refusals[0]},editorOwner:'Nautilus Editor: registry/select/edit/history/save/reopen UI',presentationOwner:'Nautilus presentation/UI: curved component glTF/material/mountH bindings using Artist map'}};
write('report.json',report);console.log(JSON.stringify({result:'pass',definitions:definitions.length,arrangements:rows.map(r=>({id:r.id,instances:r.instances})),visualClosure,refusals:refusals.length}));
