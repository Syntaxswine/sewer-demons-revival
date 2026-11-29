/** Development-only six-form projection. Validation belongs to the public producer. */
import {validateReviewedRoomSetPacket,RoomLibraryError} from 'sewer-demons-revival/room-library';

const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const data=(x,k)=>Object.getOwnPropertyDescriptor(x,k)?.value;
const id=x=>typeof x==='string'&&x.length>0;
const order=(a,b)=>a<b?-1:a>b?1:0;
const sorted=(xs,key)=>[...xs].sort((a,b)=>order(a[key],b[key]));
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const compatible=x=>record(x)&&data(x,'reviewVersion')===1&&data(x,'scope')==='development-room-set-comparison'&&record(data(x,'identity'))&&id(data(data(x,'identity'),'packetId'))&&id(data(data(x,'identity'),'inputId'))&&Array.isArray(data(x,'forms'))&&record(data(x,'resources'));
class Refusal extends Error {constructor(path,message){super(message);this.code='invalid_options';this.path=path;}}
const option=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d)return undefined;if(!Object.hasOwn(d,'value')||!d.enumerable)throw new Refusal('/options/'+k,'Review options must be enumerable data.');return d.value;};

/**
 * Revalidate the complete fixed C6 packet, then shape detached presentation data.
 * Comparison placements are independent query witnesses, never campaign instances.
 * Refusals return the exact prior object without freezing or inspecting its children.
 */
