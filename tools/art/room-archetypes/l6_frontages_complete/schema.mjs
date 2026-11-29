import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData} from 'sewer-demons-revival/room-library';
const read=p=>JSON.parse(readFileSync(p,'utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),need=(x,m)=>{if(!x)throw new Error(m);};
const path='assets/room-archetypes/catalogue-v6.json',raw=read(path),input=structuredClone(raw);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Original raw-null authoring changed');
input.evidence={kind:'test-only',label:'Detached two-independent-frontage data/query check; fixed producer normalization is separate',authoringCommit:null};
const files=Object.fromEntries(input.archetypes.map(a=>[a.geometryRef.path,readFileSync(a.geometryRef.path)])),lib=createRoomLibrary(input,files);
need(input.archetypes.length===10&&validateRoomLibrary(lib).libraryId===lib.libraryId,'Form count/restore identity differs');
const ids=['frontage.closed-quiet-awning','frontage.open-lost-found-counter'];
const local=ids.map(id=>inspectRoomPaths(lib,id));
for(const p of local)need(p.paths.every(p=>p.status==='checked')&&p.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound),'Local envelope/unmatched seam claim');
need(local[0].paths.length===6&&local[1].paths.length===20,'Named local path count differs');
const binding=input.contentBindings.find(b=>b.contentId==='TheLostAndFound');
need(binding.portBindings.length===2&&new Set(binding.portBindings.map(b=>b.sourceExitId)).size===2&&binding.portBindings.every(b=>b.portId==='port.public-front'),'Distinct source exits/shared seam changed');
const form=input.archetypes.find(a=>a.archetypeId===ids[1]),g=read(form.geometryRef.path);validateRoomGeometry(g);const negative=[];
for(const [name,change] of [['missing-source',x=>x.supports[0].sourceIds=['missing-mesh']],['false-height',x=>x.supports[0].surfaceH=.1],['flat-blocker',x=>x.blockers[0].bounds.max.h=x.blockers[0].bounds.min.h]]){
 const bad=structuredClone(g);change(bad);let error;try{validateRoomGeometry(bad);}catch(e){error=e;}need(error,'Schema accepted '+name);negative.push({case:name,code:error.code});
}
for(const [name,change] of [['invented-back-port',x=>x.contentBindings.find(b=>b.contentId==='TheLostAndFound').portBindings[0].portId='port.back'],['populated-reservation',x=>x.archetypes.find(a=>a.archetypeId===ids[1]).reservedZones[0].contents.push('rope')]]){
 const bad=structuredClone(input);change(bad);let error;try{createRoomLibrary(bad,files);}catch(e){error=e;}need(error,'Library accepted '+name);negative.push({case:name,code:error.code});
}
// A syntactically valid unsupported staff anchor must fail the public local path check.
const bad=structuredClone(input),badForm=bad.archetypes.find(a=>a.archetypeId===ids[1]);
badForm.anchors.push({anchorId:'standing.staff-impossible',role:'standing',position:{x:0,y:.9,h:0},supportId:'support.customer-pad'});
let error;let refused=false;
try{const badLib=createRoomLibrary(bad,files);const paths=inspectRoomPaths(badLib,ids[1]);refused=paths.paths.some(p=>p.status!=='checked');}catch(e){error=e;refused=true;}
need(refused,'Unsupported staff standing was accepted');negative.push({case:'unsupported-staff-standing',code:error?.code??'UNCHECKED_LOCAL_PATH'});
writeFileSync('assets/room-archetypes/frontage-canopy-complete-v1/public-query-check.json',JSON.stringify({result:'pass',scope:'detached test-only public individual data/query checks; no assembly or native/source-entry permission',rawDesign:{path,sha256:hash(path),designDigest:digestRoomData(raw)},normalization:{path:'/evidence',from:raw.evidence,to:input.evidence},testOnlyLibraryId:lib.libraryId,canonicalEntries:lib.sourceLedger.artReferences.length,passageDispositions:lib.sourceLedger.passageDispositions.length,localPathEvidence:local,negativeCases:negative,measuredIndependentLocations:2,twoLocationComponentReuseProved:true,wholeFormReuseProved:false,nativeProviderProved:false,campaignBindingProved:false},null,2)+'\n');
console.log(JSON.stringify({result:'pass',forms:input.archetypes.length,localPaths:local.map(x=>x.paths.length),negativeCases:negative.length}));
