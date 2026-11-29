
/* Public individual data/query evidence, never native motion or source-entry authority. */
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData,ROOM_BODY_PROFILE} from 'sewer-demons-revival/room-library';
const DESIGN='assets/room-archetypes/catalogue-v15.json',FORM='carnival.enclosed-fortune-velvet',FILE='tools/art/room-archetypes/fortune_teller/public_query.mjs';
const argv=process.argv.slice(2),i=argv.indexOf('--commit'),commit=i<0?null:argv[i+1];
const need=(v,m)=>{if(!v)throw Error(m);},sha=b=>createHash('sha256').update(b).digest('hex'),git=(...args)=>execFileSync('git',args,{maxBuffer:32000000});
const bytes=p=>commit?git('show',commit+':'+p):readFileSync(p),read=p=>JSON.parse(bytes(p).toString('utf8'));
if(commit){need(/^[a-f0-9]{40}$/.test(commit)&&git('rev-parse','--verify',commit+'^{commit}').toString().trim()===commit,'Actual fixed commit');need(bytes(FILE).equals(readFileSync(new URL(import.meta.url))),'Fixed proof source differs');git('diff','--exit-code',commit,'--','packages','source','package.json','package-lock.json');}
const raw=read(DESIGN),old=read('assets/room-archetypes/catalogue-v14.json'),input=structuredClone(raw),selected=raw.archetypes.find(a=>a.archetypeId===FORM);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Raw authoring/null remains exact');
let normalization;
if(commit){input.evidence.authoringCommit=commit;normalization={path:'/evidence/authoringCommit',from:null,to:commit,policy:'Only actual fixed producer identity; original raw bytes untouched.'};}
else{input.evidence={kind:'test-only',label:'Detached precommit FortuneTeller schema/query check, not accepted authoring',authoringCommit:null};normalization={path:'/evidence',from:raw.evidence,to:input.evidence,policy:'Explicit test-only precommit boundary; never a guessed producer.'};}
const geometry=Object.fromEntries(raw.archetypes.map(a=>[a.geometryRef.path,bytes(a.geometryRef.path)]));
let refusal;try{createRoomLibrary(raw,geometry);}catch(e){refusal=e.code;}need(refusal==='AUTHORING_COMMIT_REQUIRED','Authored gate must refuse raw/null');
for(const a of old.archetypes)need(JSON.stringify(raw.archetypes.find(x=>x.archetypeId===a.archetypeId))===JSON.stringify(a),'Old template changed');
for(const b of old.contentBindings.filter(x=>x.contentId!=='TheFortuneTeller'))need(JSON.stringify(raw.contentBindings.find(x=>x.contentId===b.contentId))===JSON.stringify(b),'Other source binding changed');
const library=createRoomLibrary(input,geometry),serialized=JSON.stringify(library),restore=validateRoomLibrary(JSON.parse(serialized));
need(JSON.stringify(restore)===serialized,'Complete library restore differs');need(library.design.archetypes.length===18&&library.design.contentBindings.filter(b=>b.status==='archetype').length===19,'18 forms /19 roots');
const group=library.design.contentBindings.find(b=>b.contentId==='TheFortuneTeller');
need(group.physicalLocationId==='TheFortuneTeller'&&JSON.stringify(group.portBindings)===JSON.stringify([{sourceExitId:'TheFortuneTeller:exit:0',portId:'port.public-flap'},{sourceExitId:'TheFortuneTeller:exit:1',portId:'port.public-flap'}]),'Source-specific binding scope');
for(const p of group.portBindings)need(library.sourceLedger.sourceExits.find(e=>e.exitId===p.sourceExitId)?.fromContentId==='TheFortuneTeller','Foreign source exit');
function ready(local){
 need(local.paths.length===20&&local.paths.every(p=>p.status==='checked'),'20 local ordinary paths');
 need(local.ports.length===1&&local.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound&&p.clearWidthM===1&&p.clearHeightM===2.4),'Declared full own-side lanes; unmatched exterior');
}
const local=inspectRoomPaths(library,FORM);ready(local);
for(const p of local.ports)need(JSON.stringify(p.sourceExitIds)===JSON.stringify(group.portBindings.filter(b=>b.portId===p.portId).map(b=>b.sourceExitId)),'Source/port scoping');
const originalGeometry=JSON.parse(geometry[selected.geometryRef.path]);validateRoomGeometry(originalGeometry);
const rotate=(p,q)=>[{x:p.x,y:p.y,h:p.h},{x:-p.y,y:p.x,h:p.h},{x:-p.x,y:-p.y,h:p.h},{x:p.y,y:-p.x,h:p.h}][q];
const move=(p,q)=>{const a=rotate(p,q);return{x:a.x+12,y:a.y+10,h:a.h+2};};
function box(b,q){const ps=[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.h,b.max.h].map(h=>move({x,y,h},q))));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...ps.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...ps.map(p=>p[k]))]))};}
const placements=[];
for(let q=0;q<4;q++){
 const g=structuredClone(originalGeometry);g.bounds=box(g.bounds,q);g.floors=g.floors.map(f=>({...f,surfaceH:f.surfaceH+2}));g.supports=g.supports.map(s=>({...s,surfaceH:s.surfaceH+2,bounds:box(s.bounds,q)}));g.blockers=g.blockers.map(b=>({...b,bounds:box(b.bounds,q)}));
 const a=structuredClone(selected);a.anchors=a.anchors.map(x=>({...x,position:move(x.position,q)}));a.ports=a.ports.map(p=>{const n=rotate({...p.normal,h:0},q);return{...p,position:move(p.position,q),normal:{x:n.x,y:n.y}};});a.reservedZones=a.reservedZones.map(z=>({...z,bounds:box(z.bounds,q)}));
 const rawg=Buffer.from(JSON.stringify(g));a.geometryRef.sha256=sha(rawg);const test=structuredClone(input);test.archetypes[test.archetypes.findIndex(a=>a.archetypeId===FORM)]=a;
 const derived=createRoomLibrary(test,{...geometry,[a.geometryRef.path]:rawg}),evidence=inspectRoomPaths(derived,FORM);ready(evidence);need(validateRoomLibrary(JSON.parse(JSON.stringify(derived))).libraryId===derived.libraryId,'Derived restore');
 for(const p of local.paths){const after=evidence.paths.find(x=>x.fromAnchorId===p.fromAnchorId&&x.toAnchorId===p.toAnchorId);need(JSON.stringify(after.points)===JSON.stringify(p.points.map(x=>move(x,q))),'Proper transform path does not commute');}
 placements.push({quarterTurn:q,translationM:{x:12,y:10,h:2},scale:1,mirror:false,determinant:1,localFloorId:'floor.fortune.local',assemblyFloorId:null,nativeFloorId:null,derivedQueryDigest:sha(rawg),fullLibraryRestored:true,scope:'Detached individual authoring/query comparison only; no assembly/world mapping.',local:evidence});
}
const negative=[];
function deny(name,mutate,files=geometry){const bad=structuredClone(input);mutate(bad);let error;try{createRoomLibrary(bad,files);}catch(e){error=e;}need(error,'Public negative accepted '+name);negative.push({case:name,code:error.code});}
deny('Foreign source exit',d=>d.contentBindings.find(b=>b.contentId==='TheFortuneTeller').portBindings[0].sourceExitId='TheQuietBooth:exit:0');
deny('Source alias collapse',d=>d.contentBindings.find(b=>b.contentId==='TheFortuneTeller').physicalLocationId='TheQuietBooth');
deny('Invented door source exit',d=>d.contentBindings.find(b=>b.contentId==='TheFortuneTeller').portBindings[0].sourceExitId='TheFortuneTeller:exit:2');
deny('Populated machine reservation',d=>d.archetypes.find(a=>a.archetypeId===FORM).reservedZones[0].contents.push('pump'));
deny('Changed query identity',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256='0'.repeat(64));
const thin=structuredClone(originalGeometry);thin.sourceElements.push({sourceId:'test-only.thin-overhead',kind:'construction'});thin.blockers.push({id:'test-only.thin-overhead',bounds:{min:{x:-.6,y:.013,h:2},max:{x:.6,y:.0131,h:2.1}},sourceIds:['test-only.thin-overhead']});
const thinBytes=Buffer.from(JSON.stringify(thin)),thinFiles={...geometry,[selected.geometryRef.path]:thinBytes},body=structuredClone(input),bf=body.archetypes.find(a=>a.archetypeId===FORM);bf.geometryRef.sha256=sha(thinBytes);bf.ports=bf.ports.map(p=>({...p,clearHeightM:1.75}));need(inspectRoomPaths(createRoomLibrary(body,thinFiles),FORM).paths.every(p=>p.status==='checked'),'Above-body control must be ordinary-body clear');
deny('Above ordinary body /below full2.4 lane',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(thinBytes),thinFiles);
const closed=structuredClone(originalGeometry);closed.sourceElements.push({sourceId:'test-only.closed-flap',kind:'construction'});closed.blockers.push({id:'test-only.closed-flap',bounds:{min:{x:-.75,y:.08,h:0},max:{x:.75,y:.115,h:2.52}},sourceIds:['test-only.closed-flap']});
const closedBytes=Buffer.from(JSON.stringify(closed));
deny('TEST-ONLY closed flap must refuse the canonical open lane',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(closedBytes),{...geometry,[selected.geometryRef.path]:closedBytes});
const cut=structuredClone(originalGeometry);cut.supports=[];const cutBytes=Buffer.from(JSON.stringify(cut));
deny('Missing finite support',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(cutBytes),{...geometry,[selected.geometryRef.path]:cutBytes});
const result={result:'pass',scope:commit?'Fixed-producer public individual data/query evidence only':'Detached precommit TEST-ONLY public individual proof',producerCommit:commit,rawDesign:{path:DESIGN,sha256:sha(bytes(DESIGN)),designDigest:digestRoomData(raw),authoringCommit:null},normalization,normalizedDesignDigest:digestRoomData(input),libraryId:library.libraryId,serializedCompleteLibrarySha256:sha(Buffer.from(serialized)),completeLibraryJsonRestore:true,rawNullAuthoringGateRefused:refusal,bodyProfile:ROOM_BODY_PROFILE,templates:18,distinctSourceRoots:19,canonicalArtEntries:library.sourceLedger.artReferences.length,originalDispositions:library.sourceLedger.passageDispositions.length,protectedRelations:42,sourceLedgerDigest:digestRoomData(library.sourceLedger),allGeometryFiles:library.geometryFiles.map(f=>({path:f.path,sha256:f.sha256,bytes:Buffer.byteLength(f.utf8)})),newCanonicalQueryBytes:bytes(selected.geometryRef.path).length,sourceBinding:group,local,placements,negativeCases:negative,ordinaryBodyClearButFullHeightLaneRefused:true,constructionState:'empty-withdrawn-movable-flap; closure unbuilt',guarantees:{closedFlapPassageProved:false,acousticAttenuationProved:false,clothPhysicsProved:false,effectsExecuted:false,contentsFitProved:false,sourceEntryBound:false,sharedWorldFloorProved:false,campaignPlacementProved:false,nativeProviderProved:false,renderConformanceProved:false,performanceProved:false}};
console.log(JSON.stringify(result));
