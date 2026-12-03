// Actual byte-pinned installed public core/Three; separate from the SDK-free ordinary data cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '@nautilus-engine/renderer/render-effects/three';
import {openWorkshopRegistry} from '../../packages/native-workshop/registry.mjs';
import {createWorkshopService} from '../../packages/native-workshop/service.mjs';
import {loadWorkshopVisual} from '../../packages/native-workshop/gltf.mjs';
import {buildVisualTemplate,setNativePlacement} from '../../packages/native-workshop/three.mjs';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
async function fixture({reader=read,persistence=null,prepareExtra=null}={}){
  const registry=await openWorkshopRegistry({readResource:reader});let live=0,prepared=0,active=null;const leases=new Set();
  const prepare=async(candidate,options)=>{const keys=new Set();for(const i of candidate.document.instances){const key=i.definition.id+'|'+candidate.choices[i.id];if(!keys.has(key)){keys.add(key);await loadWorkshopVisual(registry,i.definition.id,candidate.choices[i.id],options);}}
    if(prepareExtra)await prepareExtra(candidate,options);let disposed=false;const lease={activate(){active=lease;},deactivate(){active=null;},dispose(){if(disposed)return;disposed=true;leases.delete(lease);live--;}};live++;prepared++;leases.add(lease);return lease;};
  const service=await createWorkshopService({registry,prepare,persistence});return {registry,service,stats:()=>({live,prepared,active}),close:()=>{service.dispose();assert.equal(live,0);}};
}
const send=(s,type,values={})=>s.dispatch({type,expectedRevision:s.read().revision,...values});
const place=(s,id='lime-kit:shelf',extras={})=>send(s,'place',{definitionId:id,transform:{x:4.3,y:4.5,h:0,quarterTurns:0},...extras});
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.state;};

