/** Pure Node projection of reviewed local-room evidence. No IO/clock/RNG/host. */
import {createHash} from 'node:crypto';
import {projectAssemblyReview} from './index.mjs';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const id=x=>typeof x==='string'&&x.trim().length>0;
const point=x=>record(x)&&['x','y','h'].every(k=>Number.isFinite(x[k]));
const box=x=>record(x)&&point(x.min)&&point(x.max)&&['x','y','h'].every(k=>x.min[k]<=x.max[k]);
const equal=(a,b)=>canonical(a)===canonical(b);
const canonical=x=>JSON.stringify(x,(_,v)=>record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
class Refusal extends Error{constructor(code,message){super(message);this.code=code;}}
const need=(ok,code,message)=>{if(!ok)throw new Refusal(code,message);};
const array=(x,name)=>{need(Array.isArray(x),'invalid_vault_packet',`${name} must be an array.`);return x;};
function copyJson(input){let nodes=0,characters=0;const ancestors=new Set();
 function copy(x,depth){need(++nodes<=250000&&depth<=32,'invalid_vault_packet','The vault review exceeds its JSON budget.');
  if(x===null||typeof x==='boolean')return x;
  if(typeof x==='string'){characters+=x.length;need(characters<=16000000,'invalid_vault_packet','The vault text budget is exceeded.');return x;}
  if(typeof x==='number'){need(Number.isFinite(x),'invalid_vault_packet','Finite query coordinates are required.');return x;}
  need((record(x)||Array.isArray(x))&&!ancestors.has(x),'invalid_vault_packet','Supply acyclic plain JSON, without executable properties.');ancestors.add(x);
  const out=Array.isArray(x)?[]:Object.create(null);need(!Array.isArray(x)||x.length<=20000,'invalid_vault_packet','A vault collection exceeds its budget.');
  for(const key of Array.isArray(x)?Array.from({length:x.length},(_,i)=>String(i)):Object.keys(x).sort()){const d=Object.getOwnPropertyDescriptor(x,key);need(d&&Object.hasOwn(d,'value'),'invalid_vault_packet','Accessors and sparse arrays are unsupported.');Object.defineProperty(out,key,{value:copy(d.value,depth+1),enumerable:true,writable:true,configurable:true});}
  ancestors.delete(x);return out;
 }return copy(input,0);
}
const FIXED_INPUT='room-input:61fa5ea55d4998c7df5f9918e1e3339d28683230ca9f3d6b7b31bd3ec2b2d704';
const ORIGINAL_SHA=Object.freeze({selection:'759053a66bcb4537378014af668859242e8102776a8c6c8f915606997f92bf3d',design:'d601595c1edf96125363a682a97e940c652dca1df16ef103c8acbe5f84938c6f',query:'221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215','visual-manifest':'29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794'});
const accepted=x=>record(x)&&x.reviewVersion===1&&x.scope==='development-vault-input-review'&&record(x.identity)&&id(x.identity.inputId)&&record(x.form)&&Array.isArray(x.paths)&&record(x.campaign);
const fail=(code,message,prior)=>Object.freeze({ok:false,error:Object.freeze({code,message}),view:prior});
/** Checks consumed identity/shape and original-file bytes, not full C6 canonical IDs or geometry. */
export function projectVaultReview(packet,options={}){
 const prior=record(options)&&accepted(options.acceptedView)?options.acceptedView:null;
 try{
  need(record(options)&&(options.acceptedView===undefined||options.acceptedView===null||prior),'invalid_options','Supply a compatible prior vault review.');
  const p=copyJson(packet);need(record(p)&&record(p.input)&&record(p.local),'invalid_vault_packet','Supply reviewed input, world, assembly and local evidence.');
  const {input,local}=p,selection=input.selection;
  need(input.schemaVersion===1&&input.profile==='reviewed-room-input-v1'&&input.scope==='reviewed-query-input-only'&&id(input.inputId)&&record(selection)&&selection.schemaVersion===1&&selection.profile==='room-reviewed-selection-v1'&&id(selection.selectionId)&&id(selection.artistCommit),'invalid_reviewed_input','The reviewed input/selection envelope is unsupported.');
  need(input.guarantees?.originalInputBytesPinned===true&&input.guarantees.visualManifestReferenced===true&&input.guarantees.visualFilesAdopted===false&&input.guarantees.nativeProviderProved===false&&input.guarantees.authoredGameplayProved===false,'unsupported_guarantee','Only reviewed query input is supported.');
  const base=projectAssemblyReview({world:p.world,library:input.library,assembly:p.assembly});need(base.ok,base.error?.code??'invalid_vault_packet',base.error?.message??'Assembly review refused.');
  const review=base.view;
  need(input.inputId===FIXED_INPUT&&selection.selectionId==='room-reviewed-selection:9be500c26cdfac726d0c028424ff76879c6ad0409fa121ad57fcb287ad5b729c'&&review.identity.libraryId==='room-library:d6fafcb7a82423102545c7b360e3590e4ef2a96f446a135d347105f68500f1db','reviewed_identity_mismatch','This bounded checkpoint requires the fixed accepted first-vault input and normalized library.');
  need(selection.artistCommit===input.library.design.evidence.authoringCommit&&selection.sourceIndexId===review.sourceLedger.sourceIndexId,'input_context_mismatch','Reviewed source/authoring identity differs from its normalized library.');
  const originals=array(input.originalFiles,'input.originalFiles'),selected=array(selection.files,'selection.files');
  need(originals.length===4&&selected.length===4&&originals.every(record)&&selected.every(record)&&Object.keys(ORIGINAL_SHA).every(role=>originals.some(f=>f.role===role))&&new Set(originals.map(f=>f.role)).size===4,'invalid_reviewed_input','Retain the four distinct reviewed original files.');
  for(const file of originals){const ref=selected.find(f=>f.role===file?.role);
   need(record(file)&&record(file.source)&&id(file.source.commit)&&id(file.source.path)&&file.source.sha256===ORIGINAL_SHA[file.role]&&id(file.snapshotPath)&&Number.isSafeInteger(file.bytes)&&file.bytes>0&&ref&&equal({...file,utf8:undefined},{...ref,utf8:undefined})&&typeof file.utf8==='string'&&Buffer.byteLength(file.utf8,'utf8')===file.bytes&&createHash('sha256').update(file.utf8,'utf8').digest('hex')===file.source.sha256,'original_bytes_mismatch','An original reviewed file differs from its selected bytes or identity.');
  }
  const designFile=originals.find(f=>f.role==='design'),queryFile=originals.find(f=>f.role==='query'),visualFile=originals.find(f=>f.role==='visual-manifest');
  let rawAuthority,rawDesign,rawQuery,rawVisual;try{rawAuthority=JSON.parse(originals.find(f=>f.role==='selection').utf8);rawDesign=JSON.parse(designFile.utf8);rawQuery=JSON.parse(queryFile.utf8);rawVisual=JSON.parse(visualFile.utf8);}catch{throw new Refusal('original_bytes_mismatch','Reviewed JSON originals cannot be parsed.');}
  need(record(rawAuthority)&&record(rawDesign)&&record(rawDesign.evidence)&&record(rawQuery)&&record(rawVisual)&&record(rawVisual.queryGeometry)&&record(rawVisual.selectedArt),'invalid_reviewed_input','Reviewed originals must retain their declared JSON record shapes.');
  need(selection.artistCommit===rawAuthority.artistCommit&&selection.artistTree===rawAuthority.artistTree&&equal(selection.authority,originals.find(f=>f.role==='selection').source)&&[designFile,queryFile,visualFile].every(f=>f.source.commit===rawAuthority.artistCommit),'input_context_mismatch','Authoring/source identities differ from the pinned original selector.');
  const normalizations=array(input.normalizations,'input.normalizations');need(equal(normalizations,selection.normalizations)&&normalizations.length===1&&record(normalizations[0])&&normalizations[0].path==='/design/evidence/authoringCommit'&&normalizations[0].from===null&&normalizations[0].to===selection.artistCommit&&rawDesign.evidence?.authoringCommit===null,'normalization_mismatch','Preserve the declared raw-null to normalized-authoring-commit change.');
  rawDesign.evidence.authoringCommit=normalizations[0].to;need(equal(rawDesign,input.library.design),'normalization_mismatch','The normalized design differs beyond its declared authoring identity.');
  need(local.schemaVersion===1&&local.profile==='room-local-path-evidence-v1'&&local.scope==='conservative-query-only'&&local.frame==='archetype-local-x-y-horizontal-h-up-metres'&&id(local.evidenceId)&&local.libraryId===review.identity.libraryId&&local.bodyProfileId===review.identity.bodyProfileId,'local_context_mismatch','Local evidence does not identify this normalized library/body/frame.');
  need(record(local.geometryRef),'local_context_mismatch','The local evidence must declare its query-sidecar identity.');
  const form=review.forms.find(f=>f.archetypeId===local.archetypeId);
  const retainedQuery=input.library.geometryFiles.find(f=>f.path===queryFile.source.path);
  need(retainedQuery&&retainedQuery.utf8===queryFile.utf8&&retainedQuery.sha256===queryFile.source.sha256,'local_context_mismatch','The normalized library must retain the exact selected original query text.');
  need(form&&record(form.geometryRef)&&equal(form.geometryRef,local.geometryRef)&&equal(queryFile.source.path,form.geometryRef.path)&&queryFile.source.sha256===form.geometryRef.sha256&&equal(rawQuery,form.geometryDetails),'local_context_mismatch','The local evidence/query identity differs from the measured form.');
  need(local.guarantees?.localQueryPathsOnly===true&&['campaignPlacementProved','sourceEntryBound','nativeProviderProved','renderedGeometryProved'].every(k=>local.guarantees[k]===false),'unsupported_guarantee','The local evidence must retain its query-only limits.');
  const visuals=array(input.visualReferences,'input.visualReferences');need(visuals.length===1&&record(visuals[0])&&visuals[0].scope==='reference-only'&&visuals[0].visualFilesAdopted===false&&equal(visuals[0].manifest,rawVisual)&&equal(visuals[0].manifestRef,visualFile.source)&&equal(rawVisual.queryGeometry.path,form.geometryRef.path)&&rawVisual.queryGeometry.sha256===form.geometryRef.sha256,'visual_reference_mismatch','Retain the separate reference-only visual manifest and query cross-reference.');
  need(review.instances.length===0&&review.chunks.length===0&&!review.routes.some(r=>r.status==='bound'),'unsupported_campaign_scope','This first-vault report supports local evidence with zero campaign placements/bound routes.');
  const anchors=array(local.anchors,'local.anchors');need(anchors.every(record)&&anchors.length===form.anchors.length&&new Set(anchors.map(a=>a?.anchorId)).size===anchors.length,'local_context_mismatch','Local anchor coverage differs from the form.');
  for(const anchor of anchors){const {bodyReady,...declared}=anchor;need(typeof bodyReady==='boolean'&&point(anchor.position)&&equal(declared,form.anchors.find(a=>a.anchorId===anchor.anchorId)),'local_context_mismatch','A local anchor differs from its declared measured anchor.');}
  const paths=array(local.paths,'local.paths'),keys=new Set();
  for(const path of paths){need(record(path)&&id(path.fromAnchorId)&&id(path.toAnchorId)&&path.fromAnchorId!==path.toAnchorId&&['checked','unbound'].includes(path.status)&&Array.isArray(path.points)&&path.points.every(point)&&Array.isArray(path.diagnosticCodes)&&path.diagnosticCodes.every(id),'invalid_local_path','A local path record is malformed.');
   const from=anchors.find(a=>a.anchorId===path.fromAnchorId),to=anchors.find(a=>a.anchorId===path.toAnchorId),key=JSON.stringify([path.fromAnchorId,path.toAnchorId]);
   need(from&&to&&['standing','story'].includes(from.role)&&['standing','story'].includes(to.role)&&!keys.has(key),'local_context_mismatch','A path endpoint is absent, reserved or duplicated.');keys.add(key);
   need(path.status==='unbound'||path.points.length>=2&&equal(path.points[0],from.position)&&equal(path.points.at(-1),to.position)&&form.geometryDetails.floors.some(f=>f.floorId===path.localFloorId),'local_context_mismatch','A checked path must retain its ordered local endpoints and floor reference.');
  }
  const pathAnchorCount=anchors.filter(a=>['standing','story'].includes(a.role)).length;need(paths.length===pathAnchorCount*(pathAnchorCount-1),'local_context_mismatch','Retain every directed standing/story anchor pair, including unbound paths.');
  need(record(local.work)&&Number.isSafeInteger(local.work.pathChecks)&&local.work.pathChecks>=0&&Number.isSafeInteger(local.work.pathCheckLimit)&&local.work.pathCheckLimit>0&&local.work.pathChecks<=local.work.pathCheckLimit,'invalid_vault_packet','Local work limits are malformed.');need(array(local.diagnostics,'local.diagnostics').every(d=>record(d)&&id(d.code)&&typeof d.path==='string'&&typeof d.message==='string'),'invalid_vault_packet','Local diagnostic records are malformed.');
  const ports=array(local.ports,'local.ports');need(ports.every(record)&&ports.length===form.ports.length&&new Set(ports.map(p=>p?.portId)).size===ports.length,'local_context_mismatch','Local port coverage differs from the form.');
  for(const port of ports){const {ownSideLaneReady,isolatedPlaneBodyReady,sourceEntryBound,sourceExitIds,...declared}=port;
   need(typeof ownSideLaneReady==='boolean'&&typeof isolatedPlaneBodyReady==='boolean'&&sourceEntryBound===false&&Array.isArray(sourceExitIds)&&sourceExitIds.every(id)&&equal(declared,form.ports.find(p=>p.portId===port.portId)),'local_context_mismatch','A local port/lane/source binding declaration is malformed.');
   const expected=review.contentBindings.filter(b=>b.archetypeId===form.archetypeId).flatMap(b=>b.portBindings.filter(p=>p.portId===port.portId).map(p=>p.sourceExitId));need(equal([...sourceExitIds].sort(),[...expected].sort()),'local_context_mismatch','A local port changed its retained source-exit association.');
  }
  need(box(form.geometryDetails.bounds)&&form.supports.every(s=>box(s.bounds)&&Number.isFinite(s.surfaceH)&&id(s.floorId)),'invalid_query_geometry','Finite declared support bounds are required.');
  const reservations=form.reservedZones;need(reservations.every(z=>z.contents.length===0)&&form.anchors.filter(a=>a.role==='item-reserved').every(a=>!Object.hasOwn(a,'itemId')),'reservation_populated','This measured review retains empty reservations only.');
  const reference=review.sourceLedger.artReferences.find(r=>form.referenceContentIds.includes(r.contentId));need(reference&&equal(rawVisual.selectedArt.image,reference.image),'visual_reference_mismatch','The visual handoff and selected reference image disagree.');
  const relevantRelations=review.relations.filter(r=>r.contentIds?.some(c=>form.referenceContentIds.includes(c)));
  return freeze({ok:true,view:{reviewVersion:1,scope:'development-vault-input-review',identity:{...review.identity,inputId:input.inputId,selectionId:selection.selectionId,artistCommit:selection.artistCommit,artistTree:selection.artistTree,localEvidenceId:local.evidenceId},
   originals:originals.map(({utf8,...f})=>f),normalizations,originalDesignAuthoringCommit:null,normalizedDesignAuthoringCommit:input.library.design.evidence.authoringCommit,
   reference,visualReference:{manifestRef:visuals[0].manifestRef,scope:'reference-only',visualFilesAdopted:false,fileCount:array(rawVisual.files,'visual.files').length,frame:rawVisual.frame},
   form,anchors,ports,paths,localWork:local.work,localDiagnostics:local.diagnostics,
   campaign:{instances:0,chunks:0,boundRoutes:0,routeCount:review.routes.length,placeCount:review.totals.canonicalPlaces,levels:review.levels,diagnostics:review.diagnostics,unresolved:review.unresolved,relations:relevantRelations,reason:'Local shell readiness does not supply measured neighbouring bundles, provider adoption or source-entry triggers. Retained unresolved/ordering constraints keep campaign placement unbound.'},
   sourceLedger:review.sourceLedger,relations:review.relations,counts:{references:review.totals.sourceReferences,dispositions:review.totals.sourceDispositionsDeclared,sourceExits:review.totals.sourceExits,dynamicExits:review.totals.dynamicExits,relations:review.relations.length,checkedPaths:paths.filter(p=>p.status==='checked').length,localPaths:paths.length,supports:form.supports.length,blockers:form.geometryDetails.blockers.length,reservedZones:reservations.length},
   limits:['Development review of accepted authoring/query input.','Local x/y/h metres; no campaign coordinates, mesh render, SDK movement trace or source trigger.','Visual manifest and copied illustration are reference-only; runtime adopts no visual files.','Source effects, gates, inventory, rest and items remain unexecuted.']}});
 }catch(error){if(error instanceof Refusal)return fail(error.code,error.message,prior);throw error;}
}
export {renderVaultReport} from './vault-report.mjs';
