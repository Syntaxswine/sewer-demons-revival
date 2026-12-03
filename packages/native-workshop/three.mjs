import * as T from '@nautilus-engine/renderer/render-effects/three';
import {loadWorkshopVisual} from './gltf.mjs';
import {requireThat as need,freeze} from './data.mjs';

// Geometry is already authored in glTF(x,h,y); never reflect it a second time.
export function buildVisualTemplate(decoded,textures) {
  const owned=[],geometries=[];let disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;for(const resource of owned)resource.dispose();};
  try {
    const g=decoded.gltf,materials=g.materials.map(source=>{
      const p=source.pbrMetallicRoughness??{},factor=p.baseColorFactor??[1,1,1,1];
      need(factor.length===4&&factor.every(Number.isFinite),'WORKSHOP_GLTF_MATERIAL','Invalid base-colour factor.');
      const m=new T.MeshStandardMaterial({name:source.name??'',color:new T.Color().fromArray(factor),opacity:factor[3],metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,side:source.doubleSided?T.DoubleSide:T.FrontSide});owned.push(m);
      if(p.baseColorTexture)m.map=textures.get('colour:'+p.baseColorTexture.index);
      if(source.normalTexture){m.normalMap=textures.get('normal:'+source.normalTexture.index);const scale=source.normalTexture.scale??1;m.normalScale.set(scale,scale);}
      if(source.emissiveFactor)m.emissive.fromArray(source.emissiveFactor);return m;
    });
    for(const primitives of decoded.geometry){const rows=[];for(const p of primitives){const geometry=new T.BufferGeometry();owned.push(geometry);
      geometry.setAttribute('position',new T.BufferAttribute(p.position.data,3));geometry.setAttribute('normal',new T.BufferAttribute(p.normal.data,3));geometry.setAttribute('uv',new T.BufferAttribute(p.uv.data,2));geometry.setIndex(new T.BufferAttribute(p.indices.data,1));geometry.computeBoundingSphere();rows.push(geometry);
    }geometries.push(rows);}
    let meshCount=0;function node(id){const n=g.nodes[id],group=new T.Group();group.name=n.name??`node-${id}`;group.userData={sourceNode:id};
      if(n.matrix){group.matrix.fromArray(n.matrix);group.matrixAutoUpdate=false;}else{if(n.translation)group.position.fromArray(n.translation);if(n.rotation)group.quaternion.fromArray(n.rotation);if(n.scale)group.scale.fromArray(n.scale);}
      if(n.mesh!==undefined)for(const [i,p] of decoded.geometry[n.mesh].entries()){const mesh=new T.Mesh(geometries[n.mesh][i],materials[p.material]);mesh.name=group.name;group.add(mesh);meshCount++;}
      for(const child of n.children??[])group.add(node(child));return group;
    }
    const root=new T.Group();for(const id of g.scenes[g.scene??0].nodes)root.add(node(id));root.updateMatrixWorld(true);
    return {root,dispose,geometries,materials,meshCount,inspect:()=>({meshes:meshCount,geometries:owned.filter(x=>x.isBufferGeometry).length,materials:materials.length,entry:decoded.entryPath})};
  }catch(error){dispose();throw error;}
}
function placements(document) {
  const rows=[];function visit(xs,parent={x:0,y:0,h:0,quarterTurns:0}){for(const i of xs){const q=parent.quarterTurns,points=[[i.transform.x,i.transform.y],[-i.transform.y,i.transform.x],[-i.transform.x,-i.transform.y],[i.transform.y,-i.transform.x]][q];
    const transform={x:parent.x+points[0],y:parent.y+points[1],h:parent.h+i.transform.h,quarterTurns:(q+i.transform.quarterTurns)%4};rows.push({instance:i,transform});visit(i.children,transform);
  }}visit(document.instances);return rows;
}
export function setNativePlacement(group,transform,mountH=0){group.position.set(transform.x,transform.h+mountH,transform.y);group.rotation.set(0,-transform.quarterTurns*Math.PI/2,0);group.updateMatrixWorld(true);}

