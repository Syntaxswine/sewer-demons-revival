/* Public individual records/query only; zero canonical travel ports or source crossings. */
import{readFileSync}from'node:fs';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
import{createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData,ROOM_BODY_PROFILE}from'sewer-demons-revival/room-library';
const DESIGN='assets/room-archetypes/catalogue-v17.json',FORM='basin.dry-tomb-islet',FILE='tools/art/room-archetypes/tomb_islet/public_query.mjs';
const argv=process.argv.slice(2),at=argv.indexOf('--commit'),commit=at<0?null:argv[at+1],need=(v,m)=>{if(!v)throw Error(m);},sha=b=>createHash('sha256').update(b).digest('hex'),git=(...a)=>execFileSync('git',a,{maxBuffer:32000000});
const bytes=p=>commit?git('show',commit+':'+p):readFileSync(p),read=p=>JSON.parse(bytes(p).toString('utf8'));
if(commit){need(/^[a-f0-9]{40}$/.test(commit)&&git('rev-parse','--verify',commit+'^{commit}').toString().trim()===commit,'Actual fixed producer');need(bytes(FILE).equals(readFileSync(new URL(import.meta.url))),'Fixed proof source differs');git('diff','--exit-code',commit,'--','source','packages','package.json','package-lock.json');}
const raw=read(DESIGN),old=read('assets/room-archetypes/catalogue-v16.json'),input=structuredClone(raw),selected=raw.archetypes.find(a=>a.archetypeId===FORM);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Raw null fixed');
let normalization;
if(commit){input.evidence.authoringCommit=commit;normalization={path:'/evidence/authoringCommit',from:null,to:commit,policy:'Only actual fixed producer identity; raw bytes untouched.'};}
else{input.evidence={kind:'test-only',label:'Detached precommit dry-islet query, not accepted authoring',authoringCommit:null};normalization={path:'/evidence',from:raw.evidence,to:input.evidence,policy:'Explicit detached TEST-ONLY precommit evidence;no guessed SHA.'};}
const geometry=Object.fromEntries(raw.archetypes.map(a=>[a.geometryRef.path,bytes(a.geometryRef.path)]));
let refusal;try{createRoomLibrary(raw,geometry);}catch(e){refusal=e.code;}need(refusal==='AUTHORING_COMMIT_REQUIRED','Raw null authoring must refuse');
for(const a of old.archetypes)need(JSON.stringify(raw.archetypes.find(x=>x.archetypeId===a.archetypeId))===JSON.stringify(a),'Old template changed');
for(const b of old.contentBindings.filter(x=>x.contentId!=='TheTombIsland'))need(JSON.stringify(raw.contentBindings.find(x=>x.contentId===b.contentId))===JSON.stringify(b),'Other binding changed');
const library=createRoomLibrary(input,geometry),serialized=JSON.stringify(library);need(JSON.stringify(validateRoomLibrary(JSON.parse(serialized)))===serialized,'Complete restore');
need(library.design.archetypes.length===20&&library.design.contentBindings.filter(b=>b.status==='archetype').length===21,'20 forms/21roots');
const binding=library.design.contentBindings.find(b=>b.contentId==='TheTombIsland');need(binding.physicalLocationId==='TheTombIsland'&&binding.portBindings.length===0&&selected.ports.length===0,'Zero travel bindings');
const sourceExits=library.sourceLedger.sourceExits.filter(e=>e.fromContentId==='TheTombIsland');
need(JSON.stringify(sourceExits.map(e=>e.toContentId))===JSON.stringify(['TheSunkenChapel','TheReliquary','TheReflectingHall']),'Three original source directions');
const supported=new Set(selected.anchors.filter(a=>a.supportId!==null).map(a=>a.anchorId));
function ready(local){need(local.ports.length===0,'Zero canonical port lanes');const paths=local.paths.filter(p=>supported.has(p.fromAnchorId)&&supported.has(p.toAnchorId));need(paths.length===20&&paths.every(p=>p.status==='checked'),'20 supported local body paths');return paths;}
const local=inspectRoomPaths(library,FORM),supportedPaths=ready(local),originalGeometry=JSON.parse(geometry[selected.geometryRef.path]);validateRoomGeometry(originalGeometry);
const rotate=(p,q)=>[{x:p.x,y:p.y,h:p.h},{x:-p.y,y:p.x,h:p.h},{x:-p.x,y:-p.y,h:p.h},{x:p.y,y:-p.x,h:p.h}][q];
const move=(p,q)=>{const a=rotate(p,q);return{x:a.x+12,y:a.y+10,h:a.h+2};};
function box(b,q){const ps=[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.h,b.max.h].map(h=>move({x,y,h},q))));return{min:Object.fromEntries(['x','y','h'].map(k=>[k,Math.min(...ps.map(p=>p[k]))])),max:Object.fromEntries(['x','y','h'].map(k=>[k,Math.max(...ps.map(p=>p[k]))]))};}
const placements=[];
for(let q=0;q<4;q++){
 const g=structuredClone(originalGeometry);g.bounds=box(g.bounds,q);g.floors=g.floors.map(f=>({...f,surfaceH:f.surfaceH+2}));g.supports=g.supports.map(s=>({...s,surfaceH:s.surfaceH+2,bounds:box(s.bounds,q)}));g.blockers=g.blockers.map(b=>({...b,bounds:box(b.bounds,q)}));
 const a=structuredClone(selected);a.anchors=a.anchors.map(x=>({...x,position:move(x.position,q)}));a.reservedZones=a.reservedZones.map(z=>({...z,bounds:box(z.bounds,q)}));const gb=Buffer.from(JSON.stringify(g));a.geometryRef.sha256=sha(gb);
 const test=structuredClone(input);test.archetypes[test.archetypes.findIndex(a=>a.archetypeId===FORM)]=a;const derived=createRoomLibrary(test,{...geometry,[a.geometryRef.path]:gb}),evidence=inspectRoomPaths(derived,FORM);ready(evidence);
 need(validateRoomLibrary(JSON.parse(JSON.stringify(derived))).libraryId===derived.libraryId,'Transformed restore');
 for(const p of supportedPaths){const after=evidence.paths.find(x=>x.fromAnchorId===p.fromAnchorId&&x.toAnchorId===p.toAnchorId);need(JSON.stringify(after.points)===JSON.stringify(p.points.map(x=>move(x,q))),'Rigid path commute');}
 placements.push({quarterTurn:q,translationM:{x:12,y:10,h:2},scale:1,mirror:false,determinant:1,localFloorId:'floor.tomb.local',assemblyFloorId:null,nativeFloorId:null,derivedQueryDigest:sha(gb),fullLibraryRestored:true,local:evidence});
}
const negative=[];
function deny(name,mutate,files=geometry){const bad=structuredClone(input);mutate(bad);let e;try{createRoomLibrary(bad,files);}catch(error){e=error;}need(e,'Negative accepted '+name);negative.push({case:name,code:e.code});}
deny('Stale source binding to missing port',d=>d.contentBindings.find(b=>b.contentId==='TheTombIsland').portBindings.push({sourceExitId:'TheTombIsland:exit:0',portId:'not-a-canonical-port'}));
deny('Alias collapse into ReflectingHall',d=>d.contentBindings.find(b=>b.contentId==='TheTombIsland').physicalLocationId='TheReflectingHall');
deny('Populated corpse reserve',d=>d.archetypes.find(a=>a.archetypeId===FORM).reservedZones[0].contents.push('corpse'));
deny('Changed query hash',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256='0'.repeat(64));
const tooLow=structuredClone(originalGeometry);tooLow.bounds.max.h=1.74;const lowBytes=Buffer.from(JSON.stringify(tooLow));
deny('Physical low cap cannot contain body',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(lowBytes),{...geometry,[selected.geometryRef.path]:lowBytes});
const noSupport=structuredClone(originalGeometry);noSupport.supports=[];const noBytes=Buffer.from(JSON.stringify(noSupport));
deny('Finite support removed',d=>d.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(noBytes),{...geometry,[selected.geometryRef.path]:noBytes});
deny('False outer-rind water walk port',d=>d.archetypes.find(a=>a.archetypeId===FORM).ports.push({portId:'test-only.false-water-port',kind:'walk',position:{x:0,y:originalGeometry.bounds.min.y,h:0},normal:{x:0,y:-1},clearWidthM:1,clearHeightM:2.4,supportId:'support.central',approachAnchorId:'standing.near'}));
const bodyOnly=structuredClone(originalGeometry);bodyOnly.bounds.max.h=2.39;const bodyBytes=Buffer.from(JSON.stringify(bodyOnly));const bodyDesign=structuredClone(input);bodyDesign.archetypes.find(a=>a.archetypeId===FORM).geometryRef.sha256=sha(bodyBytes);ready(inspectRoomPaths(createRoomLibrary(bodyDesign,{...geometry,[selected.geometryRef.path]:bodyBytes}),FORM));
const result={result:'pass',scope:commit?'Fixed-producer public individual BODY query, zero canonical port lanes':'Detached precommit TEST-ONLY public BODY query, zero canonical port lanes',producerCommit:commit,rawDesign:{path:DESIGN,sha256:sha(bytes(DESIGN)),designDigest:digestRoomData(raw),authoringCommit:null},normalization,normalizedDesignDigest:digestRoomData(input),libraryId:library.libraryId,serializedCompleteLibrarySha256:sha(Buffer.from(serialized)),completeLibraryJsonRestore:true,rawNullAuthoringGateRefused:refusal,bodyProfile:ROOM_BODY_PROFILE,templates:20,distinctSourceRoots:21,canonicalArtEntries:library.sourceLedger.artReferences.length,originalDispositions:library.sourceLedger.passageDispositions.length,sourceLedgerDigest:digestRoomData(library.sourceLedger),allGeometryFiles:library.geometryFiles.map(f=>({path:f.path,sha256:f.sha256,bytes:Buffer.byteLength(f.utf8)})),sourceBinding:binding,sourceExitsRetained:sourceExits,supportedLocalBodyPaths:supportedPaths.length,local,placements,negativeCases:negative,canonicalTravelPorts:0,canonicalOwnSidePortLanes:0,bodyOnlyDomain239ControlAccepted:true,full1x24InteriorAndBoundaryEnvelopes:'Separate actual-mesh authoring evidence; NOT canonical port lanes or SDK motion.',constructionState:'bare dry islet before corpses/graves/lamp/crypt and water',guarantees:{waterSupportProved:false,causewayBuilt:false,effectsExecuted:false,afterContentsFitProved:false,sourceEntryBound:false,sharedWorldFloorProved:false,nativeProviderProved:false,renderConformanceProved:false,secondNativeSourceBuilt:false}};
console.log(JSON.stringify(result));
