/** Real fourteen-form model examples; never builds a combined producer envelope. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as producer from 'sewer-demons-revival/room-library/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectCatalogueOverview,projectCatalogueForm} from 'sewer-demons-revival/room-review/catalogue';
const sha=text=>createHash('sha256').update(text).digest('hex');
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
export function runCatalogueModelExample({onView=()=>{}}={}){
 const input=producer.getMeasuredRoomCatalogueInput(),descriptor=producer.createMeasuredRoomCatalogueDescriptor();
 const emit=(path,view)=>{const text=canonicalRoomData(view);assert.ok(Buffer.byteLength(text)<8_000_000);onView(path,text);return {path,bytes:Buffer.byteLength(text),sha256:sha(text)};};
 const view=yes(projectCatalogueOverview(input,descriptor)),overview=emit('overview.json',view),forms=[];
 for(const ref of descriptor.forms){
  const local=producer.createMeasuredRoomCatalogueLocal(ref.archetypeId),v=yes(projectCatalogueForm(input,descriptor,local));
  const artifact=emit('forms/'+ref.archetypeId+'.json',v);
  forms.push({archetypeId:ref.archetypeId,view:artifact,localArtifact:ref,
   contentBindings:v.sourceContext.contentBindings,aliases:v.sourceContext.aliases,
   geometry:{ref:v.sourceForm.geometryRef,floors:v.query.geometry.floors,supportPanels:v.query.geometry.supports.length,blockers:v.query.geometry.blockers.length},
   body:v.policy.body,laneProfile:v.local.laneProfile,
   paths:{bodyRecords:v.local.ordinaryPaths.length,bodyChecked:v.local.ordinaryPaths.filter(p=>p.status==='checked').length,
    fullLaneRecords:v.local.fullLanePaths.length,fullLaneChecked:v.local.fullLanePaths.filter(p=>p.status==='checked').length,
    fullLaneUnbound:v.local.fullLanePaths.filter(p=>p.status==='unbound').map(p=>({fromAnchorId:p.fromAnchorId,toAnchorId:p.toAnchorId,diagnosticCodes:p.diagnosticCodes}))},
   ports:v.local.ports,comparisonFrames:v.comparisons.transforms.map(({quarterTurn,translation,frame,floorMapping})=>({quarterTurn,translation,frame,floorMapping})),
   source:{exitIds:v.sourceContext.sourceExits.map(e=>e.exitId),effectIds:v.sourceContext.sourceEffects.map(e=>e.effectId),
    unresolved:v.sourceContext.unresolved},visualReference:v.visualReference,guarantees:v.guarantees});
 }
 return {exampleVersion:1,scope:'actual-fixed-v10-catalogue-model-examples',baseline:'989b4b787f35fa7cd2a962f50b0bddb8a55e3255',
  identity:view.identity,inputReference:descriptor.input,overview:{view:overview,counts:view.counts,sourceCoverage:view.sourceCoverage},forms,
  campaign:view.campaign,guarantees:view.guarantees,
  limits:['Each producer artifact and each model view is separately bounded below 8 MB; no concatenated collection is created.',
   'This compact example receipt omits complete raw conditions/effects; every full projected view retains those exact data through its source ledger/context.',
   'Full models can be exported individually with --out tmp/<directory>. No HTML, SVG, browser or runtime adoption is produced.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check'||args.length===2&&args[0]==='--out','Use catalogue-model-example.mjs [--check | --out tmp/directory].');
 const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),example=resolve(root,'docs/ui/room-review/catalogue-model-v1/example.json');
 let output=null;
 const ensureDirectory=(base,target)=>{
  assert.ok(target===base||target.startsWith(base+sep));let current=base;
  for(const component of relative(base,target).split(sep).filter(Boolean)){
   assert.ok(component!=='.'&&component!=='..');current=join(current,component);
   const status=lstatSync(current,{throwIfNoEntry:false});
   if(status)assert.ok(status.isDirectory()&&!status.isSymbolicLink());else mkdirSync(current);
   assert.equal(realpathSync(current),current);
  }
 };
 if(args[0]==='--out'){
  const tmp=resolve(root,'tmp');mkdirSync(tmp,{recursive:true});assert.equal(realpathSync(tmp),tmp);assert.equal(lstatSync(tmp).isSymbolicLink(),false);
  output=resolve(root,args[1]);assert.ok(output.startsWith(tmp+sep));ensureDirectory(tmp,output);
 }
 const result=runCatalogueModelExample({onView(path,text){if(!output)return;const target=resolve(output,path);assert.ok(target.startsWith(output+sep));ensureDirectory(output,dirname(target));const status=lstatSync(target,{throwIfNoEntry:false});if(status){assert.ok(status.isFile()&&!status.isSymbolicLink());assert.equal(readFileSync(target,'utf8'),text,'Differing prior model preserved.');}else writeFileSync(target,text);}});
 const text=JSON.stringify(result,null,2)+'\n';
 if(args[0]==='--check'||existsSync(example))assert.equal(readFileSync(example,'utf8'),text,'Differing prior example preserved.');
 else {assert.equal(realpathSync(dirname(example)),dirname(example));writeFileSync(example,text);}
 console.log(JSON.stringify({forms:result.forms.length,counts:result.overview.counts,exampleBytes:Buffer.byteLength(text),exampleSHA256:sha(text),individualModelDirectory:output}));
}
