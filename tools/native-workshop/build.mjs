// Fresh offline public installs + explicitly selected Git resource bytes. No donor checkout.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync,realpathSync,readdirSync,rmSync,lstatSync,copyFileSync} from 'node:fs';
import {resolve,join,dirname,basename,relative,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {moduleReferences} from '../browser/modules.mjs';
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url))),args=process.argv.slice(2),option=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
const sourceCommit=option('--commit'),core=resolve(option('--core-archive')??''),renderer=resolve(option('--renderer-archive')??''),out=resolve(root,option('--out')??'tmp/native-workshop-build-v1');
const sha=b=>createHash('sha256').update(b).digest('hex'),slash=s=>s.split(sep).join('/'),git=(a,encoding='utf8')=>execFileSync('git',a,{cwd:root,encoding,windowsHide:true,maxBuffer:32_000_000,timeout:30000});
if(!out.startsWith(root+sep+'tmp'+sep)||existsSync(out)||existsSync(out+'.audit.json'))throw Error('Choose a new, owned output under this worktree tmp. Existing packets are preserved.');
for(const [p,h] of [[core,'4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20'],[renderer,'f77525b924661a3a58b404c31cbe04a9468945c119855fdb5d23d6920f77f02c']])if(sha(readFileSync(p))!==h)throw Error('WORKSHOP_ARCHIVE_IDENTITY');
if(sourceCommit&&(!/^[0-9a-f]{40}$/.test(sourceCommit)||git(['rev-parse','HEAD']).trim()!==sourceCommit||git(['status','--porcelain'])))throw Error('Use the clean exact offered Git commit.');
const parent=join(root,'tmp');mkdirSync(parent,{recursive:true});const proof=mkdtempSync(join(parent,'native-workshop-build-proof-')),replay=join(proof,'replay'),archives=join(proof,'archives');mkdirSync(replay);mkdirSync(archives);
const tempRoot=realpathSync(tmpdir()),task=mkdtempSync(join(tempRoot,'sdr-native-workshop-')),stage=join(task,'stage'),consumer=join(task,'consumer');mkdirSync(stage);mkdirSync(consumer);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));if(!npmCli)throw Error('NPM_CLI_REQUIRED');
const env={...process.env,npm_config_offline:'true',npm_config_cache:join(task,'cache'),npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false'};
const run=(a,cwd=consumer)=>execFileSync(process.execPath,a,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:32_000_000,timeout:300000}),npm=(a,cwd)=>run([npmCli,...a],cwd);
const write=(path,bytes)=>{const p=resolve(out,path);if(!p.startsWith(out+sep))throw Error('BUILD_PATH');mkdirSync(dirname(p),{recursive:true});writeFileSync(p,bytes);};
let preserved=false,success=false;
try {
  let ancestor=false;try{ancestor=execFileSync('git',['rev-parse','--is-inside-work-tree'],{cwd:consumer,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:10000}).trim()==='true';}catch(e){if(e.status!==128)throw e;}if(ancestor)throw Error('Consumer must be outside every Git ancestry.');
  const files=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
  const payload=files.map(f=>{const p=resolve(stage,f.path);if(!p.startsWith(stage+sep))throw Error('PACKAGE_PATH');const b=sourceCommit?git(['show',sourceCommit+':'+f.path],null):readFileSync(join(root,f.path));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,b);return {path:f.path,bytes:b.length,sha256:sha(b)};});
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],game=join(archives,packed.filename);
  const replayPackage={name:'native-workshop-offline-proof',private:true,type:'module'};writeFileSync(join(consumer,'package.json'),JSON.stringify(replayPackage));writeFileSync(join(replay,'package.json'),JSON.stringify(replayPackage));
  writeFileSync(join(replay,'restart.json'),JSON.stringify({sourceCommit,sourceRoot:root,automatic:false,node:process.version,archives:{core:{path:core,sha256:sha(readFileSync(core))},renderer:{path:renderer,sha256:sha(readFileSync(renderer))},game:{path:game,sha256:sha(readFileSync(game))}},launch:'Create an outside-ancestry consumer; install these exact archives offline with --ignore-scripts. Build source and package inputs are preserved here.',endCondition:'Foreground build exits. Remove only the exact owned temp consumer/stage/cache. No server.'},null,2)+'\n');preserved=true;
  copyFileSync(fileURLToPath(import.meta.url),join(replay,'build.mjs'));copyFileSync(join(root,'tools/browser/modules.mjs'),join(replay,'modules.mjs'));
  npm(['install','--offline','--ignore-scripts','--package-lock=false','--legacy-peer-deps','--no-audit','--no-fund',core,renderer,game],consumer);
  const roots={game:join(consumer,'node_modules/sewer-demons-revival'),core:join(consumer,'node_modules/@nautilus-engine/core'),renderer:join(consumer,'node_modules/@nautilus-engine/renderer')};
  const manifests=Object.fromEntries(Object.entries(roots).map(([key,p])=>[key,JSON.parse(readFileSync(join(p,'package.json')))])),installed={};
  for(const [key,pin] of [['core','source/nautilus-selection.json'],['renderer','source/renderer-selection.json']]){const p=JSON.parse(readFileSync(join(roots[key],'package-provenance.json'))),s=JSON.parse(readFileSync(join(root,pin)));if(p.source.commit!==s.commit||p.source.tree!==s.tree||p.source.dirty||p.source.payloadSHA256!==s.payloadSHA256)throw Error('INSTALLED_ENGINE_IDENTITY');for(const f of p.files){const b=readFileSync(join(roots[key],f.path));if(b.length!==f.bytes||sha(b)!==f.sha256)throw Error('INSTALLED_ENGINE_BYTES '+f.path);}installed[key]=p.files.length;}
  for(const f of payload){const b=readFileSync(join(roots.game,f.path));if(b.length!==f.bytes||sha(b)!==f.sha256)throw Error('INSTALLED_GAME_BYTES '+f.path);}
  writeFileSync(join(replay,'payload.json'),JSON.stringify(payload,null,2)+'\n');
  const imports={},sources=[],seen=new Set();
  function publicFile(spec){for(const [key,name] of [['game','sewer-demons-revival'],['core','@nautilus-engine/core'],['renderer','@nautilus-engine/renderer']])if(spec===name||spec.startsWith(name+'/')){const entry=manifests[key].exports[spec===name?'.':'./'+spec.slice(name.length+1)],p=typeof entry==='string'?entry:entry?.import;if(!p?.startsWith('./'))throw Error('UNEXPORTED_WORKSHOP_IMPORT '+spec);imports[spec]='./'+key+'/'+p.slice(2);return {key,path:p.slice(2)};}throw Error('UNKNOWN_WORKSHOP_IMPORT '+spec);}
  function visit(key,path){path=slash(path);const id=key+'/'+path;if(seen.has(id))return;seen.add(id);const p=resolve(roots[key],path);if(!p.startsWith(roots[key]+sep))throw Error('MODULE_ESCAPE');const b=readFileSync(p);if(/\.m?js$/.test(path)){const graph=moduleReferences(b.toString());if(graph.nodeGlobals.length)throw Error('NODE_BROWSER_GLOBAL '+id);for(const ref of graph.references){if(ref.startsWith('.'))visit(key,slash(join(dirname(path),ref)));else{const child=publicFile(ref);visit(child.key,child.path);}}}write(id,b);sources.push({path:id,bytes:b.length,sha256:sha(b)});}
  mkdirSync(out);visit('game','apps/native-workshop/main.mjs');write('workshop.css',readFileSync(join(roots.game,'apps/native-workshop/workshop.css')));
  const selection=JSON.parse(readFileSync(join(roots.game,'source/native-workshop/selection.json'))),resources=[];
  for(const ref of selection.resources){const b=git(['show',selection.artistCommit+':'+ref.path],null);if(b.length!==ref.bytes||sha(b)!==ref.sha256)throw Error('SELECTED_ART_BYTES '+ref.path);write('kit/'+ref.path,b);const target=join(consumer,'kit',ref.path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,b);resources.push(ref);}
  const proofPath='tools/native-workshop/installed.mjs',proofBytes=sourceCommit?git(['show',sourceCommit+':'+proofPath],null):readFileSync(join(root,proofPath));writeFileSync(join(consumer,'installed.mjs'),proofBytes);writeFileSync(join(replay,'installed.mjs'),proofBytes);
  console.log(run(['installed.mjs']).trim());for(const name of ['installed-report.json','slice-save.json'])copyFileSync(join(consumer,name),join(proof,name));
  for(const name of ['byte-view-cases.mjs','numeric-cases.mjs','numeric-harness.mjs']){
    const path='tests/native-workshop/'+name,b=sourceCommit?git(['show',sourceCommit+':'+path],null):readFileSync(join(root,path)),target=join(consumer,'kit',path);
    mkdirSync(dirname(target),{recursive:true});writeFileSync(target,b);writeFileSync(join(replay,name),b);
  }
  for(const [name,log] of [['byte-view-cases.mjs','byte-view-tests.log'],['numeric-cases.mjs','numeric-tests.log']]){
    const result=run(['--test',join(consumer,'kit/tests/native-workshop',name)]);writeFileSync(join(proof,log),result);console.log(result.split(/\r?\n/).filter(s=>s.includes('pass ')||s.includes('fail ')).join('\n'));
  }
  const notices=[];for(const key of ['core','renderer']){const p=JSON.parse(readFileSync(join(roots[key],'package-provenance.json')));for(const f of p.files.filter(f=>/(?:^|\/)[^/]*(?:NOTICE|LICENSE|COPYING)[^/]*$/i.test(f.path))){const path='notices/'+key+'/'+f.path;write(path,readFileSync(join(roots[key],f.path)));notices.push(path);}}
  write('notices/revival.md',readFileSync(join(roots.game,'source/NOTICE.md')));notices.push('notices/revival.md');
  write('intake.json',JSON.stringify({version:1,sourceCommit:sourceCommit??git(['rev-parse','HEAD']).trim(),fixedGit:!!sourceCommit,artistCommit:selection.artistCommit,engineCommit:'5d19e6198b25e14ef98caf8dbad04ba739f96506',archives:{core:sha(readFileSync(core)),renderer:sha(readFileSync(renderer))},definitionAndVisualSelection:selection,notices,moduleSources:sources,scope:'Reference authoring host; source effects/native movement/browser acceptance not established.'},null,2)+'\n');
  write('index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Native parts workshop · Sewer Demons Revival</title><link rel="stylesheet" href="./workshop.css"><script type="importmap">${JSON.stringify({imports})}</script></head><body><div id="app"></div><script type="module" src="./game/apps/native-workshop/main.mjs"></script></body></html>`);
  const inventory=[];function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const p=join(dir,e.name);if(e.isSymbolicLink())throw Error('BUILD_LINK');if(e.isDirectory())walk(p);else{const b=readFileSync(p);inventory.push({path:slash(relative(out,p)),bytes:b.length,sha256:sha(b)});}}}walk(out);
  const report={version:1,kind:'native-workshop-portable-build',sourceCommit:sourceCommit??git(['rev-parse','HEAD']).trim(),sourceDirty:!!git(['status','--porcelain']),fixedGit:!!sourceCommit,artistCommit:selection.artistCommit,installed,payloadFiles:payload.length,archive:{bytes:readFileSync(game).length,sha256:sha(readFileSync(game))},imports,sources,resources,notices,files:inventory,totalBytes:inventory.reduce((n,f)=>n+f.bytes,0),siteSHA256:sha(JSON.stringify(inventory)),sourceFallbacks:false,engineBytesAdapted:false,browserObserved:false};
  writeFileSync(out+'.audit.json',JSON.stringify(report,null,2)+'\n');writeFileSync(join(proof,'build-report.json'),JSON.stringify(report,null,2)+'\n');success=true;
  console.log(JSON.stringify({output:out,audit:out+'.audit.json',proof,files:inventory.length,bytes:report.totalBytes,siteSHA256:report.siteSHA256,installed,payloadFiles:payload.length}));
}catch(error){writeFileSync(join(proof,'failure.txt'),String(error.stderr||error.stack||error));throw error;}
finally{
  if(preserved){const actual=realpathSync(task);if(!actual.startsWith(tempRoot+sep)||!basename(actual).startsWith('sdr-native-workshop-'))throw Error('CLEANUP_PATH');const verify=p=>{const s=lstatSync(p);if(s.isSymbolicLink())throw Error('CLEANUP_LINK');if(s.isDirectory())for(const n of readdirSync(p))verify(join(p,n));};verify(actual);rmSync(actual,{recursive:true});}
  writeFileSync(join(proof,'cleanup.json'),JSON.stringify({success,removed:!existsSync(task),ownedDisposableDirectory:task,serverCreated:false,preservedReplay:replay},null,2)+'\n');
}
