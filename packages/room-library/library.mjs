import {CONTENT_DIGEST,catalogue} from '../campaign/index.mjs';
import {roomSourceIndex,sourceLedger,sourceArtById,sourcePlaceById,sourceExitById} from './source.mjs';
import {data,fields,array,unique,ids,id,text,fileRef,hashBytes,hashData,freeze,need,order,ROOM_LIMITS} from './data.mjs';
import {validateRoomGeometry,validateArchetypeGeometry} from './geometry.mjs';
const levels=catalogue.levels.map(l=>l.levelId),passages=new Set(catalogue.passages.map(p=>p.passageId));
const protectedNative=new Set(['Hellmouth','TheThroat','TheArrivals']);

export function resolvePhysicalLocations(input){
  const bindings=data(input);array(bindings,187,'/contentBindings');const map=unique(bindings,'contentId','/contentBindings');
  for(const b of bindings)id(b.physicalLocationId,'/contentBindings/'+b.contentId+'/physicalLocationId');
  const result=[];
  for(const b of bindings){
    const chain=[],seen=new Set();let at=b.contentId;
    while(true){
      need(map.has(at),'COLOCATION_TARGET','/contentBindings/'+b.contentId,'A co-location target is missing.');
      need(!seen.has(at),'COLOCATION_CYCLE','/contentBindings/'+b.contentId,'Co-location aliases contain a cycle.');
      seen.add(at);chain.push(at);const next=map.get(at).physicalLocationId;if(next===at)break;at=next;
    }
    result.push({contentId:b.contentId,declaredPhysicalLocationId:b.physicalLocationId,physicalLocationId:at,chain});
  }
  return freeze(result.sort((a,b)=>order(a.contentId,b.contentId)));
}

