/* Generic public query proof only. No SDK, source execution or private C6 import. */
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,digestRoomData,ROOM_BODY_PROFILE} from 'sewer-demons-revival/room-library';
const BASE='1b0f5ba032286c125a2c238d82f4c1e0a629d129',DESIGN='assets/room-archetypes/catalogue-v13.json',FORM='industrial.dry-cooling-store',DIR='art-source/room-archetypes/tallow-template-v1';
const argv=process.argv.slice(2),at=argv.indexOf('--commit'),commit=at<0?null:argv[at+1];
const need=(v,m)=>{if(!v)throw Error(m);},sha=b=>createHash('sha256').update(b).digest('hex');
const git=(...args)=>execFileSync('git',args,{maxBuffer:32000000}),bytes=p=>commit?git('show',commit+':'+p):readFileSync(p),read=p=>JSON.parse(bytes(p).toString('utf8'));
if(commit){need(/^[a-f0-9]{40}$/.test(commit)&&git('rev-parse','--verify',commit+'^{commit}').toString().trim()===commit,'Actual fixed commit required');need(bytes('tools/art/room-archetypes/tallow_template/public_query.mjs').equals(readFileSync(new URL(import.meta.url))),'Fixed proof source differs');git('diff','--exit-code',commit,'--','packages','source','package.json','package-lock.json');}
const raw=read(DESIGN),input=structuredClone(raw),experiment=read(DIR+'/experiment.json'),source=read(DIR+'/source-binding-evidence.json'),old=read('assets/room-archetypes/catalogue-v12.json');
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Raw authored/null must stay exact');
let normalization;
if(commit){input.evidence.authoringCommit=commit;normalization={path:'/evidence/authoringCommit',from:null,to:commit,policy:'Only this actual fixed producer identity; original raw bytes untouched.'};}
else{input.evidence={kind:'test-only',label:'Detached precommit empty-template boundary probe; not producer acceptance',authoringCommit:null};normalization={path:'/evidence',from:raw.evidence,to:input.evidence,policy:'Precommit test-only evidence, not authored acceptance; post-freeze uses only authoringCommit.'};}
const geometry=Object.fromEntries(raw.archetypes.map(a=>[a.geometryRef.path,bytes(a.geometryRef.path)]));
let refusal;try{createRoomLibrary(raw,geometry);}catch(e){refusal=e.code;}
need(refusal==='AUTHORING_COMMIT_REQUIRED','Raw authoring gate weakened');
const library=createRoomLibrary(input,geometry),serialized=JSON.stringify(library),restored=validateRoomLibrary(JSON.parse(serialized));
need(restored.libraryId===library.libraryId&&JSON.stringify(restored)===serialized,'Complete library restore differs');
need(library.design.archetypes.length===16&&library.design.contentBindings.filter(b=>b.status==='archetype').length===17,'16 templates /17 roots');
need(library.sourceLedger.artReferences.length===187&&library.sourceLedger.passageDispositions.length===245,'Source coverage');
need(library.design.relations.length===42,'Relations changed');
const selected=raw.archetypes.find(a=>a.archetypeId===FORM),donor=old.archetypes.find(a=>a.archetypeId===FORM);
for(const key of Object.keys(donor).filter(k=>!['revision','referenceContentIds'].includes(k)))need(JSON.stringify(selected[key])===JSON.stringify(donor[key]),'Physical field changed '+key);
const groups=source.sourceBindingGroups.map(g=>({contentId:g.contentId,physicalLocationId:g.physicalLocationId,portBindings:g.binding.portBindings,sourceScopedAssociations:g.sourceScopedAssociations}));
need(groups.length===2&&new Set(groups.map(g=>g.physicalLocationId)).size===2,'Distinct source roots');
for(const group of groups)for(const m of group.sourceScopedAssociations){
 const e=library.sourceLedger.sourceExits.find(e=>e.exitId===m.sourceExitId);
 need(e&&e.fromContentId===group.contentId&&e.targetPassageId===m.sourceTarget&&JSON.stringify(e)===JSON.stringify(m.sourceRow),'Per-content exit scope differs');
}
const local=inspectRoomPaths(library,FORM);
function ready(p){
 need(p.paths.length===20&&p.paths.every(x=>x.status==='checked'),'20 ordinary local body paths');
 need(p.ports.length===2&&p.ports.every(x=>x.ownSideLaneReady&&!x.isolatedPlaneBodyReady&&!x.sourceEntryBound&&x.clearWidthM===1&&x.clearHeightM===2.4),'Full own-side lanes or unmatched seams');
}
ready(local);
for(const p of local.ports){const expected=groups.flatMap(g=>g.portBindings.filter(m=>m.portId===p.portId).map(m=>m.sourceExitId)).sort();need(JSON.stringify(expected)===JSON.stringify(p.sourceExitIds),'Aggregate public port list differs');}
const rotate=(p,q)=>[{x:p.x,y:p.y,h:p.h},{x:-p.y,y:p.x,h:p.h},{x:-p.x,y:-p.y,h:p.h},{x:p.y,y:-p.x,h:p.h}][q];
const move=(p,t)=>{const a=rotate(p,t.quarterTurn);return{x:a.x+t.translationM.x,y:a.y+t.translationM.y,h:a.h+t.translationM.h};};
const corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.h,b.max.h].map(h=>({x,y,h}))));
const box=(b,t)=>{const points=corners(b).map(p=>move(p,t));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...points.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...points.map(p=>p[k]))]))};};
const originalGeometry=JSON.parse(geometry[selected.geometryRef.path].toString('utf8')),placements=[];
for(const t of experiment.placements){
 need([0,1,2,3].includes(t.quarterTurn)&&t.scale===1&&!t.mirror&&t.determinant===1&&t.assemblyFloorId===null&&t.nativeFloorId===null,'Rigid independent context');
 const g=structuredClone(originalGeometry);g.bounds=box(g.bounds,t);
 for(const f of g.floors)f.surfaceH+=t.translationM.h;
 for(const s of g.supports){s.surfaceH+=t.translationM.h;s.bounds=box(s.bounds,t);}
 for(const b of g.blockers)b.bounds=box(b.bounds,t);
 const a=structuredClone(selected);a.anchors=a.anchors.map(x=>({...x,position:move(x.position,t)}));a.ports=a.ports.map(x=>{const n=rotate({...x.normal,h:0},t.quarterTurn);return{...x,position:move(x.position,t),normal:{x:n.x,y:n.y}};});a.reservedZones=a.reservedZones.map(x=>({...x,bounds:box(x.bounds,t)}));
 const rawg=Buffer.from(JSON.stringify(g));a.geometryRef={...a.geometryRef,sha256:sha(rawg)};
 const test=structuredClone(input);test.archetypes[test.archetypes.findIndex(x=>x.archetypeId===FORM)]=a;
 const derived=createRoomLibrary(test,{...geometry,[a.geometryRef.path]:rawg}),evidence=inspectRoomPaths(derived,FORM);ready(evidence);
 need(validateRoomLibrary(JSON.parse(JSON.stringify(derived))).libraryId===derived.libraryId,'Derived full restore');
 for(const path of local.paths){const after=evidence.paths.find(p=>p.fromAnchorId===path.fromAnchorId&&p.toAnchorId===path.toAnchorId);need(JSON.stringify(after.points)===JSON.stringify(path.points.map(p=>move(p,t))),'Path does not commute with exact proper transform');}
 placements.push({...t,scope:'Independent detached query comparison; never a common assembly/world or native floor.',templateGeometrySha256:selected.geometryRef.sha256,derivedQueryDigest:sha(rawg),derivedQueryPersisted:false,sourceBindingGroup:groups.find(g=>g.contentId===t.contentId),publicEvidenceAssociationScope:'Aggregate source IDs for both shared-form content groups, retained explicitly below; not per-place native authority.',fullLibraryRestored:true,local:evidence});
}
const negative=[];
function deny(name,mutate,files=geometry){const bad=structuredClone(input);mutate(bad);let error;try{createRoomLibrary(bad,files);}catch(e){error=e;}need(error,'Public negative accepted '+name);negative.push({case:name,code:error.code});}
deny('Actual alias collapse',d=>d.contentBindings.find(b=>b.contentId==='TheTallowStore').physicalLocationId='TheCooling');
deny('Foreign Cooling source exit in Tallow',d=>d.contentBindings.find(b=>b.contentId==='TheTallowStore').portBindings[0].sourceExitId='TheCooling:exit:0');
deny('Invented donor-name source exit',d=>d.contentBindings.find(b=>b.contentId==='TheTallowStore').portBindings[0].sourceExitId='port.tallow-store');
deny('Materialized casks inside empty reservation',d=>d.archetypes.find(a=>a.archetypeId===FORM).reservedZones[0].contents.push('cask'));
deny('Invalid geometry identity',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256='0'.repeat(64));
const thin=structuredClone(originalGeometry);thin.sourceElements.push({sourceId:'test-only.thin-lane-overhang',kind:'construction'});thin.blockers.push({id:'test-only.thin-lane-overhang',bounds:{min:{x:-.6,y:.013,h:2},max:{x:.6,y:.0131,h:2.1}},sourceIds:['test-only.thin-lane-overhang']});
const thinBytes=Buffer.from(JSON.stringify(thin)),thinFiles={...geometry,[selected.geometryRef.path]:thinBytes},bodyOnly=structuredClone(input),bodyForm=bodyOnly.archetypes.find(a=>a.archetypeId===FORM);bodyForm.geometryRef.sha256=sha(thinBytes);bodyForm.ports=bodyForm.ports.map(p=>({...p,clearHeightM:1.75}));
const bodyLibrary=createRoomLibrary(bodyOnly,thinFiles);need(inspectRoomPaths(bodyLibrary,FORM).paths.every(p=>p.status==='checked'),'Above-body fixture must remain ordinary-body clear');
deny('Above 1.75m body but below declared 2.4m lane',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(thinBytes),thinFiles);
const cut=structuredClone(originalGeometry);cut.supports.find(s=>s.id==='support.centre').bounds.max.y=2.8;const cutBytes=Buffer.from(JSON.stringify(cut));
deny('Finite centre support removed under ordinary anchors',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(cutBytes),{...geometry,[selected.geometryRef.path]:cutBytes});
const fileBudget=Object.values(geometry).reduce((n,b)=>n+b.length,0);
const result={result:'pass',scope:commit?'Fixed-producer generic public library and independent authoring/query comparisons only':'Provisional precommit detached test-only generic query proof',producerCommit:commit,rawDesign:{path:DESIGN,sha256:sha(bytes(DESIGN)),designDigest:digestRoomData(raw),authoringCommit:null},normalization,normalizedDesignDigest:digestRoomData(input),libraryId:library.libraryId,serializedCompleteLibrarySha256:sha(Buffer.from(serialized)),completeLibraryJsonRestore:true,rawNullAuthoringGateRefused:refusal,bodyProfile:ROOM_BODY_PROFILE,templates:16,distinctSourceRoots:17,canonicalArtEntries:187,originalDispositions:245,protectedRelations:42,sourceLedgerDigest:digestRoomData(library.sourceLedger),oldGeometryFiles:library.geometryFiles.map(f=>({path:f.path,sha256:f.sha256,bytes:Buffer.byteLength(f.utf8)})),allExistingQueryBytes:fileBudget,newCanonicalQueryBytes:0,sourceBindingGroups:groups,publicAggregateAssociationPolicy:'inspectRoomPaths aggregates exits from BOTH source bindings sharing this template. This is the template report, not either place native route. Source groups stay separate and all source counterparts remain unbound.',local,placements,negativeCases:negative,ordinaryBodyClearButFullHeightLaneRefused:true,guarantees:{effectsExecuted:false,contentsFitProved:false,sourceEntryBound:false,sharedWorldFloorProved:false,campaignPlacementProved:false,nativeProviderProved:false,renderedTallowStoreProved:false,performanceProved:false}};
console.log(JSON.stringify(result));
