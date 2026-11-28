// Read-only visual-mesh diagnostic, not collision, navigation or a render.
// Uses the selected public Three entry and exact assembled browser artifact.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const site=resolve('dist/hellmouth-playtest'),qa=resolve('tmp/c5-qa'),audit=JSON.parse(readFileSync(site+'.audit.json'));
const url=pathToFileURL(site+'/'),T=await import(new URL(audit.imports['@nautilus-engine/renderer/render-effects/three'],url));
const {assembleStaticGltf}=await import(new URL('./game/apps/hellmouth-playtest/gltf.mjs',url));
const {cameraFrame}=await import(new URL('./game/apps/hellmouth-playtest/camera-math.mjs',url));
const folder='game/assets/rooms/hellmouth/',model=JSON.parse(Buffer.from(bytes(folder+'hellmouth-a2-layout-a.gltf')));
function bytes(path){const data=readFileSync(join(site,path)),entry=audit.files.find(f=>f.path===path);if(!entry||createHash('sha256').update(data).digest('hex')!==entry.sha256)throw Error('VIEW_ARTIFACT_IDENTITY');return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);}
const assembly=assembleStaticGltf(T,model,model.buffers.map(b=>bytes(folder+b.uri)),model.textures.map(()=>null));
assembly.root.position.set(8,4,8);assembly.root.updateMatrixWorld(true);
const manifestBytes=readFileSync(join(qa,'starts.json')),manifest=JSON.parse(manifestBytes),results=[];
if(manifest.productionPacketSHA256!==audit.siteSHA256)throw Error('VIEW_QA_PACKET_IDENTITY');
const viewIds=['rear-throat','top-landing','first-down-mid-route','first-down-arrived','return-down-mid-route','lower-safe-stop'];
try {
  for(const id of viewIds) {
    const start=manifest.starts.find(s=>s.id===id),frame=cameraFrame(start.pose.position,start.look),camera=new T.PerspectiveCamera(70,390/844,.04,80);
    camera.position.set(frame.eye.x,frame.eye.y,frame.eye.z);camera.lookAt(frame.target.x,frame.target.y,frame.target.z);camera.updateMatrixWorld(true);
    for(const fraction of [.3,.4,.5,.6,.7]) {
      const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(0,1-2*fraction),camera);
      const describe=hit=>hit?{distanceM:hit.distance,mesh:hit.object.name,sourceNode:hit.object.parent.userData.sourceNode,sourceName:hit.object.parent.name,material:hit.object.material.name,point:hit.point.toArray()}:null;
      const original=describe(ray.intersectObject(assembly.root,true)[0]),saved=[];
      assembly.root.traverse(object=>{if(object.isMesh&&!saved.some(s=>s.material===object.material)){saved.push({material:object.material,side:object.material.side});object.material.side=T.DoubleSide;}});
      const bothSides=describe(ray.intersectObject(assembly.root,true)[0]);for(const {material,side} of saved)material.side=side;
      results.push({start:id,screenX:.5,screenY:fraction,authoredSideHit:original,diagnosticBothSidesHit:bothSides});
    }
  }
  const report={kind:'sdr-read-only-view-rays',siteSHA256:audit.siteSHA256,sourceCommit:audit.sourceCommit,sourceDirty:audit.sourceDirty,qaManifestSHA256:createHash('sha256').update(manifestBytes).digest('hex'),
    viewInputs:viewIds.map(id=>{const start=manifest.starts.find(s=>s.id===id);return {id,pose:start.pose,look:start.look};}),projection:{width:390,height:844,fov:70,eyeHeightM:1.6,nearM:.04},
    scope:'Actual source mesh rays; no pixels, lighting, physics or altered production materials are certified. Double-side is a diagnostic only.',results};
  writeFileSync('tmp/c5-2-view-rays.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(results.map(r=>({start:r.start,y:r.screenY,authored:r.authoredSideHit?.sourceName||null,bothSides:r.diagnosticBothSidesHit?.sourceName||null})),null,2));
} finally {assembly.dispose();}
