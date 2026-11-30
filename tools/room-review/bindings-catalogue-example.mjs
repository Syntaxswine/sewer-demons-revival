/** Independently exported actual model shards; only compact references accumulate. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import * as ui from 'sewer-demons-revival/room-review/bindings/catalogue';
const sha=s=>createHash('sha256').update(s).digest('hex'),yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
function measure(v){let nodes=0,depth=0;const visit=(x,n)=>{nodes++;depth=Math.max(depth,n);if(x&&typeof x==='object')Object.values(x).forEach(y=>visit(y,n+1));};visit(v,0);return {nodes,depth};}
export function runBindingCatalogueExample({onView=()=>{}}={}){
 const i=getRoomTemplateBindingInput(),d=p.getRoomBindingCatalogue();
 function emit(path,view){const s=canonicalRoomData(view),ref={path,kind:view.kind,modelId:view.modelId,bytes:Buffer.byteLength(s),sha256:sha(s),...measure(view)};onView(path,s);return ref;}
 const o=yes(ui.projectBindingCatalogueOverview(i,d)),overview=emit('overview.json',o),templates=[],sourceRoots=[];
 for(const ref of d.templates){const t=p.createRoomBindingTemplateEvidence(ref.archetypeId),v=yes(ui.projectBindingCatalogueTemplate(i,d,ref.archetypeId,t));
  templates.push({archetypeId:ref.archetypeId,view:emit('templates/'+ref.archetypeId+'.json',v),producer:{artifactId:ref.artifactId,bytes:ref.bytes,sha256:ref.sha256},sourceRootIds:v.sourceRootIds,
   ordinaryPaths:v.ordinaryTemplateEvidence.paths.length,checkedOrdinaryPaths:v.ordinaryTemplateEvidence.paths.filter(p=>p.status==='checked').length,
   fullOwnSideLanes:v.fullOwnSideLanes.filter(l=>l.fullOwnSideLaneValidated).length,fullInternalLanePaths:v.fullInternalLanePaths.status,
   laneHeightsM:ref.declaredLaneHeightsM,localFloors:v.floorContext.localFloors,manifestReference:v.manifestReference});
 }
 for(const ref of d.roots){const s=p.createRoomBindingSourceView(ref.contentId),v=yes(ui.projectBindingCatalogueSource(i,d,ref.contentId,s));
  sourceRoots.push({contentId:ref.contentId,physicalLocationId:ref.physicalLocationId,archetypeId:ref.archetypeId,view:emit('source-roots/'+ref.contentId+'.json',v),
   producer:{artifactId:ref.artifactId,bytes:ref.bytes,sha256:ref.sha256},contextId:v.identity.sourceContext.contextId,templateEvidence:v.templateEvidence,
   templateModelId:templates.find(t=>t.archetypeId===ref.archetypeId).view.modelId,floorContext:v.floorContext,
   colocatedStoryViews:v.colocatedStoryBindings.map(b=>({contentId:b.contentId,status:b.status,physicalLocationId:b.physicalLocationId,storyAnchorId:b.storyAnchorId})),
   scopedAssociations:v.scopedPortAssociations.map(a=>({sourceExitId:a.sourceExitId,portId:a.portId,approachAnchorId:a.approachAnchorId,targetContentId:a.sourceRow.toContentId,conditions:a.sourceRow.conditions})),
   associatedUnboundPassageIds:v.sourceContext.associatedUnboundPassageIds,ownedEffectIds:v.sourceContext.ownedEffects.map(e=>e.effectId),incidentActionEffectIds:v.sourceContext.incidentActionEffects.map(e=>e.effectId),
   coreFindBehaviorPresent:v.authoringSourceRecord?.coreFindBehavior!==null&&v.authoringSourceRecord?.coreFindBehavior!==undefined});
 }
 const descriptor=yes(ui.projectBindingCatalogueDescriptor(i,d)),descriptorRef=emit('descriptor.json',descriptor);
 assert.equal(descriptor.templates.length,templates.length);assert.equal(descriptor.sourceRoots.length,sourceRoots.length);
 for(const t of templates)assert.equal(descriptor.templates.find(r=>r.archetypeId===t.archetypeId).model.sha256,t.view.sha256);
 for(const s of sourceRoots)assert.equal(descriptor.sourceRoots.find(r=>r.contentId===s.contentId).model.sha256,s.view.sha256);
 return {exampleVersion:1,scope:'complete-fixed-v13-binding-review-model-examples',baseline:'d99d04f11079b1a34b1e504bf55d87b0a5ca8d56',
  identity:o.identity,limits:ui.BINDING_CATALOGUE_REVIEW_LIMITS,overview:{view:overview,counts:o.counts,sourceCoverage:o.sourceCoverage},descriptor:descriptorRef,templates,sourceRoots,
  outputMeasurements:{models:35,overviewBytes:overview.bytes,descriptorBytes:descriptorRef.bytes,maxTemplateBytes:Math.max(...templates.map(t=>t.view.bytes)),maxSourceBytes:Math.max(...sourceRoots.map(r=>r.view.bytes)),
   summedIndependentModelBytes:overview.bytes+descriptorRef.bytes+templates.reduce((n,t)=>n+t.view.bytes,0)+sourceRoots.reduce((n,s)=>n+s.view.bytes,0),bodyCollectionConstructed:false},
  guarantees:o.guarantees,limitations:['Only references accumulate. Each model is independently bounded; query UTF-8 remains once upstream.',
   'The earlier first-stage entry/four examples keep their own pending flags and identities; this is a separate complete entry.',
   '252 ordinary TEMPLATE paths, 27 declared OWN-SIDE lanes/pads and 30 source-port associations; full-width INTERNAL paths remain not measured.',
   'No HTML/SVG/browser/native/campaign/player/visual-byte adoption or source execution.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check'||args.length===2&&args[0]==='--out','Use bindings-catalogue-example.mjs [--check | --out tmp/directory].');
 const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),example=join(root,'docs/ui/room-review/bindings-catalogue-model-v1/example.json');
 function directory(base,target){assert.ok(target===base||target.startsWith(base+sep));let current=base;for(const part of relative(base,target).split(sep).filter(Boolean)){assert.ok(part!=='.'&&part!=='..');current=join(current,part);const s=lstatSync(current,{throwIfNoEntry:false});if(s)assert.ok(s.isDirectory()&&!s.isSymbolicLink());else mkdirSync(current);assert.equal(realpathSync(current),current);}}
 let output=null;if(args[0]==='--out'){const tmp=join(root,'tmp');mkdirSync(tmp,{recursive:true});assert.equal(realpathSync(tmp),tmp);assert.equal(lstatSync(tmp).isSymbolicLink(),false);output=resolve(root,args[1]);assert.ok(output.startsWith(tmp+sep));directory(tmp,output);}
 const result=runBindingCatalogueExample({onView(path,s){if(!output)return;const target=resolve(output,path);assert.ok(target.startsWith(output+sep));directory(output,dirname(target));const prior=lstatSync(target,{throwIfNoEntry:false});if(prior){assert.ok(prior.isFile()&&!prior.isSymbolicLink());assert.equal(readFileSync(target,'utf8'),s,'Differing prior model preserved.');}else writeFileSync(target,s);}}),s=JSON.stringify(result,null,2)+'\n';
 if(args[0]==='--check'||existsSync(example))assert.equal(readFileSync(example,'utf8'),s,'Differing prior example preserved.');else{assert.equal(realpathSync(dirname(example)),dirname(example));writeFileSync(example,s);}
 console.log(JSON.stringify({counts:result.overview.counts,measurements:result.outputMeasurements,exampleBytes:Buffer.byteLength(s),exampleSHA256:sha(s),individualModelDirectory:output}));
}
