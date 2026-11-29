// Exact public C6 schema entry at the accepted fd0 baseline; no private imports.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateRoomGeometry,canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../../..');
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(resolve(root,p))).digest('hex');
const need=(v,m)=>{if(!v)throw new Error(m);};
const index=read('assets/room-archetypes/catalogue-v2.json');
need(index.archetypes.length===3&&index.contentBindings.length===187&&index.materialProfiles.length===9,'Combined coverage mismatch');
const actual=[],refusals=[];
for(const form of index.archetypes){
 const ref=form.geometryRef;need(hash(ref.path)===ref.sha256,'Query file hash changed');
 const input=read(ref.path),before=JSON.stringify(input),g=validateRoomGeometry(input);
 need(g!==input&&Object.isFrozen(g)&&Object.isFrozen(g.supports)&&JSON.stringify(input)===before,'Not detached/frozen/quiet');
 actual.push({archetypeId:form.archetypeId,...ref,supports:g.supports.length,blockers:g.blockers.length});
 if(form.archetypeId==='dry-masonry-vaulted-bay')continue;
 for(const [name,change] of [
  ['missing-source',g=>{g.supports[0].sourceIds=['missing-source'];}],
  ['false-floor-height',g=>{g.supports[0].surfaceH+=.1;}],
  ['empty-supports',g=>{g.supports=[];}],
  ['zero-volume-blocker',g=>{g.blockers[0].bounds.max.h=g.blockers[0].bounds.min.h;}],
  ['outside-bounds',g=>{g.blockers[0].bounds.max.x=50;}],
 ]){
  const bad=structuredClone(input);change(bad);let error;
  try{validateRoomGeometry(bad);}catch(e){error=e;}
  need(error,'Public schema accepted '+name);refusals.push({archetypeId:form.archetypeId,case:name,code:error.code,path:error.path});
 }
 need(form.reservedZones.every(z=>z.contents.length===0),'Reserved contents supplied');
}
need(canonicalRoomData(index)===canonicalRoomData(structuredClone(index)),'Design canonical identity unstable');
const sourceFiles=['packages/room-library/index.mjs','packages/room-library/index.d.mts','packages/room-library/data.mjs','packages/room-library/geometry.mjs'];
const record={schemaVersion:1,profile:'service-cell-public-schema-check-v1',result:'pass',
 schemaCommit:'64bf7b604477cab02cc2fc391df6005d0a1998e5',assignmentCommit:'fd0f39b624e6e867fb1d356c68c971c7a9c0dcbc',
 publicApi:['validateRoomGeometry','canonicalRoomData','digestRoomData'],
 sourceHashPolicy:'reviewed-c6-code-crlf-to-lf-v1; original source/media and query byte hashes remain exact',
 schemaSources:sourceFiles.map(path=>({path,sha256:createHash('sha256').update(readFileSync(resolve(root,path),'utf8').replaceAll('\r\n','\n'),'utf8').digest('hex')})),
 actualGeometry:actual,publicNegativeCases:refusals,
 design:{path:'assets/room-archetypes/catalogue-v2.json',sha256:hash('assets/room-archetypes/catalogue-v2.json'),designDigest:digestRoomData(index),
  digestPolicy:'C6 canonicalRoomData sorted object keys / retained array order, separate from source catalogueDigest and future libraryId'},
 limits:['Public geometry/data schema at the pinned baseline, not full later library adoption or SDK motion.',
  'No provisional or private C6 assembly implementation is imported. Authoring checks and actual visual bytes are separate.']};
writeFileSync(resolve(root,'assets/room-archetypes/service-cell-modules-v1/c6-schema-check.json'),JSON.stringify(record,null,2)+'\n');
console.log(JSON.stringify({result:'pass',actualGeometries:actual.length,newProfilePublicNegatives:refusals.length,designDigest:record.design.designDigest}));
