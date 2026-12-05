// Development-only public-entry proof. No network, root dependency or compiler vendoring.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync,
  readdirSync, lstatSync, realpathSync, rmSync, existsSync } from 'node:fs';
import { resolve, join, dirname, basename, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const compiler = Object.freeze({
  version:'5.9.3',
  source:'https://registry.npmjs.org/typescript/5.9.3',
  archiveUrl:'https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz',
  bytes:4377468,
  sha256:'10e108c9cf7d5f2879053dff18515fb405abf2ccef63eaaf017d9c571687a1d3',
  integrity:'sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==',
  shasum:'5b4f59e15310ab17a216f5d6cf53ee476ede670f',
});
const args = process.argv.slice(2), options = {};
while (args.length) {
  const name = args.shift();
  assert.ok(['--typescript-archive','--game-archive','--expect-before'].includes(name));
  assert.equal(Object.hasOwn(options,name),false);
  options[name] = name === '--expect-before' ? true : args.shift();
}
for (const name of ['--typescript-archive','--game-archive']) assert.equal(typeof options[name],'string');
const root = realpathSync(resolve(import.meta.dirname,'../..'));
const digest = (b,algorithm='sha256') => createHash(algorithm).update(b).digest('hex');
const ref = (path,b) => ({path,bytes:b.length,sha256:digest(b)});
const compilerArchive = realpathSync(resolve(options['--typescript-archive']));
const gameArchive = realpathSync(resolve(options['--game-archive']));
const compilerBytes = readFileSync(compilerArchive), gameBytes = readFileSync(gameArchive);
assert.equal(compilerBytes.length,compiler.bytes);
assert.equal(digest(compilerBytes),compiler.sha256);
assert.equal('sha512-'+createHash('sha512').update(compilerBytes).digest('base64'),compiler.integrity);
assert.equal(digest(compilerBytes,'sha1'),compiler.shasum);
const parent = join(root,'tmp'); mkdirSync(parent,{recursive:true});
assert.equal(realpathSync(parent),parent);
const task = mkdtempSync(join(parent,'mesh-repair-types-public-'));
const replay = join(task,'replay'), archives = join(task,'archives'); mkdirSync(replay); mkdirSync(archives);
copyFileSync(compilerArchive,join(archives,'typescript-5.9.3.tgz'));
copyFileSync(gameArchive,join(archives,'game.tgz'));
const isolated = mkdtempSync(join(realpathSync(tmpdir()),'sdr-mesh-repair-types-'));
assert.ok(!isolated.startsWith(root+sep)&&!root.startsWith(isolated+sep));
const consumer = join(isolated,'consumer'), cache = join(isolated,'npm-cache'); mkdirSync(consumer);
const children = [], npmCli = join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
const env = {...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
function run(args,purpose) {
  const started = new Date().toISOString();
  const result = spawnSync(process.execPath,args,{cwd:consumer,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:4e6});
  children.push({owner:'Coder mesh repair types proof',purpose,pid:result.pid,executable:process.execPath,
    args,cwd:consumer,started,ended:new Date().toISOString(),deadlineSeconds:120,status:result.status,signal:result.signal??null});
  writeFileSync(join(task,'children.json'),JSON.stringify(children,null,2)+'\n');
  if (result.error || result.status !== 0) {
    writeFileSync(join(task,'failure.log'),(result.stdout??'')+(result.stderr??'')+(result.error?.message??''));
    throw result.error ?? Error('Finite type-proof child failed; see failure.log');
  }
  return result.stdout;
}
function inventory(base) {
  const out=[];
  function walk(path,relative='') {
    assert.equal(lstatSync(path).isSymbolicLink(),false);
    for (const name of readdirSync(path).sort()) {
      const target=join(path,name), key=relative+name, stat=lstatSync(target);
      assert.equal(stat.isSymbolicLink(),false);
      if(stat.isDirectory()) walk(target,key+'/'); else {assert.ok(stat.isFile());out.push(ref(key,readFileSync(target)));}
    }
  }
  walk(base); return out;
}
function dispose(path) {
  if(!existsSync(path))return;
  assert.equal(realpathSync(path),path);
  assert.ok(path.startsWith(isolated+sep)&&['consumer','npm-cache'].includes(basename(path)));
  // npm's own .bin links stay within this newly created consumer; rm never follows them.
  rmSync(path,{recursive:true});
}
try {
  writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'mesh-repair-types-proof',private:true,type:'module'}));
  run([npmCli,'install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund',
    '--legacy-peer-deps','--save-dev',gameArchive,compilerArchive],'Offline development-only compiler and game install');
  const sources=[];
  function retain(path,b) {
    const target=join(replay,path);mkdirSync(dirname(target),{recursive:true});
    writeFileSync(target,b);sources.push(ref(path,b));
  }
  retain('tools/mesh-repair/prove-types.mjs',readFileSync(import.meta.filename));
  for(const name of ['constructor.mts','valid.mts','invalid.mts']) {
    const b=readFileSync(join(root,'tools/mesh-repair/types',name));
    writeFileSync(join(consumer,name),b);retain('tools/mesh-repair/types/'+name,b);
  }
  const runtime=readFileSync(join(root,'tests/mesh-repair/error-types.test.mjs'));
  writeFileSync(join(consumer,'runtime.test.mjs'),runtime);retain('tests/mesh-repair/error-types.test.mjs',runtime);
  const tsRoot=join(consumer,'node_modules/typescript'), gameRoot=join(consumer,'node_modules/sewer-demons-revival');
  const ts=createRequire(import.meta.url)(join(tsRoot,'lib/typescript.js'));
  assert.equal(ts.version,compiler.version);
  assert.equal(JSON.parse(readFileSync(join(tsRoot,'package.json'),'utf8')).version,compiler.version);
  const config={strict:true,noEmit:true,skipLibCheck:false,types:[],lib:['lib.es2023.d.ts'],
    target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.NodeNext,moduleResolution:ts.ModuleResolutionKind.NodeNext};
  function check(name) {
    const program=ts.createProgram([join(consumer,name)],config);
    return ts.getPreEmitDiagnostics(program).map(d=>({
      file:d.file?basename(d.file.fileName):null,
      line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,
      code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,'\n'),
    }));
  }
  const repro=check('constructor.mts');
  if(options['--expect-before']) {
    assert.equal(repro.length,1);assert.equal(repro[0].code,2554);assert.equal(repro[0].line,2);
    assert.equal(repro[0].message,'Expected 0-2 arguments, but got 3.');
  } else assert.deepEqual(repro,[]);
  const valid=options['--expect-before']?null:check('valid.mts');
  if(valid)assert.deepEqual(valid,[]);
  const invalid=options['--expect-before']?null:check('invalid.mts');
  if(invalid) {
    const expected=readFileSync(join(consumer,'invalid.mts'),'utf8').split(/\r?\n/)
      .flatMap((line,i)=>/^\/\/ TS(\d+)$/.test(line)?[{line:i+2,code:Number(line.slice(5))}]:[]);
    assert.ok(expected.length>=20);
    assert.deepEqual(invalid.map(({line,code})=>({line,code})),expected);
  }
  const runtimeLog=run(['--test','runtime.test.mjs'],'Installed public runtime constructor/errorRecord controls');
  writeFileSync(join(task,'runtime.log'),runtimeLog);
  const gameFiles=inventory(gameRoot), compilerFiles=inventory(tsRoot);
  assert.ok(!gameFiles.some(f=>/typescript|^(?:tests|tools)\//.test(f.path)));
  assert.equal(existsSync(join(consumer,'node_modules/@nautilus-engine')),false);
  const report={profile:'mesh-repair-types-public-proof-v1',stage:options['--expect-before']?'before-fix-control':'corrected',
    compiler:{...compiler,devOnly:true,files:compilerFiles},gameArchive:ref('archives/game.tgz',gameBytes),
    gameFiles,sources,configuration:{strict:true,noEmit:true,skipLibCheck:false,types:[],lib:['ES2023'],target:'ES2023',module:'NodeNext',moduleResolution:'NodeNext'},
    repro,valid,invalid,installedRuntimePassed:true,sdkAbsent:true,
    declaration:gameFiles.find(f=>f.path==='packages/mesh-repair/index.d.mts'),
    restart:{automatic:false,cwd:'replay',command:['node','tools/mesh-repair/prove-types.mjs','--typescript-archive','../archives/typescript-5.9.3.tgz',
      '--game-archive','../archives/game.tgz',...(options['--expect-before']?['--expect-before']:[])],
      requirement:'Exact proof sources and Node/npm; offline install only; no publication or retained service.'}};
  writeFileSync(join(task,'proof.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({proofDirectory:task,stage:report.stage,compiler:compiler.version,gameArchive:report.gameArchive,
    declaration:report.declaration,repro,negativeControls:invalid?.length??0,runtimePassed:true}));
} finally {
  for(const path of [consumer,cache])dispose(path);
  writeFileSync(join(task,'cleanup.json'),JSON.stringify({owner:'Coder mesh repair types proof',children,
    retainedHelpers:0,portsOpened:[],disposed:[consumer,cache].map(path=>({path,absent:!existsSync(path)}))},null,2)+'\n');
}
