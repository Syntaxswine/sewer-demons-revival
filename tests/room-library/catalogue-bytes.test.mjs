import test from 'node:test';
import assert from 'node:assert/strict';
import {createMeasuredRoomCatalogueInput,getMeasuredRoomCatalogueInput,measuredRoomCatalogueSelection} from 'sewer-demons-revival/room-library/catalogue';
const input=getMeasuredRoomCatalogueInput(),base=()=>Object.fromEntries(input.originalFiles.map(f=>[f.source.path,f.utf8])),record=measuredRoomCatalogueSelection.files[0],original=Buffer.from(input.originalFiles[0].utf8);
test('ordinary strings, Buffers and offset Uint8Array views retain the exact input identity',()=>{
 assert.equal(createMeasuredRoomCatalogueInput(base()).artifactId,input.artifactId);
 const allBytes=Object.fromEntries(input.originalFiles.map(f=>[f.source.path,Buffer.from(f.utf8)]));assert.equal(createMeasuredRoomCatalogueInput(allBytes).artifactId,input.artifactId);
 const backing=new Uint8Array(original.length+14);backing.set(original,7);const view=new Uint8Array(backing.buffer,7,original.length);assert.equal(createMeasuredRoomCatalogueInput({...base(),[record.source.path]:view}).artifactId,input.artifactId);
});
test('native byte views ignore shadow metadata, constructors and iterators without calling accessors',()=>{
 const view=new Uint8Array(original),reads=[];
 for(const key of ['byteLength','length','buffer','byteOffset','offset','constructor','valueOf','BYTES_PER_ELEMENT',Symbol.iterator,Symbol.toStringTag])Object.defineProperty(view,key,{get(){reads.push(String(key));throw new Error('Caller byte metadata must not execute');}});
 assert.equal(createMeasuredRoomCatalogueInput({...base(),[record.source.path]:view}).artifactId,input.artifactId);assert.deepEqual(reads,[]);
});
test('actual oversized and short byte spans refuse before copying despite false size fields',()=>{
 const huge=new Uint8Array(8_000_001);Object.defineProperties(huge,{byteLength:{value:record.bytes},length:{value:record.bytes}});
 assert.throws(()=>createMeasuredRoomCatalogueInput({...base(),[record.source.path]:huge}),e=>e.code==='DATA_BUDGET');
 const short=new Uint8Array(record.bytes-1);Object.defineProperties(short,{byteLength:{value:record.bytes},length:{value:record.bytes}});
 assert.throws(()=>createMeasuredRoomCatalogueInput({...base(),[record.source.path]:short}),e=>e.code==='CATALOGUE_ORIGINAL_BYTES');
 const wrong=new Uint8Array(record.bytes);assert.throws(()=>createMeasuredRoomCatalogueInput({...base(),[record.source.path]:wrong}),e=>e.code==='CATALOGUE_ORIGINAL_IDENTITY');
});
test('proxy and prototype imitations are refused without invoking their traps',()=>{
 let reads=0;const proxy=new Proxy(new Uint8Array(original),{get(){reads++;throw new Error('trap');},getPrototypeOf(){reads++;throw new Error('trap');}});
 for(const value of [proxy,Object.create(Uint8Array.prototype),new DataView(new ArrayBuffer(record.bytes)),new Uint16Array(2)])assert.throws(()=>createMeasuredRoomCatalogueInput({...base(),[record.source.path]:value}),e=>e.code==='CATALOGUE_ORIGINAL_BYTES');assert.equal(reads,0);
});
