// Public API regressions, shared by Node tests and the isolated installed proof.
import assert from 'node:assert/strict';
import {RoomLibraryError} from 'sewer-demons-revival/room-library';
import * as api from 'sewer-demons-revival/room-library/bindings';
const cooling=()=>api.createRoomTemplateBindingView('TheCooling'),tallow=()=>api.createRoomTemplateBindingView('TheTallowStore'),text=()=>api.encodeRoomTemplateBindingArtifact(cooling());
export const bindingStoreRegressionCases={
 'truthful descriptor Proxy cannot silently remove the Cooling context pin'(){
  const saved=text(),context=cooling().context,target={saved,context};let gets=0,descriptors=0;
  const wrapper=new Proxy(target,{get(t,k,r){if(k==='context'){gets++;return undefined;}return Reflect.get(t,k,r);},getOwnPropertyDescriptor(t,k){descriptors++;return Reflect.getOwnPropertyDescriptor(t,k);}});
  assert.throws(()=>api.createRoomTemplateBindingStore(wrapper),e=>e.code==='PLAIN_DATA_REQUIRED');assert.equal(gets,0);assert.equal(descriptors,0);assert.equal(target.saved,saved);assert.equal(target.context,context);
  const normal=api.createRoomTemplateBindingStore(target);assert.equal(normal.accept(tallow()).code,'BINDING_CONTEXT');assert.equal(normal.save(),saved);return{code:'PLAIN_DATA_REQUIRED',contextGetReads:gets,descriptorReads:descriptors,targetUnchanged:true,normalPinPreserved:true};
 },
 'checked option data is detached before any nested caller operation'(){
  const saved=text(),other=api.encodeRoomTemplateBindingArtifact(tallow()),options={saved,context:null};let attempts=0;
  options.context=new Proxy(cooling().context,{ownKeys(t){attempts++;options.saved=other;return Reflect.ownKeys(t);}});
  const store=api.createRoomTemplateBindingStore(options);assert.equal(attempts,1);assert.equal(store.snapshot().context.contentId,'TheCooling');assert.equal(store.save(),saved);assert.equal(store.accept(tallow()).code,'BINDING_CONTEXT');assert.equal(store.save(),saved);return{callerMutationAttempts:attempts,acceptedRoot:'TheCooling',checkedSavedValueRetained:true};
 },
 'opaque thrown Proxy becomes a generic refusal without inspecting the thrown value'(){
  const saved=text(),store=api.createRoomTemplateBindingStore({saved});let opaqueReads=0,sourceTraps=0;
  const opaque=new Proxy({},{getPrototypeOf(){opaqueReads++;throw Error('opaque-getPrototypeOf');},get(){opaqueReads++;throw Error('opaque-get');},ownKeys(){opaqueReads++;throw Error('opaque-ownKeys');}}),input=new Proxy({},{ownKeys(){sourceTraps++;throw opaque;}});
  const r=store.accept(input);assert.equal(r.ok,false);assert.equal(r.code,'BINDING_REFUSED');assert.equal(opaqueReads,0);assert.equal(sourceTraps,1);assert.equal(store.save(),saved);return{code:r.code,opaqueReads,sourceTraps,priorPreserved:true};
 },
 'native errors do not expose accessor messages or opaque diagnostic graphs'(){
  const saved=text(),store=api.createRoomTemplateBindingStore({saved});let reads=0;const opaque=new Proxy({},{get(){reads++;throw Error('diagnostic-get');},getPrototypeOf(){reads++;throw Error('diagnostic-prototype');},ownKeys(){reads++;throw Error('diagnostic-ownKeys');}}),error=new RoomLibraryError('TEST_ONLY_NATIVE_ERROR','/test');
  Object.defineProperty(error,'message',{get(){reads++;throw Error('message getter');}});error.diagnostics=opaque;
  const r=store.accept(new Proxy({},{ownKeys(){throw error;}}));assert.equal(r.code,'TEST_ONLY_NATIVE_ERROR');assert.equal(r.diagnostics[0].path,'/test');assert.equal(r.diagnostics[0].message,'TEST_ONLY_NATIVE_ERROR');assert.equal(reads,0);assert.equal(store.save(),saved);return{code:r.code,unsafeReads:reads,priorPreserved:true};
 },
 'genuine public error codes and paths survive safe error normalization'(){
  const saved=text(),store=api.createRoomTemplateBindingStore({saved}),badJSON=store.load('[');assert.equal(badJSON.code,'INVALID_JSON');assert.equal(badJSON.diagnostics[0].path,'/');assert.equal(store.save(),saved);const cycle={};cycle.self=cycle;const cyclic=store.accept(cycle);assert.equal(cyclic.code,'CYCLIC_DATA');assert.equal(store.save(),saved);return{invalidJSON:badJSON.code,cycle:cyclic.code,priorPreserved:true};
 },
 'explicit plain unpinned options keep their documented valid-context scope'(){
  const saved=text(),target={saved},store=api.createRoomTemplateBindingStore(target);assert.equal(store.accept(tallow()).ok,true);assert.equal(store.snapshot().context.contentId,'TheTallowStore');assert.equal(target.saved,saved);assert.deepEqual(Object.keys(target),['saved']);assert.equal(store.load(saved).ok,true);return{acceptedOtherRoot:true,restoredRoot:'TheCooling',targetUnchanged:true};
 }
};
export function runBindingStoreRegressions(){return{profile:'room-template-binding-store-regressions-v1',cases:Object.entries(bindingStoreRegressionCases).map(([name,run])=>({name,...run()})),sourceEvents:[],sourcePermissionEvaluated:false};}
