// Runs the actual reusable consumer against altered and missing geometry bytes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,renameSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
const [kitArg,manifestArg,outArg]=process.argv.slice(2),kit=resolve(kitArg),out=resolve(outArg);
const manifest=JSON.parse(readFileSync(join(kit,manifestArg),'utf8'));
const visual=manifest.components.find(c=>c.id==='lime-kit:floor').visual;
const path=join(kit,visual.path),gltf=JSON.parse(readFileSync(path,'utf8'));
const buffer=resolve(path,'..',gltf.buffers[0].uri),original=readFileSync(buffer),rows=[];
function run(name,code){
 const dir=join(out,name),p=spawnSync(process.execPath,['consume_full.mjs',kit,manifestArg,dir],{encoding:'utf8',timeout:30000});
 assert.equal(p.error,undefined);assert.equal(p.signal,null);
 if(code){assert.notEqual(p.status,0);assert.ok(p.stderr.includes(code),p.stderr);assert.equal(existsSync(join(dir,'report.json')),false);}
 else{assert.equal(p.status,0,p.stderr);assert.equal(JSON.parse(readFileSync(join(dir,'report.json'),'utf8')).resourceHashesVerified,true);}
 rows.push({case:name,expected:code||'pass',exitCode:p.status,noFalseSuccessReport:code?!existsSync(join(dir,'report.json')):null});
 return code?null:JSON.parse(readFileSync(join(dir,'report.json'),'utf8'));
}
const before=run('original-control');
try{
 const changed=Buffer.from(original);
 for(const mesh of gltf.meshes)for(const prim of mesh.primitives){
  const a=gltf.accessors[prim.attributes.POSITION],v=gltf.bufferViews[a.bufferView];
  assert.equal(a.componentType,5126);assert.equal(a.type,'VEC3');assert.equal(v.buffer,0);
  for(let i=0;i<a.count;i++){const off=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12);changed.writeFloatLE(changed.readFloatLE(off)+.25,off);}
 }
 writeFileSync(buffer,changed);run('positions-translated-quarter-metre','VISUAL_RESOURCE_HASH');
 const stale=join(out,'stale-success-report');mkdirSync(stale,{recursive:true});writeFileSync(join(stale,'report.json'),JSON.stringify(before));run('stale-success-report','VISUAL_RESOURCE_HASH');
 writeFileSync(buffer,original);renameSync(buffer,buffer+'.control-save');
 try{run('missing-floor-buffer','VISUAL_RESOURCE_MISSING');}finally{renameSync(buffer+'.control-save',buffer);}
}finally{writeFileSync(buffer,original);}
const after=run('restored-control');assert.equal(after.originalSceneId,before.originalSceneId);assert.deepEqual(after.definitionLocks,before.definitionLocks);
writeFileSync(join(out,'closure-controls.json'),JSON.stringify({result:'pass',actualConsumerInvoked:true,controls:rows,restoredBytesIdentical:readFileSync(buffer).equals(original),nativeSceneIdAndDefinitionLocksUnchanged:true,retainedHelpers:[]},null,2)+'\n');
console.log(JSON.stringify({result:'pass',controls:rows.length,refusals:3}));
