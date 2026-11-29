// Deliberate immutable-Git intake. No worker checkout, decoding or visual adoption.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashBytes,hashData} from '../../packages/room-library/data.mjs';
import {sourceIndexId} from '../../packages/room-library/index.mjs';
const args=process.argv.slice(2);assert.ok(args.every(a=>['--check','--verify-visual-files'].includes(a)));
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),check=args.includes('--check');
const commit='bdcf628a5d6ae8becfe19f4715a8c7baba001973',path='source/room-archetype-selection.json';
const git=spec=>execFileSync('git',['show',spec],{cwd:root,windowsHide:true,maxBuffer:8_000_000});
const selectorBytes=git(commit+':'+path),selector=JSON.parse(selectorBytes),artist=selector.artistCommit;
assert.equal(artist,'1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b');
assert.equal(execFileSync('git',['rev-parse',artist+'^{tree}'],{cwd:root,windowsHide:true,encoding:'utf8'}).trim(),selector.artistTree);
assert.equal(selector.counts.measuredForms,1);assert.equal(selector.counts.protectedRelations,40);
const prefix='source/room-library/reviewed-a5/',files=[],payloads=new Map();
function selected(role,ref,snapshotName,archetypeId){
  const bytes=role==='selection'?selectorBytes:git(artist+':'+ref.path);assert.equal(hashBytes(bytes),ref.sha256);
  const source={commit:role==='selection'?commit:artist,path:ref.path,sha256:ref.sha256};
  const record={role,...(archetypeId?{archetypeId}:{}),source,snapshotPath:prefix+snapshotName,bytes:bytes.length};files.push(record);payloads.set(record.snapshotPath,bytes);return bytes;
}
selected('selection',{path,sha256:hashBytes(selectorBytes)},'selection.json');
selected('design',selector.design,'design.json');
const references=[];let verifiedVisualFiles=0;
function reference(role,ref,archetypeId){const bytes=git(artist+':'+ref.path);assert.equal(hashBytes(bytes),ref.sha256);references.push({role,...(archetypeId?{archetypeId}:{}),source:{commit:artist,...ref},bytes:bytes.length});}
reference('source-art-ledger',selector.sourceArtLedger);
for(const a of selector.archetypes){
  selected('query',a.queryGeometry,a.archetypeId+'.geometry.json',a.archetypeId);
  const visual=JSON.parse(selected('visual-manifest',a.visualManifest,a.archetypeId+'.visual-manifest.json',a.archetypeId));
  assert.equal(visual.queryGeometry.sha256,a.queryGeometry.sha256);assert.equal(visual.archetypeId,a.archetypeId);
  reference('authoring-check',a.authoringCheck,a.archetypeId);reference('public-schema-check',a.publicSchemaCheck,a.archetypeId);
  if(args.includes('--verify-visual-files'))for(const f of visual.files){assert.equal(hashBytes(git(artist+':'+f.path)),f.sha256);verifiedVisualFiles++;}
}
const body={schemaVersion:1,profile:'room-reviewed-selection-v1',authority:{commit,path,sha256:hashBytes(selectorBytes)},artistCommit:artist,artistTree:selector.artistTree,sourceIndexId,
  files:files.sort((a,b)=>a.source.path<b.source.path?-1:1),evidenceReferences:references,
  normalizations:[{path:'/design/evidence/authoringCommit',from:null,to:artist,reason:'Bind the exact accepted authoring commit from the Architect selector after authoring; preserve original design bytes.'}],
  scope:'Query inputs and a separate complete visual-manifest reference; visual payload files are not runtime-adopted.'};
const control={...body,selectionId:'room-reviewed-selection:'+hashData(body)};
payloads.set('source/room-library/a5-selection.json',Buffer.from(JSON.stringify(control,null,2)+'\n'));
for(const dir of ['source','source/room-library','source/room-library/reviewed-a5']){
  const full=join(root,dir);if(existsSync(full))assert.ok(lstatSync(full).isDirectory()&&!lstatSync(full).isSymbolicLink(),'Linked output ancestor refused.');
}
for(const name of payloads.keys()){const full=join(root,name);if(existsSync(full)){const stat=lstatSync(full);assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1,'Linked/non-file output refused.');}}
if(!check)mkdirSync(join(root,prefix),{recursive:true});
for(const [name,bytes]of payloads){if(check)assert.ok(readFileSync(join(root,name)).equals(bytes),'Selected-byte drift: '+name);else writeFileSync(join(root,name),bytes);}
console.log(JSON.stringify({selectionId:control.selectionId,artistCommit:artist,files:files.map(f=>({role:f.role,path:f.source.path,sha256:f.source.sha256,bytes:f.bytes})),evidenceReferences:references.length,verifiedVisualFiles,check}));
