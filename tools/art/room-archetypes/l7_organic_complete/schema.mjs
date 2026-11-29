import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData} from 'sewer-demons-revival/room-library';
const read=p=>JSON.parse(readFileSync(p,'utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),need=(x,m)=>{if(!x)throw new Error(m);};
const path='assets/room-archetypes/catalogue-v8.json',raw=read(path),input=structuredClone(raw);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Raw-null original design changed');
input.evidence={kind:'test-only',label:'Detached two-independent-organic data/query check; actual producer normalization remains separate',authoringCommit:null};
const files=Object.fromEntries(input.archetypes.map(a=>[a.geometryRef.path,readFileSync(a.geometryRef.path)])),lib=createRoomLibrary(input,files);
need(input.archetypes.length===12&&validateRoomLibrary(lib).libraryId===lib.libraryId,'Form count/restore library identity differs');
const ids=['organic.grown-bone-surgery-cell','organic.inert-unfinished-cell'],local=ids.map(id=>inspectRoomPaths(lib,id));
for(const p of local)need(p.paths.every(p=>p.status==='checked')&&p.anchors.filter(a=>a.role==='standing'||a.role==='story').every(a=>a.bodyReady)&&p.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound),'Own-side/local path claims differ');
need(local[0].paths.length===12&&local[1].paths.length===20,'Named local directed path count differs');
const binding=input.contentBindings.find(b=>b.contentId==='TheStillborn');
need(JSON.stringify(binding.portBindings)===JSON.stringify([{sourceExitId:'TheStillborn:exit:0',portId:'port.cold-arch'},{sourceExitId:'TheStillborn:exit:1',portId:'port.cloaca-return'}]),'Distinct original destinations lost');
const form=input.archetypes.find(a=>a.archetypeId===ids[1]),g=read(form.geometryRef.path);validateRoomGeometry(g);const negative=[];
for(const [name,change] of [['missing-source',x=>x.supports[0].sourceIds=['missing-mesh']],['false-height',x=>x.supports[0].surfaceH=.1],['flat-blocker',x=>x.blockers[0].bounds.max.h=x.blockers[0].bounds.min.h]]){
 const bad=structuredClone(g);change(bad);let error;try{validateRoomGeometry(bad);}catch(e){error=e;}need(error,'Geometry schema accepted '+name);negative.push({case:name,code:error.code});
}
for(const [name,change] of [
 ['invented-valve-binding',x=>x.contentBindings.find(b=>b.contentId==='TheStillborn').portBindings[0].portId='port.valve'],
 ['populated-reservation',x=>x.archetypes.find(a=>a.archetypeId===ids[1]).reservedZones.push({zoneId:'fake.stock',role:'item-reserved',bounds:{min:{x:-.2,y:1,h:0},max:{x:.2,y:1.4,h:.5}},contents:['item']})],
 ['unmatched-exterior-standing',x=>x.archetypes.find(a=>a.archetypeId===ids[1]).anchors.push({anchorId:'standing.outside',role:'standing',position:{x:0,y:-.3,h:0},supportId:'support.centre'})]]){
 const bad=structuredClone(input);change(bad);let error;try{createRoomLibrary(bad,files);}catch(e){error=e;}need(error,'Library accepted '+name);negative.push({case:name,code:error.code});
}
writeFileSync('assets/room-archetypes/organic-rib-complete-v1/public-query-check.json',JSON.stringify({result:'pass',scope:'Detached test-only public individual data/query checks; no connected arrangement, SDK/provider or source-entry permission',rawDesign:{path,sha256:hash(path),designDigest:digestRoomData(raw)},normalization:{path:'/evidence',from:raw.evidence,to:input.evidence},testOnlyLibraryId:lib.libraryId,canonicalEntries:lib.sourceLedger.artReferences.length,passageDispositions:lib.sourceLedger.passageDispositions.length,localPathEvidence:local,negativeCases:negative,measuredIndependentLocations:2,twoLocationComponentReuseProved:true,wholeFormReuseProved:false,physicalConnectionBetweenProfilesProved:false,nativeProviderProved:false,campaignBindingProved:false},null,2)+'\n');
console.log(JSON.stringify({result:'pass',forms:input.archetypes.length,localPaths:local.map(x=>x.paths.length),negativeCases:negative.length}));
