// Strict offline proof; installs outside source ancestry and never publishes.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,join,dirname,basename,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {loadFullInputs,digest} from './full-inputs.mjs';
import {fixtureRequest} from './fixture-request.mjs';
import {encodeRepairValue} from 'sewer-demons-revival/mesh-repair';
assert.equal(process.argv.length,2,'No optional references or missing-reference mode.');
const root=realpathSync(resolve(import.meta.dirname,'../..')),data=join(root,'docs/mesh-repair/full');
const inputs=loadFullInputs(data),current=join(data,'current'),indexBytes=readFileSync(join(current,'index.json'));
const index=JSON.parse(indexBytes);assert.equal(index.profile,'mesh-repair-full-numerical-packet-v1');
const refs=[...index.files,{path:'index.json',bytes:indexBytes.length,sha256:digest(indexBytes)}];
assert.deepEqual(readdirSync(current).sort(),refs.map(f=>f.path).sort());
for(const ref of refs){assert.ok(/^[a-zA-Z0-9.-]+\.json$/.test(ref.path));const bytes=readFileSync(join(current,ref.path));assert.equal(bytes.length,ref.bytes);assert.equal(digest(bytes),ref.sha256);assert.ok(bytes.length<=8_000_000);}
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);
const task=mkdtempSync(join(parent,'mesh-repair-full-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-mesh-repair-full-'));
assert.ok(!isolated.startsWith(root+sep)&&!root.startsWith(isolated+sep));
const stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');mkdirSync(stage);mkdirSync(consumer);
const children=[],npmCli=join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
function run(args,cwd,purpose,input,timeout=120000,expectedStatus=0){const started=new Date().toISOString(),r=spawnSync(process.execPath,args,{cwd,env,input,encoding:'utf8',windowsHide:true,timeout,maxBuffer:16e6});children.push({owner:'Coder mesh-repair full proof',purpose,pid:r.pid,executable:process.execPath,args,cwd,started,ended:new Date().toISOString(),deadlineSeconds:timeout/1000,status:r.status,expectedStatus,signal:r.signal??null});writeFileSync(join(task,'children.json'),JSON.stringify(children,null,2)+'\n');if(r.error||r.status!==expectedStatus){writeFileSync(join(task,'failure.log'),(r.stdout??'')+(r.stderr??'')+(r.error?.message??''));throw r.error??Error('Finite proof child refused; see failure.log');}if(expectedStatus!==0)writeFileSync(join(task,'expected-write-failure.log'),(r.stdout??'')+(r.stderr??''));return r.stdout;}
const npm=(args,cwd)=>run([npmCli,...args],cwd,'Finite offline package command');
const reference=(path,bytes)=>({path,bytes:bytes.length,sha256:digest(bytes)});
function noLinks(path){const stat=lstatSync(path);assert.equal(stat.isSymbolicLink(),false);if(stat.isDirectory())for(const name of readdirSync(path))noLinks(join(path,name));}
function dispose(path){if(!existsSync(path))return;assert.equal(realpathSync(path),path);assert.ok(path.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(path)));noLinks(path);rmSync(path,{recursive:true});}
function copyInput(path,target){assert.equal(realpathSync(path),path);assert.ok(lstatSync(path).isFile());mkdirSync(dirname(target),{recursive:true});copyFileSync(path,target);}
let succeeded=false;
try {
 const listed=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
 const gameFiles=listed.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path),target=resolve(stage,f.path);assert.ok(source.startsWith(root+sep)&&target.startsWith(stage+sep));assert.equal(realpathSync(source),source);const bytes=readFileSync(source);assert.equal(bytes.length,f.size);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes,{flag:'wx'});return reference(f.path,bytes);});
 assert.ok(!gameFiles.some(f=>/^(?:tools|tests|docs\/mesh-repair)\//.test(f.path)));
 const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename),archiveRef=reference('archives/'+packed.filename,readFileSync(archive));
 writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'mesh-repair-full-public-proof',private:true,type:'module'}));
 npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
 const names=['full-consumer.mjs','full-inputs.mjs','full-packet.mjs','fixture-request.mjs','float32.mjs','cli.mjs','full-evidence.mjs','prove-full.mjs'];
 const sources=names.map(name=>{const source=join(root,'tools/mesh-repair',name),bytes=readFileSync(source);copyInput(source,join(replay,name));if(name!=='prove-full.mjs')copyInput(source,join(consumer,name));return reference('replay/'+name,bytes);});
  const injection=readFileSync(join(root,'tests/mesh-repair/writer-failure.mjs'));writeFileSync(join(consumer,'writer-failure.mjs'),injection);writeFileSync(join(replay,'writer-failure.mjs'),injection);sources.push(reference('replay/writer-failure.mjs',injection));
 const dataFiles=['selection.json',...inputs.selection.sources.map(f=>f.path)].map(path=>{const source=join(data,path),bytes=readFileSync(source);copyInput(source,join(replay,'evidence',path));copyInput(source,join(consumer,'evidence',path));return reference('replay/evidence/'+path,bytes);});
 const proofInput=JSON.stringify({gameFiles,references:refs});writeFileSync(join(consumer,'proof-input.json'),proofInput);writeFileSync(join(replay,'proof-input.json'),proofInput);copyInput(join(consumer,'package.json'),join(replay,'package.json'));
 const cliCases=inputs.bags.map(b=>({name:b.metadata.id,mesh:b.mesh,request:fixtureRequest(b.mesh,b.selection.seams[0],{lockedPositions:b.selection.lockedPositions}),expected:index.bags.find(row=>row.id===b.metadata.id).stages[0].result}));
 const d=inputs.duct;cliCases.push({name:'duct.nudge',mesh:d.mesh,request:fixtureRequest(d.mesh,d.selection,{lockedPositions:d.mesh.positions.flatMap((_,i)=>i===d.nudge.selectedPosition?[]:[i]),nudge:d.nudge}),expected:index.duct[1].result});
 const cliInputs=cliCases.map(c=>{const text=encodeRepairValue({operation:'plan',mesh:c.mesh,request:c.request})+'\n',path='cli-'+c.name+'.json';writeFileSync(join(replay,path),text);return reference('replay/'+path,Buffer.from(text));});
 const manifest={profile:'mesh-repair-full-restart-v1',archive:archiveRef,sources,dataFiles,inputs:[reference('replay/proof-input.json',Buffer.from(proofInput)),reference('replay/package.json',readFileSync(join(replay,'package.json'))),...cliInputs],restart:{automatic:false,scope:'Deliberate offline local replay only; no publication or messages',node:process.version,cwd:'New owned outside-ancestry consumer',install:['npm','install','--offline','--ignore-scripts','--package-lock=false','--legacy-peer-deps','<byte-verified game archive>'],copy:'Runtime replay modules, evidence folder, package.json and proof-input.json; optional labelled failure control also uses nested tools/docs copies',launch:['node','full-consumer.mjs'],cli:'node cli.mjs < one preserved cli-*.json request',end:'Finite children exit; retain outputs/reports then remove owned consumer/cache.'}};
 writeFileSync(join(replay,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log(run(['full-consumer.mjs'],consumer,'Strict SDK-absent complete numerical consumer',undefined,180000).trim());
 mkdirSync(join(task,'outputs'));for(const ref of refs)copyInput(join(consumer,'outputs',ref.path),join(task,'outputs',ref.path));
 const cli=[];for(let i=0;i<cliCases.length;i++){const c=cliCases[i],text=readFileSync(join(replay,basename(cliInputs[i].path)),'utf8'),result=JSON.parse(run(['cli.mjs'],consumer,'Actual installed CLI '+c.name,text,60000)),expected=JSON.parse(readFileSync(join(current,c.expected.path),'utf8'));assert.equal(result.ok,true);assert.equal(encodeRepairValue(result.value),encodeRepairValue(expected.plan));cli.push({name:c.name,planId:result.value.planId,actual:true});}
  for(const name of['full-evidence.mjs','full-inputs.mjs','full-packet.mjs','fixture-request.mjs','float32.mjs'])copyInput(join(consumer,name),join(consumer,'tools/mesh-repair',name));
 for(const path of['selection.json',...inputs.selection.sources.map(f=>f.path)])copyInput(join(consumer,'evidence',path),join(consumer,'docs/mesh-repair/full',path));
 const failureStdout=run(['--import','./writer-failure.mjs','tools/mesh-repair/full-evidence.mjs','--emit'],consumer,'TEST ONLY staged second-write failure; expected refusal',undefined,30000,1);assert.equal(failureStdout,'');assert.equal(existsSync(join(consumer,'docs/mesh-repair/full/current')),false);
 const failedDirs=readdirSync(join(consumer,'tmp')).filter(name=>name.startsWith('mesh-repair-generate-'));assert.equal(failedDirs.length,1);const failed=join(consumer,'tmp',failedDirs[0]),marker=JSON.parse(readFileSync(join(failed,'failure.json'),'utf8'));assert.equal(marker.targetWasPublished,false);assert.equal(readdirSync(join(failed,'current')).length,2);const failureTarget=join(task,'writer-failure-control');mkdirSync(failureTarget);copyInput(join(failed,'failure.json'),join(failureTarget,'failure.json'));for(const name of readdirSync(join(failed,'current')))copyInput(join(failed,'current',name),join(failureTarget,name));
 for(const ref of refs)assert.equal(digest(readFileSync(join(consumer,'outputs',ref.path))),ref.sha256);
 for(const ref of inputs.selection.sources)assert.equal(digest(readFileSync(join(consumer,'docs/mesh-repair/full',ref.path))),ref.sha256);
 const writerFailure={testOnly:true,expectedExit:1,successfulResultWritesBeforeFailure:1,partialFilesRetained:2,successfulPacketPublished:false,positiveOutputsAndInputsPreserved:true,marker};
 const report={profile:'mesh-repair-full-offline-proof-v1',strictAllReferences:true,archive:archiveRef,gameFiles,sources,dataFiles,cli,references:refs,writerFailure,consumer:JSON.parse(readFileSync(join(consumer,'consumer-report.json'))),sdkRendererThreeAbsent:true,coreArchive:'Not required or installed; old binding closure unchanged.'};
 writeFileSync(join(task,'proof.json'),JSON.stringify(report,null,2)+'\n');succeeded=true;
 console.log(JSON.stringify({proofDirectory:task,archive:archiveRef,gameFiles:gameFiles.length,resolutions:report.consumer.resolutions.length,outputs:refs.length,summary:report.consumer.summary}));
} finally {
 if(!succeeded&&existsSync(join(consumer,'outputs'))){const destination=join(task,'failed-outputs');mkdirSync(destination);for(const name of readdirSync(join(consumer,'outputs'))){assert.ok(/^[a-zA-Z0-9.-]+\.json$/.test(name));copyInput(join(consumer,'outputs',name),join(destination,name));}}
 for(const path of[consumer,stage,cache])dispose(path);
 writeFileSync(join(task,'cleanup.json'),JSON.stringify({owner:'Coder mesh-repair full proof',children,retainedHelpers:0,portsOpened:[],disposed:[consumer,stage,cache].map(path=>({path,absent:!existsSync(path)}))},null,2)+'\n');
}