test('real shelf and weighted-burst slice: compile, move, turn, parameter, undo/redo and exact reopen',async()=>{
  const f=await fixture(),s=f.service;try{const first=yes(await place(s)),id=first.selection;assert.match(id,/^authored-/);assert.equal(first.document.instances.length,17);
    const burst=yes(await place(s,'lime-kit:weighted-burst',{parameters:{mountH:.2},transform:{x:4.8,y:4.9,h:0,quarterTurns:0}}));assert.equal(burst.document.instances.at(-1).definition.version,'1.1.0');
    const oldId=burst.scene.id;yes(await send(s,'edit',{instanceId:id,transform:{x:4.4,y:4.6,h:0,quarterTurns:1}}));const moved=s.read().scene.id;assert.notEqual(moved,oldId);
    assert.equal(yes(await send(s,'undo')).scene.id,oldId);assert.equal(yes(await send(s,'redo')).scene.id,moved);
    const wire=s.exportSave(),saved=JSON.parse(wire);assert.equal(saved.host.history,'not-serialized');yes(await send(s,'starter'));const reopened=yes(await send(s,'load',{text:wire}));assert.equal(reopened.scene.id,moved);assert.deepEqual(reopened.document,saved.document);assert.deepEqual(JSON.parse(JSON.stringify(reopened.choices)),saved.host.choices);assert.equal(reopened.selection,saved.host.selection);
  }finally{f.close();}
});
test('both original independent recipes compile with all twelve definitions, correct finishes and inert neutral context',async()=>{
  const f=await fixture();try{for(const [recipeId,count] of [['lime-vault-v2',207],['neutral-storage-v2',60]]){const state=yes(await send(f.service,'recipe',{recipeId}));assert.equal(state.document.instances.length,count);assert.equal(new Set(state.document.instances.map(i=>i.definition.id)).size,12);assert.equal(Object.keys(state.choices).length,count);assert.equal(state.scene.world.floors.length,1);}
    const neutral=f.registry.recipe('neutral-storage-v2');assert.equal(neutral.sourceContentId,null);assert.deepEqual(neutral.sourceAssociations,[]);assert.equal(neutral.ordinaryRestRoute,null);
  }finally{f.close();}
});
for(const [name,transform] of [['scale',{x:5,y:5,h:0,quarterTurns:0,scale:2}],['rotation',{x:5,y:5,h:0,quarterTurns:.5}],['floor',{x:5,y:5,h:2.12,quarterTurns:0}]])test('real public refusal preserves exact accepted state/history/resources: '+name,async()=>{
  const f=await fixture();try{const before=f.service.read(),result=await place(f.service,'lime-kit:shelf',{transform});assert.equal(result.ok,false);assert.equal(result.state,before);assert.equal(f.service.read(),before);assert.equal(f.stats().live,1);assert.equal(before.undoDepth,0);if(name==='floor')assert.ok(result.error.diagnostics.some(d=>d.code==='MISSING_PART_FLOOR'));else assert.equal(result.error.code,'UNSUPPORTED_PART_TRANSFORM');}finally{f.close();}
});
test('unknown definition/finish, out-of-range parameter and changed version never replace accepted content',async()=>{
  const f=await fixture();try{for(const [id,extras] of [['unknown',{}],['lime-kit:shelf',{finish:'unknown'}],['lime-kit:weighted-burst',{parameters:{mountH:4}}]]){const before=f.service.read();assert.equal((await place(f.service,id,extras)).ok,false);assert.equal(f.service.read(),before);}
    const save=JSON.parse(f.service.exportSave());save.document.instances[0].definition.version='1.1.0';const before=f.service.read();assert.equal((await send(f.service,'load',{text:JSON.stringify(save)})).ok,false);assert.equal(f.service.read(),before);
  }finally{f.close();}
});
test('late missing and changed real visual buffers preserve current authoring/compiled/history identity',async()=>{
  let mode=null;const f=await fixture({reader:p=>{if(mode&&p.includes('wall-finish-1.bin')){if(mode==='missing')throw Error('missing buffer');const b=Buffer.from(read(p));b[0]^=1;return b;}return read(p);}});
  try{for(mode of ['missing','changed']){const before=f.service.read(),result=await place(f.service,'lime-kit:wall',{finish:'wall-finish-1'});assert.equal(result.ok,false);assert.equal(result.state,before);assert.equal(f.stats().live,1);if(mode==='changed')assert.equal(result.error.code,'WORKSHOP_RESOURCE_IDENTITY');}}finally{f.close();}
});
test('stale async preparation cannot replace a later accepted edit, and releases its lease',async()=>{
  let release=null,started=null;const gate=new Promise(r=>{started=r;}),f=await fixture({prepareExtra:async c=>{if(c.document.instances.some(i=>i.transform.x===9)){started();await new Promise(r=>{release=r;});}}});
  try{const before=f.service.read(),first=place(f.service,'lime-kit:shelf',{transform:{x:9,y:5,h:0,quarterTurns:0}});await gate;const accepted=yes(await place(f.service));release();const stale=await first;assert.equal(stale.ok,false);assert.equal(f.service.read(),accepted);assert.notEqual(accepted,before);assert.equal(f.stats().live,1);assert.equal(accepted.undoDepth,1);}finally{release?.();f.close();}
});
test('declined and stale persistence, oversized/malformed/resealed saves preserve current accepted work',async()=>{
  let stored=null,decline=true,release=null;const f=await fixture({persistence:{save:async text=>{if(decline)return false;stored=text;if(release===false)await new Promise(r=>{release=r;});return true;},load:async()=>stored}});
  try{const before=f.service.read();assert.equal((await f.service.save()).ok,false);assert.equal(f.service.read(),before);decline=false;assert.equal((await f.service.save()).ok,true);yes(await place(f.service));assert.equal((await f.service.reopen()).ok,true);
    for(const text of ['{','x'.repeat(8_000_001)]){const old=f.service.read();assert.equal((await send(f.service,'load',{text})).ok,false);assert.equal(f.service.read(),old);}
    const save=JSON.parse(f.service.exportSave());save.registry.resources[0].sha256='0'.repeat(64);const old=f.service.read();assert.equal((await send(f.service,'load',{text:JSON.stringify(save)})).ok,false);assert.equal(f.service.read(),old);
    release=false;const pending=f.service.save();await new Promise(r=>setTimeout(r,0));yes(await place(f.service));const newer=f.service.read();release();assert.equal((await pending).ok,false);assert.equal(f.service.read(),newer);
  }finally{if(typeof release==='function')release();f.close();}
});
test('history refusal is explicit, clear is explicit, and deleted authored IDs are not reused',async()=>{
  const f=await fixture();try{const first=yes(await place(f.service)),id=first.selection;yes(await send(f.service,'delete',{instanceId:id}));const next=yes(await place(f.service));assert.notEqual(next.selection,id);
    for(let i=next.undoDepth;i<32;i++)yes(await send(f.service,'edit',{instanceId:next.selection,transform:{x:4.3+i*.001,y:4.5,h:0,quarterTurns:0}}));const before=f.service.read();assert.equal((await place(f.service)).error.code,'WORKSHOP_HISTORY_BUDGET');assert.equal(f.service.read(),before);yes(await send(f.service,'clear-history'));assert.equal(f.service.read().undoDepth,0);yes(await place(f.service));
  }finally{f.close();}
});
test('actual mesh buffers/material bindings, proper turn and mountH are retained exactly once in borrowed Three',async()=>{
  const registry=await openWorkshopRegistry({readResource:read});assert.equal(T.REVISION,'180');
  for(const id of ['lime-kit:shelf','lime-kit:weighted-burst','lime-kit:vault-span4']){const c=registry.component(id),decoded=await loadWorkshopVisual(registry,id,c.variants[0].id),textures=new Map();
    for(const m of decoded.gltf.materials)for(const [role,info] of [['colour',m.pbrMetallicRoughness?.baseColorTexture],['normal',m.normalTexture]])if(info&&!textures.has(role+':'+info.index)){const texture=new T.Texture();texture.flipY=false;texture.colorSpace=role==='colour'?T.SRGBColorSpace:T.NoColorSpace;textures.set(role+':'+info.index,texture);}
    const built=buildVisualTemplate(decoded,textures);try{for(let i=0;i<decoded.geometry.length;i++)for(let j=0;j<decoded.geometry[i].length;j++){const src=decoded.geometry[i][j],g=built.geometries[i][j];assert.deepEqual(g.getAttribute('position').array,src.position.data);assert.deepEqual(g.getAttribute('normal').array,src.normal.data);assert.deepEqual(g.getAttribute('uv').array,src.uv.data);assert.deepEqual(g.index.array,src.indices.data);}
      for(let i=0;i<decoded.gltf.materials.length;i++){const src=decoded.gltf.materials[i],m=built.materials[i];assert.equal(m.roughness,src.pbrMetallicRoughness?.roughnessFactor??1);if(src.normalTexture){assert.equal(m.normalScale.x,src.normalTexture.scale);assert.equal(m.normalMap.colorSpace,T.NoColorSpace);}if(src.pbrMetallicRoughness?.baseColorTexture)assert.equal(m.map.colorSpace,T.SRGBColorSpace);}
      const group=built.root.clone(true);setNativePlacement(group,{x:4,y:5,h:0,quarterTurns:1},.2);const point=new T.Vector3(1,0,0).applyMatrix4(group.matrixWorld);assert.ok(Math.abs(point.x-4)<1e-12&&Math.abs(point.y-.2)<1e-12&&Math.abs(point.z-6)<1e-12);
    }finally{built.dispose();built.dispose();for(const t of textures.values())t.dispose();}
  }
});
test('repeated replacements, unsubscribe and disposal release owned leases and refuse future commands',async()=>{
  const f=await fixture();const off=f.service.subscribe(()=>{});assert.equal(f.service.inspect().subscribers,1);off();for(let i=0;i<5;i++){yes(await place(f.service));yes(await send(f.service,'undo'));yes(await send(f.service,'redo'));}f.close();f.service.dispose();assert.equal(f.service.inspect().subscribers,0);assert.equal((await place(f.service)).error.code,'WORKSHOP_DISPOSED');
});
test('single command snapshots, input isolation and strict foreign ground/save contexts remain enforced',async()=>{
  const f=await fixture();try{let keys=0;const raw={type:'place',expectedRevision:f.service.read().revision,definitionId:'lime-kit:shelf',transform:{x:4.3,y:4.5,h:0,quarterTurns:0}},before=JSON.stringify(raw);
    const proxy=new Proxy(raw,{ownKeys(target){keys++;assert.equal(keys,1);return Reflect.ownKeys(target);}});const state=yes(await f.service.dispatch(proxy));assert.equal(JSON.stringify(raw),before);assert.equal(Object.isFrozen(raw.transform),false);assert.equal(Object.isFrozen(state.document.instances.at(-1).transform),true);
    const old=f.service.read(),save=JSON.parse(f.service.exportSave());save.document.world.floors.push({id:'extra-floor',index:1,label:'2',elevationM:2.12});const result=await send(f.service,'load',{text:JSON.stringify(save)});assert.equal(result.ok,false);assert.equal(result.error.code,'WORKSHOP_GROUND_PROFILE');assert.equal(f.service.read(),old);
    let reads=0;const command={type:'place',expectedRevision:old.revision};Object.defineProperty(command,'definitionId',{enumerable:true,get(){reads++;return 'lime-kit:shelf';}});assert.equal((await f.service.dispatch(command)).ok,false);assert.equal(reads,0);assert.equal(f.service.read(),old);
  }finally{f.close();}
});
