// Finite offline proof. Own snapshot/install/cache are removed in finally.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,readdirSync,lstatSync,existsSync,realpathSync,rmSync} from 'node:fs';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const args=process.argv.slice(2);assert.ok(args.length===1&&['--example','--full'].includes(args[0]),'Use --example or --full.');const full=args[0]==='--full';
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..')),parent=join(root,'tmp');mkdirSync(parent,{recursive:true});assert.equal(realpathSync(parent),parent);
const task=mkdtempSync(join(parent,'catalogue-public-')),archives=join(task,'archives'),replay=join(task,'replay');mkdirSync(archives);mkdirSync(replay);
const isolated=mkdtempSync(join(realpathSync(tmpdir()),'sdr-catalogue-')),stage=join(isolated,'stage'),consumer=join(isolated,'consumer'),cache=join(isolated,'npm-cache');assert.ok(!isolated.startsWith(root+sep));mkdirSync(stage);mkdirSync(consumer);
const hash=b=>createHash('sha256').update(b).digest('hex'),npmCli=[process.env.npm_execpath,join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].find(p=>p&&basename(p)==='npm-cli.js'&&existsSync(p));assert.ok(npmCli);
const env={...process.env,npm_config_offline:'true',npm_config_cache:cache,npm_config_audit:'false',npm_config_fund:'false'};
const run=(args,cwd)=>{try{return execFileSync(process.execPath,args,{cwd,env,encoding:'utf8',windowsHide:true,maxBuffer:16_000_000,timeout:300_000});}catch(e){writeFileSync(join(task,'failure.txt'),String(e.stderr||e.message));throw e;}},npm=(args,cwd)=>run([npmCli,...args],cwd);
function noLinks(p){assert.equal(lstatSync(p).isSymbolicLink(),false);if(lstatSync(p).isDirectory())for(const n of readdirSync(p))noLinks(join(p,n));}
function dispose(p){if(!existsSync(p))return;assert.equal(realpathSync(p),p);assert.ok(p.startsWith(realpathSync(isolated)+sep)&&['stage','consumer','npm-cache'].includes(basename(p)));noLinks(p);rmSync(p,{recursive:true});}
try{
 const listed=JSON.parse(npm(['pack','--dry-run','--ignore-scripts','--json'],root))[0].files;
 const files=listed.map(f=>{assert.ok(f.path.split('/').every(s=>s&&s!=='.'&&s!=='..'));const source=resolve(root,f.path);assert.ok(source.startsWith(root+sep));assert.equal(realpathSync(source),source);const b=readFileSync(source),out=resolve(stage,f.path);assert.ok(out.startsWith(stage+sep));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,b);return{path:f.path,bytes:b.length,sha256:hash(b)};});
 assert.ok(!files.some(f=>/^(?:tools|tests|art-source)\/|^assets\/room-archetypes\/|^assets\/illustrations\/|^source\/room-library\/(?:evidence|fixtures)\//.test(f.path)));
 const packed=JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',archives],stage))[0],archive=join(archives,packed.filename);
 writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'measured-catalogue-sdk-free-proof',private:true,type:'module'}));npm(['install','--offline','--ignore-scripts','--package-lock=false','--no-audit','--no-fund','--legacy-peer-deps',archive],consumer);writeFileSync(join(consumer,'proof-input.json'),JSON.stringify({files}));
 const sources=['catalogue-consumer.mjs','prove-catalogue.mjs',...(full?['catalogue-scenario.mjs','catalogue-audit.mjs','placement-matrix-geometry.mjs']:[])].map(name=>{const p=join(root,'tools/room-library',name),b=readFileSync(p);copyFileSync(p,join(replay,name));if(name!=='prove-catalogue.mjs')copyFileSync(p,join(consumer,name));return{path:'replay/'+name,bytes:b.length,sha256:hash(b)};});
 for(const name of ['package.json','proof-input.json'])copyFileSync(join(consumer,name),join(replay,name));
 console.log(run(['catalogue-consumer.mjs',...(full?['--full']:[])],consumer).trim());
 copyFileSync(join(consumer,'example.json'),join(task,'example.json'));
 if(full){function preserve(dir,path=''){for(const e of readdirSync(dir,{withFileTypes:true})){assert.equal(e.isSymbolicLink(),false);const rel=(path?path+'/':'')+e.name,source=join(dir,e.name);if(e.isDirectory())preserve(source,rel);else{const out=join(task,'catalogue',rel);mkdirSync(dirname(out),{recursive:true});copyFileSync(source,out);assert.deepEqual(readFileSync(out),readFileSync(join(root,'source/room-library/evidence/catalogue-v10',rel)),'Current catalogue artifact drift: '+rel);}}}preserve(join(consumer,'catalogue'));}
 const report=JSON.parse(readFileSync(join(consumer,'proof.json')));report.archive={path:'archives/'+packed.filename,bytes:readFileSync(archive).length,sha256:hash(readFileSync(archive))};report.gamePayload=files;report.proofSources=sources;report.restart={node:process.version,prepare:'Verify archive/payload/source hashes; install offline in a fresh owned outside-ancestry consumer with --ignore-scripts --legacy-peer-deps; copy replay sources and inputs.',command:['node','catalogue-consumer.mjs',...(full?['--full']:[])],maxRuntimeSeconds:300,endCondition:'Finite process exits; remove owned consumer/cache.'};writeFileSync(join(task,'proof.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({proofDirectory:task,archive:report.archive}));
}finally{for(const p of [consumer,stage,cache])dispose(p);}
