import * as T from '@nautilus-engine/renderer/render-effects/three';
import {ROOT_TRANSFORM} from 'sewer-demons-revival/hellmouth';
import {CAMERA_PROFILE,cameraFrame} from './camera-math.mjs';
import {assembleStaticGltf} from './gltf.mjs';

export async function createHellmouthRenderer({canvas,assets,baseURL,signal}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'}),scene=new T.Scene(),camera=new T.PerspectiveCamera(CAMERA_PROFILE.verticalFovDeg,1,CAMERA_PROFILE.nearM,CAMERA_PROFILE.farM);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  scene.background=new T.Color(0x15120f);scene.add(new T.HemisphereLight(0xffe7c1,0x756556,2.5));const light=new T.DirectionalLight(0xffe3bc,2.4);light.position.set(-3,6,-2);scene.add(light);
  const textures=[],bitmaps=[],requests=[];let assembly=null,retired=false;
  const abort=()=>{if(signal?.aborted)throw Error('SCENE_PREPARATION_CANCELLED');};
  const dispose=()=>{if(retired)return;retired=true;assembly?.root.removeFromParent();assembly?.dispose();for(const t of textures)t.dispose();for(const b of bitmaps)b.close();renderer.dispose();renderer.forceContextLoss();scene.clear();};
  async function bytes(path) {
    abort();const entry=assets.files.find(file=>file.path===path);if(!entry)throw Error('UNSELECTED_SCENE_RESOURCE');
    const response=await fetch(new URL(path,baseURL),{signal,cache:'no-store'});if(!response.ok)throw Error('SCENE_RESOURCE_UNAVAILABLE');
    const data=await response.arrayBuffer();if(data.byteLength!==entry.bytes)throw Error('SCENE_RESOURCE_SIZE');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==entry.sha256)throw Error('SCENE_RESOURCE_IDENTITY');requests.push(path);abort();return data;
  }
  try {
    const modelPath='assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf',model=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bytes(modelPath))),folder='assets/rooms/hellmouth/';
    const buffers=await Promise.all(model.buffers.map(async b=>{if(!/^[A-Za-z0-9_.-]+\.bin$/.test(b.uri))throw Error('GLTF_BUFFER_URI');const data=await bytes(folder+b.uri);if(data.byteLength!==b.byteLength)throw Error('GLTF_BUFFER_SIZE');return data;}));
    const imageResults=await Promise.allSettled(model.images.map(async source=>{if(!/^materials\/[A-Za-z0-9_.-]+\.png$/.test(source.uri))throw Error('GLTF_IMAGE_URI');const data=await bytes(folder+source.uri);return createImageBitmap(new Blob([data],{type:'image/png'}));}));
    for(const result of imageResults)if(result.status==='fulfilled')bitmaps.push(result.value);
    const imageFailure=imageResults.find(result=>result.status==='rejected');if(imageFailure)throw imageFailure.reason;
    const images=imageResults.map(result=>result.value);
    for(const source of model.textures) {
      const texture=new T.Texture(images[source.source]),sampler=model.samplers[source.sampler]||{};textures.push(texture);
      texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
      const filters={9728:T.NearestFilter,9729:T.LinearFilter,9984:T.NearestMipmapNearestFilter,9985:T.LinearMipmapNearestFilter,9986:T.NearestMipmapLinearFilter,9987:T.LinearMipmapLinearFilter},wraps={33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping,10497:T.RepeatWrapping};
      texture.magFilter=filters[sampler.magFilter]??T.LinearFilter;texture.minFilter=filters[sampler.minFilter]??T.LinearMipmapLinearFilter;texture.wrapS=wraps[sampler.wrapS]??T.RepeatWrapping;texture.wrapT=wraps[sampler.wrapT]??T.RepeatWrapping;
      texture.generateMipmaps=!([T.LinearFilter,T.NearestFilter].includes(texture.minFilter));texture.needsUpdate=true;
    }
    abort();assembly=assembleStaticGltf(T,model,buffers,textures);
    // Authored glTF is already (art x,h,y); translate the loaded scene once.
    const translation=ROOT_TRANSFORM.translation;assembly.root.position.set(translation.x,translation.h,translation.y);scene.add(assembly.root);
    return Object.freeze({
      draw(queryPosition,look) {
        if(retired)return;const rect=canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height),ratio=Math.min(canvas.ownerDocument.defaultView.devicePixelRatio||1,1.5);
        if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
        if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(width,height,false);
        camera.aspect=width/height;camera.updateProjectionMatrix();const frame=cameraFrame(queryPosition,look);camera.position.set(frame.eye.x,frame.eye.y,frame.eye.z);camera.lookAt(frame.target.x,frame.target.y,frame.target.z);renderer.render(scene,camera);
      },
      inspect:()=>({threeRevision:T.REVISION,meshes:assembly.meshCount,nodes:assembly.nodeCount,requests:[...requests],gulletShadowMeshes:assembly.shadowMeshes,clearanceShellInstances:assembly.clearanceShellInstances,frame:'query-world-three-x-h-y',sceneTranslation:{x:8,y:4,z:8},projection:{fov:camera.fov,aspect:camera.aspect,near:camera.near,eyeHeightM:CAMERA_PROFILE.eyeHeightM},drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
      dispose
    });
  } catch(error) {dispose();throw error;}
}
