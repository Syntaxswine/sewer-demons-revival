// Exact fixed-source IO adapter. Geometry algorithms remain in the public package.
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {decodeRepairValue,MESH_REPAIR_LIMITS} from 'sewer-demons-revival/mesh-repair';
export const FIXTURE_COMMIT='71885ba870ed486f353eb5a7a8ce9c732d7fa378';
export const SELECTION_SHA256='a573485431e4359ec3c2aec6ff76c65dc36df281fb6fe5011d16e8c2f3e914f6';
export const digest=b=>createHash('sha256').update(b).digest('hex');
export function treeCost(value){let nodes=0,depth=0;function visit(v,d){nodes++;depth=Math.max(depth,d);if(v&&typeof v==='object')for(const x of Object.values(v))visit(x,d+1);}visit(value,0);return{nodes,depth};}
export function loadFullInputs(folder=resolve(import.meta.dirname,'../../docs/mesh-repair/full')) {
 const root=realpathSync(folder);assert.equal(root,resolve(folder),'No fixture directory alias');const sourceCosts=[];
 function read(path,ref){assert.ok(path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!s.includes('\\')));const target=resolve(root,path);assert.ok(target.startsWith(root+sep));assert.equal(realpathSync(target),target);const stat=lstatSync(target);assert.ok(stat.isFile()&&!stat.isSymbolicLink());assert.ok(stat.size<=MESH_REPAIR_LIMITS.bytes);const bytes=readFileSync(target);assert.ok(bytes.length<=MESH_REPAIR_LIMITS.bytes);assert.equal(digest(bytes),ref.sha256,path);if(ref.bytes!==undefined)assert.equal(bytes.length,ref.bytes,path);const value=decodeRepairValue(bytes.toString('utf8'));sourceCosts.push({path,bytes:bytes.length,...treeCost(value)});return value;}
 const selection=read('selection.json',{sha256:SELECTION_SHA256});assert.equal(selection.artistCommit,FIXTURE_COMMIT);
 const bySource=new Map(selection.sources.map(ref=>[ref.sourcePath,{ref,value:read(ref.path,ref)}]));assert.equal(bySource.size,selection.sources.length);
 const manifest=bySource.get('assets/room-archetypes/mesh-seam-fill-v1/fixtures.manifest.json').value;
 const source=ref=>{const got=bySource.get(ref.path);assert.equal(got.ref.sha256,ref.sha256);assert.equal(got.ref.bytes,ref.bytes);return got.value;};
 return {selection,manifest,sourceCosts,bags:manifest.bagVariants.map(v=>({metadata:v,mesh:source(v.mesh),selection:source(v.selection)})),duct:{mesh:source(manifest.nonBag.mesh),selection:source(manifest.nonBag.selection),nudge:source(manifest.nonBag.nudgeRequest)}};
}
