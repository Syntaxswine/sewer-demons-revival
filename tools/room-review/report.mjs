/** Explicit offline IO adapter; the review package itself remains pure. */
import {readFileSync,writeFileSync,statSync,realpathSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {projectAssemblyReview,compareAssemblyReviews,renderAssemblyReport} from '../../packages/room-review/index.mjs';
const args=process.argv.slice(2),allowed=new Set(['--input','--compare','--level','--out']);
try {
  const options=new Map();
  for(let i=0;i<args.length;i+=2){if(!allowed.has(args[i])||options.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw Error('Use --input PACKET.json [--compare PACKET.json] [--level L1..L9] --out REPORT.html');options.set(args[i],args[i+1]);}
  if(!options.has('--input')||!options.has('--out'))throw Error('Supply --input and --out explicitly.');
  const output=resolve(options.get('--out'));
  const load=path=>{const input=realpathSync(resolve(path)),inputStat=statSync(input),outStat=existsSync(output)?statSync(output):null;const normalized=p=>process.platform==='win32'?p.toLowerCase():p;if(normalized(input)===normalized(existsSync(output)?realpathSync(output):output)||outStat&&inputStat.ino!==0&&inputStat.ino===outStat.ino&&inputStat.dev===outStat.dev)throw Error('The report must not overwrite an input artifact.');if(inputStat.size>16000000)throw Error('Review input exceeds the 16 MB offline envelope.');const bytes=readFileSync(input);if(bytes.length>16000000)throw Error('Review input exceeds the 16 MB offline envelope.');return JSON.parse(bytes.toString('utf8'));};
  const left=load(options.get('--input')),filter={selectedLevelId:options.get('--level')??null};
  const result=options.has('--compare')?compareAssemblyReviews(left,load(options.get('--compare')),filter):projectAssemblyReview(left,filter);
  if(!result.ok){process.stderr.write(JSON.stringify({ok:false,error:result.error})+'\n');process.exitCode=1;}
  else {const html=renderAssemblyReport(result.view);writeFileSync(output,html,'utf8');process.stdout.write(JSON.stringify({ok:true,scope:result.view.scope,output,totals:result.view.totals})+'\n');}
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:{code:'report_io',message:String(error.message)}})+'\n');process.exitCode=1;}
