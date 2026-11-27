import {createHash} from 'node:crypto';
// Reader may use immutable Git objects or the task-owned committed snapshot.
export function verifyHellmouthSources(sidecar,readBytes) {
  const meshes=new Set(),documents=new Map();
  for(const source of sidecar.sourceFiles) {
    const bytes=readBytes(source.path);
    if(createHash('sha256').update(bytes).digest('hex')!==source.sha256)throw Error(`Source identity mismatch: ${source.path}`);
    if(source.path.endsWith('.gltf')) {
      const gltf=JSON.parse(bytes);documents.set(source.path,gltf);
      for(const record of [...gltf.meshes,...gltf.nodes])if(record.name)meshes.add(record.name);
    }
  }
  const composition=sidecar.sceneComposition;
  if(composition) {
    const gltf=documents.get(composition.path);if(!gltf)throw Error('Missing active composed scene');
    const stack=[...gltf.scenes[gltf.scene||0].nodes],nodes=new Set(),active=new Map();
    while(stack.length) {
      const id=stack.pop();if(nodes.has(id))throw Error('A2 active node is attached more than once');nodes.add(id);
      const node=gltf.nodes[id];if(!node)throw Error('Missing composed node');stack.push(...(node.children||[]));
      if(node.mesh!==undefined) {const name=gltf.meshes[node.mesh]?.name;if(!name)throw Error('Unnamed active source mesh');active.set(name,(active.get(name)||0)+1);}
    }
    for(const id of composition.omittedAcceptedMeshIds)if(active.has(id))throw Error(`Suppressed mesh remains active: ${id}`);
    for(const id of composition.replacementMeshIds)if(active.get(id)!==1)throw Error(`Replacement must be active exactly once: ${id}`);
  }
  return meshes;
}
