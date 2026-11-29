/** Fixed-v10 development review. Public producer validation owns all source/query truth. */
import {
 validateMeasuredRoomCatalogueInput,validateMeasuredRoomCatalogueArtifact,
} from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData,RoomLibraryError} from 'sewer-demons-revival/room-library';

const scope='development-measured-catalogue';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const own=(x,k)=>Object.getOwnPropertyDescriptor(x,k)?.value;
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
class ReviewError extends Error {constructor(code,path,message){super(message);this.code=code;this.path=path;}}
const need=(ok,code,path,message)=>{if(!ok)throw new ReviewError(code,path,message);};
function option(options,key){
 const d=Object.getOwnPropertyDescriptor(options,key);
 if(!d)return undefined;
 need(d.enumerable&&Object.hasOwn(d,'value'),'invalid_catalogue_review_options','/options','Options must be enumerable data properties.');
 return d.value;
}
function errorView(error){
 // Arbitrary thrown/proxy objects never receive property reads or formatting.
 try{
  if(error instanceof RoomLibraryError||error instanceof ReviewError){
   const code=own(error,'code'),path=own(error,'path'),message=own(error,'message');
   if(typeof code==='string'&&code.length<=256&&typeof path==='string'&&path.length<=2048&&typeof message==='string'&&message.length<=2048)
    return freeze({code,path,message,diagnostics:[{code,path,message}]});
  }
 }catch{}
 return freeze({code:'invalid_catalogue_review_input',path:'/',message:'Supply complete plain catalogue artifacts and review options.',diagnostics:[]});
}
function project(kind,options,make){
 let prior=null;
 try{
  need(record(options),'invalid_catalogue_review_options','/options','Supply plain review options.');
  const supplied=option(options,'acceptedView');
  // A prior is opaque fallback state, not an authority/input. Never traverse,
  // serialize or freeze its children, even when a refresh is refused.
  need(supplied===undefined||supplied===null||record(supplied)&&own(supplied,'reviewVersion')===1&&own(supplied,'scope')===scope&&own(supplied,'kind')===kind,
   'invalid_catalogue_review_options','/options/acceptedView','Supply a prior view of the same review kind.');
  prior=supplied??null;
  need(Reflect.ownKeys(options).every(k=>k==='acceptedView'||k==='context'),'invalid_catalogue_review_options','/options','Unknown review option.');
  const context=option(options,'context'),view=make(context);
  // Detach only our validated presentation, one bounded view at a time. The
  // public plain-data copier retains its existing 8MB/node/depth budgets.
  return Object.freeze({ok:true,view:freeze(JSON.parse(canonicalRoomData(view)))});
 }catch(error){return Object.freeze({ok:false,error:errorView(error),view:prior});}
}
function inputs(input,descriptor,context){
 const i=validateMeasuredRoomCatalogueInput(input,context);
 const d=validateMeasuredRoomCatalogueArtifact(descriptor,i.context);
 need(d.profile==='measured-catalogue-descriptor-v1','catalogue_review_descriptor_required','/descriptor','Supply the complete catalogue descriptor.');
 need(d.input.artifactId===i.artifactId,'catalogue_review_artifact_mismatch','/descriptor/input','Descriptor and input identities must match.');
 return {i,d};
}
function identity(i,d){
 const ledger=i.library.sourceLedger;
 return {context:i.context,inputId:i.artifactId,descriptorId:d.artifactId,catalogueDigest:ledger.catalogueDigest,
  sourceCommit:ledger.sourceCommit,artSelectionCommit:ledger.artSelectionCommit,artistCommit:i.selection.artistCommit,
  artistTree:i.selection.artistTree,selectionAuthority:i.selection.authority};
}
const visualRef=({archetypeId,manifestRef,scope,visualFilesAdopted})=>({archetypeId,manifestRef,scope,visualFilesAdopted});
const campaign=d=>({instanceCount:d.campaignInstances.length,sourceRouteBindingCount:d.sourceRouteBindings.length,
 reason:'Independent measured shells and query comparisons supply no connected campaign, common world floor, neighbour or source-entry trigger.'});
