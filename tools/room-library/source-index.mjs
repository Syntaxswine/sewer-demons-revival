// Fixed Git-object intake, not a checkout/image-decoding/runtime dependency.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashBytes,hashData} from '../../packages/room-library/data.mjs';
import {catalogue,CONTENT_DIGEST} from '../../packages/campaign/index.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const selectionCommit='3cd37eab782e09acc15f0865d61a840f635e0654';
const git=spec=>execFileSync('git',['show',spec],{cwd:root,windowsHide:true,maxBuffer:32*1024*1024});
const selectionBytes=git(selectionCommit+':source/room-art-selection.json'),selection=JSON.parse(selectionBytes),art=selection.artistCommit;
assert.equal(art,'99a453321b27103f3a2c590e74ccb62502a57869');assert.equal(selection.catalogue.contentDigest,CONTENT_DIGEST);
const coverageBytes=git(art+':'+selection.coverage.path);assert.equal(hashBytes(coverageBytes),selection.coverage.sha256);
const coverage=JSON.parse(coverageBytes);assert.equal(selection.selected.length,187);assert.equal(coverage.passageDispositions.length,245);
let images=0;
const artReferences=selection.selected.map(item=>{
  const recordBytes=git(art+':'+item.record.path);assert.equal(hashBytes(recordBytes),item.record.sha256);
  const record=JSON.parse(recordBytes),source=catalogue.places.find(p=>p.contentId===item.contentId);
  assert.ok(source);assert.equal(record.canonicalPlaceId,item.contentId);assert.equal(record.version,item.version);assert.equal(record.sourceCommit,catalogue.sourceCommit);
  assert.deepEqual(item.passageIds,source.passageIds);assert.equal(record.physicalLocationId??record.canonicalPlaceId,item.physicalLocationId);assert.equal(record.captured.imageSha256,item.image.sha256);
  if(process.argv.includes('--verify-images')){assert.equal(hashBytes(git(art+':'+item.image.path)),item.image.sha256);images++;}
  const interpretationLimits=[item.disposition.reason,...(record.qa?.findings||[]),...(record.qa?.incidentalInterpretation||[])];
  assert.ok(!interpretationLimits.some(s=>/[A-Za-z]:[\\/](?:Users|Program Files)[\\/]/.test(s)));
  return {...Object.fromEntries(['contentId','levelId','passageIds','physicalLocationId','version','image','record'].map(k=>[k,item[k]])),
    source:item.source,interpretationLimits};
});
const index={schemaVersion:1,profile:'room-source-index-v1',artSelectionCommit:art,artSelectionTree:selection.artistTree,
  selectionCommit,selectionGitBytesSHA256:hashBytes(selectionBytes),coverage:selection.coverage,catalogueDigest:CONTENT_DIGEST,
  originalSourceCommit:catalogue.sourceCommit,artReferences,passageDispositions:coverage.passageDispositions};
// A safe selected ledger has no tool requests, prompts, machine paths or pixels.
const text=JSON.stringify(index,null,2)+'\n';assert.ok(!/[A-Za-z]:[\\/](?:Users|Program Files)[\\/]/.test(text));
const target=resolve(root,'source/room-library/source-index.json');
if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(target)),index);
else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,text);}
console.log(JSON.stringify({artSelectionCommit:art,sourceIndexId:'room-source:'+hashData(index),selected:artReferences.length,passageDispositions:index.passageDispositions.length,verifiedImages:images,bytes:Buffer.byteLength(text)}));
