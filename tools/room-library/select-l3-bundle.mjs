// Select only the two reviewed039 evidence objects. Donors/Artist files stay read only.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {getReviewedRoomSetInput,digestRoomData} from 'sewer-demons-revival/room-library';
import {createHash} from 'node:crypto';
const commit='039e34279b46198ccece42509cb9c270e1414afe',tree='fb68520da4ffc0ac832f8ab3848d5fe0f1d42c0d';
const refs=[['arrangement','assets/room-archetypes/l3-measured-v1/authoring-arrangement.json','63e503e6d105d4b9bf2253ddd4581a826ffc334bf0590f42803a09d2d407eb07'],['proposal','assets/room-archetypes/proposals/l3-choke-bundle-v1.json','1b7cb49a042153033fc2aa9f2f19280f1c89d605d29959ec2564735131dd4627']];
const hash=b=>createHash('sha256').update(b).digest('hex'),input=getReviewedRoomSetInput(),folder='source/room-library/bundles/l3-v1';
assert.equal(execFileSync('git',['rev-parse',commit+'^{tree}'],{encoding:'utf8',windowsHide:true}).trim(),tree);
const files=refs.map(([role,path,sha256])=>{const bytes=execFileSync('git',['show',commit+':'+path],{windowsHide:true,maxBuffer:1_000_000});assert.equal(hash(bytes),sha256);return{role,source:{commit,path,sha256},snapshotPath:folder+'/'+role+'.original.json',bytes:bytes.length,buffer:bytes};});
const a=JSON.parse(files[0].buffer),p=JSON.parse(files[1].buffer);assert.equal(a.sourceProposal.sha256,files[1].source.sha256);assert.equal(p.sourceAssociations.length,15);
const body={schemaVersion:1,profile:'l3-room-bundle-selection-v1',artistCommit:commit,artistTree:tree,inputId:input.inputId,libraryId:input.library.libraryId,catalogueDigest:input.library.sourceLedger.catalogueDigest,sourceIndexId:input.library.sourceLedger.sourceIndexId,sourceLedgerDigest:digestRoomData(input.library.sourceLedger),files:files.map(({buffer,...f})=>f),instanceIds:a.instances.map(i=>i.instanceId),contentIds:a.instances.map(i=>i.contentId),mateIds:a.mates.map(m=>m.mateId),scope:'fixed-v3-plus-reviewed039-l3-evidence-only'};
const selection={...body,selectionId:'room-bundle-selection:'+digestRoomData(body)},text=JSON.stringify(selection,null,2)+'\n';
if(process.argv.includes('--check')){assert.equal(readFileSync(folder+'/selection.json','utf8'),text);for(const f of files)assert.deepEqual(readFileSync(f.snapshotPath),f.buffer);}
else{assert.equal(process.argv.length,2);mkdirSync(folder,{recursive:true});for(const f of files)writeFileSync(f.snapshotPath,f.buffer);writeFileSync(folder+'/selection.json',text);}
console.log(JSON.stringify({selectionId:selection.selectionId,files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0)}));
