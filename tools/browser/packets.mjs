// Local QA packets are owned directories, never aliases. Audit files stay outside
// their packets; a preview keeps only verified bytes, with no later disk reads.
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync,realpathSync} from 'node:fs';
import {resolve,relative,join,sep,isAbsolute} from 'node:path';

const fail=code=>{throw Error(code);};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const spelling=path=>process.platform==='win32'?path.toLowerCase():path;
const same=(a,b)=>spelling(a)===spelling(b);
const within=(parent,child)=>{const part=relative(parent,child);return part===''||(!isAbsolute(part)&&part!=='..'&&!part.startsWith('..'+sep));};
export function disjointPaths(a,b) {return !within(a,b)&&!within(b,a);}
function stat(path) {try{return lstatSync(path);}catch(error){if(error.code==='ENOENT')return null;throw error;}}

// Check every existing component, including a missing leaf's ancestors. lstat
// catches Windows junctions and dangling links that existsSync would miss.
export function ownedPath(root,input) {
  root=resolve(root);const path=resolve(input),part=relative(root,path),canonicalRoot=realpathSync(root);
  if(!part||!within(root,path))fail('PACKET_PATH_OWNERSHIP');
  let cursor=root,canonical=canonicalRoot;
  for(const name of part.split(sep)) {
    cursor=join(cursor,name);canonical=join(canonical,name);const entry=stat(cursor);
    if(!entry)continue;
    if(entry.isSymbolicLink()||!same(realpathSync(cursor),canonical)||(!entry.isDirectory()&&!entry.isFile())||entry.isFile()&&entry.nlink!==1)fail('PACKET_PATH_ALIAS');
    if(cursor!==path&&!entry.isDirectory())fail('PACKET_PATH_PARENT');
  }
  if(!within(canonicalRoot,canonical))fail('PACKET_PATH_ESCAPE');
  return path;
}
function filePath(root,path) {
  path=ownedPath(root,path);const entry=stat(path);
  if(entry&&!entry.isFile())fail('PACKET_FILE_REQUIRED');return path;
}
function inventory(root,folder) {
  const files=[];
  function walk(path) {
    ownedPath(root,path);
    for(const entry of readdirSync(path,{withFileTypes:true})) {
      const child=ownedPath(root,join(path,entry.name));
      if(entry.isDirectory())walk(child);
      else if(entry.isFile())files.push(relative(folder,child).split(sep).join('/'));
      else fail('PACKET_ENTRY_TYPE');
    }
  }
  walk(folder);return files.sort();
}
export function outputPaths(root,outInput,{kind,suffix,inputs=[],allowEmpty=false}) {
  const out=ownedPath(root,outInput),marker=filePath(root,out+suffix);
  const parts=relative(resolve(root),out).split(sep);
  if(parts.length<2||!['tmp','dist'].includes(parts[0]))fail('BROWSER_OUTPUT_OWNERSHIP');
  for(const target of [out,marker])for(const input of inputs) {
    const canonicalTarget=join(realpathSync(root),relative(resolve(root),target));
    if(!disjointPaths(target,resolve(input))||stat(input)&&!disjointPaths(canonicalTarget,realpathSync(input)))fail('BROWSER_OUTPUT_OVERLAP');
  }
  if(!disjointPaths(out,marker))fail('BROWSER_MARKER_OVERLAP');
  const marked=stat(marker);
  if(marked&&JSON.parse(readFileSync(marker)).kind!==kind)fail('UNOWNED_BROWSER_MARKER');
  const existing=stat(out);
  if(existing) {
    if(!existing.isDirectory())fail('BROWSER_OUTPUT_DIRECTORY');
    const entries=inventory(root,out); // Refuse nested junctions before recursive retirement.
    if(!marked&&(!allowEmpty||entries.length))fail('UNOWNED_BROWSER_OUTPUT');
  }
  return {out,marker};
}
export function qaOutputPaths(root,siteInput,outInput) {
  const site=ownedPath(root,siteInput),audit=filePath(root,site+'.audit.json');
  return {site,audit,...outputPaths(root,outInput,{kind:'sdr-phone-qa',suffix:'.qa.json',inputs:[site,audit]})};
}
function normalizedEntry(path) {
  if(typeof path!=='string'||!path.length||path.split('/').some(part=>!part||part==='.'||part==='..'||! /^[A-Za-z0-9._-]+$/.test(part)||part.endsWith('.')||/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(part)))fail('PACKET_ENTRY_PATH');
  return path;
}
export function readPacket(root,folderInput,kind) {
  const folder=ownedPath(root,folderInput),isQA=kind==='sdr-phone-qa',auditFile=filePath(root,folder+(isQA?'.qa.json':'.audit.json'));
  const audit=JSON.parse(readFileSync(auditFile));
  if(audit.schemaVersion!==1||audit.kind!==kind||!Array.isArray(audit.files)||!audit.files.length)fail('PACKET_AUDIT');
  const listed=new Map(),portable=new Set();let total=0;
  for(const entry of audit.files) {
    const path=normalizedEntry(entry.path),key=path.toLowerCase();
    if(portable.has(key)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0||! /^[a-f0-9]{64}$/.test(entry.sha256))fail('PACKET_ENTRY');
    portable.add(key);listed.set(path,entry);total+=entry.bytes;
  }
  if(!listed.has('index.html')||!Number.isSafeInteger(total)||total!==audit.totalBytes||sha(JSON.stringify(audit.files))!==audit[isQA?'packetSHA256':'siteSHA256'])fail('PACKET_IDENTITY');
  const actual=inventory(root,folder);
  if(JSON.stringify(actual)!==JSON.stringify([...listed.keys()].sort()))fail('PACKET_FILE_SET');
  const files=new Map();
  for(const [path,entry] of listed) {
    const bytes=readFileSync(ownedPath(root,join(folder,...path.split('/'))));
    if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256)fail('PACKET_PAYLOAD_IDENTITY');
    files.set(path,bytes);
  }
  return {folder,auditFile,audit,files};
}
