// Deliberate exact-commit intake. Run only with an Architect-accepted art pin.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSidecar} from '../../packages/hellmouth/sidecar.mjs';
import {digest} from '../../packages/campaign/data.mjs';
import {verifyHellmouthSources} from './hellmouth-sources.mjs';
const pin=process.argv[process.argv.indexOf('--art-commit')+1];
if(!process.argv.includes('--art-commit')||!/^[a-f0-9]{40}$/.test(pin))throw Error('Supply --art-commit EXACT_ACCEPTED_COMMIT.');
const file='assets/rooms/hellmouth/traversal-v1.json',hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const object=path=>execFileSync('git',['show',`${pin}:${path}`],{maxBuffer:16_000_000,windowsHide:true});
const bytes=object(file),sidecar=JSON.parse(bytes),sha=hash(bytes);
const enableStairs=process.argv.includes('--enable-stairs');
if(hash(readFileSync(file))!==sha)throw Error('Working sidecar differs from the exact selected Git object.');
const meshes=verifyHellmouthSources(sidecar,object);
verifyHellmouthSources(sidecar,path=>readFileSync(path));
const definition=compileSidecar(sidecar,{sourceCommit:pin,sidecarSHA256:sha,enableStairs});
for(const ref of definition.sourceMeshRefs)for(const id of ref.sourceMeshIds)if(!meshes.has(id))throw Error(`Unknown source mesh: ${id}`);
const current=JSON.parse(readFileSync('source/hellmouth-selection.json','utf8'));
current.status=enableStairs?'C4 accepted final A2 authoring, including stairs; installed engine conformance is separately evidenced.':'C4 accepted early A2 flat authoring; stairs unavailable. Installed engine conformance is separately evidenced.';
current.productionGeometry={commit:pin,tree:execFileSync('git',['rev-parse',`${pin}^{tree}`],{encoding:'utf8',windowsHide:true}).trim(),acceptance:enableStairs?'Architect accepted final A2 authoring':'Architect accepted early flat authoring only',enableStairs,
  sidecar:{path:file,sha256:sha,bytes:bytes.length,recordDigest:digest(sidecar)},definitionDigest:digest(definition),
  sourceFiles:sidecar.sourceFiles,sourceMeshNames:[...meshes].sort(),rootTransform:definition.rootTransform,sceneComposition:definition.source.sceneComposition,pathNormalization:definition.source.pathNormalization,
  counts:{supports:sidecar.supports.length,blockers:sidecar.blockers.length,passages:sidecar.passages.length,enabledStairs:definition.stairRoutes.length,unavailableStairs:definition.unavailableStairs.length}};
writeFileSync('source/hellmouth-selection.json',JSON.stringify(current,null,2)+'\n');
console.log(JSON.stringify({selected:pin,sidecarSHA256:sha,definitionDigest:digest(definition),counts:current.productionGeometry.counts}));
