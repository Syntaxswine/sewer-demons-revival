// Builds from fresh offline public installs, then emits only the reachable
// browser graph and selected art. No CDN, sibling source or donor runtime URLs.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,copyFileSync,existsSync,readdirSync,realpathSync,rmSync} from 'node:fs';
import {resolve,join,dirname,basename,relative,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {moduleReferences} from './modules.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const fixture=process.argv.includes('--renderer-fixture'),out=resolve(root,option('--out')||'dist/hellmouth-playtest');
const auditFile=out+'.audit.json';
if(!out.startsWith(root+sep)||out===root||!['dist','tmp'].includes(relative(root,out).split(sep)[0]))throw Error('PHONE_OUTPUT_OWNERSHIP');
const coreArchive=resolve(option('--core-archive')||'tmp/installed-archives-sdr-proof-XWGBdW/nautilus-engine-core-0.10.0.tgz'),rendererArchive=resolve(option('--renderer-archive')||'tmp/phone-archives/nautilus-engine-renderer-0.10.0.tgz');
const selectedCore=JSON.parse(readFileSync(join(root,'source/nautilus-selection.json'))),selectedRenderer=JSON.parse(readFileSync(join(root,'source/renderer-selection.json')));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const [file,selection] of [[coreArchive,selectedCore],[rendererArchive,selectedRenderer]])if(sha(readFileSync(file))!==selection.archiveSHA256)throw Error('PHONE_ARCHIVE_IDENTITY');
const task=mkdtempSync(join(tmpdir(),'sdr-phone-')),consumer=join(task,'consumer'),archiveDir=join(task,'archives');mkdirSync(consumer);mkdirSync(archiveDir);
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(file=>file&&basename(file)==='npm-cli.js'&&existsSync(file));if(!npmCli)throw Error('NPM_CLI_REQUIRED');
const run=(command,args,cwd=consumer)=>execFileSync(command,args,{cwd,windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024,env:{...process.env,npm_config_offline:'true',npm_config_cache:join(task,'npm-cache'),npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false'}});
const npm=(args,cwd=consumer)=>run(process.execPath,[npmCli,...args],cwd);
const slash=value=>value.split(sep).join('/');
function write(path,bytes){const file=join(out,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,bytes);}
try {
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archiveDir],root))[0],gameArchive=join(archiveDir,packed.filename);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'sdr-phone-installed-proof',type:'module',private:true}));
  npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund',coreArchive,rendererArchive,gameArchive]);
  const roots={game:join(consumer,'node_modules/sewer-demons-revival'),core:join(consumer,'node_modules/@nautilus-engine/core'),renderer:join(consumer,'node_modules/@nautilus-engine/renderer')};
  const manifests=Object.fromEntries(Object.entries(roots).map(([key,path])=>[key,JSON.parse(readFileSync(join(path,'package.json')))]));
  const inventories={};
  for(const key of ['core','renderer']) {
    const selection=key==='core'?selectedCore:selectedRenderer,p=JSON.parse(readFileSync(join(roots[key],'package-provenance.json')));
    if(p.source.commit!==selection.commit||p.source.tree!==selection.tree||p.source.dirty||p.source.payloadSHA256!==selection.payloadSHA256)throw Error('INSTALLED_PHONE_SOURCE_IDENTITY');
    for(const file of p.files){const bytes=readFileSync(join(roots[key],file.path));if(bytes.length!==file.bytes||sha(bytes)!==file.sha256)throw Error('INSTALLED_PHONE_PAYLOAD: '+file.path);}
    inventories[key]=p.files.length;
  }
  // Executed public exports in the independent consumer; no temporary export
  // overlays or private engine imports are installed for this preparation.
  run(process.execPath,['--input-type=module','-e',`import fs from 'node:fs';import {hellmouthDefinition as d,hellmouthSelection as s} from 'sewer-demons-revival/hellmouth';import {compileWorld} from '@nautilus-engine/core/world';import * as T from '@nautilus-engine/renderer/render-effects/three';if(T.REVISION!=='180')throw Error('THREE_IDENTITY');compileWorld(d.world);fs.writeFileSync('compiled-definition.json',JSON.stringify(d));fs.writeFileSync('definition-selection.json',JSON.stringify(s));`]);
  if(existsSync(out)) {
    const marker=existsSync(auditFile)?auditFile:join(out,'build-report.json');if(readdirSync(out).length&&(!existsSync(marker)||JSON.parse(readFileSync(marker)).kind!=='sdr-phone-build'))throw Error('UNOWNED_PHONE_OUTPUT');
    const checked=realpathSync(out);if(!checked.startsWith(realpathSync(root)+sep))throw Error('PHONE_OUTPUT_ESCAPE');rmSync(checked,{recursive:true,force:true});
  }
  mkdirSync(out,{recursive:true});
  writeFileSync(auditFile,JSON.stringify({kind:'sdr-phone-build',scope:'incomplete',outputFolder:relative(root,out)}));
  const sources=[],seen=new Set(),imports={},adaptations=[];
  function sourceFile(key,path){const file=resolve(roots[key],path);if(!file.startsWith(roots[key]+sep))throw Error('BROWSER_IMPORT_ESCAPE');return file;}
  function publicFile(specifier) {
    const names={game:'sewer-demons-revival',core:'@nautilus-engine/core',renderer:'@nautilus-engine/renderer'};
    for(const [key,name] of Object.entries(names))if(specifier===name||specifier.startsWith(name+'/')) {
      const id=specifier===name?'.':'./'+specifier.slice(name.length+1),entry=manifests[key].exports[id],path=typeof entry==='string'?entry:entry?.import;
      if(!path?.startsWith('./'))throw Error('UNEXPORTED_PHONE_IMPORT: '+specifier);imports[specifier]='./'+key+'/'+path.slice(2);return {key,path:path.slice(2)};
    }
    throw Error('UNSELECTED_BROWSER_IMPORT: '+specifier);
  }
  function visit(key,path) {
    path=slash(path);const id=key+'/'+path;if(seen.has(id))return;seen.add(id);
    const file=sourceFile(key,path),original=readFileSync(file);let bytes=original;
    if(extname(path)==='.mjs'||extname(path)==='.js') {
      let text=original.toString('utf8');
      if(key==='game')text=text.replaceAll('\r\n','\n');
      if(key==='game'&&path==='packages/hellmouth/definition.mjs') {
        write('game/packages/hellmouth/compiled-definition.json',readFileSync(join(consumer,'compiled-definition.json')));
        text="import definition from './compiled-definition.json' with {type:'json'};\nimport selection from '../../source/hellmouth-selection.json' with {type:'json'};\nimport {digest,freeze,requireThat} from '../campaign/data.mjs';\nrequireThat(digest(definition)===selection.productionGeometry.definitionDigest,'COMPILED_DEFINITION_IDENTITY');\nexport const hellmouthDefinition=freeze(definition);\nexport const hellmouthSelection=freeze(selection);\n";
        adaptations.push({file:id,kind:'precompiled-verified-A2-definition',definitionDigest:JSON.parse(readFileSync(join(consumer,'definition-selection.json'))).productionGeometry.definitionDigest});
      }
      if(key==='game'&&text.includes('node:crypto')) {
        const destination=slash(relative(dirname(path),'apps/hellmouth-playtest/platform.mjs')),local=destination.startsWith('.')?destination:'./'+destination;
        text=text.replaceAll("'node:crypto'",JSON.stringify(local)).replaceAll('"node:crypto"',JSON.stringify(local));adaptations.push({file:id,kind:'synchronous-browser-crypto-port'});
      }
      if(key==='game'&&text.includes('Buffer.byteLength')) {
        const destination=slash(relative(dirname(path),'apps/hellmouth-playtest/platform.mjs')),local=destination.startsWith('.')?destination:'./'+destination;
        text=`import {byteLength as __browserByteLength} from ${JSON.stringify(local)};\n`+text.replaceAll('Buffer.byteLength','__browserByteLength');adaptations.push({file:id,kind:'exact-UTF8-byte-budget-port'});
      }
      let graph;try{graph=moduleReferences(text);}catch(error){throw Error('BROWSER_GRAPH '+id+': '+error.message);}
      if(graph.nodeGlobals.length)throw Error('NODE_ONLY_BROWSER_EDGE: '+id+' '+graph.nodeGlobals.join(','));
      for(const ref of graph.references) {
        if(ref.startsWith('.')) {
          const child=slash(join(dirname(path),ref));
          if(key==='game'&&child==='packages/hellmouth/compiled-definition.json')continue;
          visit(key,child);
        } else {const child=publicFile(ref);visit(child.key,child.path);}
      }
      bytes=Buffer.from(text);
      if(key!=='game'&&!bytes.equals(original))throw Error('ENGINE_BROWSER_BYTES_CHANGED');
    }
    if(key==='game'&&extname(path)==='.json')bytes=Buffer.from(JSON.stringify(JSON.parse(original))+'\n');
    write(id,bytes);sources.push({path:id,sourceSHA256:sha(original),outputSHA256:sha(bytes),bytes:bytes.length});
  }
  const entry=fixture?{key:'game',path:'apps/hellmouth-playtest/renderer.mjs'}:publicFile('sewer-demons-revival/phone-playtest');visit(entry.key,entry.path);
  const selected=JSON.parse(readFileSync(join(roots.game,'source/hellmouth-selection.json'))),assetPaths=['assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf','assets/rooms/hellmouth/hellmouth-production.bin','assets/rooms/hellmouth/hellmouth-a2-correction.bin','assets/rooms/hellmouth/materials/painterly-atlas-v1.png','assets/rooms/hellmouth/materials/detail-skins.png'];
  const assetFiles=assetPaths.map(path=>{const bytes=readFileSync(join(roots.game,path)),record=selected.productionGeometry.sourceFiles.find(r=>r.path===path);if(!record||sha(bytes)!==record.sha256)throw Error('PHONE_ART_SELECTION: '+path);write('game/'+path,bytes);return {path,sha256:record.sha256,bytes:bytes.length};});
  write('asset-manifest.json',JSON.stringify({schemaVersion:1,geometryCommit:selected.productionGeometry.commit,files:assetFiles},null,2)+'\n');
  const licenseFiles=[];
  for(const key of ['core','renderer']) {
    const p=JSON.parse(readFileSync(join(roots[key],'package-provenance.json')));
    for(const file of p.files.filter(f=>/(?:^|\/)(?:NOTICE\.md|LICENSE(?:\.[^/]*)?|[^/]*-LICENSE\.txt)$/i.test(f.path))) {const path='notices/'+key+'/'+file.path;write(path,readFileSync(join(roots[key],file.path)));licenseFiles.push(path);}
  }
  write('notices/sewer-demons-revival.md',readFileSync(join(roots.game,'source/NOTICE.md'),'utf8').replaceAll('\r\n','\n'));
  let script;
  if(fixture) {write('fixture/main.mjs',readFileSync(join(root,'tools/browser/renderer-fixture.mjs')).toString().replaceAll('\r\n','\n'));write('fixture/snapshots.json',readFileSync(join(root,existsSync(join(root,'source/evidence/c5-phone-producer.json'))?'source/evidence/c5-phone-producer.json':'source/evidence/c4-final-snapshots.json')).toString().replaceAll('\r\n','\n'));script='./fixture/main.mjs';}
  else script='./'+entry.key+'/'+entry.path;
  write('index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Sewer Demons Revival — Hellmouth</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#15120f;color:#eadbc6}#app{position:fixed;inset:0;overflow:hidden}canvas{display:block;width:100%;height:100%;touch-action:none}${fixture?'p{position:fixed;inset:12px 12px auto;font:14px system-ui}':''}</style><script type="importmap">${JSON.stringify({imports})}</script></head><body><main id="app"${fixture?'':' data-sdr-autostart="v1"'}>${fixture?'<canvas aria-label="Accepted Hellmouth fixed camera"></canvas><p>Loading fixed scene…</p>':''}</main><script type="module" src="${script}"></script></body></html>`);
  write('.nojekyll','');
  const report={schemaVersion:1,kind:'sdr-phone-build',scope:fixture?'renderer-preparation-fixture':'phone-playtest',sourceCommit:run('git',['rev-parse','HEAD'],root).trim(),sourceDirty:!!run('git',['status','--porcelain'],root).trim(),outputFolder:relative(root,out),engineSource:{commit:selectedCore.commit,tree:selectedCore.tree},archives:{core:{sha256:sha(readFileSync(coreArchive))},renderer:{sha256:sha(readFileSync(rendererArchive))},game:{sha256:sha(readFileSync(gameArchive))}},verifiedInstalledFiles:inventories,imports,sources,adaptations,licenseFiles,art:assetFiles,sourceFallbacks:false,nodeRuntimeEdges:false,publication:false};
  const payload=[];function inventory(folder){for(const entry of readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const path=join(folder,entry.name);if(entry.isSymbolicLink())throw Error('PUBLIC_BUILD_SYMLINK');if(entry.isDirectory())inventory(path);else if(path!==join(out,'build-report.json')){const bytes=readFileSync(path);payload.push({path:slash(relative(out,path)),sha256:sha(bytes),bytes:bytes.length});}}}inventory(out);
  if(!fixture)for(const file of payload) {
    if(!file.path.startsWith('notices/')&&/(?:^|\/)(?:fixture|tests?|tools|tmp|original|evidence)(?:\/|$)|snapshots|package-provenance|build-report|\.audit\.json$|\.tgz$|\.map$/i.test(file.path))throw Error('NONRUNTIME_PUBLIC_OUTPUT: '+file.path);
    if(/\.m?js$/.test(file.path)&&/\/\/[#@]\s*sourceMappingURL\s*=|\/\*[#@]\s*sourceMappingURL\s*=/.test(readFileSync(join(out,file.path),'utf8')))throw Error('SOURCEMAP_PUBLIC_OUTPUT: '+file.path);
    if(/\.(?:m?js|json|html|md|txt)$/i.test(file.path)&&/(?:[A-Za-z]:[\\/](?:Users|Program Files)[\\/]|\/Users\/[^/\s]+\/|\/home\/[^/\s]+\/)/.test(readFileSync(join(out,file.path),'utf8')))throw Error('MACHINE_PATH_PUBLIC_OUTPUT: '+file.path);
  }
  report.files=payload;report.siteSHA256=sha(JSON.stringify(payload));report.totalBytes=payload.reduce((sum,file)=>sum+file.bytes,0);report.audit={projectSubpathSafe:true,sourceMaps:false,sourceSnapshots:fixture,SDKArchives:false,diagnosticReportsInSite:false};
  writeFileSync(auditFile,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({output:relative(root,out),scope:report.scope,browserFiles:sources.length,artFiles:assetFiles.length,verifiedInstalledFiles:inventories,rendererArchiveSHA256:selectedRenderer.archiveSHA256},null,2));
} finally {
  const checked=realpathSync(task);if(!checked.startsWith(realpathSync(tmpdir())+sep))throw Error('UNSAFE_PHONE_BUILD_CLEANUP');rmSync(checked,{recursive:true,force:true});
}