export function projectRoomSetComparison(packet,options={}){
 let prior=null;
 try{
  if(!record(options))throw new Refusal('/options','Supply plain comparison options.');
  const supplied=option(options,'acceptedView');
  if(supplied!==undefined&&supplied!==null&&!compatible(supplied))throw new Refusal('/options/acceptedView','Supply a compatible prior comparison view.');
  prior=supplied??null;
  if(Reflect.ownKeys(options).some(k=>!['acceptedView','context'].includes(k)))throw new Refusal('/options','Unknown comparison option.');
  const context=option(options,'context');
  // This public boundary checks original bytes, normalized identities, all local
  // queries and complete artifact/context equality. UI performs no normalization,
  // transforms, collision queries, source execution or alternate acceptance.
  const p=validateReviewedRoomSetPacket(packet,context);
  const {input}=p,{library,selection}=input,{design,sourceLedger}=library;
  const aliases=sorted(library.aliases,'contentId'),bindings=sorted(design.contentBindings,'contentId');
  const references=sorted(sourceLedger.artReferences,'contentId');
  const relations=sorted(design.relations,'relationId'),unresolved=sorted(design.unresolved,'unresolvedId');
  const forms=sorted(p.forms,'archetypeId').map(e=>{
   const form=design.archetypes.find(f=>f.archetypeId===e.archetypeId);
   const geometry=library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry;
   const contentBindings=bindings.filter(b=>b.archetypeId===form.archetypeId);
   const contentIds=new Set([...form.referenceContentIds,...contentBindings.map(b=>b.contentId)]);
   return {
    archetypeId:form.archetypeId,revision:form.revision,levelIds:[...form.levelIds].sort(order),
    referenceContentIds:[...form.referenceContentIds].sort(order),materialRoles:form.materialRoles,
    geometryRef:form.geometryRef,allowedQuarterTurns:[...form.allowedQuarterTurns].sort((a,b)=>a-b),
    contentBindings,references:references.filter(r=>contentIds.has(r.contentId)),
    aliases:aliases.filter(a=>contentIds.has(a.contentId)),
    relations:relations.filter(r=>r.contentIds.some(c=>contentIds.has(c))),
    unresolved:unresolved.filter(u=>u.contentIds.some(c=>contentIds.has(c))),
    local:{
     evidenceId:e.local.evidenceId,frame:e.local.frame,geometry:{...geometry,
      floors:sorted(geometry.floors,'floorId'),supports:sorted(geometry.supports,'id'),
      blockers:sorted(geometry.blockers,'id'),sourceElements:sorted(geometry.sourceElements,'sourceId')},
     anchors:sorted(e.local.anchors,'anchorId'),ports:sorted(e.local.ports,'portId'),
     reservedZones:sorted(form.reservedZones,'zoneId'),
     // Record and point order remain exactly as supplied by the producer.
     paths:e.local.paths.map((path,i)=>({...path,recordNumber:i+1})),
     work:e.local.work,diagnostics:e.local.diagnostics,guarantees:e.local.guarantees,
    },
    comparison:{scope:'independent-quarter-turn-comparisons',frame:e.placementFrame,
     placements:[...e.placements].sort((a,b)=>a.quarterTurn-b.quarterTurn).map(placement=>({...placement,
      floorMapping:sorted(placement.floorMapping,'localFloorId'),lanes:sorted(placement.lanes,'portId')}))},
    limits:form.limits,
   };
  });
  const routeCounts={'story-only':0,'co-located':0,unbound:0};
  for(const route of p.sourceRoutes)routeCounts[route.status]++;
  const sum=fn=>forms.reduce((n,f)=>n+fn(f),0);
  const levels=sorted(design.materialProfiles,'levelId').map(profile=>({...profile,
   referenceContentIds:references.filter(r=>r.levelId===profile.levelId).map(r=>r.contentId),
   formIds:forms.filter(f=>f.levelIds.includes(profile.levelId)).map(f=>f.archetypeId)}));
  return freeze({ok:true,view:{
   reviewVersion:1,scope:'development-room-set-comparison',
   identity:{packetId:p.packetId,inputId:input.inputId,selectionId:selection.selectionId,libraryId:library.libraryId,
    designDigest:selection.expected.designDigest,catalogueDigest:sourceLedger.catalogueDigest,sourceIndexId:sourceLedger.sourceIndexId,
    sourceCommit:sourceLedger.sourceCommit,artSelectionCommit:sourceLedger.artSelectionCommit,
    artistCommit:selection.artistCommit,artistTree:selection.artistTree,selectionAuthority:selection.authority},
   evidence:{originalFiles:input.originalFiles.map(({utf8,...file})=>file),normalizations:input.normalizations,
    normalizedDesignAuthoringCommit:design.evidence.authoringCommit,designEvidence:design.evidence,
    visualScope:'reference-only',visualFilesAdopted:false},
   bodyProfile:p.bodyProfile,forms,levels,sourceCoverage:p.sourceCoverage,sourceRouteCounts:routeCounts,
   counts:{forms:forms.length,localPaths:sum(f=>f.local.paths.length),checkedLocalPaths:sum(f=>f.local.paths.filter(p=>p.status==='checked').length),
    comparisonPlacements:sum(f=>f.comparison.placements.length),comparisonPaths:sum(f=>f.comparison.placements.reduce((n,p)=>n+p.paths.length,0)),
    declaredLaneChecks:sum(f=>f.comparison.placements.reduce((n,p)=>n+p.lanes.length,0)),
    supportPanels:sum(f=>f.local.geometry.supports.length),blockers:sum(f=>f.local.geometry.blockers.length),
    ports:sum(f=>f.local.ports.length),anchors:sum(f=>f.local.anchors.length),reservedZones:sum(f=>f.local.reservedZones.length),
    originalFiles:input.originalFiles.length,visualManifests:input.visualReferences.length},
   campaign:{instanceCount:p.campaignInstances.length,sourceRouteBindingCount:p.sourceRouteBindings.length,
    reason:'Individual local readiness and independent comparison rotations supply no adopted connected bundle, common campaign floor, neighbouring approach or source-entry trigger.'},
   resources:{contentBindings:bindings,aliases,relations,unresolved,sourceLedger,
    sourceRoutes:sorted(p.sourceRoutes,'sourceExitId'),visualReferences:sorted(input.visualReferences,'archetypeId')},
   work:p.work,limits:p.limits,guarantees:p.guarantees,
   limitations:[
    'Development review only. The six actual query forms are separate from the player overmap.',
    'Local x/y/h metres and derived comparison metres are distinct. Evidence floors are not common campaign or native floors.',
    'Twenty-four independent proper-turn placements are comparison evidence, not a connected assembly, procedural generation or seed variation.',
    'Finite supports remain separate panels. Geometry bounds supply no floor across holes, exterior regions or water.',
    'Declared 2.0/2.4 m port lanes are separate from the 1.75 m body profile; own-side readiness supplies no outboard landing.',
    'Gauge hatch and Choked low squeeze remain landmarks/unresolved source boundaries, not standing ports.',
    'Sump supplies no exterior/flood support; Drain supplies no water floor or Crawl inlet.',
    'Visual manifests and source illustrations remain references. No visual-resource bytes, rendered geometry, SDK movement or source execution are adopted here.',
    'Aliases, passages, protected relations and source routes retain their identities; co-location does not bind a source trigger.',
    'Reservations remain empty. No items, actions, effects, gate truth, time, storage or RNG are consumed.',
   ],
  }});
 }catch(error){
  if(!(error instanceof RoomLibraryError)&&!(error instanceof Refusal))throw error;
  return Object.freeze({ok:false,error:Object.freeze({code:error.code,path:error.path,message:error.message,
   diagnostics:error instanceof RoomLibraryError?error.diagnostics:Object.freeze([])}),view:prior});
 }
}