function geometryInput(files){
  need(files&&typeof files==='object'&&!Array.isArray(files)&&Object.getPrototypeOf(files)===Object.prototype,'GEOMETRY_FILES','/geometryFiles');
  const keys=Reflect.ownKeys(files);need(keys.length<=ROOM_LIMITS.geometryFiles&&keys.every(k=>typeof k==='string'),'GEOMETRY_FILES','/geometryFiles');
  need(new Set(keys.map(k=>k.toLowerCase())).size===keys.length,'GEOMETRY_PATH_ALIAS','/geometryFiles');
  const output=new Map();let bytes=0;
  for(const path of keys){
    const descriptor=Object.getOwnPropertyDescriptor(files,path);need(descriptor.enumerable&&Object.hasOwn(descriptor,'value'),'PLAIN_DATA_REQUIRED','/geometryFiles/'+path);
    const value=descriptor.value;need(typeof value==='string'||value instanceof Uint8Array,'GEOMETRY_BYTES','/geometryFiles/'+path);
    const raw=typeof value==='string'?Buffer.from(value):Buffer.from(value);bytes+=raw.length;need(bytes<=ROOM_LIMITS.bytes,'GEOMETRY_BUDGET','/geometryFiles');
    let utf8;try{utf8=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{need(false,'GEOMETRY_UTF8','/geometryFiles/'+path);}
    need(Buffer.from(utf8).equals(raw),'GEOMETRY_UTF8','/geometryFiles/'+path,'Geometry must use UTF-8 without a byte-order mark.');
    output.set(path,{path,sha256:hashBytes(raw),utf8,geometry:validateRoomGeometry(utf8)});
  }
  return output;
}

export function createRoomLibrary(input,geometryFiles){
  const design=data(input);fields(design,['schemaVersion','profile','libraryVersion','catalogueDigest','artSelectionCommit','evidence','materialProfiles','archetypes','contentBindings','relations','unresolved'],'/design');
  need(design.schemaVersion===1&&design.profile==='room-archetypes-v1','DESIGN_PROFILE','/design');text(design.libraryVersion,'/design/libraryVersion',96);
  need(design.catalogueDigest===CONTENT_DIGEST,'SOURCE_CATALOGUE_IDENTITY','/design/catalogueDigest');
  need(design.artSelectionCommit===roomSourceIndex.artSelectionCommit,'ART_SELECTION_IDENTITY','/design/artSelectionCommit');
  fields(design.evidence,['kind','label','authoringCommit'],'/design/evidence');
  need(['test-only','authored-candidate'].includes(design.evidence.kind),'EVIDENCE_KIND','/design/evidence');text(design.evidence.label,'/design/evidence/label');
  need(design.evidence.authoringCommit===null||/^[a-f0-9]{40}$/.test(design.evidence.authoringCommit),'COMMIT_IDENTITY','/design/evidence/authoringCommit');
  need(design.evidence.kind==='test-only'||design.evidence.authoringCommit!==null,'AUTHORING_COMMIT_REQUIRED','/design/evidence');
  array(design.materialProfiles,9,'/design/materialProfiles');need(design.materialProfiles.length===9,'MATERIAL_PROFILE_COVERAGE','/design/materialProfiles');
  const materialByLevel=unique(design.materialProfiles,'levelId','/design/materialProfiles');unique(design.materialProfiles,'profileId','/design/materialProfiles');
  need(levels.every(l=>materialByLevel.has(l)),'MATERIAL_PROFILE_COVERAGE','/design/materialProfiles');
  for(const [i,m] of design.materialProfiles.entries()){const p='/design/materialProfiles/'+i;fields(m,['levelId','profileId','label','roles'],p);text(m.label,p+'/label',120);ids(m.roles,p+'/roles',{empty:false,max:64});}
  array(design.archetypes,ROOM_LIMITS.archetypes,'/design/archetypes');const forms=unique(design.archetypes,'archetypeId','/design/archetypes'),files=geometryInput(geometryFiles),usedFiles=new Set();
  for(const [i,a] of design.archetypes.entries()){
    const p='/design/archetypes/'+i;fields(a,['archetypeId','revision','levelIds','referenceContentIds','geometryRef','allowedQuarterTurns','materialRoles','ports','anchors','reservedZones','limits'],p);
    need(Number.isSafeInteger(a.revision)&&a.revision>0&&a.revision<=1_000_000,'ARCHETYPE_REVISION',p+'/revision');
    ids(a.levelIds,p+'/levelIds',{empty:false,max:9});need(a.levelIds.every(l=>levels.includes(l)),'LEVEL_REFERENCE',p+'/levelIds');
    ids(a.referenceContentIds,p+'/referenceContentIds',{empty:false,max:187});
    need(a.referenceContentIds.every(c=>sourceArtById.has(c)&&a.levelIds.includes(sourceArtById.get(c).levelId)),'ART_CONTENT_REFERENCE',p+'/referenceContentIds');
    fileRef(a.geometryRef,p+'/geometryRef');const file=files.get(a.geometryRef.path);
    need(file&&file.sha256===a.geometryRef.sha256,'GEOMETRY_IDENTITY',p+'/geometryRef');usedFiles.add(a.geometryRef.path);
    array(a.allowedQuarterTurns,4,p+'/allowedQuarterTurns');need(a.allowedQuarterTurns.length>0&&new Set(a.allowedQuarterTurns).size===a.allowedQuarterTurns.length&&a.allowedQuarterTurns.every(q=>[0,1,2,3].includes(q)),'PROPER_QUARTER_TURNS',p+'/allowedQuarterTurns');
    ids(a.materialRoles,p+'/materialRoles',{empty:false,max:64});need(a.levelIds.every(l=>a.materialRoles.every(r=>materialByLevel.get(l).roles.includes(r))),'MATERIAL_ROLE_REFERENCE',p+'/materialRoles');
    array(a.limits,64,p+'/limits');a.limits.forEach((v,j)=>text(v,p+'/limits/'+j));validateArchetypeGeometry(a,file.geometry,p);
  }
  need(files.size===usedFiles.size,'UNREFERENCED_GEOMETRY','/geometryFiles');
  array(design.contentBindings,187,'/design/contentBindings');const bindings=unique(design.contentBindings,'contentId','/design/contentBindings');
  need(bindings.size===187&&[...sourcePlaceById.keys()].every(c=>bindings.has(c)),'CONTENT_BINDING_COVERAGE','/design/contentBindings');
  const aliases=resolvePhysicalLocations(design.contentBindings),resolved=new Map(aliases.map(a=>[a.contentId,a.physicalLocationId]));
  for(const [i,b] of design.contentBindings.entries()){
    const p='/design/contentBindings/'+i;fields(b,['contentId','passageIds','physicalLocationId','archetypeId','status','reason','storyAnchorId','portBindings'],p);
    const source=sourcePlaceById.get(b.contentId),art=sourceArtById.get(b.contentId);need(source&&art,'CONTENT_REFERENCE',p);
    ids(b.passageIds,p+'/passageIds',{empty:false,max:16});need(hashData(b.passageIds)===hashData(source.passageIds),'PASSAGE_BINDING_IDENTITY',p+'/passageIds');
    need(b.physicalLocationId===art.physicalLocationId,'COLOCATION_SOURCE_IDENTITY',p+'/physicalLocationId');
    need(sourcePlaceById.get(resolved.get(b.contentId)).levelId===source.levelId,'CROSS_LEVEL_COLOCATION',p);
    need(['archetype','co-located','protected-native','requires-special'].includes(b.status),'CONTENT_BINDING_STATUS',p+'/status');text(b.reason,p+'/reason');
    if(art.physicalLocationId!==b.contentId)need(b.status==='co-located'&&b.archetypeId===null,'COLOCATION_STATUS',p);
    else need(b.status!=='co-located','COLOCATION_STATUS',p);
    if(protectedNative.has(b.contentId))need(b.status==='protected-native','PROTECTED_NATIVE_BINDING',p);
    if(b.status==='archetype')need(forms.has(b.archetypeId),'ARCHETYPE_REFERENCE',p+'/archetypeId');
    else need(b.archetypeId===null,'ARCHETYPE_REFERENCE',p+'/archetypeId');
    const root=bindings.get(resolved.get(b.contentId)),form=forms.get(root.archetypeId);
    if(form){
      need(form.levelIds.includes(source.levelId)&&form.referenceContentIds.includes(root.contentId),'ARCHETYPE_SOURCE_REFERENCE',p);
      need(form.anchors.some(a=>a.anchorId===b.storyAnchorId&&['standing','story'].includes(a.role)),'STORY_ANCHOR_REFERENCE',p+'/storyAnchorId');
    }else need(b.storyAnchorId===null,'UNBOUND_STORY_ANCHOR',p+'/storyAnchorId');
    array(b.portBindings,64,p+'/portBindings');unique(b.portBindings,'sourceExitId',p+'/portBindings');
    for(const [j,port] of b.portBindings.entries()){
      const at=p+'/portBindings/'+j;fields(port,['sourceExitId','portId'],at);const exit=sourceExitById.get(port.sourceExitId);
      need(exit&&exit.fromContentId===b.contentId&&exit.toContentId&&exit.kind==='physical','SOURCE_EXIT_PORT_REFERENCE',at);
      need(form&&form.ports.some(p=>p.portId===port.portId),'PORT_REFERENCE',at);
    }
  }
  array(design.relations,ROOM_LIMITS.relations,'/design/relations');unique(design.relations,'relationId','/design/relations');
  for(const [i,r] of design.relations.entries()){
    const p='/design/relations/'+i;fields(r,['relationId','kind','contentIds','passageIds','evidence'],p);
    need(['co-location','adjacency','ordering','return-side','blocked-face','protected-bundle'].includes(r.kind),'RELATION_KIND',p);ids(r.contentIds,p+'/contentIds',{empty:false,max:187});
    need(r.contentIds.every(c=>bindings.has(c)),'RELATION_CONTENT_REFERENCE',p);ids(r.passageIds,p+'/passageIds',{empty:false,max:245});need(r.passageIds.every(id=>passages.has(id)),'RELATION_PASSAGE_REFERENCE',p);text(r.evidence,p+'/evidence');
    if(r.kind==='co-location')need(new Set(r.contentIds.map(c=>resolved.get(c))).size===1,'RELATION_COLOCATION_IDENTITY',p);
  }
  array(design.unresolved,4096,'/design/unresolved');unique(design.unresolved,'unresolvedId','/design/unresolved');
  for(const [i,u] of design.unresolved.entries()){
    const p='/design/unresolved/'+i;fields(u,['unresolvedId','contentIds','sourceExitIds','code','reason'],p);ids(u.contentIds,p+'/contentIds',{max:187});ids(u.sourceExitIds,p+'/sourceExitIds',{max:688});
    need(u.contentIds.every(c=>bindings.has(c))&&u.sourceExitIds.every(e=>sourceExitById.has(e)),'UNRESOLVED_REFERENCE',p);id(u.code,p+'/code');text(u.reason,p+'/reason');
  }
  const body={schemaVersion:1,profile:'validated-room-library-v1',design,sourceLedger,aliases,geometryFiles:[...files.values()].sort((a,b)=>order(a.path,b.path))};
  const result={...body,libraryId:'room-library:'+hashData(body)};data(result);return freeze(result);
}
export function validateRoomLibrary(input){
  const value=data(input);fields(value,['schemaVersion','profile','libraryId','design','sourceLedger','aliases','geometryFiles'],'/library');
  need(value.schemaVersion===1&&value.profile==='validated-room-library-v1','LIBRARY_PROFILE','/library');
  array(value.geometryFiles,ROOM_LIMITS.geometryFiles,'/library/geometryFiles');need(new Set(value.geometryFiles.map(f=>f.path)).size===value.geometryFiles.length,'DUPLICATE_GEOMETRY','/library/geometryFiles');
  const files=Object.fromEntries(value.geometryFiles.map(f=>{fields(f,['path','sha256','utf8','geometry'],'/library/geometryFiles');return [f.path,f.utf8];}));
  const expected=createRoomLibrary(value.design,files);need(hashData(value)===hashData(expected),'LIBRARY_IDENTITY','/library');return expected;
}
