// Pure native-set identity/availability; no SDK, assembly or source execution.
import {getReviewedRoomSetInput,validateReviewedRoomSetInput} from './reviewed-set.mjs';
import {freeze,hashData,need,ROOM_BODY_PROFILE} from './data.mjs';
import engine from '../../source/nautilus-selection.json' with {type:'json'};
export const ROOM_SET_NATIVE_PROFILE='room-native-six-form-disc-v1';
export const ROOM_SET_NATIVE_MOVEMENT=freeze({id:'room-set-native-disc-slide-square-v1',sdkProfile:'disc-slide-v1',support:'exact-square-union-v1',contacts:'public-disc-segments-v1',unmatedPorts:'whole-step-refusal-v1',maxInputSeconds:.25});
export const ROOM_SET_NATIVE_FORM_IDS=freeze(['dry-masonry-vaulted-bay','dry-service-cell.gauge-flat','dry-service-cell.sump-vaulted','old-drain.choked-approach','old-drain.counterweight-side','old-drain.dead-letter-terminal']);
export const ROOM_SET_NATIVE_EXAMPLE='old-drain.counterweight-side';
export const ROOM_SET_NATIVE_AVAILABILITY=freeze(ROOM_SET_NATIVE_FORM_IDS.map(archetypeId=>({archetypeId,enabled:archetypeId===ROOM_SET_NATIVE_EXAMPLE,code:archetypeId===ROOM_SET_NATIVE_EXAMPLE?'INTERFACE_EXAMPLE':'NATIVE_EVIDENCE_PENDING'})));
const coreSHA='4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20';
need(engine.archiveSHA256===coreSHA&&engine.commit==='5d19e6198b25e14ef98caf8dbad04ba739f96506'&&engine.tree==='4504277cc6576a7c425c1c6668aa82041403c4bc','ROOM_SET_NATIVE_ENGINE_IDENTITY','/engine');
export const roomSetEngineIdentity=freeze({packageName:engine.packageName,packageVersion:engine.packageVersion,commit:engine.commit,tree:engine.tree,archiveSHA256:coreSHA,payloadSHA256:engine.payloadSHA256});
let cached,cachedIdentity;
export function checkedNativeSetInput(input){return input===undefined?(cached??=getReviewedRoomSetInput()):validateReviewedRoomSetInput(input);}
export function nativeSourceBindings(library,archetypeId){const roots=new Map(library.aliases.map(a=>[a.contentId,a.physicalLocationId])),bindings=new Map(library.design.contentBindings.map(b=>[b.contentId,b]));return [...bindings.values()].filter(b=>bindings.get(roots.get(b.contentId)).archetypeId===archetypeId);}
export function getRoomNativeSetIdentity(input){
  if(input===undefined&&cachedIdentity)return cachedIdentity;
  const checked=checkedNativeSetInput(input),{library}=checked;
  need(hashData(library.design.archetypes.map(f=>f.archetypeId))===hashData(ROOM_SET_NATIVE_FORM_IDS),'ROOM_SET_NATIVE_SELECTION','/forms');
  const forms=library.design.archetypes.map(f=>{
    const file=library.geometryFiles.find(g=>g.path===f.geometryRef.path),bindings=nativeSourceBindings(library,f.archetypeId);
    return {archetypeId:f.archetypeId,revision:f.revision,formDigest:hashData(f),geometryRef:f.geometryRef,queryBytes:Buffer.byteLength(file.utf8),visualManifestRef:checked.visualReferences.find(v=>v.archetypeId===f.archetypeId).manifestRef,
      levelIds:f.levelIds,contentIds:bindings.map(b=>b.contentId),passageIds:[...new Set(bindings.flatMap(b=>b.passageIds))],localFloors:file.geometry.floors,
      ports:f.ports.map(p=>({portId:p.portId,kind:p.kind,position:p.position,normal:p.normal,clearWidthM:p.clearWidthM,clearHeightM:p.clearHeightM,approachAnchorId:p.approachAnchorId,localFloorId:file.geometry.supports.find(s=>s.id===p.supportId)?.floorId??null}))};
  });
  // Availability is deliberately outside set/binding identity. Later evidence
  // can enable another form without changing a frozen Counterweight definition.
  const body={schemaVersion:1,profile:'room-native-v3-set-identity-v1',scope:'fixed-v3-input-identity-only',nativeProfile:ROOM_SET_NATIVE_PROFILE,
    selectionId:checked.selection.selectionId,inputId:checked.inputId,libraryId:library.libraryId,sourceIndexId:library.sourceLedger.sourceIndexId,artistCommit:checked.selection.artistCommit,
    sourceLedgerDigest:hashData(library.sourceLedger),engineIdentity:roomSetEngineIdentity,body:ROOM_BODY_PROFILE,movement:ROOM_SET_NATIVE_MOVEMENT,forms};
  const identity=freeze({...body,setId:'room-native-set:'+hashData(body)});if(input===undefined)cachedIdentity=identity;return identity;
}
