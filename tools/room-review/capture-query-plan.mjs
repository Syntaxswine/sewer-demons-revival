/** Fixed U4.3 presentation capture. Writes only query-plan; reuses nine unchanged files. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {projectVaultReview} from '../../packages/room-review/vault.mjs';
import {projectLocalQueryPlan,renderLocalQueryPlanSvg,renderLocalQueryPlanPage} from '../../packages/room-review/query-plan.mjs';
import {loadFixedVault,sha256} from './vault-input.mjs';
const base=new URL('../../docs/ui/room-review/',import.meta.url),out=new URL('query-plan/',base);
const SOURCE_UI='f4e22ec8e97f77e9781d65d8015d78311eeec320';
const OLD_PROVENANCE_SHA='d70e3d3b004a41cbeac16bdee7f1c9bf0a38f216aa31b183a25ae9433b175c8a';
try{
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check','Use capture-query-plan.mjs [--check]');const check=args.length===1;
 const provenanceBytes=readFileSync(new URL('first-vault/provenance.json',base));assert.equal(sha256(provenanceBytes),OLD_PROVENANCE_SHA);const original=JSON.parse(provenanceBytes.toString('utf8'));
 const reused=original.outputs.map(f=>({path:`first-vault/${f.path}`,bytes:f.bytes,sha256:f.sha256}));reused.push({path:'first-vault/provenance.json',bytes:provenanceBytes.length,sha256:OLD_PROVENANCE_SHA});
 const seen=new Set();for(const f of reused){assert.ok(f.path.startsWith('first-vault/')&&!f.path.split('/').includes('..')&&!seen.has(f.path));seen.add(f.path);const bytes=readFileSync(new URL(f.path,base));assert.equal(bytes.length,f.bytes);assert.equal(sha256(bytes),f.sha256);}
 assert.equal(reused.length,9);assert.equal(reused.filter(f=>f.path.endsWith('.png')).length,1);
 const {packet,files:producerFiles}=loadFixedVault(),vault=projectVaultReview(packet);assert.equal(vault.ok,true,JSON.stringify(vault.error));
 assert.equal(vault.view.form.geometryRef.sha256,original.originals.find(f=>f.role==='query').source.sha256);
 const plan=projectLocalQueryPlan(vault.view);assert.equal(plan.ok,true,JSON.stringify(plan.error));const v=plan.view;
 assert.equal(v.supports.length,5);assert.equal(v.blockerSlice.length,42);assert.equal(v.excludedBlockers,136);assert.equal(v.selectedPath.label,'P04');
 const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n','utf8');
 const outputs=[{path:'.gitattributes',bytes:Buffer.from('.gitattributes text eol=lf\n*.html text eol=lf\n*.svg text eol=lf\n*.json text eol=lf\n','utf8')},{path:'index.html',bytes:Buffer.from(renderLocalQueryPlanPage(v),'utf8')},{path:'local-query-plan.svg',bytes:Buffer.from(renderLocalQueryPlanSvg(v),'utf8')},{path:'plan-data.json',bytes:json(v)}];
 assert.ok(outputs.find(f=>f.path==='index.html').bytes.length<16384);assert.ok(outputs.find(f=>f.path==='local-query-plan.svg').bytes.length<65536);
 const derived=outputs.map(f=>({path:`query-plan/${f.path}`,bytes:f.bytes.length,sha256:sha256(f.bytes)}));
 const receipt={schemaVersion:1,profile:'u43-local-query-plan-packet-v1',scope:'development-presentation-only',sourceUiCommit:SOURCE_UI,producerCommit:original.producerCommit,authoringCommit:original.identities.artistCommit,
  inputIdentity:v.identity,producerFiles,sourcePacketProvenanceSHA256:OLD_PROVENANCE_SHA,
  bodySlice:{heightM:v.body.heightM,radiusM:v.body.radiusM,minH:v.body.minH,maxH:v.body.maxH,rule:'blocker.max.h > body.minH && blocker.min.h < body.maxH; no body expansion, rounding or collision/support query',included:42,excluded:136,total:178},
  declaredPortHeightsM:[...new Set(v.ports.map(p=>p.clearHeightM))],selectedLocalRecord:{label:v.selectedPath.label,recordNumber:v.selectedPath.recordNumber,fromAnchorId:v.selectedPath.fromAnchorId,toAnchorId:v.selectedPath.toAnchorId,points:v.selectedPath.points},
  combinedClosure:{root:'docs/ui/room-review',allowedFolders:['first-vault','query-plan'],fileCount:14,sharedImageCopies:1,unchangedSourceFiles:reused,derivedFiles:derived,self:'query-plan/provenance.json',archivePaths:['docs/ui/room-review/first-vault','docs/ui/room-review/query-plan']},
  limits:['Presentation of fixed local query data; no new geometry, SDK or mesh render.','The nine accepted first-vault files remain byte-for-byte unchanged.','Only literal finite supports are filled; no AABB floor or bridged gap is supplied.','1.75 m standing-body slice and declared 2.4 m headroom remain distinct.','Normals/approaches/path witnesses do not create movement, source triggers or campaign positions.','No browser/server, new runtime/root export or new input family is adopted.']};
 outputs.push({path:'provenance.json',bytes:json(receipt)});
 if(existsSync(out)){assert.ok(lstatSync(out).isDirectory()&&!lstatSync(out).isSymbolicLink(),'Linked presentation output refused.');assert.ok(readdirSync(out).every(name=>outputs.some(f=>f.path===name)),'Unexpected presentation output file.');}
 for(const f of outputs){const target=new URL(f.path,out);if(existsSync(target)){const stat=lstatSync(target);assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1,'Linked presentation file refused.');}}
 if(!check)mkdirSync(out,{recursive:true});for(const f of outputs){const target=new URL(f.path,out);if(check)assert.ok(readFileSync(target).equals(f.bytes),`Presentation byte drift: ${f.path}`);else writeFileSync(target,f.bytes);}
 for(const f of reused)assert.equal(sha256(readFileSync(new URL(f.path,base))),f.sha256,'Accepted source file changed.');
 process.stdout.write(JSON.stringify({ok:true,check,sourceUiCommit:SOURCE_UI,supports:5,blockerSlice:42,localPath:'P04',combinedFiles:14,reusedFiles:9,derivedFiles:outputs.map(f=>({path:`query-plan/${f.path}`,bytes:f.bytes.length,sha256:sha256(f.bytes)}))})+'\n');
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:String(error.message)})+'\n');process.exitCode=1;}
