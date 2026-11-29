import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRoomLibrary,validateRoomLibrary,inspectRoomPaths,validateRoomGeometry,digestRoomData} from 'sewer-demons-revival/room-library';
const read=p=>JSON.parse(readFileSync(p,'utf8')),hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),need=(x,m)=>{if(!x)throw new Error(m);};
const path='assets/room-archetypes/catalogue-v4.json',raw=read(path),input=structuredClone(raw);
need(raw.evidence.kind==='authored-candidate'&&raw.evidence.authoringCommit===null,'Original authoring identity changed');
input.evidence={kind:'test-only',label:'Detached precommit service-run data/query check; exact fixed producer selection remains separate',authoringCommit:null};
const files=Object.fromEntries(input.archetypes.map(a=>[a.geometryRef.path,readFileSync(a.geometryRef.path)]));
const lib=createRoomLibrary(input,files);need(validateRoomLibrary(lib).libraryId===lib.libraryId,'Validated library identity differs');
const local=[],negative=[];
for(const a of input.archetypes.filter(a=>a.archetypeId.startsWith('service-run.'))){
  const g=read(a.geometryRef.path);validateRoomGeometry(g);need(hash(a.geometryRef.path)===a.geometryRef.sha256,'Query hash differs');
  const e=inspectRoomPaths(lib,a.archetypeId);need(e.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound),'Own-side versus isolated seam claim');local.push(e);
  for(const [name,change] of [['missing-source',x=>x.supports[0].sourceIds=['not-a-mesh']],['false-height',x=>x.supports[0].surfaceH=.1],['flat-blocker',x=>x.blockers[0].bounds.max.h=x.blockers[0].bounds.min.h]]){
    const bad=structuredClone(g);change(bad);let err;try{validateRoomGeometry(bad);}catch(e){err=e;}need(err,'Schema accepted '+name);negative.push({archetypeId:a.archetypeId,case:name,code:err.code});
  }
}
for(const [name,change] of [['invented-shortcut-port',d=>d.contentBindings.find(b=>b.contentId==='TheLostConduit').portBindings.push({sourceExitId:'TheLostConduit:exit:0',portId:'port.shortcut'})],['populated-reservation',d=>d.archetypes.find(a=>a.archetypeId==='service-run.abandoned-barrel').reservedZones[0].contents.push('kit')]]){
 const bad=structuredClone(input);change(bad);let err;try{createRoomLibrary(bad,files);}catch(e){err=e;}need(err,'Library accepted '+name);negative.push({case:name,code:err.code});
}
const record={result:'pass',scope:'detached test-only individual public data/query proof',rawDesign:{path,sha256:hash(path),designDigest:digestRoomData(raw)},normalization:{path:'/evidence',from:raw.evidence,to:input.evidence},testOnlyLibraryId:lib.libraryId,canonicalEntries:lib.sourceLedger.artReferences.length,passageDispositions:lib.sourceLedger.passageDispositions.length,localPathEvidence:local,negativeCases:negative,nativeProviderProved:false,campaignBindingProved:false};
writeFileSync('assets/room-archetypes/passage-run-kit-v1/public-query-check.json',JSON.stringify(record,null,2)+'\n');console.log(JSON.stringify({result:'pass',forms:input.archetypes.length,local:local.map(p=>({id:p.archetypeId,checked:p.paths.filter(x=>x.status==='checked').length,unbound:p.paths.filter(x=>x.status==='unbound').length})),negativeCases:negative.length}));
