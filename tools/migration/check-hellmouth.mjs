import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {hellmouthDefinition,hellmouthSelection} from '../../packages/hellmouth/definition.mjs';
import {digest} from '../../packages/campaign/data.mjs';
const selected=hellmouthSelection.productionGeometry,meshes=new Set();
for(const source of selected.sourceFiles) {
  const bytes=readFileSync(source.path);
  if(createHash('sha256').update(bytes).digest('hex')!==source.sha256)throw Error(`Changed accepted Hellmouth source: ${source.path}`);
  if(source.path.endsWith('.gltf')) {
    const gltf=JSON.parse(bytes);for(const mesh of [...gltf.meshes,...gltf.nodes])if(mesh.name)meshes.add(mesh.name);
  }
}
if(digest([...meshes].sort())!==digest(selected.sourceMeshNames))throw Error('Changed source mesh identities');
for(const ref of hellmouthDefinition.sourceMeshRefs)for(const id of ref.sourceMeshIds)if(!meshes.has(id))throw Error(`Missing source mesh: ${id}`);
console.log('Accepted A2 source bytes, mesh references, sidecar and fixed query definition verified.');
