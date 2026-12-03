import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {capture,canonical,WORKSHOP_LIMITS} from '../../packages/native-workshop/data.mjs';
import {workshopSelection,resolveResource} from '../../packages/native-workshop/registry.mjs';
import {validateStaticGltf} from '../../packages/native-workshop/gltf.mjs';
const root=new URL('../../',import.meta.url),bytes=p=>readFileSync(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex');

test('workshop intake is the exact twelve-definition/thirty-finish selected Git closure',()=>{
  assert.equal(workshopSelection.artistCommit,'a2ead7cb6462c302731e15ca5e763fb390b16932');assert.equal(workshopSelection.components.length,12);assert.equal(workshopSelection.components.flatMap(c=>c.variants).length,30);assert.equal(workshopSelection.resources.length,94);
  assert.equal(workshopSelection.resources.reduce((n,r)=>n+r.bytes,0),1944409);
  for(const r of workshopSelection.resources){const b=bytes(r.path);assert.equal(b.length,r.bytes,r.path);assert.equal(sha(b),r.sha256,r.path);}
  const burst=workshopSelection.components.find(c=>c.id==='lime-kit:weighted-burst');assert.equal(burst.version,'1.1.0');assert.equal(Object.isFrozen(burst.variants),true);
});
test('all thirty actual glTFs retain complete finite position/normal/UV/index streams and local resources',()=>{
  let vertices=0,indices=0,primitives=0;
  const resources=new Set(workshopSelection.resources.map(r=>r.path));
  for(const c of workshopSelection.components)for(const v of c.variants){const g=JSON.parse(bytes(v.path)),buffers=g.buffers.map(b=>bytes(resolveResource(v.path,b.uri)));const decoded=validateStaticGltf(g,buffers);
    for(const image of g.images)assert.ok(resources.has(resolveResource(v.path,image.uri)));
    for(const mesh of decoded.geometry)for(const p of mesh){vertices+=p.position.count;indices+=p.indices.count;primitives++;assert.equal(p.uv.count,p.position.count);assert.equal(p.normal.count,p.position.count);}
  }
  assert.ok(vertices>10000&&indices>30000&&primitives>100);
});
test('ordinary data gate captures once, detaches caller values and rejects getters, hidden fields, cycles and oversized keys',()=>{
  let reads=0;const input={a:[{x:1}]},snapshot=capture(input);assert.notEqual(input.a,snapshot.a);assert.ok(!Object.isFrozen(input.a));
  const getter={};Object.defineProperty(getter,'x',{get(){reads++;return 1;},enumerable:true});assert.throws(()=>capture(getter),{code:'WORKSHOP_DATA'});assert.equal(reads,0);
  const hidden={};Object.defineProperty(hidden,'x',{value:1});assert.throws(()=>capture(hidden),{code:'WORKSHOP_DATA'});
  const cyclic={};cyclic.self=cyclic;assert.throws(()=>capture(cyclic),{code:'WORKSHOP_DATA'});assert.throws(()=>capture({['x'.repeat(65)]:1},64),{code:'WORKSHOP_BUDGET'});
  assert.throws(()=>capture(new Array(2)),{code:'WORKSHOP_DATA'});
  assert.equal(canonical({b:1,a:2}),'{"a":2,"b":1}');assert.equal(WORKSHOP_LIMITS.history,32);
});
test('unsupported glTF and executable resource URI profiles refuse explicitly',()=>{
  const path=workshopSelection.components[0].variants[0].path,g=JSON.parse(bytes(path)),buffers=g.buffers.map(b=>bytes(resolveResource(path,b.uri)));
  assert.throws(()=>validateStaticGltf({...g,animations:[{}]},buffers),{code:'WORKSHOP_GLTF_PROFILE'});
  assert.throws(()=>validateStaticGltf({...g,nodes:undefined},buffers),{code:'WORKSHOP_GLTF_PROFILE'});
  const changed=structuredClone(g);changed.accessors[0].count=1_000_001;assert.throws(()=>validateStaticGltf(changed,buffers),{code:'WORKSHOP_GLTF_ACCESSOR'});
  for(const uri of ['https://invalid.test/a','data:bad','/absolute','file:bad','a\\b'])assert.throws(()=>resolveResource(path,uri),{code:'WORKSHOP_URI'});
});
