// Fixed immutable intake. Never reads Artist checkouts or moving selectors.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashBytes,hashData,canonical} from '../../packages/room-library/data.mjs';
import {sourceIndexId} from '../../packages/room-library/source.mjs';
import {createRoomLibrary} from '../../packages/room-library/library.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const args=process.argv.slice(2);assert.ok(args.every(a=>['--check','--complete'].includes(a))&&new Set(args).size===args.length);
const complete=args.includes('--complete'),check=args.includes('--check');
const authority='e8a6db5363192dfb0a8524fb8a6af6209bdcb796',artist='e8274b265adff7d8bf51fe72ac6738220ca10283';
const git=(c,p)=>execFileSync('git',['show',c+':'+p],{cwd:root,windowsHide:true,maxBuffer:8_000_000});
const path='source/room-archetype-selection-v10.json',bytes=git(authority,path),selector=JSON.parse(bytes);
assert.equal(selector.artistCommit,artist);assert.equal(selector.artistTree,'6d8d3eb875a73f87aa1623eb08633235bbff6fc2');
const base='source/room-library/catalogue-v10',records=[];
function add(role,commit,ref,name,archetypeId){const b=git(commit,ref.path);assert.equal(hashBytes(b),ref.sha256);const record={role,...(archetypeId?{archetypeId}:{}),source:{commit,...ref},snapshotPath:base+'/'+name,bytes:b.length};records.push({record,bytes:b});return b;}
add('selection',authority,{path,sha256:hashBytes(bytes)},'selection.original.json');
const raw=add('design',artist,selector.design,'design.original.json'),design=JSON.parse(raw);assert.equal(design.evidence.authoringCommit,null);design.evidence.authoringCommit=artist;
for(const a of selector.archetypes){add('query',artist,a.queryGeometry,a.archetypeId+'.geometry.json',a.archetypeId);add('visual-manifest',artist,a.visualManifest,a.archetypeId+'.visual-manifest.json',a.archetypeId);}
const library=createRoomLibrary(design,Object.fromEntries(records.filter(r=>r.record.role==='query').map(r=>[r.record.source.path,r.bytes])));
assert.equal(library.libraryId,'room-library:2aed0d328d15473afb3ede404d5cb70c47cd1462375f06ff995b36db04271701');
const archetype=design.archetypes.find(a=>a.archetypeId==='service-run.daylight-grate-gallery');assert.ok(archetype);
const example={schemaVersion:1,profile:'measured-catalogue-example-v1',scope:'actual-gallery-interface-only',sourceDesign:{commit:artist,...selector.design},archetype,
  contentBindings:design.contentBindings.filter(b=>b.contentId==='TheGalleryOfGrates'),unresolved:design.unresolved.filter(u=>u.contentIds.includes('TheGalleryOfGrates')),
  guarantees:{completeCatalogueValidated:false,localCatalogueEvidenceComplete:false,sourceEntryBound:false,nativeProviderProved:false,renderedGeometryProved:false}};
const exampleBytes=Buffer.from(canonical(example));
const body={schemaVersion:1,profile:'measured-catalogue-selection-v1',authority:{commit:authority,path,sha256:hashBytes(bytes)},artistCommit:artist,artistTree:selector.artistTree,catalogueDigest:selector.catalogueDigest,sourceIndexId,
  files:records.map(r=>r.record),expected:{designDigest:hashData(design),libraryId:library.libraryId,libraryBytes:Buffer.byteLength(canonical(library)),counts:selector.counts},
  normalizations:[{path:'/design/evidence/authoringCommit',from:null,to:artist,reason:'Only the detached normalized design receives the fixed producer; original bytes remain unchanged.'}],
  example:{archetypeId:archetype.archetypeId,snapshotPath:base+'/gallery.example.json',sha256:hashBytes(exampleBytes)},
  scope:'fourteen-independent-query-forms; visual manifests reference-only; no arrangement, native provider, placement, source permission or execution'};
const pin={...body,selectionId:'measured-catalogue-selection:'+hashData(body)};
const outputs=[['source/room-library/catalogue-selection.json',Buffer.from(canonical(pin))],[pin.example.snapshotPath,exampleBytes],...records.filter(r=>complete||(r.record.role==='query'&&r.record.archetypeId===archetype.archetypeId)).map(r=>[r.record.snapshotPath,r.bytes])];
for(const [p,b]of outputs){const out=resolve(root,p);if(check)assert.deepEqual(readFileSync(out),b,p);else{mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);}}
console.log(JSON.stringify({selectionId:pin.selectionId,files:outputs.length,complete,check,expected:pin.expected}));
