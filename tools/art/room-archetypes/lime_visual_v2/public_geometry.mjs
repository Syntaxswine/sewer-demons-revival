// Public geometry shape boundary only; no installed, source-entry or catalogue change.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {validateRoomGeometry} from 'sewer-demons-revival/room-library';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../../..');
const path='assets/room-archetypes/lime-vault-visual-v2/populated-query-overlay.json';
const raw=readFileSync(resolve(root,path));const input=JSON.parse(raw);
const before=JSON.stringify(input),g=validateRoomGeometry(input);
if(JSON.stringify(input)!==before||g===input||!Object.isFrozen(g))throw new Error('Public geometry input must remain detached/frozen');
const refusals=[];
for(const [name,mutate] of [
 ['missing-mesh-source',x=>{x.blockers.at(-1).sourceIds=['not-a-mesh'];}],
 ['invented-support-height',x=>{x.supports[0].surfaceH=.1;}],
 ['outside-query-bounds',x=>{x.blockers.at(-1).bounds.max.x=40;}],
 ['zero-volume-content-blocker',x=>{x.blockers.at(-1).bounds.max.h=x.blockers.at(-1).bounds.min.h;}]
]){
 const x=structuredClone(input);mutate(x);let error;try{validateRoomGeometry(x);}catch(e){error=e;}
 if(!error)throw new Error('Public negative accepted '+name);
 refusals.push({case:name,result:'refused',code:error.code,path:error.path});
}
const report={result:'pass',scope:'Separate populated-room geometry shape; new study overlay only; canonical empty geometry and all catalogues unchanged',
publicApi:'validateRoomGeometry',overlay:{path,sha256:createHash('sha256').update(raw).digest('hex')},
supports:g.supports.length,blockers:g.blockers.length,sourceElements:g.sourceElements.length,
negativeCases:refusals,libraryCandidateCreated:false,nativeProviderProved:false,sourceEntryBound:false,
limits:['Body/full-lane proof is separately actual-mesh-backed in clearance-report.json.','No new C6 schema or shared reservedZones contents. No runtime selector/package/engine change.']};
writeFileSync(resolve(root,'assets/room-archetypes/lime-vault-visual-v2/public-geometry-check.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));