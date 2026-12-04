// Re-run reviewed public geometry predicates on ACTUAL rounded export coordinates.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const [root,tool]=process.argv.slice(2),base='mesh-seam-fill-v1',a=path.join(root,'assets/room-archetypes',base),s=path.join(root,'art-source/room-archetypes',base),out=path.join(a,'candidate-v1');
const api=await import(pathToFileURL(path.join(tool,'packages/mesh-repair/index.mjs'))),{fixtureRequest}=await import(pathToFileURL(path.join(tool,'tools/mesh-repair/fixture-request.mjs'))),read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,v)=>fs.writeFileSync(p,api.encodeRepairValue(v)+'\n');
function decoded(file){const d=read(file),bs=d.buffers.map(b=>fs.readFileSync(path.resolve(path.dirname(file),b.uri)));function acc(i){const a=d.accessors[i],v=d.bufferViews[a.bufferView],n={VEC3:3,VEC2:2,SCALAR:1}[a.type],b=bs[v.buffer],off=(v.byteOffset??0)+(a.byteOffset??0);return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>a.componentType===5126?b.readFloatLE(off+4*(j*n+k)):b.readUInt32LE(off+4*(j*n+k))));}return {d,acc};}
function f32(m){m=structuredClone(m);for(const k of ['positions','normals','uvs'])m[k]=m[k].map(p=>p.map(Math.fround));return m;}
const rows=[];
for(const label of ['bag-decoded','duct','duct-nudged']){
 const bag=label==='bag-decoded',carrier=bag?'bag-production-decoded':'bent-duct-original',original=f32(read(path.join(a,'fixtures',carrier+'.preview-mesh.json'))),sel=read(path.join(s,'selections',(bag?'bag-production-decoded':'bent-duct')+'.json')),seams=bag?sel.completeExplicitOrder.map(id=>sel.seams.find(x=>x.id===id)):[sel];let mesh=original;const steps=[];
 for(const raw of seams){
  const seam=structuredClone(raw);for(const row of seam.newCornerAttributeScaffold)for(const side of ['A','B']){row['normal'+side]=row['normal'+side].map(Math.fround);row['uv'+side]=row['uv'+side].map(Math.fround);}
  let nudge=null,locks=original.positions.map((_,i)=>i);
  if(label==='duct-nudged'){nudge=read(path.join(s,'selections/bent-duct-nudge-request.json'));nudge.before=original.positions[nudge.selectedPosition];nudge.target=nudge.target.map(Math.fround);locks=locks.filter(x=>x!==nudge.selectedPosition);}
  const req=fixtureRequest(mesh,seam,{lockedPositions:locks,nudge}),plan=api.planRepair(mesh,req),result=api.applyRepair(mesh,plan);assert.deepEqual(api.restoreRepair(result),mesh);mesh=result.candidate;steps.push({seam:raw.id,planId:plan.planId,resultId:result.resultId,addedFaces:result.report.addedFaces,movedPoints:result.report.movedPoints,maximumDisplacementM:result.report.maximumDisplacementM,exactWork:result.report.work,newAndChangedFacesCheckedAgainstAllOriginals:plan.validation.newAndChangedFacesCheckedAgainstAllOriginals});
 }
 const {d,acc}=decoded(path.join(out,label+'.gltf')),p=d.meshes[0].primitives.at(-1),index=acc(p.indices).flat(),positions=acc(p.attributes.POSITION),normal=acc(p.attributes.NORMAL),uv=acc(p.attributes.TEXCOORD_0),expected=mesh.triangles.slice(original.triangles.length).flatMap(t=>t.corners.map(c=>mesh.corners[c]));
 assert.equal(index.length,expected.length);index.forEach((i,j)=>{const c=expected[j];assert.deepEqual(positions[i],mesh.positions[c.position]);assert.deepEqual(normal[i],mesh.normals[c.normal]);assert.deepEqual(uv[i],mesh.uvs[c.uv]);});
 rows.push({label,actualExportPatchCorners:index.length,actualExportFaces:index.length/3,steps,actualFloat32PredicatesPassed:true,exactRestore:true});
}
// Actual f32 rounding-collapse control: aliases do not authorize a vanished face.
const input=read(path.join(a,'fixtures/bent-duct-original.preview-mesh.json')),sel=read(path.join(s,'selections/bent-duct.json'));let control=structuredClone(input);for(const id of sel.selected.A.slice(1,-1))control.positions[id]=control.positions[sel.selected.A[0]].slice();
let refusal;try{api.planRepair(control,fixtureRequest(control,sel,{lockedPositions:control.positions.map((_,i)=>i)}));}catch(e){refusal=e.code;}assert.ok(refusal);
write(path.join(out,'export-validation.json'),{result:'pass',toolCommit:'31bdb9b2423d5118c8b02ca3c28e5babb2e8e98b',scope:'Actual decoded f32 coordinates/attributes replay through the reviewed public API; no export epsilon or remeshing',carriers:rows,control:{case:'constructed-collapsed-selected-lip',code:refusal},wholeMeshWatertightProved:false});console.log(JSON.stringify(rows.map(x=>({label:x.label,faces:x.actualExportFaces}))));
