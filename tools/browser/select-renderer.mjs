// Deliberate offline selection from immutable Git objects. Never packs or writes
// in the donor checkout. The disposable materialization has one command owner.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,copyFileSync,realpathSync,rmSync,existsSync} from 'node:fs';
import {resolve,join,dirname,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const donor=option('--engine-repo');if(!donor)throw Error('Supply --engine-repo PATH for the read-only exact-pin source.');
const pin='5d19e6198b25e14ef98caf8dbad04ba739f96506',tree='4504277cc6576a7c425c1c6668aa82041403c4bc';
const task=mkdtempSync(join(tmpdir(),'sdr-renderer-')),snapshot=join(task,'snapshot'),output=resolve(root,option('--out')||'tmp/phone-archives');
const run=(command,args,cwd=root)=>execFileSync(command,args,{cwd,windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024,env:{...process.env,npm_config_offline:'true',npm_config_cache:join(task,'npm-cache'),npm_config_audit:'false',npm_config_fund:'false'}});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
try {
  if(run('git',['-C',donor,'rev-parse',`${pin}^{tree}`]).trim()!==tree)throw Error('ENGINE_TREE_IDENTITY');
  run('git',['clone','--shared','--local','--no-checkout','--no-tags',donor,snapshot]);
  run('git',['config','core.autocrlf','false'],snapshot);run('git',['config','core.longpaths','true'],snapshot);
  run('git',['-c','core.autocrlf=false','-c','core.longpaths=true','checkout','--detach',pin],snapshot);
  if(run('git',['status','--porcelain'],snapshot).trim())throw Error('DIRTY_PACKAGE_SOURCE');
  run(process.execPath,['tools/distribution.mjs','--profile','renderer'],snapshot);
  const packed=JSON.parse(readFileSync(join(snapshot,'artifacts/distribution/renderer-report.json'))),stage=join(snapshot,'artifacts/distribution/stage-renderer');
  const manifest=JSON.parse(readFileSync(join(stage,'package.json'))),provenance=JSON.parse(readFileSync(join(stage,'package-provenance.json')));
  if(manifest.name!=='@nautilus-engine/renderer'||provenance.source.commit!==pin||provenance.source.tree!==tree||provenance.source.dirty||!manifest.exports['./render-effects/three'])throw Error('RENDERER_PACKAGE_IDENTITY');
  for(const file of provenance.files) {const bytes=readFileSync(join(stage,file.path));if(bytes.length!==file.bytes||sha(bytes)!==file.sha256)throw Error('RENDERER_PAYLOAD_IDENTITY: '+file.path);}
  mkdirSync(output,{recursive:true});copyFileSync(packed.file,join(output,basename(packed.file)));
  copyFileSync(join(stage,'package.json'),join(output,'renderer-manifest.json'));copyFileSync(join(stage,'package-provenance.json'),join(output,'renderer-provenance.json'));
  const selection={schemaVersion:1,status:'C5 browser renderer selection; installed/browser acceptance is separate',repository:'https://github.com/Syntaxswine/nautilus-engine',commit:pin,tree,profile:'renderer',packageName:manifest.name,packageVersion:manifest.version,archiveSHA256:sha(readFileSync(packed.file)),archiveBytes:readFileSync(packed.file).length,payloadSHA256:provenance.source.payloadSHA256,payloadFiles:provenance.files.length,publicImports:['@nautilus-engine/renderer/render-effects/three'],authority:'One shared public Three namespace. Revival owns its renderer, static accepted A2 glTF subset adapter, first-person camera, host/input/checkpoint policy. No default engine world, actor rig, donor game runtime or publication.'};
  writeFileSync(join(root,'source/renderer-selection.json'),JSON.stringify(selection,null,2)+'\n');
  console.log(JSON.stringify({selection,archive:join(output,basename(packed.file)),donorReadOnly:true},null,2));
} finally {
  const checked=realpathSync(task),donorPath=realpathSync(donor);
  if(!checked.startsWith(realpathSync(tmpdir())+sep)||checked===donorPath||donorPath.startsWith(checked+sep))throw Error('UNSAFE_RENDERER_CLEANUP');
  rmSync(checked,{recursive:true,force:true});
  if(existsSync(checked))throw Error('RENDERER_HELPER_CLEANUP');
}
