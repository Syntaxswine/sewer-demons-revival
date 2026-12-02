"""Two actual ambient-EOL exports; independent raw IDs/ZIP bytes; no config write."""
from pathlib import Path
import argparse,json,os,subprocess,sys,io,zipfile
import bundle_full as bundle
from common import ROOT
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--commit',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
 commit=bundle.git('rev-parse','--verify',a.commit+'^{commit}').decode().strip();expected=bundle.raw_resources(commit);rows=[];targets=[]
 prefix=(ROOT/a.out).resolve();allowed=(ROOT/'output/art-review').resolve()
 if not prefix.is_relative_to(allowed) or Path(str(prefix)+'.autocrlf-check.json').exists():raise ValueError('New allowed prefix only')
 config=subprocess.run(['git','config','--show-origin','--get-all','core.autocrlf'],cwd=ROOT,capture_output=True)
 for value in ['true','false']:
  target=Path(str(prefix)+'-autocrlf-'+value);targets.append(target);env=dict(os.environ);n=int(env.get('GIT_CONFIG_COUNT','0'));env.update({'GIT_CONFIG_COUNT':str(n+1),'GIT_CONFIG_KEY_'+str(n):'core.autocrlf','GIT_CONFIG_VALUE_'+str(n):value})
  if bundle.git('config','--bool','--get','core.autocrlf',env=env).decode().strip()!=value:raise ValueError('Ambient override not observed')
  run=subprocess.run([sys.executable,'-B',str(Path(bundle.__file__)),'--commit',commit,'--out',str(target.relative_to(ROOT))],cwd=ROOT,env=env,capture_output=True,text=True,encoding='utf-8')
  Path(str(target)+'.log').write_text(run.stdout+run.stderr,encoding='utf-8',newline='\n')
  if run.returncode:raise ValueError('Export failed '+value)
  report=bundle.verify(target,expected,commit);report['ambientCoreAutocrlf']=value;rows.append(report);print(json.dumps(report),flush=True)
 if targets[0].with_suffix('.zip').read_bytes()!=targets[1].with_suffix('.zip').read_bytes():raise ValueError('Ambient ZIP difference')
 after=subprocess.run(['git','config','--show-origin','--get-all','core.autocrlf'],cwd=ROOT,capture_output=True)
 if (config.returncode,config.stdout)!=(after.returncode,after.stdout):raise ValueError('Repository config changed')
 values={'mixed.txt':dict(data=b'raw\r\nkept\nlast\r'),'binary.bin':dict(data=b'\0\r\n\xff\0')}
 def packet(vals):
  b=io.BytesIO()
  with zipfile.ZipFile(b,'w') as z:
   for k,v in vals.items():z.writestr(k,v['data'])
  return b.getvalue()
 if bundle.archive_resources(packet(values),values)!={k:v['data'] for k,v in values.items()}:raise ValueError('Mixed/binary changed')
 for name,key,alter in [('eol-rewrite','mixed.txt',b'raw\nkept\nlast\r'),('binary-rewrite','binary.bin',b'\0\r\n\xff\0\0')]:
  changed=dict(values);changed[key]=dict(data=alter)
  try:bundle.archive_resources(packet(changed),values)
  except ValueError:pass
  else:raise ValueError('Mutation accepted '+name)
 d=dict(result='pass',sourceCommit=commit,ambientTrueFalseZipByteIdentical=True,repositoryConfigUnchanged=True,rawMixedEolAndBinaryPreserved=True,mutationsRefused=2,checks=rows,retainedHelpers=[])
 Path(str(prefix)+'.autocrlf-check.json').write_text(json.dumps(d,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(d))
if __name__=='__main__':main()
