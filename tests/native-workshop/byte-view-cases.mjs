// Public API regressions for NW-F1. No private copier imports or metadata normalization.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openWorkshopRegistry,workshopSelection} from 'sewer-demons-revival/native-workshop';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root)),id='workshop-registry:512fa2b9a6376e21e84948c3497c8c5db659240f9068d42edb81ffbcd49fc54d';
const manifest=new Uint8Array(read(workshopSelection.manifest));assert.equal(manifest.length,47334);
async function noHash(reader,code){const subtle=globalThis.crypto.subtle,prior=Object.getOwnPropertyDescriptor(subtle,'digest'),native=subtle.digest;let calls=0;
  Object.defineProperty(subtle,'digest',{configurable:true,value:function(...args){calls++;return Reflect.apply(native,this,args);}});
  try{await assert.rejects(openWorkshopRegistry({readResource:reader}),{code});assert.equal(calls,0,'Invalid actual span must refuse before hashing.');}
  finally{if(prior)Object.defineProperty(subtle,'digest',prior);else delete subtle.digest;}
}
test('ordinary supported Buffers preserve the exact registry identity',async()=>{const registry=await openWorkshopRegistry({readResource:read});assert.equal(registry.reference.id,id);});
test('literal 8,000,001-byte view cannot shadow its real span to match the manifest',async()=>{
  const value=new Uint8Array(8_000_001);value.set(manifest);Object.defineProperty(value,'byteLength',{value:manifest.length});
  await noHash(p=>p===workshopSelection.manifest?value:read(p),'WORKSHOP_RESOURCE_IDENTITY');
});
test('literal one-byte view cannot redirect its buffer to the complete manifest',async()=>{
  const value=new Uint8Array(1);Object.defineProperties(value,{byteLength:{value:manifest.length},buffer:{value:manifest.buffer}});
  await noHash(p=>p===workshopSelection.manifest?value:read(p),'WORKSHOP_RESOURCE_IDENTITY');
});
test('true offset view ignores shadow metadata, iterator, constructor and backing slice/species getters',async()=>{
  let reads=0;const backing=new ArrayBuffer(manifest.length+101),value=new Uint8Array(backing,37,manifest.length);value.set(manifest);const trap=()=>{reads++;throw Error('Source hook read.');};
  for(const key of ['byteLength','byteOffset','buffer','constructor',Symbol.iterator,Symbol.toStringTag])Object.defineProperty(value,key,{get:trap});
  for(const key of ['byteLength','slice','constructor',Symbol.species])Object.defineProperty(backing,key,{get:trap});
  const registry=await openWorkshopRegistry({readResource:p=>p===workshopSelection.manifest?value:read(p)});assert.equal(registry.reference.id,id);assert.equal(reads,0);
});
test('ordinary ArrayBuffer ignores its shadow/getter metadata while preserving actual bytes',async()=>{
  let reads=0;const value=new Uint8Array(manifest).buffer,trap=()=>{reads++;throw Error('Source metadata read.');};
  for(const key of ['byteLength','buffer','byteOffset','constructor','slice',Symbol.iterator,Symbol.species])Object.defineProperty(value,key,{get:trap});
  const registry=await openWorkshopRegistry({readResource:p=>p===workshopSelection.manifest?value:read(p)});assert.equal(registry.reference.id,id);assert.equal(reads,0);
});
test('other view brands/shared backing/proxies refuse without reading byte metadata',async()=>{
  // The reader's asynchronous protocol may ask for then; it is not byte metadata.
  let reads=0;const unsupported=[new Uint16Array(47334),new DataView(new ArrayBuffer(47334)),new Proxy(new Uint8Array(manifest),{get(target,key){if(key==='then')return undefined;reads++;throw Error('Proxy metadata get.');}})];
  if(typeof SharedArrayBuffer==='function')unsupported.push(new Uint8Array(new SharedArrayBuffer(47334)));
  for(const value of unsupported){Object.defineProperty(value,'byteLength',{get(){reads++;throw Error('Metadata get.');}});await noHash(p=>p===workshopSelection.manifest?value:read(p),'WORKSHOP_RESOURCE');}
  assert.equal(reads,0);
});
test('returned bytes are an exact owned span, isolated from subsequent caller mutations',async()=>{
  let returnedSource;const registry=await openWorkshopRegistry({readResource:p=>{returnedSource=Buffer.from(read(p));return returnedSource;}}),bytes=await registry.read(workshopSelection.manifest);
  returnedSource[0]^=255;assert.equal(bytes.byteOffset,0);assert.equal(bytes.buffer.byteLength,47334);assert.equal(createHash('sha256').update(bytes).digest('hex'),workshopSelection.resources.find(r=>r.path===workshopSelection.manifest).sha256);
  assert.notEqual(bytes[0],returnedSource[0]);assert.equal(registry.reference.id,id);
});
