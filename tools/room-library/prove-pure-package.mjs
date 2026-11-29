import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,lstatSync,readdirSync,realpathSync,rmSync,copyFileSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {hashBytes} from '../../packages/room-library/data.mjs';
const args=process.argv.slice(2);assert.ok(args.length<=1&&args.every(a=>['--reviewed','--six'].includes(a)),'Only --reviewed or --six is supported; no arbitrary output or dependency arguments.');const reviewed=args.includes('--reviewed'),six=args.includes('--six');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),taskParent=join(root,'tmp');mkdirSync(taskParent,{recursive:true});
assert.ok(!lstatSync(taskParent).isSymbolicLink(),'Linked temporary parent refused.');
// Keep the consumer outside every source checkout so ancestor node_modules
// cannot supply an undeclared SDK. The consumer itself asserts SDK absence.
const isolated=mkdtempSync(join(resolve(tmpdir()),'sdr-room-consumer-'));
const task=mkdtempSync(join(taskParent,'c6-pure-package-')),archives=join(task,'archives'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');
const npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli,'Run through npm or a Node installation with npm.');
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:8_000_000,timeout:120_000});
const npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(path){assert.ok(!lstatSync(path).isSymbolicLink(),'Linked disposable tree refused.');if(lstatSync(path).isDirectory())for(const name of readdirSync(path))noLinks(join(path,name));}
function dispose(path){if(!existsSync(path))return;const actual=realpathSync(path),owned=realpathSync(isolated);assert.ok(actual.startsWith(owned+sep)&&['consumer','npm-cache'].includes(basename(actual)));noLinks(actual);rmSync(actual,{recursive:true});}
mkdirSync(archives);mkdirSync(consumer);
try{
  const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],root))[0];
  assert.ok(packed.files.some(f=>f.path==='source/room-library/source-index.json'));
  assert.ok(!packed.files.some(f=>/^(?:art-source\/|assets\/(?:room-illustrations|illustrations\/rooms|room-archetypes)\/|source\/room-library\/(?:fixtures|evidence)\/|tests\/|tools\/)/.test(f.path)),'Unselected tooling/visual/illustration/evidence payload packed.');
  const archive=join(archives,packed.filename);writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'c6-pure-package-consumer',private:true,type:'module'}));
  npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);
  if(six){
    const gameFiles=packed.files.map(f=>{assert.ok(f.path.split('/').every(p=>p&&p!=='.'&&p!=='..'));const path=resolve(root,f.path);assert.ok(path.startsWith(root+sep));assert.equal(realpathSync(path),path);assert.equal(lstatSync(path).isSymbolicLink(),false);const bytes=readFileSync(path);return {path:f.path,bytes:bytes.length,sha256:hashBytes(bytes)};});
    const roomSnapshots=gameFiles.filter(f=>f.path.startsWith('source/room-library/reviewed-set-v3/'));
    const pin=JSON.parse(readFileSync(join(root,'source/room-library/a5-six-selection.json'),'utf8'));
    assert.deepEqual(roomSnapshots.map(f=>f.path).sort(),[...pin.files.map(f=>f.snapshotPath),pin.example.snapshotPath].sort());
    writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({gameFiles}));
  }
  const evidence=six?'source/room-library/evidence/a5-six':reviewed?'source/room-library/evidence/a5-first':'source/room-library/fixtures/test-only-c6-1';
  for(const name of six?['packet.json','report.json']:['world.json','library.json','assembly.json',...(reviewed?['input.json','local-shell.json']:[])])copyFileSync(join(root,evidence,name),join(consumer,name));
  copyFileSync(join(root,'tools/room-library/'+(six?'pure-set-consumer.mjs':'pure-package-consumer.mjs')),join(consumer,'proof.mjs'));
  const output=run(['proof.mjs',...(reviewed?['--reviewed']:[])],consumer),proof=JSON.parse(readFileSync(join(consumer,'proof.json')));
  const report={...proof,archive:{path:'archives/'+packed.filename,sha256:hashBytes(readFileSync(archive)),bytes:readFileSync(archive).length},
    selectedRoomFiles:packed.files.filter(f=>f.path.startsWith('packages/room-library/')||f.path.startsWith('source/room-library/'))};
  writeFileSync(join(task,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(output.trim());console.log(JSON.stringify({proofDirectory:task,archive:report.archive,roomFiles:report.selectedRoomFiles.length}));
}finally{dispose(consumer);dispose(cache);}
