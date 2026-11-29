// Repeatable pure C6.1 TEST-ONLY producer. Writes only four named owned files.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateCampaign,catalogue} from '../../packages/campaign/index.mjs';
import {createRoomLibrary,assembleCampaignRooms,encodeRoomAssembly,decodeRoomAssembly,canonicalRoomData} from 'sewer-demons-revival/room-library';
import {hashBytes} from '../../packages/room-library/data.mjs';
import {createTestOnlyCatalogue} from './test-only-catalogue.mjs';
assert.ok(process.argv.slice(2).every(v=>v==='--check'),'Only --check is supported.');
const check=process.argv.includes('--check'),root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const target=join(root,'source/room-library/fixtures/test-only-c6-1');
// No user-selected output and no recursive deletion. Refuse linked ancestors.
for(const dir of ['source','source/room-library','source/room-library/fixtures','source/room-library/fixtures/test-only-c6-1']){
  const path=join(root,dir);if(existsSync(path))assert.ok(lstatSync(path).isDirectory()&&!lstatSync(path).isSymbolicLink(),'Linked/non-directory artifact output refused.');
}
const f=createTestOnlyCatalogue(),world=generateCampaign({seed:'c6-fixture-world'}),library=createRoomLibrary(f.design,f.geometryFiles);
const assembly=assembleCampaignRooms({world,library,seed:'c6-fixture-assembly'}),inputs={world,library};
const save=encodeRoomAssembly(assembly,inputs);assert.equal(encodeRoomAssembly(decodeRoomAssembly(save,inputs),inputs),save);
const files={'world.json':canonicalRoomData(world)+'\n','library.json':canonicalRoomData(library)+'\n','assembly.json':save+'\n'};
const perLevel=world.levels.map(l=>({levelId:l.levelId,sourcePlaces:l.places.length,
  boundPlaces:assembly.placeBindings.filter(p=>l.places.some(s=>s.placeId===p.placeId)&&p.status==='bound').length,
  outgoing:assembly.routeBindings.filter(r=>l.places.some(p=>p.placeId===r.fromPlaceId)).reduce((out,r)=>(out[r.status]++,out),{bound:0,'co-located':0,'story-only':0,unbound:0})}));
const variations=Array.from({length:8},(_,i)=>{const a=assembleCampaignRooms({...inputs,seed:'variation-'+i});return {
  seed:a.seed,assemblyId:a.assemblyId,instances:a.instances.map(r=>({physicalLocationId:r.physicalLocationId,position:r.position,quarterTurn:r.quarterTurn})),boundRoutes:a.routeBindings.filter(r=>r.status==='bound').map(r=>r.routeId)};});
assert.ok(new Set(variations.map(v=>canonicalRoomData(v.instances))).size>=6);
const report={schemaVersion:1,profile:'c6-pure-fixture-report-v1',scope:'test-only',
  label:'Schema/source/assembly fixture only; these rectangles are not accepted A5 forms, a visual reconstruction or a playable campaign.',
  worldId:world.worldId,libraryId:library.libraryId,assemblyId:assembly.assemblyId,assemblerVersion:assembly.assemblerVersion,
  source:{catalogueDigest:world.contentDigest,sourceIndexId:library.sourceLedger.sourceIndexId,artSelectionCommit:library.sourceLedger.artSelectionCommit,
    selectedRefs:187,sourceDispositions:245,sourceExits:catalogue.exits.length,dynamicExits:library.sourceLedger.dynamicExits.length},
  geometry:{uniqueQueryFiles:library.geometryFiles.length,queryUTF8Bytes:library.geometryFiles.reduce((n,f)=>n+Buffer.byteLength(f.utf8),0),instances:assembly.instances.length,chunks:assembly.chunks.length,
    visualClosureAdopted:false,queryHashMeaning:'Only the strict query sidecar; rendered mesh/material closure needs separate selected hashes.'},
  pathMeaning:'Transformed assembly query metres {x,y,h}; first/last are the from/to story anchors. Bound paths stay in one declared chunk/common assembly floor, without executing source triggers.',
  work:assembly.diagnostics.find(d=>d.code==='ASSEMBLY_SCOPE').message,
  limits:assembly.limits,perLevel,variations,guarantees:assembly.guarantees,
  limitations:['No A5 geometry or complete visual closure is adopted.','No installed SDK/world/mover conformance proof yet.',
    'Internal paths are conservative square swept AABBs through declared standing anchors; unsupported paths can remain unbound.',
    'Only reversible same-level unconditional base-passage walking seams are eligible. Gated/effectful, story, dynamic and generated connectors remain unbound.',
    'Minimum source protected bundles and non-co-location spatial relations require separate measured evidence and remain unbound.',
    'No source entry/action/clock/RNG, encounter, combat/resource, item or complete campaign gameplay is executed.'],
  files:Object.entries(files).map(([path,text])=>({path,bytes:Buffer.byteLength(text),sha256:hashBytes(text)}))};
files['report.json']=JSON.stringify(report,null,2)+'\n';
if(!check)mkdirSync(target,{recursive:true});
for(const [name,text] of Object.entries(files)){
  const path=join(target,name);if(existsSync(path))assert.ok(lstatSync(path).isFile()&&!lstatSync(path).isSymbolicLink(),'Linked/non-file artifact refused.');
  if(check)assert.equal(readFileSync(path,'utf8'),text,'Fixture drift: '+name);else writeFileSync(path,text);
}
console.log(JSON.stringify({scope:report.scope,worldId:world.worldId,libraryId:library.libraryId,assemblyId:assembly.assemblyId,
  files:report.files,reportSHA256:hashBytes(files['report.json']),boundRoutes:assembly.routeBindings.filter(r=>r.status==='bound').length,checked:check}));
