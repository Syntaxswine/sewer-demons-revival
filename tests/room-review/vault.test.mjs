/** Actual accepted C6.2 first-vault evidence; no synthetic geometry or browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,existsSync,rmSync} from 'node:fs';
import {join,dirname,resolve,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {validateReviewedRoomInput,validateRoomAssembly,inspectRoomPaths,canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectVaultReview,renderVaultReport} from '../../packages/room-review/vault.mjs';
import {loadFixedVault,sha256} from '../../tools/room-review/vault-input.mjs';
const {packet,producerReport}=loadFixedVault(),root=fileURLToPath(new URL('../../',import.meta.url)),pack=join(root,'docs/ui/room-review/first-vault');
const good=(p=packet)=>{const r=projectVaultReview(p);assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
const view=good(),mutable=()=>structuredClone(packet);
const frozen=x=>{if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}};

test('actual pinned C6.2 input/assembly validate publicly and the twelve local paths reproduce',()=>{
 const input=validateReviewedRoomInput(JSON.stringify(packet.input));validateRoomAssembly(packet.assembly,{world:packet.world,library:input.library});
 assert.equal(canonicalRoomData(inspectRoomPaths(input.library,packet.local.archetypeId)),canonicalRoomData(packet.local));
 assert.equal(view.identity.inputId,input.inputId);assert.equal(view.identity.libraryId,input.library.libraryId);assert.equal(view.counts.checkedPaths,12);
});
test('original bytes remain exact and raw-null authoring identity is distinct from its normalized copy',()=>{
 assert.equal(view.originalDesignAuthoringCommit,null);assert.equal(view.normalizedDesignAuthoringCommit,'1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b');
 assert.equal(view.originals.length,4);assert.equal(view.normalizations.length,1);
 for(const file of packet.input.originalFiles){assert.equal(sha256(file.utf8),file.source.sha256);assert.equal(Buffer.byteLength(file.utf8),file.bytes);}
 assert.equal(view.visualReference.scope,'reference-only');assert.equal(view.visualReference.visualFilesAdopted,false);assert.equal(view.visualReference.fileCount,17);
 assert.equal(view.visualReference.manifestRef.sha256,'29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794');
 assert.ok(renderVaultReport(view).includes('Original design authoring commit: <code>null</code>'));
});
test('local shell readiness remains separate from zero campaign placements, chunks and bound routes',()=>{
 assert.equal(view.campaign.instances,0);assert.equal(view.campaign.chunks,0);assert.equal(view.campaign.boundRoutes,0);assert.equal(view.campaign.routeCount,536);
 assert.equal(view.campaign.placeCount,187);assert.equal(view.campaign.levels.length,9);assert.ok(view.campaign.levels.every(l=>l.boundPlaceCount===0));
 assert.ok(producerReport.campaign.candidates.every(c=>c.instances===0&&c.boundRoutes===0));assert.equal(producerReport.campaign.meaningfulPhysicalPlacementVariation,false);
 assert.equal(view.counts.relations,40);assert.ok(view.campaign.relations.some(r=>r.relationId==='l3.lime-doors'));assert.ok(view.campaign.unresolved.length>0);
});
test('finite supports, empty reservations and all source ledgers are preserved without grants',()=>{
 assert.deepEqual(view.counts,{references:187,dispositions:245,sourceExits:688,dynamicExits:42,relations:40,checkedPaths:12,localPaths:12,supports:5,blockers:178,reservedZones:2});
 for(const support of view.form.supports)for(const point of [support.bounds.min,support.bounds.max])for(const k of ['x','y','h'])assert.ok(Number.isFinite(point[k]));
 assert.ok(view.form.reservedZones.every(z=>z.contents.length===0));assert.equal(view.anchors.filter(a=>a.role==='item-reserved').length,2);
 assert.equal(view.sourceLedger.sourceExits.length,688);assert.equal(view.sourceLedger.dynamicExits.length,42);assert.equal(view.relations.length,40);
 assert.ok(!Object.hasOwn(view,'travelIntent'));assert.ok(!Object.hasOwn(view,'inventory'));
});
test('return/far lanes preserve outer planes, inward approaches, source associations and isolated-plane refusal',()=>{
 const returning=view.ports.find(p=>p.portId==='port.return'),far=view.ports.find(p=>p.portId==='port.far');
 assert.equal(returning.position.y,-4);assert.equal(far.position.y,4);assert.equal(returning.normal.y,-1);assert.equal(far.normal.y,1);
 assert.deepEqual(returning.sourceExitIds,['TheLimeVault:exit:1']);assert.deepEqual(far.sourceExitIds,['TheLimeVault:exit:0']);
 for(const port of view.ports){assert.equal(port.clearWidthM,1);assert.equal(port.clearHeightM,2.4);assert.equal(port.ownSideLaneReady,true);assert.equal(port.isolatedPlaneBodyReady,false);assert.equal(port.sourceEntryBound,false);
  assert.equal(Math.abs(view.anchors.find(a=>a.anchorId===port.approachAnchorId).position.y),3.45);}
});
test('ordered local path points/floors retain archetype metres and all twelve distinct standing/story pairs',()=>{
 assert.equal(view.paths.length,12);assert.equal(new Set(view.paths.map(p=>JSON.stringify([p.fromAnchorId,p.toAnchorId]))).size,12);
 for(let i=0;i<view.paths.length;i++){const path=view.paths[i];assert.deepEqual(structuredClone(path),packet.local.paths[i]);assert.equal(path.localFloorId,'floor.dry-bay');assert.ok(path.points.every(p=>p.h===0));
  assert.deepEqual(path.points[0],view.anchors.find(a=>a.anchorId===path.fromAnchorId).position);assert.deepEqual(path.points.at(-1),view.anchors.find(a=>a.anchorId===path.toAnchorId).position);}
 assert.equal(view.identity.localEvidenceId,packet.local.evidenceId);assert.equal(view.localWork.pathChecks,30);
});
test('projection is detached/deeply frozen and leaves accepted input and prior data mutable/unchanged',()=>{
 const p=mutable(),before=JSON.stringify(p),v=good(p);assert.equal(JSON.stringify(p),before);assert.equal(Object.isFrozen(p),false);frozen(v);
 p.local.paths[0].points[0].y=123;assert.equal(v.paths[0].points[0].y,3.45);
 const prior=structuredClone(v),snapshot=JSON.stringify(prior);const invalid=mutable();invalid.assembly.worldId='foreign';const r=projectVaultReview(invalid,{acceptedView:prior});
 assert.equal(r.ok,false);assert.strictEqual(r.view,prior);assert.equal(JSON.stringify(prior),snapshot);assert.equal(Object.isFrozen(prior),false);
});
const refusals=[
 ['foreign world',p=>{p.assembly.worldId='world:foreign';},'world_mismatch'],
 ['foreign input',p=>{p.input.inputId='room-input:foreign';},'reviewed_identity_mismatch'],
 ['foreign local library',p=>{p.local.libraryId='room-library:foreign';},'local_context_mismatch'],
 ['changed retained query text',p=>{p.input.library.geometryFiles[0].utf8+=' ';},'local_context_mismatch'],
 ['wrong local frame',p=>{p.local.frame='campaign-metres';},'local_context_mismatch'],
 ['changed original bytes',p=>{p.input.originalFiles[0].utf8+=' ';},'original_bytes_mismatch'],
 ['changed normalized authoring identity',p=>{p.input.library.design.evidence.authoringCommit='foreign';},'input_context_mismatch'],
 ['wrong ordered endpoint',p=>{p.local.paths[0].points.reverse();},'local_context_mismatch'],
 ['unknown local floor',p=>{p.local.paths[0].localFloorId='missing';},'local_context_mismatch'],
 ['missing local path',p=>{p.local.paths.pop();},'local_context_mismatch'],
 ['duplicate local path',p=>{p.local.paths[1]=p.local.paths[0];},'local_context_mismatch'],
 ['native claim',p=>{p.local.guarantees.nativeProviderProved=true;},'unsupported_guarantee'],
 ['visual adoption claim',p=>{p.input.visualReferences[0].visualFilesAdopted=true;},'visual_reference_mismatch'],
];
for(const [name,edit,code] of refusals)test(`${name} refuses the refresh and preserves exact prior review`,()=>{const p=mutable();edit(p);const before=JSON.stringify(p),r=projectVaultReview(p,{acceptedView:view});assert.equal(r.ok,false);assert.equal(r.error.code,code);assert.strictEqual(r.view,view);assert.equal(JSON.stringify(p),before);});
test('malformed consumed containers refuse without throwing, freezing or replacing the prior review',()=>{
 const paths=[['input','selection','files'],['input','originalFiles',0],['input','originalFiles',0,'source'],['input','normalizations',0],['input','visualReferences',0],['local','anchors',0],['local','ports',0],['local','paths',0],['local','paths',0,'points'],['local','diagnostics'],['local','work']];
 const prior=structuredClone(view);
 for(const path of paths)for(const value of [null,{},[],0,'bad']){const p=mutable();let at=p;for(const k of path.slice(0,-1))at=at[k];at[path.at(-1)]=value;let r;
  assert.doesNotThrow(()=>{r=projectVaultReview(p,{acceptedView:prior});},JSON.stringify(path));
  const validEmptyDiagnosticList=path.join('.')==='local.diagnostics'&&Array.isArray(value)&&value.length===0;assert.equal(r.ok,validEmptyDiagnosticList,JSON.stringify(path));if(!r.ok)assert.strictEqual(r.view,prior);}
 assert.equal(Object.isFrozen(prior),false);
});
test('unaccepted route and item declarations cannot expand the bounded local review',()=>{
 const bound=mutable();bound.assembly.routeBindings[0].status='bound';const r=projectVaultReview(bound,{acceptedView:view});assert.equal(r.ok,false);assert.equal(r.error.code,'unsupported_campaign_scope');assert.strictEqual(r.view,view);
 const populated=mutable();populated.input.library.design.archetypes[0].reservedZones[0].contents.push('unimplemented-item');const q=projectVaultReview(populated,{acceptedView:view});assert.equal(q.ok,false);assert.strictEqual(q.view,view);assert.ok(packet.input.library.design.archetypes[0].reservedZones[0].contents.length===0);
});
test('accessors, sparse/cyclic data and nonfinite points refuse without executing supplied properties',()=>{
 const p=mutable();let calls=0;Object.defineProperty(p,'trap',{enumerable:true,get(){calls++;throw Error('executed');}});assert.equal(projectVaultReview(p).ok,false);assert.equal(calls,0);
 for(const edit of [p=>{p.local.paths=Array(1);},p=>{p.local.paths[0].points[0].h=Infinity;},p=>{p.cycle=p;}]){const q=mutable();edit(q);assert.equal(projectVaultReview(q).ok,false);}
 assert.equal(projectVaultReview(packet,{acceptedView:{}}).error.code,'invalid_options');
});
test('repeated inspection/export consumes no story clock/RNG or input effects',()=>{
 const before=JSON.stringify(packet),oldRandom=Math.random,oldDate=globalThis.Date;
 try{Math.random=()=>{throw Error('RNG');};globalThis.Date=class{constructor(){throw Error('clock');}static now(){throw Error('clock');}};
  const a=good(),b=good();assert.deepEqual(a,b);assert.equal(renderVaultReport(a),renderVaultReport(b));
 }finally{Math.random=oldRandom;globalThis.Date=oldDate;}
 assert.equal(JSON.stringify(packet),before);
});
test('compact HTML escapes identities/labels and uses only a fixed portable relative resource closure',()=>{
 const altered=structuredClone(view),attack='</td><script>bad()</script><img src="https://invalid/" onerror="bad">';altered.identity.inputId=attack;altered.form.archetypeId=attack;
 const html=renderVaultReport(altered);assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script'));assert.equal((html.match(/<img /g)||[]).length,1);
 assert.ok(Buffer.byteLength(renderVaultReport(view))<32768);assert.ok(!/<(?:script|iframe|form|button)\b/i.test(html));
 const refs=[...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(m=>m[1]);assert.equal(refs.length,7);assert.ok(refs.every(r=>!r.includes(':')&&!r.includes('..')&&!r.startsWith('/')));
 assert.throws(()=>renderVaultReport({reviewVersion:1,scope:'player-overmap'}),TypeError);
});
test('portable pack hashes and original image/query bytes match the actual accepted provenance',()=>{
 const receipt=JSON.parse(readFileSync(join(pack,'provenance.json'),'utf8'));assert.equal(receipt.producerCommit,'07ed3fcde4bffcc2b018753b5c9d481533f543d7');
 assert.equal(receipt.checks.browserLayoutAccepted,false);assert.equal(receipt.checks.nativeMovementProved,false);
 for(const entry of receipt.outputs){const bytes=readFileSync(join(pack,entry.path));assert.equal(bytes.length,entry.bytes);assert.equal(sha256(bytes),entry.sha256);}
 assert.equal(sha256(readFileSync(join(pack,'media/lime-vault-reference.png'))),view.reference.image.sha256);
 assert.equal(sha256(readFileSync(join(pack,'geometry.json'))),view.form.geometryRef.sha256);
 const ledger=JSON.parse(readFileSync(join(pack,'source-ledger.json'),'utf8'));assert.equal(ledger.artReferences.length,187);assert.equal(ledger.sourceExits.length,688);
 const context=JSON.parse(readFileSync(join(pack,'campaign-context.json'),'utf8'));assert.equal(context.relations.length,40);assert.equal(context.routes.length,536);assert.ok(context.places.every(p=>p.instanceId===null));
});
test('copied pack resolves every HTML link/image without the repository or network',()=>{
 const folder=mkdtempSync(join(tmpdir(),'sdr-u42-vault-'));
 try{const receipt=JSON.parse(readFileSync(join(pack,'provenance.json'),'utf8'));for(const name of [...receipt.outputs.map(o=>o.path),'provenance.json']){mkdirSync(dirname(join(folder,name)),{recursive:true});copyFileSync(join(pack,name),join(folder,name));}
  const html=readFileSync(join(folder,'index.html'),'utf8');for(const [,target] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){assert.ok(!target.includes('..'));assert.ok(existsSync(join(folder,target)),target);}
 }finally{assert.equal(dirname(resolve(folder)),resolve(tmpdir()));assert.ok(basename(folder).startsWith('sdr-u42-vault-'));rmSync(folder,{recursive:true});}
});
test('foreground fixed capture check reproduces the complete portable pack without writes',()=>{
 const child=spawnSync(process.execPath,['tools/room-review/capture-vault.mjs','--check'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(child.status,0,child.stderr);assert.equal(JSON.parse(child.stdout).check,true);
});
