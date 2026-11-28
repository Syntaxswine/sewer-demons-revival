import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accessorData,validateComposition} from '../../apps/hellmouth-playtest/gltf.mjs';
const folder=new URL('../../assets/rooms/hellmouth/',import.meta.url),gltf=JSON.parse(readFileSync(new URL('hellmouth-a2-layout-a.gltf',folder))),buffers=gltf.buffers.map(b=>{const bytes=readFileSync(new URL(b.uri,folder));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);});
test('selected static decoder preserves all actual active A2 triangles, source bounds, indices and buffer bytes',()=>{
  const before=JSON.stringify(gltf),firstBuffer=Buffer.from(buffers[0]).toString('base64');validateComposition(gltf);
  const seen=new Set();let meshCount=0,triangles=0;
  function visit(id){assert.ok(!seen.has(id));seen.add(id);const n=gltf.nodes[id];if(n.mesh!==undefined)for(const primitive of gltf.meshes[n.mesh].primitives){meshCount++;const p=accessorData(gltf,buffers,primitive.attributes.POSITION),indices=accessorData(gltf,buffers,primitive.indices);triangles+=indices.count/3;assert.ok(indices.data.every(i=>i<p.count));const declared=gltf.accessors[primitive.attributes.POSITION];for(let axis=0;axis<3;axis++){const values=Array.from({length:p.count},(_,i)=>p.data[i*3+axis]);assert.ok(Math.abs(Math.min(...values)-declared.min[axis])<1e-5);assert.ok(Math.abs(Math.max(...values)-declared.max[axis])<1e-5);}}for(const c of n.children||[])visit(c);}
  for(const id of gltf.scenes[gltf.scene].nodes)visit(id);assert.equal(meshCount,338);assert.equal(triangles,13310);assert.equal(gltf.nodes[212].mesh,undefined);assert.equal(gltf.nodes[348].mesh,338);assert.equal(JSON.stringify(gltf),before);assert.equal(Buffer.from(buffers[0]).toString('base64'),firstBuffer);
});
test('static decoder handles declared byte stride and refuses escaped ranges or reactivated/omitted shells',()=>{
  const buffer=new ArrayBuffer(32),view=new DataView(buffer);[1,2,3,999,4,5,6,999].forEach((n,i)=>view.setFloat32(i*4,n,true));
  const data={accessors:[{bufferView:0,componentType:5126,count:2,type:'VEC3'}],bufferViews:[{buffer:0,byteLength:32,byteStride:16}]};assert.deepEqual([...accessorData(data,[buffer],0).data],[1,2,3,4,5,6]);
  assert.throws(()=>accessorData({...data,accessors:[{...data.accessors[0],byteOffset:20}]},[buffer],0),/GLTF_ACCESSOR_RANGE/);
  for(const change of [copy=>{copy.nodes[212].mesh=211;},copy=>{delete copy.nodes[348].mesh;},copy=>{copy.extensionsRequired=['unsupported'];}]){const copy=structuredClone(gltf);change(copy);assert.throws(()=>validateComposition(copy));}
});
