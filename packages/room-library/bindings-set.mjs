// SDK-free complete-set identity; native evidence availability is separate.
import {getRoomTemplateBindingInput,roomTemplateBindingSelection} from 'sewer-demons-revival/room-library/bindings';
import {getRoomBindingCatalogue} from 'sewer-demons-revival/room-library/bindings/catalogue';
import engine from '../../source/nautilus-selection.json' with {type:'json'};
import {need,freeze,hashData,hashBytes,canonical,ROOM_BODY_PROFILE} from './data.mjs';
export const ROOM_BINDING_SET_NATIVE_PROFILE='room-source-binding-set-native-disc-v1';
export const ROOM_BINDING_SET_NATIVE_CHECKPOINT_PROFILE='room-source-binding-set-native-checkpoint-v1';
export const ROOM_BINDING_SET_NATIVE_MOVEMENT=freeze({id:'source-binding-set-native-disc-square-v1',sdkProfile:'disc-slide-v1',support:'exact-square-union-v1',clearance:'exact-disc-box-segments-v1',contacts:'public-disc-segments-v1',unmatchedPorts:'whole-step-refusal-v1',maxInputSeconds:.25,maxSolverSegments:8});
export const ROOM_BINDING_SET_NATIVE_LIMITS=freeze({bytes:8_000_000,nodes:250_000,depth:28,nativeIdLength:96,pathChecks:4096,coverageWork:5_000_000});
export const ROOM_BINDING_SET_GEOMETRY_POLICY=freeze({profile:'selected-query-no-inferred-surfaces-v1',bounds:'query-envelope-only',nativeSurfaces:'explicit-supports-and-blockers-only',floorMapping:'explicit-local-surface-to-native',visualScope:'manifest-reference-only',inferredSurfaces:0,liquidBehavior:false,sourcePermission:'not-evaluated'});
export const ROOM_BINDING_SET_NATIVE_AVAILABILITY=freeze(roomTemplateBindingSelection.expected.roots.map(r=>({...r,enabled:r.contentId==='TheCrust',code:r.contentId==='TheCrust'?'FIRST_INSTALLED_SET_BINDING':'BINDING_SET_NATIVE_EVIDENCE_PENDING'})));
export const ROOM_BINDING_SET_NATIVE_STAGE=freeze({stage:'first-crust-native-set-binding',contentIds:['TheCrust'],exampleQuarterTurn:0,exampleTranslation:{x:24,y:24,h:2},allBindingsProved:false,allTransformsProved:false,allPathsProved:false,sourcePermissionEvaluated:false,sourceEvents:[]});
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','ROOM_BINDING_SET_NATIVE_ENGINE','/engine');
const engineIdentity=freeze({packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256}),reference=v=>{const text=canonical(v);return{artifactId:v.artifactId,bytes:Buffer.byteLength(text),sha256:hashBytes(text)};};
let identity,descriptor;
export function getRoomBindingSetNativeIdentity(){
 if(identity)return identity;
 const input=getRoomTemplateBindingInput(),catalogue=getRoomBindingCatalogue();
 const body={schemaVersion:1,profile:'room-source-binding-native-set-identity-v1',input:reference(input),catalogue:reference(catalogue),inputContext:input.context,catalogueContext:catalogue.context,selectionId:input.selection.selectionId,libraryId:input.library.libraryId,sourceIndexId:input.selection.sourceIndexId,sourceLedgerDigest:catalogue.sourceLedgerDigest,artistCommit:input.selection.artistCommit,roots:catalogue.roots.map(r=>({contentId:r.contentId,physicalLocationId:r.physicalLocationId,archetypeId:r.archetypeId,view:{artifactId:r.artifactId,bytes:r.bytes,sha256:r.sha256},sourceContextId:r.context.contextId})),templates:catalogue.templates.map(t=>({archetypeId:t.archetypeId,evidence:{artifactId:t.artifactId,bytes:t.bytes,sha256:t.sha256},geometryRef:t.geometryRef,manifestReference:t.manifestReference})),engineIdentity,body:ROOM_BODY_PROFILE,movement:ROOM_BINDING_SET_NATIVE_MOVEMENT,geometryPolicy:ROOM_BINDING_SET_GEOMETRY_POLICY,limits:ROOM_BINDING_SET_NATIVE_LIMITS};
 return identity=freeze({...body,setIdentityId:'room-binding-native-set-identity:'+hashData(body)});
}
/** Actual fixed-v13 metadata, not seventeen native compilation proofs. */
export function getRoomBindingNativeSet(){
 return descriptor??=freeze({schemaVersion:1,profile:'room-source-binding-native-set-v1',identity:getRoomBindingSetNativeIdentity(),availability:ROOM_BINDING_SET_NATIVE_AVAILABILITY,stage:ROOM_BINDING_SET_NATIVE_STAGE,sourcePermissionEvaluated:false,sourceEntryBound:false,sourceEvents:[]});
}
