// Additional current four-frame controls. Shared source/body/budget cases stay in FIRST.
import assert from 'node:assert/strict';
import * as api from 'sewer-demons-revival/room-library/bindings/set/nautilus';
import {digestRoomData} from 'sewer-demons-revival/room-library';
import {CRUST_MATRIX_FRAMES,crustCaseId} from './crust-matrix-plan.mjs';
export function runCrustMatrixControls(read){
  const values=CRUST_MATRIX_FRAMES.map(f=>{
    const id=crustCaseId(f.quarterTurn),saved=read(id+'/mid-walk.json'),value=api.decodeRoomBindingSetNativeArtifact(saved);
    assert.equal(api.encodeRoomBindingSetNativeArtifact(value),saved);return{id,saved,...value};
  });
  const identities=values.map(v=>({id:v.id,contextId:v.contextId,bindingId:v.definition.bindingId,worldId:v.definition.world.id,
    actorId:v.definition.actorId,nativeFloorId:v.actor.floorId}));
  for(const key of ['contextId','bindingId','worldId','actorId','nativeFloorId'])assert.equal(new Set(identities.map(i=>i[key])).size,4);
  const cases=[];
  for(let i=0;i<4;i++){
    const own=values[i],store=api.createRoomBindingSetNativeStore({saved:own.saved,contextId:own.contextId});
    for(let j=0;j<4;j++)if(i!==j){const r=store.load(values[j].saved);assert.equal(r.code,'ROOM_BINDING_SET_NATIVE_CONTEXT');assert.equal(store.save(),own.saved);
      cases.push({kind:'foreign-frame-pinned-load',from:own.id,to:values[j].id,code:r.code,priorPreserved:true});}
    const foreign=values[(i+1)%4],general=api.createRoomBindingSetNativeStore({saved:own.saved});
    assert.equal(general.load(foreign.saved).ok,true);assert.equal(general.save(),foreign.saved);
    cases.push({kind:'explicit-unpinned-complete-frame',from:own.id,to:foreign.id,accepted:true});
  }
  const own=values[0],d=own.definition,store=api.createRoomBindingSetNativeStore({saved:own.saved,contextId:own.contextId});
  const reseal=v=>{const{bindingId,...body}=v;return{...body,bindingId:'room-binding-set-native:'+digestRoomData(body)};};
  for(const [kind,mutate]of [['source-effect',v=>v.sourceView.sourceContext.ownedEffects[0].trigger='action'],
    ['floor',v=>v.floorMapping[0].elevationM+=1],['reverse-origin',v=>v.reverseIds[0].contentId='TheVentField'],
    ['air-cap-as-roof',v=>v.queryEnvelope.inferredSurfaces=1]]){
    const changed=structuredClone(d);mutate(changed);const r=store.accept(reseal(changed),own.actor);
    assert.equal(r.ok,false);assert.equal(store.save(),own.saved);cases.push({kind:'current-resealed-'+kind,code:r.code,priorPreserved:true});
  }
  return{schemaVersion:1,profile:'crust-native-four-frame-controls-v1',identities,cases,
    sharedControls:{source:'unchanged bindings-set-first/report.json',scope:'Strict current-package FIRST replay covers source/body/floor/reverse/policy/work/data/hostile-input guards once.'},
    sourcePermissionEvaluated:false,sourceEvents:[],availability:api.ROOM_BINDING_SET_NATIVE_AVAILABILITY};
}