const limitations=Object.freeze([
 'Development inspection only; this view is separate from spoiler-safe player interfaces.',
 'Shell-local floors and independent comparison floors/elevations are not narrative levels, native indexes or common world floors.',
 'Body height 1.75 m/radius 0.25 m is separate from declared 1.90/2.0/2.4 m lanes. Wider unbound pairs are not an impossibility proof.',
 'Outer port mating planes and inward supported approaches remain distinct. Own-side readiness supplies no neighbour or source permission.',
 'Hatch, low choke, overhead grate, water, exterior/terminal/Crawl and staff-side records stay unresolved; no destination is invented.',
 'Aliases/co-location preserve separate passage/state/action identities. Raw conditions, incoming branch effects, automatic rest and loot remain unexecuted data.',
 'Four proper turns are independent query comparisons, not seed variation, adjacency or an assembled campaign.',
 'Finite support panels remain finite. Bounds/reservations supply no filled floor, special item or grant.',
 'Visual manifests remain references; no image/mesh bytes, native movement, rendered geometry or gameplay guarantee is adopted.',
]);

/** Validate input and descriptor independently; never construct a collection envelope. */
export function projectCatalogueOverview(input,descriptor,options={}){
 return project('overview',options,context=>{
  const {i,d}=inputs(input,descriptor,context),{design,sourceLedger}=i.library;
  const forms=d.forms.map(ref=>{
   const form=design.archetypes.find(f=>f.archetypeId===ref.archetypeId);
   const geometry=i.library.geometryFiles.find(f=>f.path===form.geometryRef.path).geometry;
   return {archetypeId:form.archetypeId,revision:form.revision,levelIds:form.levelIds,referenceContentIds:form.referenceContentIds,
    materialRoles:form.materialRoles,allowedQuarterTurns:form.allowedQuarterTurns,geometryRef:form.geometryRef,
    localArtifact:ref,measurement:{bounds:geometry.bounds,floors:geometry.floors,supportPanels:geometry.supports.length,
     blockers:geometry.blockers.length,ports:form.ports.length,anchors:form.anchors.length,reservedZones:form.reservedZones.length},
    visualReference:visualRef(i.visualReferences.find(v=>v.archetypeId===form.archetypeId))};
  });
  const sum=key=>d.forms.reduce((n,f)=>n+f[key],0);
  return {reviewVersion:1,scope,kind:'overview',identity:identity(i,d),policy:i.policy,sourceCoverage:d.sourceCoverage,
   counts:{forms:forms.length,checkedBodyPaths:sum('ordinaryPaths'),checkedFullLanePaths:sum('fullLanePaths'),ownSidePorts:sum('ownSidePorts')},
   descriptor:{artifactId:d.artifactId,input:d.input,forms:d.forms},forms,
   levels:design.materialProfiles.map(p=>({...p,referenceContentIds:sourceLedger.artReferences.filter(r=>r.levelId===p.levelId).map(r=>r.contentId),
    formIds:forms.filter(f=>f.levelIds.includes(p.levelId)).map(f=>f.archetypeId)})),
   evidence:{originalFiles:i.originalFiles.map(({utf8,...metadata})=>metadata),normalizations:i.normalizations,
    normalizedDesignAuthoringCommit:design.evidence.authoringCommit,designEvidence:design.evidence,visualScope:'reference-only',visualFilesAdopted:false},
   resources:{sourceLedger,contentBindings:design.contentBindings,aliases:i.library.aliases,relations:design.relations,unresolved:design.unresolved},
   campaign:campaign(d),guarantees:d.guarantees,limitations};
 });
}

/** A selected local is authenticated separately and must match its exact descriptor reference. */
export function projectCatalogueForm(input,descriptor,local,options={}){
 return project('selected-form',options,context=>{
  const {i,d}=inputs(input,descriptor,context);
  const l=validateMeasuredRoomCatalogueArtifact(local,i.context);
  need(l.profile==='measured-catalogue-local-v1','catalogue_review_local_required','/local','Supply one complete selected-form artifact.');
  const ref=d.forms.find(f=>f.archetypeId===l.archetypeId);
  need(ref&&l.inputId===i.artifactId&&l.artifactId===ref.artifactId&&l.sourceContextDigest===ref.sourceContextDigest,
   'catalogue_review_artifact_mismatch','/local','Selected form must match its complete descriptor reference.');
  return {reviewVersion:1,scope,kind:'selected-form',identity:{...identity(i,d),localId:l.artifactId,archetypeId:l.archetypeId},
   localArtifact:ref,policy:l.policy,sourceForm:l.sourceForm,
   query:{path:l.queryFile.path,sha256:l.queryFile.sha256,geometry:l.queryFile.geometry},
   sourceContext:l.sourceContext,sourceContextDigest:l.sourceContextDigest,local:l.local,
   comparisons:{scope:'independent-proper-turn-query-evidence',transforms:l.transforms},
   visualReference:visualRef(i.visualReferences.find(v=>v.archetypeId===l.archetypeId)),
   work:l.work,guarantees:l.guarantees,campaign:campaign(d),limitations};
 });
}
