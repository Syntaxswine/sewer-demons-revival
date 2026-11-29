// Deliberate immutable Git intake; never reads an Artist worker checkout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashBytes,hashData} from '../../packages/room-library/data.mjs';
import {sourceIndexId} from '../../packages/room-library/source.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const args=process.argv.slice(2);assert.ok(args.every(a=>['--check','--complete'].includes(a))&&new Set(args).size===args.length);
const complete=args.includes('--complete'),check=args.includes('--check');
const authority='3f953fd4d6f2ab5b181a3916200206447f52b1d9',artist='039e34279b46198ccece42509cb9c270e1414afe';
const git=(commit,path)=>execFileSync('git',['show',commit+':'+path],{cwd:root,windowsHide:true,maxBuffer:8_000_000});
const selectionPath='source/room-archetype-selection-v3.json',selectorBytes=git(authority,selectionPath),selector=JSON.parse(selectorBytes);
assert.equal(selector.artistCommit,artist);assert.equal(selector.artistTree,'fb68520da4ffc0ac832f8ab3848d5fe0f1d42c0d');
const designBytes=git(artist,selector.design.path),design=JSON.parse(designBytes);assert.equal(hashBytes(designBytes),selector.design.sha256);
const base='source/room-library/reviewed-set-v3',records=[];
function selected(role,commit,ref,snapshotName,archetypeId){
  const bytes=git(commit,ref.path);assert.equal(hashBytes(bytes),ref.sha256);
  const record={role,...(archetypeId?{archetypeId}:{}),source:{commit,...ref},snapshotPath:base+'/'+snapshotName,bytes:bytes.length};
  records.push({record,bytes});return record;
}
selected('selection',authority,{path:selectionPath,sha256:hashBytes(selectorBytes)},'selection.json');
selected('design',artist,selector.design,'design.json');
for(const a of selector.archetypes){selected('query',artist,a.queryGeometry,a.archetypeId+'.geometry.json',a.archetypeId);selected('visual-manifest',artist,a.visualManifest,a.archetypeId+'.visual-manifest.json',a.archetypeId);}
const archetype=design.archetypes.find(a=>a.archetypeId==='old-drain.counterweight-side');assert.ok(archetype);
const example={schemaVersion:1,profile:'room-set-interface-example-v1',scope:'actual-form-interface-only',sourceDesign:{commit:artist,...selector.design},archetype,
  contentBinding:design.contentBindings.find(b=>b.contentId==='TheCounterweight'),
  unresolved:design.unresolved.filter(u=>u.contentIds.includes('TheCounterweight')),
  guarantees:{completeSetValidated:false,campaignPlacementProved:false,sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false}};
const exampleBytes=Buffer.from(JSON.stringify(example,null,2)+'\n');
const body={schemaVersion:1,profile:'room-reviewed-set-selection-v1',authority:{commit:authority,path:selectionPath,sha256:hashBytes(selectorBytes)},artistCommit:artist,artistTree:selector.artistTree,
  catalogueDigest:selector.catalogueDigest,sourceIndexId,files:records.map(r=>r.record),
  expected:{designDigest:'76837da48881120940c320b49ee1446117d8ed459aba2ed0580a8f48967bc22b',libraryId:'room-library:97e2bc45973feec580fae06bfde1ba68d5515f52b16a8c132aa22b0e1881a295',counts:selector.counts},
  normalizations:[{path:'/design/evidence/authoringCommit',from:null,to:artist,reason:'Fill only the normalized copy from the fixed reviewed selector; original design bytes retain null.'}],
  example:{archetypeId:archetype.archetypeId,snapshotPath:base+'/counterweight.example.json',sha256:hashBytes(exampleBytes)},
  scope:'six-individual-query-inputs-only; visual manifests are references; no arrangement, SDK, campaign placement or source execution'};
const pin={...body,selectionId:'room-reviewed-set-selection:'+hashData(body)};
const outputs=[['source/room-library/a5-six-selection.json',Buffer.from(JSON.stringify(pin,null,2)+'\n')],[body.example.snapshotPath,exampleBytes],
  ...records.filter(r=>complete||(r.record.role==='query'&&r.record.archetypeId===archetype.archetypeId)).map(r=>[r.record.snapshotPath,r.bytes])];
for(const [path,bytes]of outputs){const target=resolve(root,path);if(check)assert.deepEqual(readFileSync(target),bytes,path+' differs from fixed Git selection');else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);}}
console.log(JSON.stringify({selectionId:pin.selectionId,filesChecked:outputs.length,complete,check,exampleSHA256:body.example.sha256}));
