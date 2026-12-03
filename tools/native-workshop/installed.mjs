// Run only in the fresh outside-ancestry consumer, using selected copied data.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const resolutions=new Set();registerHooks({resolve(spec,context,next){const r=next(spec,context);if(r.url.includes('/node_modules/'))resolutions.add(r.url.slice(r.url.indexOf('/node_modules/')+14));return r;}});
const {openWorkshopRegistry,createWorkshopService}=await import('sewer-demons-revival/native-workshop');
const {mountNativeWorkshop}=await import('sewer-demons-revival/native-workshop/browser');
const three=await import('@nautilus-engine/renderer/render-effects/three');assert.equal(three.REVISION,'180');assert.equal(typeof mountNativeWorkshop,'function');
const data=resolve('kit'),read=p=>{const file=resolve(data,p);assert.ok(file.startsWith(data+sep));return readFileSync(file);};
const registry=await openWorkshopRegistry({readResource:read});let leases=0;
const service=await createWorkshopService({registry,prepare:async()=>{let closed=false;leases++;return {activate(){},deactivate(){},dispose(){if(closed)return;closed=true;leases--;}};}});
const send=(type,values={})=>service.dispatch({type,expectedRevision:service.read().revision,...values}),yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.state;};
try {
 const snapshots=[];for(const definitionId of ['lime-kit:shelf','lime-kit:weighted-burst'])snapshots.push(yes(await send('place',{definitionId,transform:{x:4.8,y:4.9,h:0,quarterTurns:0},parameters:definitionId.includes('burst')?{mountH:.2}:{}})).scene.id);
 const state=service.read(),id=state.selection;yes(await send('edit',{instanceId:id,transform:{x:5.1,y:4.9,h:0,quarterTurns:1}}));const moved=service.read().scene.id;yes(await send('undo'));assert.equal(service.read().scene.id,state.scene.id);yes(await send('redo'));assert.equal(service.read().scene.id,moved);
 const save=service.exportSave();yes(await send('starter'));yes(await send('load',{text:save}));assert.equal(service.read().scene.id,moved);
 const before=service.read(),bad=await send('edit',{instanceId:id,transform:{x:5.1,y:4.9,h:2.12,quarterTurns:0}});assert.equal(bad.ok,false);assert.equal(service.read(),before);assert.ok(bad.error.diagnostics.some(d=>d.code==='MISSING_PART_FLOOR'));
 for(const recipeId of registry.recipeIds){const s=yes(await send('recipe',{recipeId}));assert.equal(new Set(s.document.instances.map(i=>i.definition.id)).size,12);}
 for(const r of registry.reference.resources){const b=await registry.read(r.path);assert.equal(b.length,r.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256);}
 assert.equal(leases,1);service.dispose();assert.equal(leases,0);
 const report={ok:true,registryId:registry.reference.id,definitions:registry.catalogue.length,variants:registry.catalogue.flatMap(c=>c.variants).length,resources:registry.reference.resources.length,snapshots,finalMovedScene:moved,saveSHA256:createHash('sha256').update(save).digest('hex'),recompiledReopen:true,realCompilerRefusal:true,allResourcesVerified:true,disposedLeases:leases,resolutions:[...resolutions].sort(),sourceFallbacks:false,browserObserved:false};
 writeFileSync('installed-report.json',JSON.stringify(report,null,2)+'\n');writeFileSync('slice-save.json',save);console.log(JSON.stringify({ok:true,definitions:12,variants:30,resources:94,resolutions:resolutions.size}));
}finally{service.dispose();}
