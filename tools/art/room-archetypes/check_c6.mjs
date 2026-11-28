// Only the accepted public C6 entry point; no private geometry/validator imports.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {validateRoomGeometry,canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const json=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(resolve(root,p))).digest('hex');
const reviewedCodeSha=p=>createHash('sha256').update(readFileSync(resolve(root,p),'utf8').replaceAll('\r\n','\n'),'utf8').digest('hex');
const need=(ok,message)=>{if(!ok)throw new Error(message);};
const path='assets/room-archetypes/dry-masonry-vaulted-bay-v1/geometry.json';
const bytes=readFileSync(resolve(root,path),'utf8'),input=JSON.parse(bytes);
const before=JSON.stringify(input),g=validateRoomGeometry(input);
need(Object.isFrozen(g)&&Object.isFrozen(g.supports)&&JSON.stringify(input)===before,'Public validator did not detach/freeze quietly');
need(g!==input&&g.supports!==input.supports,'Validator retained mutable input');
const design=json('assets/room-archetypes/catalogue-v1.json');
need(design.archetypes.length===1&&design.contentBindings.length===187&&design.materialProfiles.length===9,'Actual design coverage drift');
need(design.archetypes[0].geometryRef.path===path&&design.archetypes[0].geometryRef.sha256===sha(path),'Geometry byte identity mismatch');
need(canonicalRoomData(design)===canonicalRoomData(JSON.parse(JSON.stringify(design))),'Canonical design instability');
const failures=[];
for(const [name,mutate] of [
  ['missing-source',x=>{x.supports[0].sourceIds=['does-not-exist'];}],
  ['invented-floor-height',x=>{x.supports[0].surfaceH=.05;}],
  ['empty-supports',x=>{x.supports=[];}],
  ['outside-bounds',x=>{x.blockers[0].bounds.max.x=40;}],
  ['negative-blocker-volume',x=>{x.blockers[0].bounds.max.h=x.blockers[0].bounds.min.h;}],
]){
  const altered=structuredClone(input);mutate(altered);let error;
  try{validateRoomGeometry(altered);}catch(e){error=e;}
  need(error,'Public validator accepted '+name);
  failures.push({case:name,result:'refused',code:error.code,path:error.path});
}
const sourceFiles=['packages/room-library/index.mjs','packages/room-library/data.mjs','packages/room-library/geometry.mjs','packages/room-library/index.d.mts'];
const report={schemaVersion:1,scope:'actual-A5-geometry public-schema validation only',
  publicSchemaCommit:'64bf7b604477cab02cc2fc391df6005d0a1998e5',acceptedSharedComponent:'a73728937b05481b62558c75ac212ebfc8f0792c',
  publicApi:['validateRoomGeometry','canonicalRoomData','digestRoomData'],
  schemaSourceHashPolicy:'reviewed-c6-code-crlf-to-lf-v1; geometry and original source/media byte identities are not normalized',
  schemaSources:sourceFiles.map(path=>({path,sha256:reviewedCodeSha(path)})),
  geometry:{path,sha256:sha(path),supports:g.supports.length,blockers:g.blockers.length,sourceElements:g.sourceElements.length},
  design:{path:'assets/room-archetypes/catalogue-v1.json',sha256:sha('assets/room-archetypes/catalogue-v1.json'),
    designDigest:digestRoomData(design),designDigestPolicy:'C6 canonicalRoomData sorted-object-keys/array-order v1 at fixed64bf7b6; separate from source catalogueDigest and future libraryId'},
  negativeCases:failures,
  limits:['C6 public API at this checkpoint validates geometry/data shape, not the full catalogue/archetype library.',
    'Artist source/mesh/clearance evidence is in authoring-check.json; no private C6 envelope helpers are imported.',
    'No installed SDK movement, complete assembly, provider, story execution or renderer claim.']};
writeFileSync(resolve(root,'assets/room-archetypes/dry-masonry-vaulted-bay-v1/c6-schema-check.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({result:'pass',publicShape:'room-aabb-flat-v1',supports:g.supports.length,blockers:g.blockers.length,negativeCases:failures.length,designDigest:report.design.designDigest}));