export function createWorkshopPresenter({viewport,registry,renderer:borrowedRenderer=null,onPick=()=>{},onStatus=()=>{}}) {
  need(viewport?.appendChild,'WORKSHOP_VIEWPORT','Supply the workshop viewport.');
  need(typeof globalThis.ResizeObserver==='function'&&typeof globalThis.requestAnimationFrame==='function'&&typeof globalThis.createImageBitmap==='function','WORKSHOP_BROWSER_CAPABILITIES','This presenter needs ResizeObserver, animation frames and bitmap decoding.');
  const renderer=borrowedRenderer??new T.WebGLRenderer({antialias:true,alpha:false}),canvas=renderer.domElement,ownsRenderer=!borrowedRenderer,previousParent=canvas.parentNode,previousNext=canvas.nextSibling;
  const borrowedState=borrowedRenderer?{pixelRatio:renderer.getPixelRatio(),size:renderer.getSize(new T.Vector2()),outputColorSpace:renderer.outputColorSpace,toneMapping:renderer.toneMapping,exposure:renderer.toneMappingExposure,aria:canvas.getAttribute('aria-label'),tabindex:canvas.getAttribute('tabindex')}:null;
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio??1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  viewport.appendChild(canvas);canvas.setAttribute('aria-label','Native parts 3D workspace. Drag to orbit; right-drag to pan; wheel to zoom.');canvas.tabIndex=0;
  const scene=new T.Scene();scene.background=new T.Color('#181c1c');const camera=new T.PerspectiveCamera(45,1,.05,150),target=new T.Vector3(6,1.2,6);
  const hemi=new T.HemisphereLight(0xd7e2df,0x37291d,2.1);scene.add(hemi);const key=new T.DirectionalLight(0xffe0bd,2.6);key.position.set(2,9,5);scene.add(key);const fill=new T.DirectionalLight(0xb9d6e0,1.2);fill.position.set(10,5,13);scene.add(fill);
  const grid=new T.GridHelper(24,24,0x8d9c94,0x454d4a);grid.position.set(8,.004,12);scene.add(grid);
  const axes=new T.AxesHelper(1);axes.position.set(4,.015,4);scene.add(axes);
  const templates=new Map(),texturePool=new Map(),liveLeases=new Set(),listeners=[],clay=new T.MeshStandardMaterial({color:0xb6b2a3,roughness:1,metalness:0});
  const originalMaterials=new WeakMap();let active=null,preview=null,mode='workspace',clayMode=false,closed=false,lost=false,frame=null,previewTicket=0,previewController=null,azimuth=.75,elevation=.62,distance=9,pointer=null;
  function listen(target,type,fn,options){target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options));}
  async function texture(image,role,signal){const id=image.path+'|'+role;let value=texturePool.get(id);if(value){value.refs++;return value;}
    need(!closed&&!signal?.aborted,'WORKSHOP_CANCELLED','Presentation was cancelled.');
    const bitmap=await createImageBitmap(new Blob([image.bytes],{type:'image/png'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if(closed||signal?.aborted){bitmap.close();throw Error('Presentation cancelled.');}
    value=texturePool.get(id);if(value){bitmap.close();value.refs++;return value;}
    const tex=new T.Texture(bitmap);tex.flipY=false;tex.colorSpace=role==='colour'?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    value={id,texture:tex,bitmap,refs:1};texturePool.set(id,value);return value;
  }
  function releaseTexture(value){if(--value.refs===0){texturePool.delete(value.id);value.texture.dispose();value.bitmap.close();}}
  async function acquire(definitionId,finish,signal){const id=definitionId+'|'+finish;let value=templates.get(id);if(value){value.refs++;return value;}
    const decoded=await loadWorkshopVisual(registry,definitionId,finish,{signal}),held=[],maps=new Map();let built;
    try{
      for(const material of decoded.gltf.materials){for(const [role,info] of [['colour',material.pbrMetallicRoughness?.baseColorTexture],['normal',material.normalTexture]])if(info&&!maps.has(role+':'+info.index)){
        const image=decoded.images[decoded.gltf.textures[info.index].source],lease=await texture(image,role,signal);held.push(lease);maps.set(role+':'+info.index,lease.texture);
      }}
      need(!closed&&!signal?.aborted,'WORKSHOP_CANCELLED','Presentation was cancelled.');built=buildVisualTemplate(decoded,maps);
      value=templates.get(id);if(value){built.dispose();held.forEach(releaseTexture);value.refs++;return value;}
      value={id,refs:1,built,held,decoded};templates.set(id,value);return value;
    }catch(error){built?.dispose();held.forEach(releaseTexture);throw error;}
  }
  function releaseTemplate(value){if(--value.refs===0){templates.delete(value.id);value.built.dispose();value.held.forEach(releaseTexture);}}
  function materials(root){root.traverse(node=>{if(node.isMesh){if(!originalMaterials.has(node))originalMaterials.set(node,node.material);node.material=clayMode?clay:originalMaterials.get(node);}});}
  function visibility(){if(active)active.root.visible=mode==='workspace';if(preview)preview.root.visible=mode==='preview';grid.visible=mode==='workspace';axes.visible=mode==='workspace';}
  async function prepare(candidate,{signal}={}) {
    need(!closed&&!lost,'WORKSHOP_CONTEXT','The renderer is closed or its graphics context is unavailable.');
    const root=new T.Group(),held=[];let retired=false,activated=false,prior=null;
    const lease={root,activate(){need(!closed&&!lost&&!retired,'WORKSHOP_CONTEXT','Cannot install this prepared scene.');prior=active;if(prior)scene.remove(prior.root);scene.add(root);active=lease;activated=true;visibility();},
      deactivate(){if(activated&&active===lease){scene.remove(root);active=prior;if(prior)scene.add(prior.root);visibility();activated=false;}},
      dispose(){if(retired)return;retired=true;if(active===lease)active=null;scene.remove(root);held.forEach(releaseTemplate);liveLeases.delete(lease);},
      inspect:()=>({instances:root.children.length,meshCount:root.children.reduce((n,child)=>{child.traverse(o=>{if(o.isMesh)n++;});return n;},0)})};
    try{for(const {instance:i,transform} of placements(candidate.document)){
      const value=await acquire(i.definition.id,candidate.choices[i.id],signal);held.push(value);const group=value.built.root.clone(true);group.userData={instanceId:i.id};group.traverse(o=>{o.userData={...o.userData,instanceId:i.id};});
      setNativePlacement(group,transform,i.parameters.mountH??0);materials(group);root.add(group);
    }need(!closed&&!lost&&!signal?.aborted,'WORKSHOP_CANCELLED','Presentation was cancelled.');liveLeases.add(lease);return lease;}catch(error){lease.dispose();throw error;}
  }
  function cameraPose(){const radius=distance*Math.cos(elevation);camera.position.set(target.x+radius*Math.sin(azimuth),target.y+distance*Math.sin(elevation),target.z+radius*Math.cos(azimuth));camera.lookAt(target);}
  function fit(root){const box=new T.Box3().setFromObject(root);if(box.isEmpty())return;box.getCenter(target);const size=box.getSize(new T.Vector3());distance=Math.max(2,Math.max(size.x,size.y,size.z)*1.8);cameraPose();}
  async function showPreview(definitionId,finish){const current=++previewTicket;previewController?.abort();const abort=new AbortController();previewController=abort;let value=null;
    try{value=await acquire(definitionId,finish,abort.signal);need(!closed&&current===previewTicket,'WORKSHOP_STALE_PREVIEW','A newer part preview was selected.');const root=value.built.root.clone(true);materials(root);const old=preview;preview={root,value};value=null;if(old){scene.remove(old.root);releaseTemplate(old.value);}scene.add(root);mode='preview';visibility();fit(root);return {ok:true};}
    catch(error){if(value)releaseTemplate(value);if(current===previewTicket&&!closed)onStatus('Preview refused: '+(typeof error.message==='string'?error.message:'unavailable asset'));return {ok:false};}
  }
  function cancelPreview(){++previewTicket;previewController?.abort();if(preview){scene.remove(preview.root);releaseTemplate(preview.value);preview=null;}mode='workspace';visibility();}
  function workspace(){mode='workspace';visibility();if(active)fit(active.root);}
  function roomView(origin){mode='workspace';visibility();target.set(6,1.85,origin==='neutral-storage-v2'?7:10);distance=origin==='neutral-storage-v2'?4:7;elevation=.035;azimuth=Math.PI;cameraPose();}
  function render(){if(closed||lost)return;cameraPose();renderer.render(scene,camera);frame=requestAnimationFrame(render);}
  function resize(){const r=viewport.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(viewport);resize();cameraPose();render();
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(canvas,'pointerdown',e=>{if(pointer)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.button===2};canvas.setPointerCapture(e.pointerId);});
  listen(canvas,'pointermove',e=>{if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;
    if(pointer.pan){target.x-=dx*distance*.0015;target.z-=dy*distance*.0015;}else{azimuth-=dx*.008;elevation=Math.max(.08,Math.min(1.45,elevation+dy*.008));}});
  listen(canvas,'pointerup',e=>{if(pointer?.id!==e.pointerId)return;const old=pointer;pointer=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(mode==='workspace'&&!old.pan&&Math.hypot(e.clientX-old.startX,e.clientY-old.startY)<5&&active){const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObject(active.root,true)[0];if(hit)onPick(hit.object.userData.instanceId);}});
  const cancel=()=>{if(pointer&&canvas.hasPointerCapture(pointer.id))canvas.releasePointerCapture(pointer.id);pointer=null;};listen(canvas,'pointercancel',cancel);listen(canvas,'lostpointercapture',()=>{pointer=null;});listen(globalThis,'blur',cancel);
  listen(canvas,'wheel',e=>{e.preventDefault();distance=Math.max(1.5,Math.min(60,distance*Math.exp(e.deltaY*.001)));},{passive:false});
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);onStatus('Graphics context lost. Accepted authored work is retained; edits wait for restoration.');});
  listen(canvas,'webglcontextrestored',()=>{if(closed)return;lost=false;onStatus('Graphics context restored.');render();});
  return Object.freeze({prepare,showPreview,cancelPreview,workspace,roomView,fit:()=>{if(active)fit(active.root);},
    setClay(value){clayMode=!!value;if(active)materials(active.root);if(preview)materials(preview.root);},
    inspect:()=>freeze({threeRevision:T.REVISION,closed,lost,mode,templates:templates.size,textures:texturePool.size,sceneLeases:liveLeases.size,listeners:listeners.length,renderLoop:!closed&&!lost,ownedRenderer:ownsRenderer,instances:active?.root.children.length??0,meshes:active?.inspect().meshCount??0,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
    dispose(){if(closed)return;closed=true;++previewTicket;previewController?.abort();cancel();cancelAnimationFrame(frame);observer.disconnect();listeners.splice(0).forEach(off=>off());for(const lease of [...liveLeases])lease.dispose();if(preview){scene.remove(preview.root);releaseTemplate(preview.value);preview=null;}
      grid.geometry.dispose();for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.dispose();axes.geometry.dispose();axes.material.dispose();clay.dispose();if(ownsRenderer){renderer.dispose();canvas.remove();}else{
        renderer.setPixelRatio(borrowedState.pixelRatio);renderer.setSize(borrowedState.size.x,borrowedState.size.y,false);renderer.outputColorSpace=borrowedState.outputColorSpace;renderer.toneMapping=borrowedState.toneMapping;renderer.toneMappingExposure=borrowedState.exposure;
        for(const [name,value] of [['aria-label',borrowedState.aria],['tabindex',borrowedState.tabindex]])if(value===null)canvas.removeAttribute(name);else canvas.setAttribute(name,value);
        if(previousParent)previousParent.insertBefore(canvas,previousNext?.parentNode===previousParent?previousNext:null);else canvas.remove();}}
  });
}
