/** Reproduce a small, portable, production-excluded local-vault review pack. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs';
import {validateReviewedRoomInput,validateRoomAssembly,inspectRoomPaths,canonicalRoomData,digestRoomData} from 'sewer-demons-revival/room-library';
import {projectVaultReview,renderVaultReport} from '../../packages/room-review/vault.mjs';
import {projectAssemblyReview} from '../../packages/room-review/index.mjs';
import {loadFixedVault,VAULT_PRODUCER,VAULT_BASELINE,ART_COMMIT,sha256} from './vault-input.mjs';
const directory=new URL('../../docs/ui/room-review/first-vault/',import.meta.url);
try{
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-vault.mjs [--check]');const check=args.length===1;
 const {packet,producerReport,files}=loadFixedVault(),input=validateReviewedRoomInput(JSON.stringify(packet.input));
 validateRoomAssembly(packet.assembly,{world:packet.world,library:input.library});
 assert.equal(canonicalRoomData(inspectRoomPaths(input.library,packet.local.archetypeId)),canonicalRoomData(packet.local));
 const result=projectVaultReview(packet);assert.equal(result.ok,true,JSON.stringify(result.error));const view=result.view;
 const full=projectAssemblyReview({world:packet.world,library:input.library,assembly:packet.assembly});assert.equal(full.ok,true);
 const image=readFileSync(new URL(`../../${view.reference.image.path}`,import.meta.url));assert.equal(sha256(image),view.reference.image.sha256);assert.equal(image.length,2987119);assert.equal(image.readUInt32BE(16),1536);assert.equal(image.readUInt32BE(20),1024);
 const notice=readFileSync(new URL('../../source/NOTICE.md',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.equal(sha256(notice),'ebc22b296e8437cc85369484fd28ca07aed859fce623fbde26d5a093fe989ea6');
 const context={schemaVersion:1,scope:'development-vault-context',identity:full.view.identity,totals:full.view.totals,levels:full.view.levels,places:full.view.places,contentBindings:full.view.contentBindings,routes:full.view.routes,diagnostics:full.view.diagnostics,relations:full.view.relations,unresolved:full.view.unresolved,candidates:producerReport.campaign.candidates,meaningfulPhysicalPlacementVariation:false};
 const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n','utf8');
 const outputs=[{path:'.gitattributes',bytes:Buffer.from('.gitattributes text eol=lf\n*.html text eol=lf\n*.json text eol=lf\n*.txt text eol=lf\n*.png binary\n','utf8')},{path:'index.html',bytes:Buffer.from(renderVaultReport(view),'utf8')},{path:'source-ledger.json',bytes:json(view.sourceLedger)},{path:'campaign-context.json',bytes:json(context)},{path:'geometry.json',bytes:Buffer.from(input.originalFiles.find(f=>f.role==='query').utf8,'utf8')},{path:'local-evidence.json',bytes:json(packet.local)},{path:'media/lime-vault-reference.png',bytes:image},{path:'NOTICE.txt',bytes:Buffer.from(notice,'utf8')}];
 assert.ok(outputs.find(o=>o.path==='index.html').bytes.length<32768,'Compact main report exceeds 32 KiB.');
 const receipt={schemaVersion:1,profile:'u4-first-vault-portable-review-v1',scope:'development-authoring-query-review',producerCommit:VAULT_PRODUCER,baselineCommit:VAULT_BASELINE,
  inputFiles:files,inputHashPolicy:'Fixed UTF-8/LF Git blobs; only Git checkout CRLF is normalized. Original files inside ReviewedRoomInput retain exact bytes.',
  identities:view.identity,originals:view.originals,normalizations:view.normalizations,originalDesignByteSHA256:view.originals.find(f=>f.role==='design').source.sha256,normalizedDesignDigest:digestRoomData(input.library.design),semanticCatalogueDigest:view.identity.catalogueDigest,
  selectedIllustration:{source:{commit:ART_COMMIT,...view.reference.image},packPath:'media/lime-vault-reference.png',bytes:image.length,width:1536,height:1024,unchanged:true,record:view.reference.record,originalSource:view.reference.source},
  notice:{commit:VAULT_BASELINE,path:'source/NOTICE.md',packPath:'NOTICE.txt',sha256:sha256(notice)},
  visualManifest:view.visualReference,counts:view.counts,campaign:{instances:0,chunks:0,boundRoutes:0,routeRows:view.campaign.routeCount,candidateCount:producerReport.campaign.candidates.length,meaningfulPhysicalPlacementVariation:false},
  checks:{publicReviewedInputValidated:true,publicAssemblyValidated:true,publicLocalEvidenceReproduced:true,localPaths:12,headlessOnly:true,browserLayoutAccepted:false,nativeMovementProved:false,sourceEffectsExecuted:false,runtimeVisualFilesAdopted:false},
  limitations:view.limits,outputs:outputs.map(o=>({path:o.path,bytes:o.bytes.length,sha256:sha256(o.bytes)}))};
 outputs.push({path:'provenance.json',bytes:json(receipt)});
 // Fixed UI-owned output closure. Refuse linked ancestors/files before any write.
 for(const rel of ['', 'media/']){const path=new URL(rel,directory);if(existsSync(path))assert.ok(lstatSync(path).isDirectory()&&!lstatSync(path).isSymbolicLink(),'Linked report directory refused.');}
 for(const o of outputs){const path=new URL(o.path,directory);if(existsSync(path)){const s=lstatSync(path);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1,'Linked report output refused.');}}
 if(!check)mkdirSync(new URL('media/',directory),{recursive:true});
 for(const o of outputs){const path=new URL(o.path,directory);if(check)assert.ok(readFileSync(path).equals(o.bytes),`Portable pack byte drift: ${o.path}`);else writeFileSync(path,o.bytes);}
 process.stdout.write(JSON.stringify({ok:true,check,directory:'docs/ui/room-review/first-vault',counts:view.counts,campaign:receipt.campaign,outputs:receipt.outputs})+'\n');
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:String(error.message)})+'\n');process.exitCode=1;}
