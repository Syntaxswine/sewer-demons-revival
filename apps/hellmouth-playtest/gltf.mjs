// Bounded static glTF 2 adapter for the selected A1/A2 composition, not a
// universal model loader. Source bytes/transform/UVs remain unchanged.
const components={SCALAR:1,VEC2:2,VEC3:3};
const assert=(condition,code)=>{if(!condition)throw Error(code);};
const index=(items,value,code)=>{assert(Number.isInteger(value)&&value>=0&&value<items.length,code);return items[value];};
export function accessorData(gltf,buffers,id) {
  const accessor=index(gltf.accessors,id,'GLTF_ACCESSOR'),view=index(gltf.bufferViews,accessor.bufferView,'GLTF_BUFFER_VIEW');
  const buffer=index(buffers,view.buffer,'GLTF_BUFFER'),count=accessor.count,size=components[accessor.type],stride=view.byteStride||size*4;
  assert(!accessor.sparse&&!accessor.normalized&&[5125,5126].includes(accessor.componentType)&&size&&Number.isInteger(count)&&count>=0&&count<=1_000_000,'GLTF_ACCESSOR_PROFILE');
  const offset=(view.byteOffset||0)+(accessor.byteOffset||0),end=offset+(count?((count-1)*stride+size*4):0);
  assert(Number.isInteger(stride)&&stride>=size*4&&stride<=252&&Number.isInteger(offset)&&offset>=0&&end<=buffer.byteLength&&end<=(view.byteOffset||0)+view.byteLength,'GLTF_ACCESSOR_RANGE');
  const data=new (accessor.componentType===5126?Float32Array:Uint32Array)(count*size),reader=new DataView(buffer);
  for(let n=0;n<count;n++)for(let c=0;c<size;c++) {const value=accessor.componentType===5126?reader.getFloat32(offset+n*stride+c*4,true):reader.getUint32(offset+n*stride+c*4,true);assert(Number.isFinite(value),'GLTF_ACCESSOR_VALUE');data[n*size+c]=value;}
  return {data,size,count,componentType:accessor.componentType};
}
export function validateComposition(gltf) {
  assert(gltf.asset?.version==='2.0'&&!gltf.extensionsRequired?.length&&!gltf.extensionsUsed?.length&&!gltf.skins?.length&&!gltf.animations?.length,'GLTF_STATIC_PROFILE');
  for(const [name,max] of [['nodes',1024],['meshes',1024],['accessors',8192],['bufferViews',8192],['buffers',4],['images',4],['textures',4],['materials',32],['scenes',4]])assert(Array.isArray(gltf[name])&&gltf[name].length<=max,'GLTF_'+name.toUpperCase());
  assert(gltf.extras?.nativeA1Coordinates===true&&gltf.extras.omitAcceptedMeshIds?.join('|')==='gullet-shadow-shell'&&gltf.extras.replacementMeshIds?.join('|')==='a2-gullet-clearance-shell','GLTF_COMPOSITION');
  const omitted=gltf.nodes.filter(n=>n.name==='gullet-shadow-shell'),replacement=gltf.nodes.filter(n=>n.name==='a2-gullet-clearance-shell');
  assert(omitted.length===1&&omitted[0].mesh===undefined&&!omitted[0].children?.length&&replacement.length===1&&replacement[0].mesh!==undefined,'GLTF_ACTIVE_REPLACEMENT');
}
export function assembleStaticGltf(T,gltf,buffers,textures) {
  validateComposition(gltf);
  const resources=[],geometryCache=new Map(),seen=new Set();let meshCount=0,retired=false;
  const dispose=()=>{if(retired)return;retired=true;for(const resource of resources)resource.dispose();};
  try {
    const materials=gltf.materials.map(source=>{
      const pbr=source.pbrMetallicRoughness||{},color=pbr.baseColorFactor||[1,1,1,1],alpha=source.alphaMode||'OPAQUE';
      assert(color.length===4&&color.every(Number.isFinite)&&['OPAQUE','BLEND','MASK'].includes(alpha)&&!pbr.metallicRoughnessTexture&&!source.normalTexture&&!source.occlusionTexture&&!source.emissiveTexture&&!source.extensions,'GLTF_MATERIAL_PROFILE');
      const material=new T.MeshStandardMaterial({name:source.name||'',color:new T.Color().fromArray(color),opacity:color[3],metalness:pbr.metallicFactor??1,roughness:pbr.roughnessFactor??1,side:source.doubleSided?T.DoubleSide:T.FrontSide,transparent:alpha==='BLEND',depthWrite:alpha!=='BLEND',alphaTest:alpha==='MASK'?(source.alphaCutoff??.5):0});
      if(pbr.baseColorTexture){assert((pbr.baseColorTexture.texCoord||0)===0&&!pbr.baseColorTexture.extensions,'GLTF_UV_PROFILE');material.map=index(textures,pbr.baseColorTexture.index,'GLTF_TEXTURE');}
      if(source.emissiveFactor)material.emissive.fromArray(source.emissiveFactor);
      resources.push(material);return material;
    });
    function geometry(meshId,primitiveId,primitive) {
      const key=`${meshId}:${primitiveId}`;if(geometryCache.has(key))return geometryCache.get(key);
      assert((primitive.mode??4)===4&&!primitive.targets&&!primitive.extensions&&Object.keys(primitive.attributes).sort().join('|')==='NORMAL|POSITION|TEXCOORD_0','GLTF_PRIMITIVE_PROFILE');
      const position=accessorData(gltf,buffers,primitive.attributes.POSITION),normal=accessorData(gltf,buffers,primitive.attributes.NORMAL),uv=accessorData(gltf,buffers,primitive.attributes.TEXCOORD_0),indices=accessorData(gltf,buffers,primitive.indices);
      assert(position.size===3&&normal.size===3&&uv.size===2&&position.componentType===5126&&normal.componentType===5126&&uv.componentType===5126&&indices.componentType===5125&&indices.size===1&&position.count===normal.count&&position.count===uv.count&&indices.count%3===0&&indices.data.every(i=>i<position.count),'GLTF_GEOMETRY_PROFILE');
      const result=new T.BufferGeometry();resources.push(result);
      result.setAttribute('position',new T.BufferAttribute(position.data,3));result.setAttribute('normal',new T.BufferAttribute(normal.data,3));result.setAttribute('uv',new T.BufferAttribute(uv.data,2));result.setIndex(new T.BufferAttribute(indices.data,1));
      result.computeBoundingSphere();geometryCache.set(key,result);return result;
    }
    const vector=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(Number.isFinite);
    function node(id) {
      assert(!seen.has(id),'GLTF_NODE_REUSE');seen.add(id);const source=index(gltf.nodes,id,'GLTF_NODE'),group=new T.Group();
      assert(source.skin===undefined&&source.camera===undefined&&!source.weights&&!source.extensions,'GLTF_NODE_PROFILE');
      group.name=source.name||`node-${id}`;group.userData={sourceNode:id,sourceName:source.name||null};
      if(source.matrix){assert(vector(source.matrix,16)&&!source.translation&&!source.rotation&&!source.scale,'GLTF_MATRIX');group.matrix.fromArray(source.matrix);group.matrixAutoUpdate=false;}
      else {for(const [key,size,target] of [['translation',3,group.position],['rotation',4,group.quaternion],['scale',3,group.scale]])if(source[key]){assert(vector(source[key],size),'GLTF_TRANSFORM');target.fromArray(source[key]);}}
      if(source.mesh!==undefined) {
        const mesh=index(gltf.meshes,source.mesh,'GLTF_MESH');assert(!mesh.weights&&Array.isArray(mesh.primitives)&&mesh.primitives.length<=8,'GLTF_MESH_PROFILE');
        for(const [i,primitive] of mesh.primitives.entries()) {const child=new T.Mesh(geometry(source.mesh,i,primitive),index(materials,primitive.material,'GLTF_MATERIAL'));child.name=group.name;child.userData={sourceNode:id,sourceName:source.name||null};group.add(child);meshCount++;}
      }
      for(const child of source.children||[])group.add(node(child));return group;
    }
    const root=new T.Group();root.name='accepted-hellmouth-a2';
    for(const id of index(gltf.scenes,gltf.scene??0,'GLTF_SCENE').nodes)root.add(node(id));root.updateMatrixWorld(true);
    const activeMeshes=[...seen].map(id=>gltf.nodes[id]).filter(n=>n.mesh!==undefined),shadowMeshes=activeMeshes.filter(n=>n.name==='gullet-shadow-shell').length,clearanceShellInstances=activeMeshes.filter(n=>n.name==='a2-gullet-clearance-shell').length;
    assert(shadowMeshes===0&&clearanceShellInstances===1,'GLTF_REACHABLE_COMPOSITION');
    return {root,meshCount,nodeCount:seen.size,shadowMeshes,clearanceShellInstances,dispose};
  } catch(error) {dispose();throw error;}
}
