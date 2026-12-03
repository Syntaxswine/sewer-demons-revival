// Selected static glTF only. No extension, animation, skin, compression or generic importer.
import {requireThat as need} from './data.mjs';
import {resolveResource,requireRegistry} from './registry.mjs';
const components={SCALAR:1,VEC2:2,VEC3:3};
const index=(items,id)=>{need(Array.isArray(items)&&Number.isInteger(id)&&id>=0&&id<items.length,'WORKSHOP_GLTF_INDEX','Invalid glTF reference.');return items[id];};
export function accessorData(g,buffers,id) {
  const a=index(g.accessors,id),v=index(g.bufferViews,a.bufferView),buffer=index(buffers,v.buffer),size=components[a.type],width={5125:4,5126:4}[a.componentType],stride=v.byteStride??size*width;
  need(!a.sparse&&!a.normalized&&size&&width&&Number.isInteger(a.count)&&a.count>0&&a.count<=1_000_000,'WORKSHOP_GLTF_ACCESSOR','Unsupported glTF accessor.');
  const offset=(v.byteOffset??0)+(a.byteOffset??0),end=offset+(a.count-1)*stride+size*width;
  need(Number.isInteger(stride)&&stride>=size*width&&stride<=252&&Number.isInteger(offset)&&offset>=0&&Number.isInteger(v.byteLength)&&end<=buffer.byteLength&&end<=(v.byteOffset??0)+v.byteLength,'WORKSHOP_GLTF_RANGE','Accessor exceeds its selected buffer range.');
  const data=new (a.componentType===5126?Float32Array:Uint32Array)(a.count*size),view=new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength);
  for(let n=0;n<a.count;n++)for(let c=0;c<size;c++){const x=a.componentType===5126?view.getFloat32(offset+n*stride+c*4,true):view.getUint32(offset+n*stride+c*4,true);need(Number.isFinite(x),'WORKSHOP_GLTF_VALUE','Nonfinite mesh data.');data[n*size+c]=x;}
  return {data,size,count:a.count,componentType:a.componentType};
}
export function validateStaticGltf(g,buffers) {
  need(g&&typeof g==='object'&&['nodes','meshes','accessors','bufferViews','buffers','materials','scenes'].every(k=>Array.isArray(g[k])),'WORKSHOP_GLTF_PROFILE','Supply the complete selected static glTF collections.');
  need(g.asset?.version==='2.0'&&!g.extensionsRequired?.length&&!g.extensionsUsed?.length&&!g.skins?.length&&!g.animations?.length&&!g.cameras?.length,'WORKSHOP_GLTF_PROFILE','Only the selected static glTF subset is supported.');
  for(const [key,max] of Object.entries({nodes:1024,meshes:1024,accessors:8192,bufferViews:8192,buffers:4,images:32,textures:32,materials:32,scenes:4}))need(Array.isArray(g[key]??[])&&(g[key]?.length??0)<=max,'WORKSHOP_GLTF_BUDGET','Unsupported glTF collection.');
  need(!g.samplers?.length,'WORKSHOP_GLTF_SAMPLER','Only selected default glTF samplers are supported.');
  for(const t of g.textures??[])need(t.sampler===undefined&&!t.extensions&&index(g.images,t.source),'WORKSHOP_GLTF_TEXTURE','Unsupported texture/sampler.');
  for(const m of g.materials??[]){const p=m.pbrMetallicRoughness??{};need(!m.extensions&&!p.metallicRoughnessTexture&&!m.occlusionTexture&&!m.emissiveTexture&&(!m.alphaMode||m.alphaMode==='OPAQUE'),'WORKSHOP_GLTF_MATERIAL','Unsupported PBR material.');
    for(const t of [p.baseColorTexture,m.normalTexture].filter(Boolean))need((t.texCoord??0)===0&&!t.extensions&&index(g.textures,t.index),'WORKSHOP_GLTF_UV','Only native UV0 texture bindings are supported.');
  }
  const geometry=[];
  for(const mesh of g.meshes){need(!mesh.weights&&!mesh.extensions&&Array.isArray(mesh.primitives)&&mesh.primitives.length<=8,'WORKSHOP_GLTF_MESH','Unsupported mesh.');const primitives=[];
    for(const p of mesh.primitives){need((p.mode??4)===4&&!p.targets&&!p.extensions&&Object.keys(p.attributes).sort().join('|')==='NORMAL|POSITION|TEXCOORD_0','WORKSHOP_GLTF_PRIMITIVE','Only selected indexed triangles with positions, normals and UV0 are supported.');
      const position=accessorData(g,buffers,p.attributes.POSITION),normal=accessorData(g,buffers,p.attributes.NORMAL),uv=accessorData(g,buffers,p.attributes.TEXCOORD_0),indices=accessorData(g,buffers,p.indices);
      need(position.size===3&&normal.size===3&&uv.size===2&&indices.size===1&&position.componentType===5126&&normal.componentType===5126&&uv.componentType===5126&&indices.componentType===5125&&position.count===normal.count&&position.count===uv.count&&indices.count%3===0&&indices.data.every(i=>i<position.count),'WORKSHOP_GLTF_GEOMETRY','Invalid selected geometry streams.');index(g.materials,p.material);primitives.push({position,normal,uv,indices,material:p.material});
    }geometry.push(primitives);
  }
  const visited=new Set();function node(id,depth){need(depth<32&&!visited.has(id),'WORKSHOP_GLTF_NODE','Cyclic or reused scene node.');visited.add(id);const n=index(g.nodes,id);
    need(n.skin===undefined&&n.camera===undefined&&!n.weights&&!n.extensions,'WORKSHOP_GLTF_NODE','Unsupported node.');
    if(n.matrix)need(n.matrix.length===16&&n.matrix.every(Number.isFinite)&&!n.translation&&!n.rotation&&!n.scale,'WORKSHOP_GLTF_TRANSFORM','Invalid node matrix.');
    for(const [key,size] of [['translation',3],['rotation',4],['scale',3]])if(n[key])need(n[key].length===size&&n[key].every(Number.isFinite),'WORKSHOP_GLTF_TRANSFORM','Invalid node transform.');
    if(n.mesh!==undefined)index(g.meshes,n.mesh);for(const child of n.children??[])node(child,depth+1);
  }for(const id of index(g.scenes,g.scene??0).nodes)node(id,0);
  return {gltf:g,geometry,nodes:visited.size};
}
export async function loadWorkshopVisual(registry,definitionId,finish,{signal}={}) {
  requireRegistry(registry);const ref=registry.variant(definitionId,finish),entry=await registry.read(ref.path,signal),g=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(entry));
  const buffers=[];for(const b of g.buffers??[]){const data=await registry.read(resolveResource(ref.path,b.uri),signal);need(data.byteLength===b.byteLength,'WORKSHOP_GLTF_BUFFER','Declared buffer size differs.');buffers.push(data);}
  const decoded=validateStaticGltf(g,buffers),images=[];for(const image of g.images??[]){need(image.uri&&image.bufferView===undefined&&!image.extensions,'WORKSHOP_GLTF_IMAGE','Only selected external images are supported.');const path=resolveResource(ref.path,image.uri);images.push({path,bytes:await registry.read(path,signal)});}
  return {...decoded,images,definitionId,finish,entryPath:ref.path};
}
