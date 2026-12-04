// Explicit fresh-output generator or read-only reference check; no arbitrary output path.
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,realpathSync,readdirSync,lstatSync,renameSync,rmdirSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {loadFullInputs} from './full-inputs.mjs';
import {fullPacket} from './full-packet.mjs';
import {encodeRepairValue,errorRecord} from 'sewer-demons-revival/mesh-repair';
const root=realpathSync(resolve(import.meta.dirname,'../..'));
const base=join(root,'docs/mesh-repair/full'),target=join(base,'current'),mode=process.argv[2];
assert.equal(process.argv.length,3);assert.ok(['--check','--emit'].includes(mode));
assert.equal(realpathSync(base),base);const inputs=loadFullInputs(base);
if(mode==='--check') {
 assert.equal(realpathSync(target),target);
 const index=await fullPacket(inputs,async(path,text)=>{
  const file=join(target,path);assert.equal(realpathSync(file),file);
  assert.ok(lstatSync(file).isFile()&&!lstatSync(file).isSymbolicLink());
  assert.equal(readFileSync(file,'utf8'),text,path);
 });
 const file=join(target,'index.json');assert.equal(realpathSync(file),file);
 assert.equal(readFileSync(file,'utf8'),encodeRepairValue(index)+'\n');
 assert.deepEqual(readdirSync(target).sort(),['index.json',...index.files.map(f=>f.path)].sort());
 console.log(JSON.stringify({checked:true,summary:index.summary}));
} else {
 assert.equal(existsSync(target),false,'Refuse existing output; preserve fixed versions.');
 const temp=join(root,'tmp');mkdirSync(temp,{recursive:true});assert.equal(realpathSync(temp),temp);
 const owned=mkdtempSync(join(temp,'mesh-repair-generate-')),stage=join(owned,'current');mkdirSync(stage);
 try {
  const index=await fullPacket(inputs,async(path,text)=>{
   assert.ok(/^[a-zA-Z0-9.-]+\.json$/.test(path));writeFileSync(join(stage,path),text,{flag:'wx'});
  });
  writeFileSync(join(stage,'index.json'),encodeRepairValue(index)+'\n',{flag:'wx'});
  assert.equal(existsSync(target),false);renameSync(stage,target);
  console.log(JSON.stringify({emitted:true,summary:index.summary}));
 } catch(error) {
  // Partial files stay explicitly unpublished, preserving diagnostics and the old target.
  writeFileSync(join(owned,'failure.json'),JSON.stringify({scope:'Unpublished incomplete generation; not a successful packet',error:errorRecord(error),targetWasPublished:false},null,2)+'\n',{flag:'wx'});
  throw error;
 } finally {
  assert.equal(realpathSync(owned),owned);assert.ok(owned.startsWith(temp+sep));
  if(!existsSync(stage)&&readdirSync(owned).length===0)rmdirSync(owned);
 }
}
