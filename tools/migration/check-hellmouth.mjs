import {readFileSync} from 'node:fs';
import {hellmouthDefinition,hellmouthSelection} from '../../packages/hellmouth/definition.mjs';
import {digest} from '../../packages/campaign/data.mjs';
import {verifyHellmouthSources} from './hellmouth-sources.mjs';
const selected=hellmouthSelection.productionGeometry,sidecar=JSON.parse(readFileSync(selected.sidecar.path,'utf8'));
const meshes=verifyHellmouthSources(sidecar,path=>readFileSync(path));
if(digest([...meshes].sort())!==digest(selected.sourceMeshNames))throw Error('Changed source mesh identities');
for(const ref of hellmouthDefinition.sourceMeshRefs)for(const id of ref.sourceMeshIds)if(!meshes.has(id))throw Error(`Missing source mesh: ${id}`);
console.log('Accepted A2 source bytes, mesh references, sidecar and fixed query definition verified.');
