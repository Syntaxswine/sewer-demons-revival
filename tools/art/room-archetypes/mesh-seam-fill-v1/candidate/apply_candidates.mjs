// Public API consumer and explicit intent adapter only. No geometry algorithm.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import os from 'node:os';import {performance} from 'node:perf_hooks';
const [root,tool]=process.argv.slice(2),base='mesh-seam-fill-v1',s=path.join(root,'art-source/room-archetypes',base),a=path.join(root,'assets/room-archetypes',base,'candidate-v1');
const api=await import(pathToFileURL(path.join(tool,'packages/mesh-repair/index.mjs'))),{fixtureRequest}=await import(pathToFileURL(path.join(tool,'tools/mesh-repair/fixture-request.mjs')));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});const tmp=p+'.writing';fs.writeFileSync(tmp,api.encodeRepairValue(v)+'\n');fs.renameSync(tmp,p);};
const rows=[],timings=[];
function one(label,carrier,selection,nudge=null){
 const input=read(path.join(root,'assets/room-archetypes',base,'fixtures',carrier+'.preview-mesh.json')),data=read(path.join(s,'selections',selection+'.json')),sel=data.seams?data:{...data,seams:[data]};sel.lockedPositions??=input.positions.map((_,i)=>i);let mesh=input;const steps=[];
 for(const seam of (sel.completeExplicitOrder??sel.seams.map(s=>s.id)).map(id=>sel.seams.find(s=>s.id===id))){
  const locks=nudge?sel.lockedPositions.filter(x=>x!==nudge.selectedPosition):sel.lockedPositions;
  const req=fixtureRequest(mesh,seam,{lockedPositions:locks,nudge});
  const start=performance.now(),plan=api.planRepair(mesh,req),result=api.applyRepair(mesh,plan),elapsed=performance.now()-start;
  assert.deepEqual(api.restoreRepair(result),mesh);assert.deepEqual(api.validateRepairResult(result),result);
  if(!nudge)for(const k of ['positions','normals','uvs','corners','triangles'])assert.deepEqual(result.candidate[k].slice(0,mesh[k].length),mesh[k]);
  write(path.join(a,'results',label+'-'+seam.id+'.json'),result);steps.push({seam:seam.id,inputId:result.inputId,candidateId:result.candidateId,planId:plan.planId,resultId:result.resultId,...result.report});
  timings.push({label,seam:seam.id,planApplyMs:elapsed});mesh=result.candidate;
 }
 write(path.join(a,label+'.candidate.json'),mesh);rows.push({label,inputCarrier:carrier,inputVertices:input.positions.length,inputFaces:input.triangles.length,outputFaces:mesh.triangles.length,addedFaces:mesh.triangles.length-input.triangles.length,steps});
 return {input,sel,mesh};
}
one('bag-decoded','bag-production-decoded','bag-production-decoded');one('bag-production','bag-production-authoring','bag-production-authoring');one('bag-dense','bag-dense-authoring','bag-dense-authoring');
one('duct','bent-duct-original','bent-duct');
const nudge=read(path.join(s,'selections/bent-duct-nudge-request.json'));const dn=one('duct-nudged','bent-duct-original','bent-duct',nudge),neg=[];
for(const control of nudge.controls){
 const n={...nudge,...control};delete n.controls;const locks=dn.sel.lockedPositions.filter(x=>x!==nudge.selectedPosition);if(control.selectedPointLocked)locks.push(nudge.selectedPosition);
 const req=fixtureRequest(dn.input,dn.sel.seams[0],{lockedPositions:locks,nudge:n});let code;
 try{api.planRepair(dn.input,req);}catch(e){code=e.code;}
 assert.ok(code);neg.push({case:control.id,code,inputUnchanged:true});
}
write(path.join(a,'application-report.json'),{result:'pass',scope:'Actual public API + reviewed intent adapter; no SDK/presenter adoption',carriers:rows,nudgeControls:neg,entireMeshWatertightProved:false});
write(path.join(root,'tmp/mesh-seam-application-timing.json'),{node:process.version,cpu:os.cpus()[0].model,logicalCpus:os.cpus().length,platform:process.platform,measurements:timings,scope:'One measured plan+apply pass per selected request; validation/restore overhead excluded; no runtime benefit inferred'});
console.log(JSON.stringify(rows.map(x=>({carrier:x.label,addedFaces:x.addedFaces,moved:x.steps.reduce((n,s)=>n+s.movedPoints,0)}))));
