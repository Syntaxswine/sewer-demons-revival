// Fixed read-only real fixture adapter. No bag coordinates enter the kernel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { createHash } from 'node:crypto';
const path='assets/room-archetypes/lime-vault-native-kit-v1/visual-v2/components/weighted-closed-finish-0.gltf';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function fixedC30(root=resolve(import.meta.dirname,'../..')) {
  const raw=readFileSync(resolve(root,path));assert.equal(sha(raw),'be3b31c89851c6c89e26e6948a48495d722773d4ba90d870113b23a6ea259534');
  const gltf=JSON.parse(raw),primitive=gltf.meshes[0].primitives[0];assert.equal(gltf.buffers.length,1);assert.equal(basename(gltf.buffers[0].uri),gltf.buffers[0].uri);
  const buffer=readFileSync(resolve(root,dirname(path),gltf.buffers[0].uri));assert.equal(sha(buffer),'a9faf6e3946c40a3eddbd327e780840c3b43b5b40c6875f7408462ed7ab60a61');
  function read(index) {
    const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];assert.ok(n);assert.equal(a.sparse,undefined);
    const width={5126:4,5125:4,5123:2}[a.componentType];assert.ok(width);const stride=v.byteStride??n*width,offset=(v.byteOffset??0)+(a.byteOffset??0);
    assert.ok(offset>=0&&offset+(a.count-1)*stride+n*width<=buffer.length);
    return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>a.componentType===5126?buffer.readFloatLE(offset+j*stride+k*width):a.componentType===5123?buffer.readUInt16LE(offset+j*stride+k*width):buffer.readUInt32LE(offset+j*stride+k*width)));
  }
  const positions=read(primitive.attributes.POSITION),normals=read(primitive.attributes.NORMAL),uvs=read(primitive.attributes.TEXCOORD_0),indices=read(primitive.indices).flat(),material=gltf.materials[primitive.material].name;
  assert.equal(positions.length,2354);assert.equal(indices.length,4226*3);assert.equal(material,'lime-kit:sack-cloth');
  const mesh={schemaVersion:1,id:'test-only:fixed-C30-decoded-f32',units:'m',positions,normals,uvs,corners:positions.map((_,i)=>({position:i,normal:i,uv:i})),triangles:Array.from({length:indices.length/3},(_,i)=>({corners:indices.slice(i*3,i*3+3),material}))};
  const a=Array.from({length:17},(_,j)=>1724+25*j),b=Array.from({length:17},(_,j)=>425+25*j),selected=[...new Set([...a,...b])];
  const request={schemaVersion:1,mode:'stitch',selection:{a,b,winding:'a-forward',endpoints:{start:'shared',end:'shared'}},aliases:[[425,1724,2125],[825,2124,0]],lockedPositions:positions.map((_,i)=>i),nudges:{maxDistanceM:0,targets:[]},attributes:{material,uvByPosition:selected.map(id=>{const A=a.indexOf(id),j=A>=0?A:b.indexOf(id);return[id,[j===0||j===16?0:A>=0?0:.05,j/16]];}),normal:{kind:'from-corners',byPosition:selected.map(id=>[id,id])}},guards:{maxBridgeSpanM:.055}};
  return {source:{commit:'fb1571a7bcfc21e5b131322f32f01f6d0720ac83',path,gltfSHA256:sha(raw),bufferSHA256:sha(buffer),mesh:0,primitive:0,positionAccessor:0,scope:'Test-only dry-run chart, not accepted appearance or asset adoption'},mesh,request};
}
