// Small offline consumer. Only public package imports; no workshop/mesh-provider claim.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {createWorld} from '@nautilus-engine/core/world';
import {
 openPartDefinition,openPartsDocument,createPartsDocument,serializePartsDocument,
 discoverPartDefinitions,compileParts,PARTS_LIMITS
} from '@nautilus-engine/core/parts';
import {verifyVisualClosure} from './visual-closure.mjs';
const [kitArg,manifestArg,outArg]=process.argv.slice(2);
assert.ok(kitArg&&manifestArg&&outArg,'node consume.mjs KIT_ROOT MANIFEST_RELATIVE OUT');
const kit=resolve(kitArg),out=resolve(outArg);mkdirSync(out,{recursive:true});
rmSync(join(out,'report.json'),{force:true}); // Never leave a stale success report after a refused replay.
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
function bound(path){const p=resolve(kit,path);assert.ok(p.startsWith(kit+sep));return p;}
function resource(ref){const b=readFileSync(bound(ref.path));assert.equal(hash(b),ref.sha256,'Exact package-relative resource '+ref.path);return b;}
const manifest=read(bound(manifestArg)),recipe=JSON.parse(resource(manifest.recipe));
const definitions=manifest.components.map(c=>{const d=openPartDefinition(JSON.parse(resource(c.definition)));assert.equal(d.id,c.id);assert.equal(d.contentVersion,c.contentVersion);return d;});
const closure=read(bound(manifestArg.replace(/\.manifest\.json$/,'.visual-closure.json')));
const visualClosure=verifyVisualClosure(kit,manifest,closure);
for(const pair of manifest.materialOrigins)resource(pair.copy);
const before=JSON.stringify(definitions);
const discovery=discoverPartDefinitions(definitions);
const document=createPartsDocument({world:createWorld(recipe.world),instances:recipe.instances,connections:recipe.connections});
const wire=serializePartsDocument(document),reopened=openPartsDocument(wire);
const original=compileParts(reopened,{definitions,bodyProfile:recipe.bodyProfile});
assert.equal(original.ok,true,JSON.stringify(original.diagnostics));
assert.equal(original.scene.world.floors.length,1);
assert.equal(JSON.stringify(definitions),before,'No mutation during compile');
assert.equal(original.scene.bodyProfile.heightM,1.75);
assert.equal(original.scene.bodyProfile.radiusM,.25);
assert.deepEqual(PARTS_LIMITS,{bytes:8000000,definitions:64,partsPerDefinition:128,instances:256,depth:8,parameters:32,openings:32,holes:32,connections:1024,renderBindings:49152,runtimeActors:128,journal:4096,hostBytes:1000000});
const edited=JSON.parse(wire);edited.revision++;
const floor=edited.instances.find(i=>i.definition.id==='lime-kit:floor');assert.ok(floor);
const oldTransform={...floor.transform};floor.transform.x+=1;floor.transform.quarterTurns=1;
const editedOpened=openPartsDocument(edited),saved=serializePartsDocument(editedOpened),restored=openPartsDocument(saved);
assert.equal(serializePartsDocument(restored),saved);
const moved=compileParts(editedOpened,{definitions,bodyProfile:recipe.bodyProfile});
const restoredScene=compileParts(restored,{definitions,bodyProfile:recipe.bodyProfile});
assert.equal(moved.ok,true,JSON.stringify(moved.diagnostics));assert.equal(restoredScene.ok,true);
assert.equal(moved.scene.id,restoredScene.scene.id);
assert.deepEqual(moved.scene.definitionLocks,original.scene.definitionLocks);
assert.deepEqual(moved.scene.world.floors,original.scene.world.floors);
assert.deepEqual(restored.instances.find(i=>i.id===floor.id).transform,floor.transform);
const refusals=[];
function refuse(name,fn){let error;try{fn();}catch(e){error=e;}assert.ok(error,'Must refuse '+name);refusals.push({case:name,code:error.code||error.diagnostics?.[0]?.code||error.name,path:error.path||error.diagnostics?.[0]?.path||null});}
refuse('arbitrary-gltf-field-in-strict-definition',()=>openPartDefinition({...definitions[0],gltf:'components/floor.gltf'}));
refuse('source-rest-effect-in-generic-definition',()=>openPartDefinition({...definitions[0],restHp:true}));
const scaled=JSON.parse(wire);scaled.instances[0].transform.scale=1;
refuse('scaled-instance-labelled-native',()=>openPartsDocument(scaled));
const excessive=JSON.parse(wire);
while(excessive.instances.length<=256)excessive.instances.push({...structuredClone(excessive.instances[0]),id:'extra-'+excessive.instances.length});
refuse('257-instance-document',()=>openPartsDocument(excessive));
const lifted=JSON.parse(wire);const bag=lifted.instances.find(i=>i.parameters.mountH!==undefined);
assert.ok(bag);bag.transform.h=1.1;bag.parameters.mountH=0;
const unsupportedLift=compileParts(lifted,{definitions,bodyProfile:recipe.bodyProfile});
assert.equal(unsupportedLift.ok,false);assert.ok(unsupportedLift.diagnostics.some(d=>d.code==='MISSING_PART_FLOOR'));
refusals.push({case:'prop-transform-height-does-not-invent-floor',code:'MISSING_PART_FLOOR',path:unsupportedLift.diagnostics.find(d=>d.code==='MISSING_PART_FLOOR').path});
const write=(name,data)=>writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n');
write('document.json',document);write('edited-document.json',editedOpened);write('reopened-document.json',restored);
write('compiled-scene.json',original.scene);write('edited-compiled-scene.json',moved.scene);
const report={result:'pass',scope:'Public headless document authoring, isolated installed exact core; no player runtime or workshop operation',
 coreCommit:manifest.coreCommit,coreArchiveSha256:manifest.coreArchiveSha256,
 definitions:discovery,definitionLocks:original.scene.definitionLocks,
 profileId:document.profileId,instances:document.instances.length,definitionCount:definitions.length,
 originalSceneId:original.scene.id,editedSceneId:moved.scene.id,
 bodyProfile:recipe.bodyProfile,fullLaneCheckedSeparately:recipe.laneProfile,
 supportedEdit:{instanceId:floor.id,definition:floor.definition,operation:'Quarter-turn + translation of unit floor; same footprint, no scaling',from:oldTransform,to:floor.transform},
 serializeReopenByteIdentical:true,definitionLocksPreserved:true,onlyOneExplicitFloor:true,
 materialIdentityPreserved:true,resourceHashesVerified:true,visualClosure,sourceEffectsExecuted:false,
 negativeCases:refusals,liveEditorAvailable:false,assetLibraryRegistered:false,meshPresenterBound:false,
 intakeGap:{unsupportedInput:{definitionExtraField:'gltf',refusal:refusals[0]},
 remedy:'Engine-owned visual registry/presenter must explicitly bind the package-relative glTF map and mountH placement. Editor owns selection/edit/history/save/reopen UI. This consumer only edits strict plain document data through public open/serialize/compile.'},
 unchangedLimits:PARTS_LIMITS};
write('report.json',report);
console.log(JSON.stringify({result:'pass',definitions:definitions.length,instances:document.instances.length,sceneId:original.scene.id,refusals:refusals.length,renderBindingShape:Object.keys(original.scene.renderBindings),sourceMapExample:original.scene.sourceMap.slice?.(0,2)||Object.keys(original.scene.sourceMap).slice(0,3)}));
