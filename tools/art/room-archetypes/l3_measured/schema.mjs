// Public accepted C6 data/query API only. No assembler or private implementation imports.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateRoomGeometry,createRoomLibrary,validateRoomLibrary,inspectRoomPaths,digestRoomData} from 'sewer-demons-revival/room-library';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../../..');
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(resolve(root,p))).digest('hex');
const need=(v,m)=>{if(!v)throw new Error(m);};
const design=read('assets/room-archetypes/catalogue-v3.json');
const geometryFiles=Object.fromEntries(design.archetypes.map(a=>[a.geometryRef.path,readFileSync(resolve(root,a.geometryRef.path))]));
// An uncommitted authoring document cannot truthfully name its own future commit.
// Keep its bytes intact; use a declared TEST-ONLY validation copy until selection
// normalizes authoringCommit to the fixed producer, as the reviewed API requires.
need(design.evidence.kind==='authored-candidate'&&design.evidence.authoringCommit===null,'Unexpected candidate identity');
const checkDesign=structuredClone(design);checkDesign.evidence={kind:'test-only',label:'Precommit data/query validation of actual Artist geometry; fixed authoring selection pending',authoringCommit:null};
const library=createRoomLibrary(checkDesign,geometryFiles),validated=validateRoomLibrary(library);
need(validated.libraryId===library.libraryId,'Detached library identity changed');
need(library.design.archetypes.length===6&&library.design.contentBindings.length===187&&library.design.materialProfiles.length===9,'Coverage changed');
need(library.sourceLedger.passageDispositions.length===245,'Source dispositions changed');
const actual=[],paths=[],negatives=[];
for(const form of design.archetypes){
  const input=read(form.geometryRef.path),g=validateRoomGeometry(input);
  need(hash(form.geometryRef.path)===form.geometryRef.sha256,'Query identity mismatch');
  actual.push({archetypeId:form.archetypeId,...form.geometryRef,supports:g.supports.length,blockers:g.blockers.length});
  if(!form.archetypeId.startsWith('old-drain.'))continue;
  const witness=inspectRoomPaths(library,form.archetypeId);
  need(witness.guarantees.nativeProviderProved===false&&witness.guarantees.sourceEntryBound===false,'Overclaimed local query');
  need(witness.ports.every(p=>p.ownSideLaneReady&&!p.isolatedPlaneBodyReady&&!p.sourceEntryBound),'Own-side lane/seam distinction failed');
  paths.push(witness);
  for(const [name,mutate] of [
    ['missing-source',g=>{g.supports[0].sourceIds=['not-a-mesh'];}],
    ['wrong-surface-height',g=>{g.supports[0].surfaceH=.1;}],
    ['zero-volume-blocker',g=>{g.blockers[0].bounds.max.h=g.blockers[0].bounds.min.h;}],
  ]){
    const bad=structuredClone(input);mutate(bad);let error;try{validateRoomGeometry(bad);}catch(e){error=e;}
    need(error,'Public schema accepted '+name);negatives.push({archetypeId:form.archetypeId,case:name,code:error.code,path:error.path});
  }
}
for(const [name,mutate] of [
 ['missing-low-port',d=>{d.contentBindings.find(b=>b.contentId==='TheChokedArch').portBindings.push({sourceExitId:'TheChokedArch:exit:2',portId:'port.low-squeeze'});}],
 ['populated-reservation',d=>{d.archetypes.find(a=>a.archetypeId==='old-drain.counterweight-side').reservedZones[0].contents=['machine'];}],
 ['source-gate-rewritten',d=>{d.catalogueDigest='0'.repeat(64);}],
]){
 const bad=structuredClone(checkDesign);mutate(bad);let error;try{createRoomLibrary(bad,geometryFiles);}catch(e){error=e;}
 need(error,'Public library accepted '+name);negatives.push({case:name,code:error.code,path:error.path});
}
const sources=['index.mjs','index.d.mts','data.mjs','geometry.mjs','library.mjs','local-paths.mjs'];
const record={schemaVersion:1,profile:'artist-l3-public-data-query-check-v1',result:'pass',assignmentCommit:'51f50427a67c72a691b3b47a241883081147122e',
 publicApi:['validateRoomGeometry','createRoomLibrary','validateRoomLibrary','inspectRoomPaths','digestRoomData'],
 testOnlyValidationLibraryId:library.libraryId,normalization:{path:'/evidence',from:design.evidence,to:checkDesign.evidence,scope:'validation copy only; original candidate bytes unchanged; not an authored-library adoption'},
 design:{path:'assets/room-archetypes/catalogue-v3.json',sha256:hash('assets/room-archetypes/catalogue-v3.json'),designDigest:digestRoomData(design)},
 digestPolicy:'C6 canonicalRoomData complete normalized design/geometry; source catalogueDigest remains the original content digest. Visual closure is separate.',
 sourceHashPolicy:'reviewed-code-crlf-to-lf-v1 only for source code; raw media/originals/query hashes stay exact',
 schemaSources:sources.map(name=>({path:'packages/room-library/'+name,sha256:createHash('sha256').update(readFileSync(resolve(root,'packages/room-library/'+name),'utf8').replaceAll('\r\n','\n'),'utf8').digest('hex')})),
 actualGeometry:actual,localPathEvidence:paths,publicRefusals:negatives,
 guarantees:{campaignAssemblyClaimed:false,nativeProviderProved:false,renderedGeometryProved:false,sourceEntryBound:false},
 limits:['Individual authored candidates through the fixed public C6 boundary, not a campaign bundle or runtime adoption.',
 'Local path diagnostics remain intact. Fine mesh/support/arrangement evidence is a separate Artist check; neither is installed SDK motion.']};
writeFileSync(resolve(root,'assets/room-archetypes/l3-measured-v1/public-query-check.json'),JSON.stringify(record,null,2)+'\n');
console.log(JSON.stringify({result:'pass',geometries:actual.length,sourcePlaces:library.sourceLedger.artReferences.length,dispositions:library.sourceLedger.passageDispositions.length,
 libraryId:library.libraryId,localPaths:paths.map(p=>({id:p.archetypeId,checked:p.paths.filter(x=>x.status==='checked').length,unbound:p.paths.filter(x=>x.status==='unbound').length,diagnostics:p.diagnostics.length})),negatives:negatives.length}));
