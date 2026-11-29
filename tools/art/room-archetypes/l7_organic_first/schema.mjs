import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData} from 'sewer-demons-revival/room-library';
const read=p=>JSON.parse(readFileSync(p,'utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),need=(x,m)=>{if(!x)throw new Error(m);};
const path='assets/room-archetypes/catalogue-v7.json',raw=read(path),input=structuredClone(raw);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Original raw-null authoring changed');
input.evidence={kind:'test-only',label:'Detached L7 first-organic data/query check; fixed producer normalization is separate',authoringCommit:null};
const files=Object.fromEntries(input.archetypes.map(a=>[a.geometryRef.path,readFileSync(a.geometryRef.path)])),lib=createRoomLibrary(input,files);
need(validateRoomLibrary(lib).libraryId===lib.libraryId,'Restore library identity differs');
const a=input.archetypes.find(a=>a.archetypeId==='organic.grown-bone-surgery-cell'),g=read(a.geometryRef.path);validateRoomGeometry(g);const local=inspectRoomPaths(lib,a.archetypeId);
need(local.paths.length===12&&local.paths.every(p=>p.status==='checked')&&local.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound),'First example local envelope/unmatched seam claim');
const negative=[];
for(const [name,change] of [['missing-source',x=>x.supports[0].sourceIds=['missing-mesh']],['false-height',x=>x.supports[0].surfaceH=.1],['flat-blocker',x=>x.blockers[0].bounds.max.h=x.blockers[0].bounds.min.h]]){
 const bad=structuredClone(g);change(bad);let error;try{validateRoomGeometry(bad);}catch(e){error=e;}need(error,'Schema accepted '+name);negative.push({case:name,code:error.code});
}
for(const [name,change] of [['invented-back-port',x=>x.contentBindings.find(b=>b.contentId==='TheSurgery').portBindings[0].portId='port.back'],['populated-reservation',x=>x.archetypes.find(a=>a.archetypeId==='organic.grown-bone-surgery-cell').reservedZones[0].contents.push('lamp')]]){
 const bad=structuredClone(input);change(bad);let error;try{createRoomLibrary(bad,files);}catch(e){error=e;}need(error,'Library accepted '+name);negative.push({case:name,code:error.code});
}
writeFileSync('assets/room-archetypes/organic-rib-kit-v1/public-query-check.json',JSON.stringify({result:'pass',scope:'detached test-only public individual data/query check',rawDesign:{path,sha256:hash(path),designDigest:digestRoomData(raw)},normalization:{path:'/evidence',from:raw.evidence,to:input.evidence},testOnlyLibraryId:lib.libraryId,canonicalEntries:lib.sourceLedger.artReferences.length,passageDispositions:lib.sourceLedger.passageDispositions.length,localPathEvidence:local,negativeCases:negative,measuredIndependentLocations:1,twoLocationReuseProved:false,nativeProviderProved:false,campaignBindingProved:false},null,2)+'\n');
console.log(JSON.stringify({result:'pass',forms:input.archetypes.length,firstExamplePaths:local.paths.length,negativeCases:negative.length}));
