import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateCampaign} from '../../packages/campaign/index.mjs';
import {getReviewedRoomInput,validateReviewedRoomInput,assembleCampaignRooms,encodeRoomAssembly,decodeRoomAssembly,canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {hashBytes} from '../../packages/room-library/data.mjs';
import {actualShellEvidence} from './actual-shell.mjs';
assert.ok(process.argv.slice(2).every(a=>a==='--check'));const check=process.argv.includes('--check');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),prefix='source/room-library/evidence/a5-first';
const input=getReviewedRoomInput(),library=input.library,world=generateCampaign({seed:'c6-a5-world'}),shell=actualShellEvidence(library,'dry-masonry-vaulted-bay');
assert.equal(validateReviewedRoomInput(JSON.stringify(input)).inputId,input.inputId);
const candidates=Array.from({length:8},(_,i)=>assembleCampaignRooms({world,library,seed:'c6-a5-'+i})),assembly=candidates[0],context={world,library};
assert.ok(candidates.every(a=>a.instances.length===0&&a.routeBindings.every(r=>r.status!=='bound')));
const save=encodeRoomAssembly(assembly,context);assert.equal(encodeRoomAssembly(decodeRoomAssembly(save,context),context),save);
const texts={'input.json':canonicalRoomData(input)+'\n','library.json':canonicalRoomData(library)+'\n','world.json':canonicalRoomData(world)+'\n','assembly.json':save+'\n','local-shell.json':canonicalRoomData(shell)+'\n'};
const report={schemaVersion:1,profile:'c6-reviewed-a5-report-v1',scope:'reviewed-authoring-query-only',inputId:input.inputId,libraryId:library.libraryId,worldId:world.worldId,assemblyId:assembly.assemblyId,
  authoring:{commit:input.selection.artistCommit,tree:input.selection.artistTree,authority:input.selection.authority,files:input.originalFiles.map(({utf8,...ref})=>ref),normalizations:input.normalizations,
    originalDesignByteSHA256:input.originalFiles.find(f=>f.role==='design').source.sha256,normalizedDesignDigest:digestRoomData(library.design)},
  coverage:{sourcePlaces:library.design.contentBindings.length,sourceDispositions:library.sourceLedger.passageDispositions.length,sourceExits:library.sourceLedger.sourceExits.length,dynamicExits:library.sourceLedger.dynamicExits.length,
    materialProfiles:library.design.materialProfiles.length,relations:library.design.relations.length,bindingStatuses:library.design.contentBindings.reduce((r,b)=>(r[b.status]=(r[b.status]||0)+1,r),{})},
  localGeometry:{archetypeId:shell.archetypeId,queryUTF8Bytes:Buffer.byteLength(library.geometryFiles[0].utf8),supports:library.geometryFiles[0].geometry.supports.length,blockers:library.geometryFiles[0].geometry.blockers.length,
    localPaths:shell.local.paths.length,checkedLocalPaths:shell.local.paths.filter(p=>p.status==='checked').length,properRotations:shell.placements.length,checkedTransformedPaths:shell.placements.reduce((n,p)=>n+p.paths.length,0),
    sourceEntryBound:false,sourceCounterpartsCreated:false,nativeProviderProved:false},
  visualReferences:input.visualReferences.map(v=>({archetypeId:v.archetypeId,manifestRef:v.manifestRef,declaredFiles:v.manifest.files.length,scope:v.scope,visualFilesAdopted:false})),
  campaign:{instances:0,chunks:0,boundSourceRoutes:0,meaningfulPhysicalPlacementVariation:false,
    reason:'The only measured source root retains unresolved prototype/provider requirements and protected ChokedArch/control/near-far ordering without measured bundle witnesses.',
    candidates:candidates.map(a=>({seed:a.seed,assemblyId:a.assemblyId,instances:a.instances.length,boundRoutes:a.routeBindings.filter(r=>r.status==='bound').length})),
    perLevel:world.levels.map(l=>({levelId:l.levelId,sourcePlaces:l.places.length,boundPlaces:0,outgoing:assembly.routeBindings.filter(r=>l.places.some(p=>p.placeId===r.fromPlaceId)).reduce((r,b)=>(r[b.status]=(r[b.status]||0)+1,r),{})}))},
  limits:assembly.limits,guarantees:{allSourceLedgersRetained:true,allFortyRelationsRetained:true,localQueryEvidenceOnly:true,campaignPlacementProved:false,nativeProviderProved:false,renderedGeometryProved:false,authoredGameplayProved:false},
  limitations:['Local path points are shell-local query metres. Derived rotation placements are separate evidence, never source campaign rooms.',
    'All original source/gated/story/dynamic/generated exits remain semantically retained and physically unbound here.',
    'Eight empty candidate identities differ by seed; no meaningful physical placement variation is claimed.',
    'Visual manifest bytes are pinned references; no glTF/material pixels or renderer conversion are adopted. A5 glTF frame differs from the protected Hellmouth kit.',
    'No installed SDK motion/provider-byte conformance, source entry/action/clock/RNG, rest, inventory, encounter or unique item behavior is executed.'],
  files:Object.entries(texts).map(([path,text])=>({path,bytes:Buffer.byteLength(text),sha256:hashBytes(text)}))};
texts['report.json']=JSON.stringify(report,null,2)+'\n';
for(const rel of ['source','source/room-library','source/room-library/evidence',prefix]){const full=join(root,rel);if(existsSync(full))assert.ok(lstatSync(full).isDirectory()&&!lstatSync(full).isSymbolicLink(),'Linked output ancestor refused.');}
for(const name of Object.keys(texts)){const full=join(root,prefix,name);if(existsSync(full)){const s=lstatSync(full);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1,'Linked/non-file output refused.');}}
if(!check)mkdirSync(join(root,prefix),{recursive:true});
for(const [name,text]of Object.entries(texts)){const file=join(root,prefix,name);if(check)assert.equal(readFileSync(file,'utf8'),text,'Evidence drift: '+name);else writeFileSync(file,text);}
console.log(JSON.stringify({inputId:input.inputId,libraryId:library.libraryId,assemblyId:assembly.assemblyId,reportSHA256:hashBytes(texts['report.json']),files:report.files,localPaths:report.localGeometry.checkedLocalPaths,transformedPaths:report.localGeometry.checkedTransformedPaths,campaignInstances:0,boundSourceRoutes:0,check}));
