// First headless tranche. No SDK imports, decoding of images or renderer.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,renameSync,realpathSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {roomBindingSetNativeSpec} from '../../packages/room-library/bindings-set-native-spec.mjs';
import {CRUST_MATRIX_FRAMES,crustCaseId} from './crust-matrix-plan.mjs';
import {auditCrustPureFrame} from './crust-matrix-geometry.mjs';
export function crustMetrics(value){let nodes=0,depth=0;function visit(v,d){nodes++;depth=Math.max(depth,d);if(v&&typeof v==='object')for(const x of Object.values(v))visit(x,d+1);}visit(value,0);return{nodes,depth};}
export function createCrustPureCases(){return CRUST_MATRIX_FRAMES.map(frame=>auditCrustPureFrame(roomBindingSetNativeSpec(frame)));}
export function crustPureRef(path,b){return{path,bytes:Buffer.byteLength(b),sha256:createHash('sha256').update(b).digest('hex')};}
export function crustPureControls(){
 const results=[];
 for(const options of [{quarterTurn:4},{translation:{x:-24,y:24,h:2}},{queryLimits:{pathChecks:0}},{queryLimits:{coverageWork:5000001}},{scale:2},{roof:true},
   ...['TheCooling','TheTallowStore','TheGypsumWalk','TheVentField'].map(contentId=>({contentId}))]){
   let error;try{roomBindingSetNativeSpec(options);}catch(e){error=e;}assert.ok(error&&typeof error.code==='string');
   results.push({options,code:error.code,path:error.path??null});
 }
 let reads=0;assert.throws(()=>roomBindingSetNativeSpec({get contentId(){reads++;throw 0;}}),e=>e.code==='PLAIN_DATA_REQUIRED');assert.equal(reads,0);
 results.push({kind:'accessor-not-read',reads,code:'PLAIN_DATA_REQUIRED'});return results;
}
export function runCrustPure(write,readFirst){
 const refs=[],cases=createCrustPureCases();
 for(let i=0;i<cases.length;i++){
   const value=cases[i],text=JSON.stringify(value,null,2)+'\n',metrics=crustMetrics(value);
   assert.ok(Buffer.byteLength(text)<=8_000_000&&metrics.nodes<=250000&&metrics.depth<=28);
   const path=crustCaseId(i)+'.json';write(path,text);refs.push({...crustPureRef(path,text),...metrics,contextId:value.contextId});
 }
 const firstFiles=['set.json','definition.json','checkpoint.json','contact-checkpoint.json','commands.json','report.json'];
 const first=firstFiles.map(p=>crustPureRef(p,readFirst(p)));
 const index={schemaVersion:1,profile:'crust-sdk-free-four-frame-checkpoint-v1',root:'TheCrust',frames:CRUST_MATRIX_FRAMES,artifacts:refs,
   first,controls:crustPureControls(),totals:{independentFrames:4,ordinaryDirectedLocalRecords:20,ordinaryTransformedWitnesses:80,
     stationaryViews:20,fullOwnSideLanes:8,laneDirections:16,transformedBoxes:780},
   currentScope:'Pure source/query/transform/strict-support measurements; installed evidence pending.',firstStageUnchanged:true,
   sdkMovementExecuted:false,sourcePermissionEvaluated:false,sourceEntryBound:false,sourceEvents:[],
   limitations:['Four selected numeric frames; no universal translation claim.','Twenty local directed witnesses are not eighty new source routes.',
     'Own-side full-width lanes do not prove full-width internal paths.','Query-air h3 adds no surfaces. Rest/HP and source exits remain unexecuted data.']};
 const text=JSON.stringify(index,null,2)+'\n';assert.ok(Buffer.byteLength(text)<=8_000_000);write('index.json',text);return index;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 assert.ok(process.argv.length===3&&['--write','--check'].includes(process.argv[2]));
 const root=realpathSync(resolve(import.meta.dirname,'../..')),base=join(root,'source/room-library/evidence/crust-native-matrix');
 const target=join(base,'pure'),check=process.argv[2]==='--check';
 const stage=check?null:join(base,'pure-staging');
 if(!check){assert.equal(existsSync(target),false,'Keep fixed evidence immutable');assert.equal(existsSync(stage),false);mkdirSync(stage,{recursive:true});}
 const names=[];const index=runCrustPure((name,text)=>{
   assert.ok(/^(Crust\.q[0-3]|index)\.json$/.test(name));names.push(name);
   if(check)assert.equal(readFileSync(join(target,name),'utf8'),text,name);else writeFileSync(join(stage,name),text,{flag:'wx'});
 },name=>readFileSync(join(root,'source/room-library/evidence/bindings-set-first',name)));
 if(check)assert.deepEqual(readdirSync(target).sort(),names.sort());else renameSync(stage,target);
 console.log(JSON.stringify({profile:index.profile,totals:index.totals,files:names.length,controls:index.controls.length,sdkMovementExecuted:false}));
}
