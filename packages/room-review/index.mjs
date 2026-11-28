/** Development review only. Pure JSON consumers; no host, filesystem, RNG or clock. */
export { renderAssemblyReport } from './report.mjs';
const LEVELS = Object.freeze(Array.from({length:9},(_,i)=>`L${i+1}`));
const LEVEL_SET = new Set(LEVELS);
const BINDING_STATUSES = new Set(['archetype','co-located','protected-native','requires-special']);
const ROUTE_STATUSES = new Set(['bound','co-located','story-only','unbound']);
const cmp = (a,b) => a<b?-1:a>b?1:0;
const sorted = values => [...values].sort(cmp);
const id = value => typeof value === 'string' && value.trim().length > 0;
const record = value => value!==null && typeof value==='object' && !Array.isArray(value)
  && [Object.prototype,null].includes(Object.getPrototypeOf(value));
class Refusal extends Error { constructor(code,message) {super(message);this.code=code;} }
const requireInput = (ok,code,message) => {if(!ok)throw new Refusal(code,message);};
const fail = (code,message,view=null) => Object.freeze({ok:false,error:Object.freeze({code,message}),view});
const freeze = value => {if(value&&typeof value==='object'){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;};
function reviewEnvelope(view) {
  const single = v => record(v)&&v.reviewVersion===1&&v.scope==='development-room-assembly-review'&&record(v.identity)
    && id(v.identity.assemblyId)&&id(v.identity.libraryId)&&Array.isArray(v.levels)&&v.levels.length===9
    && ['forms','instances','places','routes','diagnostics'].every(k=>Array.isArray(v[k]))&&record(v.totals);
  return single(view)||record(view)&&view.reviewVersion===1&&view.scope==='development-room-assembly-review'
    &&view.kind==='comparison'&&single(view.left)&&single(view.right)&&Array.isArray(view.changes)&&record(view.totals);
}
const previous = options => record(options)&&reviewEnvelope(options.acceptedView)?options.acceptedView:null;
function jsonCopy(input) {
  let nodes=0;const ancestors=new Set();
  function copy(value,depth) {
    requireInput(++nodes<=200000 && depth<=32,'invalid_artifact','Review input exceeds the bounded JSON envelope.');
    if(value===null||typeof value==='string'||typeof value==='boolean')return value;
    if(typeof value==='number'){requireInput(Number.isFinite(value),'invalid_artifact','Review input contains a non-finite number.');return value;}
    requireInput((record(value)||Array.isArray(value))&&!ancestors.has(value),'invalid_artifact','Review input must be acyclic plain JSON data.');
    ancestors.add(value);let result;
    if(Array.isArray(value)){requireInput(value.length<=20000,'invalid_artifact','A review collection is too large.');result=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));requireInput(d&&Object.hasOwn(d,'value'),'invalid_artifact','Review arrays must contain data entries, not accessors or holes.');result.push(copy(d.value,depth+1));}}
    else {result=Object.create(null);for(const key of Object.keys(value).sort(cmp)){const d=Object.getOwnPropertyDescriptor(value,key);requireInput(Object.hasOwn(d,'value'),'invalid_artifact','Review records must contain data properties, not accessors.');Object.defineProperty(result,key,{value:copy(d.value,depth+1),enumerable:true,writable:true,configurable:true});}}
    ancestors.delete(value);return result;
  }
  return copy(input,0);
}
function list(value,name) {requireInput(Array.isArray(value),'invalid_artifact',`${name} must be an array.`);return value;}
function ids(value,name) {const a=list(value,name);requireInput(a.every(id)&&new Set(a).size===a.length,'invalid_artifact',`${name} must contain unique identities.`);return sorted(a);}
function index(value,key,name) {
  const map=new Map();for(const entry of list(value,name)){
    requireInput(record(entry)&&id(entry[key])&&!map.has(entry[key]),'invalid_artifact',`${name} contains malformed or duplicate identities.`);map.set(entry[key],entry);
  }return map;
}
function optionsOf(options) {
  requireInput(record(options),'invalid_options','Review options must be a plain object.');
  const selectedLevelId=options.selectedLevelId??null;
  requireInput(selectedLevelId===null||LEVEL_SET.has(selectedLevelId),'invalid_options','Select all levels or L1 through L9.');
  requireInput(options.acceptedView===undefined||options.acceptedView===null||previous(options),'invalid_options','The prior review has an incompatible envelope.');
  return {selectedLevelId};
}
function parse(packet) {
  const p=jsonCopy(packet);requireInput(record(p)&&record(p.world)&&record(p.library)&&record(p.assembly)&&record(p.artSelection),'invalid_artifact','Supply world, library, assembly and artSelection artifacts.');
  const {world:w,library:l,assembly:a,artSelection:art}=p;
  requireInput(w.schemaVersion===1&&id(w.worldId)&&typeof w.seed==='string'&&id(w.contentDigest)&&id(w.generatorVersion)&&id(w.generationProfile),'invalid_world','The campaign envelope is malformed.');
  const levels=index(w.levels,'levelId','world.levels');requireInput(levels.size===9&&LEVELS.every(x=>levels.has(x)),'invalid_world','The campaign must retain all nine levels.');
  const places=new Map();for(const level of levels.values()){
    requireInput(typeof level.title==='string'&&['sewer','between','hell'].includes(level.band),'invalid_world','A narrative level is malformed.');
    for(const place of list(level.places,'level.places')){
      requireInput(record(place)&&id(place.placeId)&&id(place.contentId)&&!places.has(place.placeId),'invalid_world','Campaign place identities are malformed or duplicated.');
      places.set(place.placeId,{...place,passageIds:ids(place.passageIds,'place.passageIds'),levelId:level.levelId});
    }
  }
  const routes=index(w.routes,'routeId','world.routes');for(const route of routes.values())requireInput(places.has(route.fromPlaceId)&&places.has(route.toPlaceId)&&['physical','story'].includes(route.kind)&&(route.gateId===null||id(route.gateId)),'invalid_world','A campaign route has malformed endpoints, kind or gate identity.');
  requireInput(l.schemaVersion===1&&id(l.libraryId)&&id(l.catalogueDigest)&&id(l.artSelectionCommit),'invalid_library','The room library identity is malformed.');
  requireInput(a.schemaVersion===1&&a.profile==='room-assembly-v1'&&id(a.assemblyId)&&id(a.worldId)&&typeof a.seed==='string'&&id(a.libraryId)&&id(a.assemblerVersion)&&id(a.bodyProfileId),'invalid_assembly','The assembly envelope is malformed.');
  requireInput(a.worldId===w.worldId&&a.seed===w.seed,'world_mismatch','The assembly does not identify this campaign and seed.');
  requireInput(a.libraryId===l.libraryId,'library_mismatch','The assembly does not identify this room library.');
  requireInput(art.schemaVersion===1&&art.profile==='accepted-room-art-reference-v1'&&id(art.artistCommit)&&art.artistCommit===l.artSelectionCommit,'art_mismatch','The selected art identity does not match the library.');
  const references=index(art.selected,'contentId','artSelection.selected');for(const ref of references.values()){
    requireInput(LEVEL_SET.has(ref.levelId)&&id(ref.physicalLocationId)&&record(ref.image)&&id(ref.image.path)&&/^[a-f0-9]{64}$/.test(ref.image.sha256),'invalid_artifact','An art reference identity is malformed.');
    ref.passageIds=ids(ref.passageIds,'reference.passageIds');
  }
  requireInput(l.catalogueDigest===w.contentDigest&&art.catalogue?.contentDigest===w.contentDigest,'catalogue_mismatch','Library, campaign and art ledger must identify the same source content digest.');
  const materialProfiles=index(l.materialProfiles,'levelId','library.materialProfiles');
  requireInput(materialProfiles.size===9&&LEVELS.every(key=>materialProfiles.has(key)),'invalid_library','The library must declare all nine material profiles.');
  for(const profile of materialProfiles.values())requireInput(id(profile.profileId)&&typeof profile.label==='string'&&(Array.isArray(profile.roles)||record(profile.roles)),'invalid_library','A material profile is malformed.');
  const forms=index(l.archetypes,'archetypeId','library.archetypes');for(const f of forms.values()){
    requireInput(id(f.revision)||Number.isSafeInteger(f.revision)&&f.revision>=1,'invalid_library','An archetype revision is malformed.');
    f.levelIds=ids(f.levelIds,'archetype.levelIds');requireInput(f.levelIds.every(x=>LEVEL_SET.has(x)),'invalid_library','An archetype declares an unknown narrative level.');
    f.referenceContentIds=ids(f.referenceContentIds,'archetype.referenceContentIds');
    index(f.ports,'portId','archetype.ports');index(f.anchors,'anchorId','archetype.anchors');list(f.reservedZones,'archetype.reservedZones');
    if(f.supports!==undefined)index(f.supports,'id','archetype.supports');
    requireInput(f.geometryRef===undefined||f.geometryRef===null||record(f.geometryRef)&&id(f.geometryRef.path)&&/^[a-f0-9]{64}$/.test(f.geometryRef.sha256),'invalid_library','An archetype geometry reference is malformed.');
  }
  const content=index(l.contentBindings,'contentId','library.contentBindings');for(const b of content.values()){
    requireInput(id(b.physicalLocationId)&&BINDING_STATUSES.has(b.status)&&(b.archetypeId===null||id(b.archetypeId))&&typeof b.reason==='string','invalid_library','A content binding is malformed.');
    b.passageIds=ids(b.passageIds,'contentBinding.passageIds');
  }
  // Preserve every alias hop. An invalid alias graph cannot produce a resolved review.
  const chains=new Map();function resolve(start){if(chains.has(start))return chains.get(start);const chain=[],seen=new Set();let at=start;
    while(true){requireInput(!seen.has(at),'alias_cycle','The library contains a physical-location alias cycle.');seen.add(at);chain.push(at);const b=content.get(at);
      requireInput(b,'alias_target_missing','A physical-location alias target is missing.');if(b.physicalLocationId===at)break;at=b.physicalLocationId;}
    chains.set(start,chain);return chain;}
  for(const key of content.keys())resolve(key);
  const instances=index(a.instances,'instanceId','assembly.instances');for(const entry of instances.values())requireInput(id(entry.archetypeId),'invalid_assembly','An instance lacks an archetype identity.');
  const placeBindings=index(a.placeBindings,'placeId','assembly.placeBindings');
  for(const b of placeBindings.values()){requireInput(id(b.contentId)&&(b.instanceId===null||id(b.instanceId))&&(b.anchorId===undefined||b.anchorId===null||id(b.anchorId)),'invalid_assembly','An assembly place binding is malformed.');b.passageIds=ids(b.passageIds,'placeBinding.passageIds');}
  const routeBindings=index(a.routeBindings,'routeId','assembly.routeBindings');for(const b of routeBindings.values()){requireInput(ROUTE_STATUSES.has(b.status),'invalid_assembly','An assembly route binding has an unknown status.');for(const key of ['fromInstanceId','toInstanceId','fromPortId','toPortId'])requireInput(b[key]===undefined||b[key]===null||id(b[key]),'invalid_assembly','A route binding reference is malformed.');if(b.diagnosticCodes!==undefined)b.diagnosticCodes=ids(b.diagnosticCodes,'routeBinding.diagnosticCodes');}
  list(a.diagnostics,'assembly.diagnostics');list(l.relations,'library.relations');list(l.unresolved,'library.unresolved');
  return {p,w,l,a,art,levels,places,routes,references,forms,content,chains,instances,placeBindings,routeBindings,materialProfiles};
}
const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const orderedRecords = (rows,key) => [...rows].sort((a,b)=>cmp(a[key],b[key]));
function build(x,selectedLevelId) {
  const {w,l,a,art,places,routes,references,forms,content,chains,instances,placeBindings,routeBindings}=x;
  const diagnostics=[];
  function diagnostic(code,message,refs={},origin='projection',severity='error') {
    diagnostics.push({origin,severity,code,message,placeIds:sorted(refs.placeIds??[]),routeIds:sorted(refs.routeIds??[]),archetypeIds:sorted(refs.archetypeIds??[]),levelIds:sorted(refs.levelIds??[])});
  }
  for(const d of a.diagnostics){requireInput(record(d)&&id(d.code)&&typeof d.message==='string','invalid_assembly','A producer diagnostic is malformed.');
    diagnostic(d.code,d.message,{placeIds:ids(d.placeIds??[],'diagnostic.placeIds'),routeIds:ids(d.routeIds??[],'diagnostic.routeIds'),archetypeIds:ids(d.archetypeIds??[],'diagnostic.archetypeIds'),levelIds:ids(d.levelIds??[],'diagnostic.levelIds')},'producer',d.severity??'warning');}
  for(const ref of references.values())if(!content.has(ref.contentId))diagnostic('canonical_binding_missing','Selected canonical art has no content binding.',{levelIds:[ref.levelId]});
  for(const c of content.values()){if(c.archetypeId&&!forms.has(c.archetypeId))diagnostic('content_archetype_missing','A content binding references an unknown form.',{archetypeIds:[c.archetypeId]});const ref=references.get(c.contentId);if(!ref)diagnostic('canonical_art_missing','A content binding has no selected art entry.');else if(c.physicalLocationId!==ref.physicalLocationId)diagnostic('declared_alias_mismatch','Library and art ledger disagree on the original physical alias.',{levelIds:[ref.levelId]});}
  const formRows=orderedRecords(forms.values(),'archetypeId').map(form=>{
    if(!form.referenceContentIds.length)diagnostic('reference_missing','An archetype has no selected artwork reference.',{archetypeIds:[form.archetypeId]});
    const refs=form.referenceContentIds.map(key=>{const ref=references.get(key);if(!ref)diagnostic('reference_missing','An archetype has no selected artwork reference.',{archetypeIds:[form.archetypeId]});
      return ref?{contentId:key,levelId:ref.levelId,image:ref.image,source:ref.source??null,physicalLocationId:ref.physicalLocationId}:{contentId:key,missing:true};});
    if(!form.geometryRef)diagnostic('measurement_missing','The form has no declared measured geometry reference.',{archetypeIds:[form.archetypeId]},'projection','warning');
    const ports=orderedRecords(form.ports,'portId'),anchors=orderedRecords(form.anchors,'anchorId');
    const declaredSupports=new Set((form.supports??[]).map(s=>s.id));
    for(const port of ports)if(['walk','authored-route'].includes(port.kind)&&!anchors.some(a=>a.anchorId===port.approachAnchorId))diagnostic('approach_anchor_missing','A walking port has no resolved supported inward approach anchor.',{archetypeIds:[form.archetypeId]},'projection','warning');
    for(const port of ports)if(port.supportId&&!declaredSupports.has(port.supportId))diagnostic('support_unresolved','A port support is not included in the review geometry.',{archetypeIds:[form.archetypeId]},'projection','warning');
    for(const anchor of anchors)if(anchor.role==='item-reserved'&&anchor.itemId)diagnostic('reserved_anchor_populated','Reserved item anchors must remain empty in this tranche.',{archetypeIds:[form.archetypeId]});
    return {archetypeId:form.archetypeId,revision:form.revision,levelIds:form.levelIds,referenceContentIds:form.referenceContentIds,references:refs,geometryRef:form.geometryRef??null,materialRoles:form.materialRoles??[],allowedQuarterTurns:form.allowedQuarterTurns??[],ports,anchors,reservedZones:form.reservedZones,supports:orderedRecords(form.supports??[],'id'),limits:form.limits??[],
      evidence:{referenceArtwork:refs.length&&refs.every(r=>!r.missing)?'resolved':'missing',authoredMeasurement:form.geometryRef?'reference-declared':'not-supplied',validatedGeometry:'not-demonstrated-by-review',demonstratedNative:'not-demonstrated-by-review'}};
  });
  const instanceRows=orderedRecords(instances.values(),'instanceId').map(entry=>{
    if(!forms.has(entry.archetypeId))diagnostic('archetype_missing','An instance references an unknown form.',{archetypeIds:[entry.archetypeId]});
    return {instanceId:entry.instanceId,archetypeId:entry.archetypeId,transform:entry.transform??null,floorId:entry.floorId??null};
  });
  const placeRows=[];for(const key of sorted(new Set([...places.keys(),...placeBindings.keys()]))) {
    const place=places.get(key),binding=placeBindings.get(key),c=content.get(place?.contentId??binding?.contentId),refs={placeIds:[key],levelIds:place?[place.levelId]:[]};
    if(!place)diagnostic('place_unknown','An assembly binding refers to a place absent from the campaign.',refs);
    if(!binding)diagnostic('place_binding_missing','A campaign place has no assembly binding.',refs);
    if(!c)diagnostic('content_binding_missing','A canonical place has no library content binding.',refs);
    if(binding&&place&&(binding.contentId!==place.contentId||!equal(sorted(binding.passageIds),place.passageIds)))diagnostic('source_identity_mismatch','The assembly place binding changed retained source identities.',refs);
    if(c&&place&&!equal(c.passageIds,place.passageIds))diagnostic('passage_identity_mismatch','The room library and campaign disagree on retained passages.',refs);
    if(binding?.instanceId&&!instances.has(binding.instanceId))diagnostic('instance_missing','A place binding refers to a missing instance.',refs);
    const instance=instances.get(binding?.instanceId),form=forms.get(instance?.archetypeId),anchorId=binding?.anchorId??null;
    if(anchorId&&form&&!form.anchors.some(anchor=>anchor.anchorId===anchorId))diagnostic('anchor_missing','A place binding refers to a missing local anchor.',refs);
    if(!binding?.instanceId)diagnostic('place_unbound',binding?.reason||c?.reason||'No physical instance is bound.',refs,'projection','warning');
    const chain=c?chains.get(c.contentId):[];
    placeRows.push({placeId:key,contentId:place?.contentId??binding.contentId,passageIds:place?.passageIds??sorted(binding.passageIds),levelId:place?.levelId??null,declaredPhysicalLocationId:c?.physicalLocationId??null,physicalLocationId:chain?.at(-1)??null,aliasChain:chain??[],contentStatus:c?.status??'missing',instanceId:binding?.instanceId??null,archetypeId:instance?.archetypeId??null,anchorId,reason:binding?.reason??c?.reason??'No binding supplied.',status:binding?.instanceId?'bound':'unbound'});
  }
  // Co-located source identities remain separate rows and must agree on the instance.
  const roots=new Map();for(const row of placeRows){if(!row.physicalLocationId||!row.instanceId)continue;const old=roots.get(row.physicalLocationId);if(old&&old!==row.instanceId)diagnostic('co_location_split','One resolved physical location is split across instances.',{placeIds:placeRows.filter(p=>p.physicalLocationId===row.physicalLocationId).map(p=>p.placeId)});else roots.set(row.physicalLocationId,row.instanceId);}
  const routeRows=[];for(const key of sorted(new Set([...routes.keys(),...routeBindings.keys()]))) {
    const route=routes.get(key),binding=routeBindings.get(key),from=places.get(route?.fromPlaceId),to=places.get(route?.toPlaceId);
    const refs={routeIds:[key],placeIds:route?[route.fromPlaceId,route.toPlaceId]:[],levelIds:sorted(new Set([from?.levelId,to?.levelId].filter(Boolean)))};
    if(!route)diagnostic('route_unknown','An assembly route is absent from the campaign.',refs);
    if(!binding)diagnostic('route_binding_missing','A campaign route has no assembly binding or unbound reason.',refs);
    if(binding&&route&&!Object.hasOwn(binding,'gateId'))diagnostic('gate_identity_missing','A route binding omitted its retained gate identity.',refs);
    if(binding&&route)for(const side of ['from','to'])if(binding[`${side}PlaceId`]!==undefined&&binding[`${side}PlaceId`]!==route[`${side}PlaceId`])diagnostic('route_endpoint_mismatch','An assembly route changed a campaign endpoint.',refs);
    if(binding&&!binding.sourceExitId&&!binding.generatedProvenance)diagnostic('route_provenance_missing','A route binding omitted source-exit or generated-connector provenance.',refs);
    if(binding&&route&&Object.hasOwn(binding,'gateId')&&binding.gateId!==route.gateId)diagnostic('gate_identity_mismatch','The assembly changed a retained gate identity.',refs);
    for(const side of ['from','to']){
      const instanceId=binding?.[`${side}InstanceId`],portId=binding?.[`${side}PortId`];
      if(binding?.status==='bound'&&(!instanceId||!portId))diagnostic('route_port_unbound','A bound route has an undeclared instance/port endpoint.',refs);
      if(!instanceId&&!portId)continue;
      const instance=instances.get(instanceId),form=forms.get(instance?.archetypeId);
      if(!instance)diagnostic('route_instance_missing','A route refers to a missing instance.',refs);
      else if(portId&&!form?.ports.some(p=>p.portId===portId))diagnostic('port_missing','A route refers to a missing local port.',refs);
    }
    const status=binding?.status??'unbound';if(status==='unbound')diagnostic('route_unbound',binding?.reason||'No physical connection supplied.',refs,'projection','warning');
    if(status==='co-located'&&route){const left=placeRows.find(p=>p.placeId===route.fromPlaceId),right=placeRows.find(p=>p.placeId===route.toPlaceId);if(left?.physicalLocationId&&right?.physicalLocationId&&left.physicalLocationId!==right.physicalLocationId||left?.instanceId&&right?.instanceId&&left.instanceId!==right.instanceId)diagnostic('route_co_location_conflict','A co-located route spans different physical identities or instances.',refs);}
    if(status==='bound'&&route?.kind==='story')diagnostic('story_route_physical_claim','A story route is declared as a physical binding.',refs);
    routeRows.push({routeId:key,fromPlaceId:route?.fromPlaceId??null,toPlaceId:route?.toPlaceId??null,fromLevelId:from?.levelId??null,toLevelId:to?.levelId??null,kind:route?.kind??null,gateId:route?.gateId??null,status,reason:binding?.reason??'No binding supplied.',sourceExitId:binding?.sourceExitId??null,generatedProvenance:binding?.generatedProvenance??null,fromInstanceId:binding?.fromInstanceId??null,toInstanceId:binding?.toInstanceId??null,fromPortId:binding?.fromPortId??null,toPortId:binding?.toPortId??null,diagnosticCodes:sorted(binding?.diagnosticCodes??[])});
  }
  for(const d of diagnostics)for(const placeId of d.placeIds){const level=places.get(placeId)?.levelId;if(level&&!d.levelIds.includes(level))d.levelIds.push(level);}
  diagnostics.sort((a,b)=>cmp(JSON.stringify(a),JSON.stringify(b)));
  diagnostics.forEach((d,i)=>{d.diagnosticId=`review-diagnostic-${i+1}`;d.levelIds.sort(cmp);});
  const totals={levels:9,canonicalPlaces:places.size,physicalInstances:instances.size,forms:forms.size,sourceDispositionsDeclared:art.counts?.sourcePassageDispositions??null,sourcePassages:new Set([...places.values()].flatMap(p=>p.passageIds)).size,campaignRoutes:routes.size,routeRows:routeRows.length,diagnostics:diagnostics.length,producerDiagnostics:diagnostics.filter(d=>d.origin==='producer').length};
  const visibleRoutes=selectedLevelId?routeRows.filter(r=>r.fromLevelId===selectedLevelId||r.toLevelId===selectedLevelId):routeRows;
  const endpointIds=new Set(visibleRoutes.flatMap(r=>[r.fromPlaceId,r.toPlaceId]).filter(Boolean));
  const visiblePlaces=selectedLevelId?placeRows.filter(p=>p.levelId===selectedLevelId||endpointIds.has(p.placeId)):placeRows;
  const visibleIds=new Set(visiblePlaces.map(p=>p.placeId));
  const visibleInstanceIds=new Set(visiblePlaces.map(p=>p.instanceId).filter(Boolean));
  for(const r of visibleRoutes)for(const k of ['fromInstanceId','toInstanceId'])if(r[k])visibleInstanceIds.add(r[k]);
  const visibleInstances=selectedLevelId?instanceRows.filter(i=>visibleInstanceIds.has(i.instanceId)):instanceRows;
  const visibleFormIds=new Set(visibleInstances.map(i=>i.archetypeId));
  for(const f of formRows){f.instanceIds=instanceRows.filter(i=>i.archetypeId===f.archetypeId).map(i=>i.instanceId);f.placeIds=placeRows.filter(p=>p.archetypeId===f.archetypeId).map(p=>p.placeId);}
  const visibleForms=selectedLevelId?formRows.filter(f=>f.levelIds.includes(selectedLevelId)||visibleFormIds.has(f.archetypeId)):formRows;
  const visibleContentIds=new Set(visiblePlaces.flatMap(p=>[p.contentId,...p.aliasChain]));
  const visibleDiagnostics=selectedLevelId?diagnostics.filter(d=>!d.levelIds.length||d.levelIds.includes(selectedLevelId)||d.placeIds.some(p=>visibleIds.has(p))):diagnostics;
  return {reviewVersion:1,scope:'development-room-assembly-review',selectedLevelId,identity:{assemblyId:a.assemblyId,worldId:w.worldId,seed:w.seed,libraryId:l.libraryId,catalogueDigest:l.catalogueDigest,artSelectionCommit:art.artistCommit,assemblerVersion:a.assemblerVersion,bodyProfileId:a.bodyProfileId,contentDigest:w.contentDigest,generatorVersion:w.generatorVersion,generationProfile:w.generationProfile},totals,
    levels:LEVELS.map(levelId=>({levelId,title:x.levels.get(levelId).title,band:x.levels.get(levelId).band,canonicalPlaceCount:[...places.values()].filter(p=>p.levelId===levelId).length,placeIds:placeRows.filter(p=>p.levelId===levelId).map(p=>p.placeId)})),
    materialProfiles:LEVELS.map(key=>x.materialProfiles.get(key)),contentBindings:orderedRecords(content.values(),'contentId').filter(c=>!selectedLevelId||visibleContentIds.has(c.contentId)).map(c=>({...c,aliasChain:chains.get(c.contentId),resolvedPhysicalLocationId:chains.get(c.contentId).at(-1)})),forms:visibleForms,instances:visibleInstances,places:visiblePlaces,routes:visibleRoutes,diagnostics:visibleDiagnostics,relations:[...l.relations].sort((a,b)=>cmp(JSON.stringify(a),JSON.stringify(b))),unresolved:[...l.unresolved].sort((a,b)=>cmp(JSON.stringify(a),JSON.stringify(b))),
    limits:['Development knowledge; never a player discovery projection.','Declared references and dimensions do not establish native conformance or gameplay.','Reserved anchors remain empty; no travel, gate evaluation or item grants.']};
}
export function projectAssemblyReview(packet,options={}) {
  const prior=previous(options);
  try {const {selectedLevelId}=optionsOf(options);return freeze({ok:true,view:build(parse(packet),selectedLevelId)});}
  catch(error){if(error instanceof Refusal)return fail(error.code,error.message,prior);throw error;}
}
export function compareAssemblyReviews(left,right,options={}) {
  const prior=previous(options);
  try {
    const {selectedLevelId}=optionsOf(options),a=projectAssemblyReview(left),b=projectAssemblyReview(right);
    if(!a.ok)return fail(a.error.code,a.error.message,prior);if(!b.ok)return fail(b.error.code,b.error.message,prior);
    const ia=a.view.identity,ib=b.view.identity;
    requireInput(['libraryId','catalogueDigest','artSelectionCommit','contentDigest','generatorVersion','generationProfile','assemblerVersion','bodyProfileId'].every(k=>ia[k]===ib[k]),'incompatible_comparison','Seed comparison requires the same content, library, generator, assembler and body identities.');
    requireInput(['materialProfiles','contentBindings','relations','unresolved'].every(k=>equal(a.view[k],b.view[k]))&&equal(a.view.forms.map(({instanceIds,placeIds,...f})=>f),b.view.forms.map(({instanceIds,placeIds,...f})=>f)),'library_identity_conflict','The same library identity carries conflicting declared review content.');
    const changes=[];
    const sourceRoute=r=>r?{sourceExitId:r.sourceExitId,kind:r.kind,gateId:r.gateId,fromPlaceId:r.fromPlaceId,toPlaceId:r.toPlaceId}:null;
    const plans=view=>new Map(view.places.map(place=>{const instance=view.instances.find(i=>i.instanceId===place.instanceId);return [place.placeId,{contentId:place.contentId,passageIds:place.passageIds,physicalLocationId:place.physicalLocationId,aliasChain:place.aliasChain,archetypeId:place.archetypeId,transform:instance?.transform??null,floorId:instance?.floorId??null,status:place.status}];}));
    const ap=plans(a.view),bp=plans(b.view);
    for(const key of sorted(new Set([...ap.keys(),...bp.keys()])))if(!equal(ap.get(key),bp.get(key)))changes.push({kind:'place',id:key,before:ap.get(key)??null,after:bp.get(key)??null,sourceIdentityChanged:!equal(ap.get(key)?.passageIds,bp.get(key)?.passageIds)||ap.get(key)?.contentId!==bp.get(key)?.contentId});
    const ar=new Map(a.view.routes.map(r=>[r.routeId,r])),br=new Map(b.view.routes.map(r=>[r.routeId,r]));
    for(const key of sorted(new Set([...ar.keys(),...br.keys()])))if(!equal(ar.get(key),br.get(key)))changes.push({kind:'route',id:key,before:ar.get(key)??null,after:br.get(key)??null,sourceIdentityChanged:!!(ar.get(key)?.sourceExitId||br.get(key)?.sourceExitId)&&!equal(sourceRoute(ar.get(key)),sourceRoute(br.get(key)))});
    const relevant=new Set([...a.view.places,...b.view.places].filter(p=>!selectedLevelId||p.levelId===selectedLevelId).map(p=>p.placeId));
    const filtered=selectedLevelId?changes.filter(c=>c.kind==='place'?relevant.has(c.id):[c.before?.fromLevelId,c.before?.toLevelId,c.after?.fromLevelId,c.after?.toLevelId].includes(selectedLevelId)):changes;
    return freeze({ok:true,view:{reviewVersion:1,scope:'development-room-assembly-review',kind:'comparison',selectedLevelId,left:projectAssemblyReview(left,{selectedLevelId}).view,right:projectAssemblyReview(right,{selectedLevelId}).view,changes:filtered,totals:{changes:changes.length,sourceIdentityChanges:changes.filter(c=>c.sourceIdentityChanged).length},limits:['Deterministic artifact comparison; no generation or native query is performed.']}});
  }catch(error){if(error instanceof Refusal)return fail(error.code,error.message,prior);throw error;}
}
