/** Four independent actual model shards; the compact receipt copies no query/source text bodies. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import * as p from 'sewer-demons-revival/room-library/bindings/catalogue';
import {canonicalRoomData} from 'sewer-demons-revival/room-library';
import {projectBindingOverview,projectBindingTemplate,projectBindingSource,BINDING_REVIEW_LIMITS} from 'sewer-demons-revival/room-review/bindings';
const sha=s=>createHash('sha256').update(s).digest('hex');
const yes=r=>{assert.equal(r.ok,true,JSON.stringify(r.error));return r.view;};
export function runBindingsModelExample({onView=()=>{}}={}){
 const i=getRoomTemplateBindingInput(),d=p.getRoomBindingCatalogue();
 const emit=(path,view)=>{const s=canonicalRoomData(view);onView(path,s);return {path,bytes:Buffer.byteLength(s),sha256:sha(s)};};
 const o=yes(projectBindingOverview(i,d)),overview=emit('overview.json',o);
 const t=p.createRoomBindingTemplateEvidence('industrial.dry-cooling-store'),v=yes(projectBindingTemplate(i,d,t));
 const template=emit('templates/industrial.dry-cooling-store.json',v),roots=[];
 for(const contentId of ['TheCooling','TheTallowStore']){
  const source=p.createRoomBindingSourceView(contentId),view=yes(projectBindingSource(i,d,contentId,source)),a=view.authoringSourceRecord;
  roots.push({contentId,view:emit('roots/'+contentId+'.json',view),sourceReference:view.sourceReference,templateEvidence:view.templateEvidence,
   rootBinding:view.rootBinding,floorContext:view.floorContext,scopedPortAssociations:view.scopedPortAssociations,
   sourceData:{ownedEffectIds:view.sourceContext.ownedEffects.map(e=>e.effectId),incidentActionEffectIds:view.sourceContext.incidentActionEffects.map(e=>e.effectId),
    indexedEntryEffects:a.indexedEntryEffects,coreFindBehavior:a.coreFindBehavior===null?null:{originalFile:a.coreFindBehavior.originalFile,trigger:a.coreFindBehavior.trigger,
     records:a.coreFindBehavior.records.map(({source,...data})=>({...data,source:{path:source.path,startLine:source.startLine,endLine:source.endLine,sha256:source.sha256}})),
     functionNames:a.coreFindBehavior.eligibilityAndTakeFunctions.map(f=>f.name),flagInitializers:a.coreFindBehavior.flagInitializers.map(f=>({flag:f.flag,sha256:f.source.sha256})),
     goodfindActionSHA256:a.coreFindBehavior.goodfindActionBranch.sha256,implemented:false,spatialBindingSupplied:false},
    stock:a.stock,stockBounds:a.stockBounds,stockFitProved:a.stockFitProved},guarantees:view.guarantees});
 }
 return {exampleVersion:1,scope:'first-fixed-v13-shared-template-source-root-models',baseline:'053f3d4ccdc351542353fab95a2c005d68b81f56',
  identity:o.identity,limits:BINDING_REVIEW_LIMITS,overview:{view:overview,counts:o.counts,sourceCoverage:o.sourceCoverage,modelCoverage:o.modelCoverage},
  template:{view:template,reference:v.templateReference,sourceRootIds:v.sourceRootIds,ordinaryBody:v.ordinaryBody,ordinaryTemplatePaths:v.ordinaryTemplateEvidence.paths.length,
   ownSideLanes:v.fullOwnSideLanes,fullInternalLanePaths:v.fullInternalLanePaths,aggregatePortAssociations:v.aggregatePortAssociations,manifestReference:v.manifestReference},
  roots,guarantees:o.guarantees,
  limitsOfEvidence:['Four model files are independently bounded; no complete input/catalogue/template/root body collection is constructed.',
   'Other fifteen source-root models and other template models remain pending. The producer catalogue is complete independently of UI model coverage.',
   'This receipt omits large original strings; the four full projections preserve their exact producer source data and ordered query points. Export individually with --out tmp/directory.',
   'No HTML, SVG, image, browser, native, player, source execution, campaign or publication claim.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);assert.ok(args.length===0||args.length===1&&args[0]==='--check'||args.length===2&&args[0]==='--out','Use bindings-model-example.mjs [--check | --out tmp/directory].');
 const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),example=join(root,'docs/ui/room-review/bindings-model-v1/example.json');
 function directory(base,target){assert.ok(target===base||target.startsWith(base+sep));let current=base;for(const part of relative(base,target).split(sep).filter(Boolean)){assert.ok(part!=='.'&&part!=='..');current=join(current,part);const s=lstatSync(current,{throwIfNoEntry:false});if(s)assert.ok(s.isDirectory()&&!s.isSymbolicLink());else mkdirSync(current);assert.equal(realpathSync(current),current);}}
 let output=null;if(args[0]==='--out'){const tmp=join(root,'tmp');mkdirSync(tmp,{recursive:true});assert.equal(realpathSync(tmp),tmp);assert.equal(lstatSync(tmp).isSymbolicLink(),false);output=resolve(root,args[1]);assert.ok(output.startsWith(tmp+sep));directory(tmp,output);}
 const result=runBindingsModelExample({onView(path,s){if(!output)return;const target=resolve(output,path);assert.ok(target.startsWith(output+sep));directory(output,dirname(target));const prior=lstatSync(target,{throwIfNoEntry:false});if(prior){assert.ok(prior.isFile()&&!prior.isSymbolicLink());assert.equal(readFileSync(target,'utf8'),s,'Differing prior model preserved.');}else writeFileSync(target,s);}}),s=JSON.stringify(result,null,2)+'\n';
 if(args[0]==='--check'||existsSync(example))assert.equal(readFileSync(example,'utf8'),s,'Differing prior example preserved.');else{assert.equal(realpathSync(dirname(example)),dirname(example));writeFileSync(example,s);}
 console.log(JSON.stringify({counts:result.overview.counts,models:4,exampleBytes:Buffer.byteLength(s),exampleSHA256:sha(s),individualModelDirectory:output}));
}
